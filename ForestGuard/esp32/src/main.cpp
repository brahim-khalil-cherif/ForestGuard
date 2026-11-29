/*
 * ForestGuard - ESP32 node: sensors + local buzzer + Raspberry Pi + Blynk.
 * Hardware/pins follow the existing GitHub project (DHT11, KY-026, PIR, buzzer).
 * Configure include/secrets.h from secrets.example.h before compiling.
 */
#define BLYNK_PRINT Serial
#include "secrets.h" // Keep before Blynk headers.
#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <DHT.h>
#include <BlynkSimpleEsp32.h>

#define PIN_DHT 4
#define PIN_FLAME 5
#define PIN_PIR 18
#define PIN_BUZZER 19
#define FLAME_ACTIVE_LOW true
#define SEND_INTERVAL_MS 2000UL
#define PIR_WARMUP_MS 30000UL
#define NOTIF_COOLDOWN_MS 60000UL

#ifndef PI_INGEST_URL
#define PI_INGEST_URL "http://192.168.1.22:3000/api/ingest"
#endif
#ifndef PI_API_KEY
#define PI_API_KEY "REPLACE_WITH_PI_NODE_API_KEY"
#endif

DHT dht(PIN_DHT, DHT11);
BlynkTimer timer;
WebServer localServer(80);

bool onDht=true, onFlame=true, onPir=true, onBuzzer=true;
float temperature=NAN, humidity=NAN;
bool flame=false, pir=false, piOnline=false;
int flameCounter=0;
String level="NORMAL", lastNotifiedLevel="NORMAL";
float tWarn=35.0, tDanger=38.0, hMin=25.0;
unsigned long buzzerUntil=0, lastPiSend=0, lastNotification=0;
bool manualBuzzer=false;
unsigned long lastBlynkAttempt=0;

String blynkLevel() {
  if (level=="ALERTE") return "SUSPECT";
  return level;
}

void readSensors() {
  if (onDht) {
    float t=dht.readTemperature(), h=dht.readHumidity();
    if (!isnan(t) && !isnan(h) && t>=-40 && t<=80 && h>=0 && h<=100) {
      temperature=t; humidity=h;
    }
  }
  if (onFlame) {
    bool active=(digitalRead(PIN_FLAME)==(FLAME_ACTIVE_LOW?LOW:HIGH));
    if (active) { if (flameCounter<10) flameCounter++; }
    else if (flameCounter>0) flameCounter--;
    flame=(flameCounter>=5);
  } else { flameCounter=0; flame=false; }
  pir=onPir && millis()>=PIR_WARMUP_MS && digitalRead(PIN_PIR)==HIGH;
}

void calculateLevel() {
  bool climate=onDht && !isnan(temperature) && !isnan(humidity) &&
               (temperature>=tWarn || humidity<=hMin);
  if (flame && onDht && !isnan(temperature) && temperature>=tDanger) level="DANGER";
  else if (flame || pir) level="ALERTE";
  else if (climate) level="VIGILANCE";
  else level="NORMAL";
}

void updateBuzzer() {
  bool sound=manualBuzzer || millis()<buzzerUntil;
  if (!sound && onBuzzer) {
    if (level=="DANGER") sound=true;
    else if (flame) sound=(millis()%400)<200;
    else if (pir) { unsigned long p=millis()%2000; sound=(p<150)||(p>=300 && p<450); }
  }
  digitalWrite(PIN_BUZZER, sound?HIGH:LOW);
}

void sendToPi() {
  if (WiFi.status()!=WL_CONNECTED || isnan(temperature) || isnan(humidity)) {
    piOnline=false; return;
  }
  JsonDocument payload;
  payload["t"]=temperature; payload["h"]=humidity;
  payload["flame"]=flame; payload["pir"]=pir; payload["rssi"]=WiFi.RSSI();
  String body; serializeJson(payload,body);
  HTTPClient http; http.setTimeout(2500); http.begin(PI_INGEST_URL);
  http.addHeader("Content-Type","application/json");
  http.addHeader("x-api-key",PI_API_KEY);
  int code=http.POST(body); piOnline=(code==200);
  if (piOnline) {
    JsonDocument response;
    if (!deserializeJson(response,http.getString())) {
      if (response["cmd"]["buzzer"] | false) buzzerUntil=millis()+1000;
      tWarn=response["cfg"]["t_warn"] | tWarn;
      tDanger=response["cfg"]["t_danger"] | tDanger;
      hMin=response["cfg"]["h_min"] | hMin;
      // The Pi's level calculation is authoritative for its dashboard.
      const char* serverLevel=response["level"] | "";
      if (serverLevel[0]) level=String(serverLevel);
    }
  } else Serial.printf("Pi HTTP error: %d\n",code);
  http.end();
}

void sendToBlynk() {
  if (!Blynk.connected()) return;
  if (!isnan(temperature)) Blynk.virtualWrite(V0,temperature);
  if (!isnan(humidity)) Blynk.virtualWrite(V1,humidity);
  Blynk.virtualWrite(V2,flame?1:0);
  Blynk.virtualWrite(V3,pir?1:0);
  Blynk.virtualWrite(V8,blynkLevel());
  Blynk.virtualWrite(V9,digitalRead(PIN_BUZZER)==HIGH?1:0);
  if (level!=lastNotifiedLevel) {
    if ((level=="ALERTE" || level=="DANGER") &&
        (lastNotification==0 || millis()-lastNotification>=NOTIF_COOLDOWN_MS)) {
      lastNotification=millis();
      if (level=="DANGER") Blynk.logEvent("danger","ForestGuard: niveau DANGER detecte");
      else Blynk.logEvent("suspect","ForestGuard: flamme ou presence detectee");
    }
    lastNotifiedLevel=level;
  }
}

void cycle() {
  readSensors(); calculateLevel(); sendToPi(); sendToBlynk(); updateBuzzer();
  Serial.printf("T=%.1f H=%.1f flame=%d pir=%d level=%s pi=%d blynk=%d\n",
    temperature,humidity,flame,pir,level.c_str(),piOnline,Blynk.connected());
}

BLYNK_WRITE(V4) { onDht=param.asInt(); }
BLYNK_WRITE(V5) { onFlame=param.asInt(); }
BLYNK_WRITE(V6) { onPir=param.asInt(); }
BLYNK_WRITE(V7) { onBuzzer=param.asInt(); }
BLYNK_CONNECTED() { Blynk.syncVirtual(V4,V5,V6,V7); Serial.println("Blynk connected"); }

void handleLocalData() {
  JsonDocument d; d["t"]=temperature; d["h"]=humidity;
  d["flame"]=flame; d["pir"]=pir; d["level"]=level; d["pi"]=piOnline;
  String out; serializeJson(d,out); localServer.send(200,"application/json",out);
}

void setup() {
  Serial.begin(115200); delay(500);
  pinMode(PIN_FLAME,INPUT); pinMode(PIN_PIR,INPUT); pinMode(PIN_BUZZER,OUTPUT);
  digitalWrite(PIN_BUZZER,LOW); dht.begin();
  WiFi.mode(WIFI_STA); WiFi.begin(WIFI_SSID_VALUE,WIFI_PASS_VALUE);
  Blynk.config(BLYNK_AUTH_TOKEN);
  localServer.on("/api/data",handleLocalData); localServer.begin();
  timer.setInterval(SEND_INTERVAL_MS,cycle);
  Serial.println("ForestGuard started; PIR warm-up: 30 seconds");
}

void loop() {
  if (WiFi.status()==WL_CONNECTED) {
    Blynk.run();
    if (!Blynk.connected() && millis()-lastBlynkAttempt>5000) {
      lastBlynkAttempt=millis(); Blynk.connect(100);
    }
  }
  timer.run(); localServer.handleClient(); updateBuzzer();
}

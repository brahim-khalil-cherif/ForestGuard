# ForestGuard 🌲🔥

**ForestGuard** is an educational IoT forest-fire monitoring prototype. An ESP32 reads environmental and fire sensors, activates a local buzzer, and sends measurements to both a Raspberry Pi dashboard and the Blynk mobile application.

## System architecture

```text
DHT11 + KY-026 + HC-SR505
          │
          ▼
        ESP32
       /     \
      ▼       ▼
Raspberry Pi  Blynk Cloud / Mobile App
(Node.js API,  (live values, controls,
SQLite, Web UI) event notifications)
```

The ESP32 continues local sensor reading and buzzer logic if one of the remote services is unavailable. The Raspberry Pi receives HTTP POST requests at `/api/ingest`; Blynk receives values on virtual pins.

## Hardware and pins

| Component | ESP32 GPIO |
|---|---:|
| DHT11 data | 4 |
| KY-026 digital output (DO) | 5 |
| HC-SR505 PIR output | 18 |
| Active buzzer | 19 |

These are the pins from the existing ESP32+Blynk repository. Confirm your physical wiring before powering the board.

## Repository structure

- `esp32/` — combined ESP32 firmware for Raspberry Pi **and** Blynk.
- `raspberry-pi/` — Node.js API, SQLite storage, login page, web dashboard and systemd service.
- `images/` — project screenshots.

## ESP32 setup

1. Open `esp32/` as a PlatformIO project in VS Code. For Arduino IDE, open `ForestGuard_ESP32_Blynk_Pi.ino` and place your private `secrets.h` beside the sketch.
2. Copy `esp32/include/secrets.example.h` to `esp32/include/secrets.h`.
3. Fill in your Wi-Fi name/password, Blynk template ID/name/token, Raspberry Pi URL and node API key.
4. Install the libraries listed in `esp32/platformio.ini`.
5. Select **ESP32 Dev Module**, compile, then upload.

### Blynk virtual pins

| Pin | Purpose |
|---|---|
| V0 | Temperature (°C) |
| V1 | Humidity (%) |
| V2 | Flame detected |
| V3 | PIR motion |
| V4–V7 | Enable/disable DHT, flame, PIR and buzzer |
| V8 | Alert level (`NORMAL`, `VIGILANCE`, `SUSPECT`, `DANGER`) |
| V9 | Buzzer state |

Create Blynk events with the event codes `suspect` and `danger` to receive notifications.

## Raspberry Pi setup

Run these commands inside `raspberry-pi/` on the Pi:

```bash
sudo apt update
sudo apt install -y nodejs npm build-essential python3
npm install
ADMIN_PASSWORD='choose-a-strong-password' npm start
```

On first startup, the server creates the admin account and an ESP32 node API key and prints them in the terminal. Copy the node key into `PI_API_KEY` in your private `secrets.h`. Do not publish that key.

The dashboard is available at `http://RASPBERRY_PI_IP:3000`. For the 3D scene, download the Three.js r128 browser file to `raspberry-pi/public/vendor/three.min.js` as described in the project documentation; this vendor file is not bundled here.

## Alert logic

- `NORMAL`: no abnormal sensor condition.
- `VIGILANCE`: temperature reaches the warning threshold or humidity falls below its minimum.
- `SUSPECT` in Blynk corresponds to `ALERTE` on the Raspberry Pi: flame or motion detected.
- `DANGER`: flame detected together with temperature at or above the danger threshold.

Thresholds default to 35 °C (vigilance), 38 °C (danger) and 25% humidity minimum on the Pi. Adjust them after validating the sensor and environment.

## Security

Never commit `secrets.h`, Wi-Fi credentials, Blynk tokens, Raspberry Pi API keys, database files or `.env` files. The repository includes only a placeholder template.

## Project status and testing

This repository combines the existing ESP32+Blynk pin configuration with the Raspberry Pi server/dashboard source reconstructed from the supplied project document. **The combined firmware has not yet been compiled or tested on the physical hardware.** Verify the wiring, compile locally, test Blynk events and confirm the Pi API key before presenting it as a working deployment.

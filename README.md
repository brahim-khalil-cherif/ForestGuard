# 🔥🌲 FOREST GUARD
### Early Forest-Fire Detection · ESP32 · Raspberry Pi · Live 3D Dashboard

<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:0B2B1E,50:1B7F4B,100:FF4D00&height=230&section=header&text=FOREST%20GUARD&fontSize=48&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=Detect%20%C2%B7%20Alert%20%C2%B7%20Protect&descAlignY=60&descSize=20" width="100%" alt="ForestGuard Banner"/>
</p>

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=18&pause=1200&color=FF8A00&center=true&vCenter=true&width=700&lines=Catch+the+spark+before+it+becomes+a+blaze;An+ESP32+node+watches+the+forest;A+Raspberry+Pi+turns+data+into+decisions;Live+3D+dashboard%2C+alerts+and+history" alt="Project introduction"/>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/PROJECT-IoT%20%26%20EMBEDDED%20SYSTEMS-0B2B1E?style=for-the-badge" alt="Project"/>
  <img src="https://img.shields.io/badge/NODE-ESP32-D00000?style=for-the-badge&logo=espressif&logoColor=white" alt="ESP32"/>
  <img src="https://img.shields.io/badge/SERVER-RASPBERRY%20PI-C51A4A?style=for-the-badge&logo=raspberrypi&logoColor=white" alt="Raspberry Pi"/>
  <img src="https://img.shields.io/badge/BACKEND-NODE.JS-1B7F4B?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js"/>
  <img src="https://img.shields.io/badge/3D-THREE.JS-FF8A00?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js"/>
</p>

---

## 🌍 01. THE PROJECT

**ForestGuard** is an IoT system that watches the forest to detect a fire **as early as possible**.

**The problem:** in a forest, a fire spreads fast and is often discovered too late.

**Our solution:** an **ESP32 node** measures temperature, humidity, flame and presence, and sounds a local alarm. Every 2 seconds it sends its data to a **Raspberry Pi**, which computes the alert level, stores everything in a database, and shows it on a **secure live dashboard** with an interactive 3D view of the site.

<p align="center">
  <b>SENSE IT. SEND IT. SHOW IT.</b>
</p>

---

## 🖥️ 02. SCREENSHOTS

<p align="center">
  <img src="docs/images/02_dashboard_normal.png" width="49%" alt="Dashboard, normal state"/>
  <img src="docs/images/03_dashboard_danger.png" width="49%" alt="Dashboard, danger state"/>
</p>

<p align="center"><i>The control center: all clear (left) and fire danger (right)</i></p>

<p align="center">
  <img src="docs/images/04_historique.png" width="49%" alt="Measurement history"/>
  <img src="docs/images/05_alertes.png" width="49%" alt="Alerts page"/>
</p>

<p align="center"><i>Measurement history with CSV export, and the alerts list</i></p>

<p align="center">
  <img src="docs/images/01_connexion.png" width="32%" alt="Login page"/>
  <img src="docs/images/06_utilisateurs.png" width="32%" alt="User management"/>
  <img src="docs/images/07_esp32_page_locale.png" width="32%" alt="ESP32 local page"/>
</p>

<p align="center"><i>Secure login, user management, and the local page served by the ESP32</i></p>

---

## ⚙️ 03. HOW IT WORKS

<p align="center">
  <img src="https://img.shields.io/badge/01-SENSE-1B7F4B?style=for-the-badge" alt="Sense"/>
  <img src="https://img.shields.io/badge/02-DECIDE-FF8A00?style=for-the-badge" alt="Decide"/>
  <img src="https://img.shields.io/badge/03-SHOW-D00000?style=for-the-badge" alt="Show"/>
</p>

```text
   Sensors: DHT22 · KY-026 (flame) · HC-SR505 (presence)
                         |
                         ▼
              ┌───────────────────────┐
              │  ESP32  (FG-NODE-01)  │──▶ 🔔 local buzzer (works offline)
              │  local alert level    │──▶ 🌐 local page on the Wi-Fi network
              └───────────────────────┘
                         |
         POST /api/ingest (JSON, every 2 s, API key)
                         |
                         ▼
              ┌───────────────────────┐
              │  RASPBERRY PI         │
              │  Node.js · SQLite     │
              │  alerts · users · API │
              └───────────────────────┘
                         |
                SSE live stream + REST API
                         |
                         ▼
              ┌───────────────────────┐
              │  BROWSER DASHBOARD    │
              │  login · 3D site view │
              │  history · alerts     │
              └───────────────────────┘
```

The Pi also answers the ESP32 with the current **thresholds** and any **buzzer test command**, so you can tune the system from the dashboard without re-flashing the board.

---

## 🚦 04. THE FOUR ALERT LEVELS

<p align="center">
  <img src="https://img.shields.io/badge/NORMAL-ALL%20CLEAR-2ECC71?style=for-the-badge" alt="Normal"/>
  <img src="https://img.shields.io/badge/VIGILANCE-HOT%20OR%20DRY-F4B942?style=for-the-badge" alt="Vigilance"/>
  <img src="https://img.shields.io/badge/ALERTE-FLAME%20OR%20PRESENCE-FF8A00?style=for-the-badge" alt="Alerte"/>
  <img src="https://img.shields.io/badge/DANGER-FIRE%20LIKELY-D00000?style=for-the-badge" alt="Danger"/>
</p>

| Level | Condition |
|:--|:--|
| 🟢 **NORMAL** | Nothing abnormal |
| 🟡 **VIGILANCE** | Temperature ≥ warning threshold, **or** humidity ≤ minimum |
| 🟠 **ALERTE** | Flame detected, **or** presence detected |
| 🔴 **DANGER** | Flame detected **and** temperature ≥ danger threshold |

**Default thresholds:** warning **35 °C**, danger **38 °C**, minimum humidity **25 %**. An admin can change them in the dashboard settings.

The same rule runs on the ESP32 (so the alarm works without the Pi) and on the server.

**Local buzzer:** when a flame is detected it beeps (fast in DANGER, slower otherwise). It also gives a 1-second beep when you press *Test the buzzer* in the dashboard.

---

## ✨ 05. KEY FEATURES

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🌲 Live 3D Site View</h3>
      Interactive Three.js scene: forest, node, Raspberry Pi, fire and Wi-Fi waves react to the real level.
    </td>
    <td width="50%" valign="top">
      <h3>📡 Real-Time Stream</h3>
      Server-Sent Events push each new measurement to the browser instantly.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🔐 Secure Access</h3>
      Login with hashed passwords (bcrypt), HttpOnly session cookie, rate-limited attempts, security headers.
    </td>
    <td width="50%" valign="top">
      <h3>👥 Roles</h3>
      <b>Admin</b>, <b>operator</b> and <b>observer</b>, each with their own rights.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>📈 History & Export</h3>
      Temperature and humidity curves over 1 h, 24 h or 7 days, with CSV export.
    </td>
    <td width="50%" valign="top">
      <h3>🚨 Alerts & Audit Log</h3>
      Alerts are created on each level change and can be acknowledged. Every action is logged.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🎛️ Tunable Thresholds</h3>
      Change thresholds in Settings; the ESP32 receives them automatically.
    </td>
    <td width="50%" valign="top">
      <h3>📴 Local Fallback</h3>
      Buzzer and local page keep running even if the Pi is offline.
    </td>
  </tr>
</table>

---

## 🧰 06. HARDWARE & TECHNOLOGIES

| Component | Role | ESP32 Pin |
|:--|:--|:--|
| DHT22 | Temperature and humidity | GPIO 4 |
| KY-026 | Flame detection (DO output) | GPIO 27 |
| PIR HC-SR505 | Presence detection | GPIO 14 |
| Active buzzer | Sound alarm | GPIO 25 |

| Category | Technologies |
|:--|:--|
| Node | ESP32 Dev Module · C/C++ · Arduino IDE |
| ESP32 libraries | DHT sensor library · Adafruit Unified Sensor · ArduinoJson 7 |
| Server | Raspberry Pi · Node.js · Express · SQLite (better-sqlite3) |
| Security | bcryptjs · jsonwebtoken · helmet · express-rate-limit |
| Front end | HTML · CSS · JavaScript · Three.js r128 |
| Deployment | systemd service |

> Pins can be changed at the top of the `.ino` file. Many KY-026 modules output **LOW** when a flame is detected, which is the default in the code (`FLAME_ACTIVE_LOW`).

---

## 📁 07. PROJECT STRUCTURE

```text
ForestGuard/
├── esp32/
│   └── ForestGuard_ESP32.ino      ESP32 firmware
├── server.js                      Raspberry Pi server (API, database, alerts)
├── package.json                   Node.js dependencies
├── public/
│   ├── login.html                 Login page
│   ├── app.js                     Dashboard logic
│   ├── scene.js                   3D scene
│   ├── theme.css                  Dark theme
│   └── vendor/three.min.js        Three.js (downloaded, see below)
├── views/
│   └── dashboard.html             Dashboard page
├── deploy/
│   └── forestguard.service        Auto-start service
└── docs/
    └── images/                    Screenshots
```

---

## 🚀 08. GETTING STARTED

### 🍓 Raspberry Pi

```bash
apt install -y nodejs npm build-essential python3
npm install
mkdir -p public/vendor
curl -L https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js -o public/vendor/three.min.js
ADMIN_PASSWORD='choose-a-password' node server.js
```

The first launch creates the **admin** account and the node **API key** (shown once in the terminal). Then press `Ctrl+C` and start it permanently:

```bash
cp deploy/forestguard.service /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now forestguard
```

Open `http://IP_OF_THE_PI:3000` in your browser and log in.

> Adjust the paths in `deploy/forestguard.service` if your folder is not `/home/med/Desktop/forestguard`.

### 🔌 ESP32

1. Open `esp32/ForestGuard_ESP32.ino` in the Arduino IDE and install the libraries listed above.
2. Edit the **configuration section** at the top:
   - `WIFI_SSID` and `WIFI_PASS` (same network as the Pi)
   - `PI_URL` (the Pi's IP address, port 3000)
   - `API_KEY` (the key printed by the server on first launch)
3. Select **ESP32 Dev Module**, upload, then open the Serial Monitor at **115200** baud to see the IP and the measurements.

### 🧪 Test without the ESP32

```bash
curl -X POST http://IP_OF_THE_PI:3000/api/ingest \
  -H "x-api-key: YOUR_KEY" -H "Content-Type: application/json" \
  -d '{"t":39,"h":22,"flame":true,"pir":false,"rssi":-60}'
```

---

## 🔌 09. DATA CONTRACT

**ESP32 → Pi** · `POST /api/ingest` with header `x-api-key`

| Field | Meaning |
|:--|:--|
| `t` | Temperature in °C (−40 to 80) |
| `h` | Humidity in % (0 to 100) |
| `flame` | `true` if a flame is detected |
| `pir` | `true` if presence is detected |
| `rssi` | Wi-Fi signal strength in dBm |

**Pi → ESP32**

```json
{"ok":true,"level":"...","cmd":{"buzzer":true},"cfg":{"t_warn":35,"t_danger":38,"h_min":25}}
```

---

## 🛠️ 10. TROUBLESHOOTING

| Problem | What to check |
|:--|:--|
| Serial monitor: `code 401` | Wrong API key: compare `API_KEY` in the `.ino` with the one on the Pi |
| Serial monitor: `code 422` | Measurement out of range: check the DHT22 wiring |
| Serial monitor: `code -1` | Pi unreachable: check `PI_URL`, Wi-Fi and firewall |
| Dashboard says **HORS LIGNE** | No data for 15 s: is the ESP32 on and connected to Wi-Fi? |
| Forgot the admin password | Delete the `data/` folder and relaunch with `ADMIN_PASSWORD` (a new API key is created: copy it into the ESP32) |
| Old interface after an update | Clear the browser cache with `Ctrl+Shift+R` |

---

## 🔐 11. SECURITY

- **Never publish** your Wi-Fi password or API key: keep placeholders in the `.ino` file before pushing it.
- **Never publish the `data/` folder.** It contains the database and the session secret. Add `data/` and `node_modules/` to `.gitignore`.
- Change the admin password after the first login.

---

## 🔭 12. FUTURE PERSPECTIVES

- [ ] 🌲 Multiple nodes across a larger forest area
- [ ] 📡 LoRa link between nodes and the gateway
- [ ] 💬 Phone notifications (Telegram or push)

---

## 👥 13. THE TEAM

### Developed at ISET Charguia
**Embedded Systems · 3rd Year**

<table align="center">
  <tr>
    <td align="center" width="50%">
      <h3>👨‍💻</h3>
      <b>Brahim Khalil Cherif</b>
    </td>
    <td align="center" width="50%">
      <h3>👨‍💻</h3>
      <b>Mohamed El Feki Said</b>
    </td>
  </tr>
</table>

---

<p align="center">
  <b>MADE WITH PASSION FOR ELECTRONICS, IoT & NATURE.</b>
  <br/>
  <i>Stay alert. Protect the forest.</i>
  <br/><br/>
  <img src="https://img.shields.io/badge/SENSE-IT-1B7F4B?style=for-the-badge"/>
  <img src="https://img.shields.io/badge/SEND-IT-FF8A00?style=for-the-badge"/>
  <img src="https://img.shields.io/badge/SHOW-IT-D00000?style=for-the-badge"/>
</p>

<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:FF4D00,50:1B7F4B,100:0B2B1E&height=120&section=footer" width="100%" alt="Footer"/>
</p>

# BEASTMODE — Real-Life Fitness RPG

A frontend-only, privacy-first, gamified fitness web application powered by **React**, **Vite**, **Tailwind CSS**, **Framer Motion**, **MediaPipe Tasks Vision**, **Browser Geolocation**, and **DeviceMotion** sensors.

## Features

- **100% Frontend-Only & Private**: Camera frames and GPS coordinates are processed strictly in browser memory and never uploaded.
- **LocalStorage Demo Auth & Profiles**: Create local profiles with unique `RLF-XXXXXX` Player IDs, preset SVG avatars (`/avatars/`), and JSON backup export/import. *(Note: LocalStorage demo authentication is not secure authentication.)*
- **Real-Life Exercise Trackers**:
  - **Push-Ups & Squats**: MediaPipe Pose Landmarker computes shoulder/elbow/wrist and hip/knee/ankle angles with smoothing & cooldowns.
  - **Skipping**: Standing baseline calibration + torso-normalized vertical jump state machine.
  - **Walking**: `DeviceMotionEvent` accelerometer peak detection with cadence validation and accuracy notice.
  - **Running & Cycling**: Browser Geolocation Haversine distance, duration, pace, and average speed.
- **RPG Progression**: XP rewards with duplicate-session prevention, Levels 1–5 (`Rookie` → `Master`), 10 auto-unlocking achievement badges, IndexedDB workout history, toast alerts, and sound effects.

## Project Structure

```
real-life-fitness/
├── public/
│   ├── avatars/
│   └── mediapipe/
├── src/
│   ├── components/
│   │   ├── Sidebar.jsx
│   │   ├── Navbar.jsx
│   │   ├── StatCard.jsx
│   │   ├── XPBar.jsx
│   │   ├── AchievementCard.jsx
│   │   └── LevelUpModal.jsx
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Signup.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Workout.jsx
│   │   ├── History.jsx
│   │   ├── Achievements.jsx
│   │   ├── Profile.jsx
│   │   └── Settings.jsx
│   ├── trackers/
│   │   ├── PushupTracker.js
│   │   ├── SquatTracker.js
│   │   ├── StepTracker.js
│   │   ├── RunningTracker.js
│   │   ├── CyclingTracker.js
│   │   └── SkippingTracker.js
│   ├── hooks/
│   │   ├── useCamera.js
│   │   ├── useGPS.js
│   │   └── useMotion.js
│   ├── utils/
│   │   ├── xpSystem.js
│   │   ├── levelSystem.js
│   │   ├── achievementSystem.js
│   │   └── storage.js
│   ├── App.jsx
│   ├── App.css
│   └── main.jsx
├── index.html
├── package.json
└── README.md
```

## Scripts

```bash
npm install
npm run dev
npm run build
```

Includes `vercel.json` and `netlify.toml` for static SPA deployment.

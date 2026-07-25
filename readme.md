<div align="center">

# Urmia

### A driveable town · centered on ParkinoX

Explore Market Row, leave whispers for the next traveler,  
walk into **Athena Software**, and stop for coffee — Selina is waiting.

<br />

[![Three.js](https://img.shields.io/badge/Three.js-WebGPU-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org)
[![Rapier](https://img.shields.io/badge/Physics-Rapier3D-EF4444?style=for-the-badge)](https://rapier.rs)
[![Vite](https://img.shields.io/badge/Build-Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![License](https://img.shields.io/badge/License-MIT_base-111827?style=for-the-badge)](https://github.com/brunosimon/folio-2025)

<br />

<img src="static/ui/map/town-map.svg" alt="Map of Urmia with ParkinoX at the center" width="560" />

<br />

`ParkinoX` · `Athena Software` · `Way Cafe` · `Books` · `Gallery` · `Sandbox`

<br />

[Quick start](#-quick-start) ·
[Controls](#-controls) ·
[Town guide](#-town-guide) ·
[Whispers](#-whispers) ·
[Stack](#-stack) ·
[Configuration](#-configuration)

</div>

---

## Overview

**Urmia** is an interactive 3D playground: a compact procedural town wrapped around a civic parking court. Drive, park, interact with buildings, meet the developers, and leave messages in the world.

| | |
| :--- | :--- |
| **World** | Procedural streets, gardens, and civic blocks around ParkinoX |
| **Studio** | Enterable Athena Software office with developer portraits |
| **Stops** | Cafe, bookstore, contact desk, gallery, sandbox workshop |
| **Social** | Whispers — short notes left as flame markers in town |

---

## Quick start

```bash
npm install --force
npm run dev
```

Then open the Vite URL, press any key to leave the intro, and drive.

```bash
npm run build      # production build → dist/
npm run preview    # preview the production build
```

> **Tip:** First launch may take a moment while assets and physics warm up.

---

## Controls

<div align="center">

| Input | Action |
| :---: | :--- |
| `W` `A` `S` `D` / arrows | Drive |
| `E` / `Enter` | Interact with nearby point |
| `T` | Open whispers |
| `M` | Open town map & teleport |
| `R` | Respawn |
| Menu (top-right) | Home · Options · Controls · Achievements · Whispers |
| `Esc` | Close overlays / open menu |

</div>

---

## Town guide

### ParkinoX

The heart of the map. Entry and exit gates, plate scanning, marked stalls, garden islands, and solar canopies.

### Athena Software

Drive up to the glass doors, interact to open them, then enter the studio.  
Portraits and directory feature:

| Developer | Role |
| :--- | :--- |
| **Mahdi Pourghaffar** | Lead Developer |
| **Soheil Jalali** | Lead Developer |

### Way Cafe

Stop at the takeaway window and order something for the road.

> Pick it quick — **Selina is waiting for you.**

Buy three coffees to unlock:

**Would you Drink poison if it were given by SELINA????**

### Favorite books

A short shelf on Market Row:

1. *I won't Promised you a rose garden*
2. *سمفونی مردگان*
3. *بوف کور*

### Contact us

Telegram: **[@MPHXQ](https://t.me/MPHXQ)**

### Gallery

Interact with the gallery building to reveal a hidden exhibit.

### Sandbox workshop

Enter sandbox mode to unlock all achievements and enable debug tools.  
You can also append `#debug` to the URL (`H` hides the panel).

---

## Whispers

Leave a short message in the world for other visitors to find.

1. Drive somewhere meaningful  
2. Press `T`  
3. Choose a flag, write up to **30 characters**  
4. Submit — a flame marks the spot  

| Mode | Behavior |
| :--- | :--- |
| **Online** | Shared when `VITE_SERVER_URL` is set |
| **Offline** | Saved on this device until a server is available |

---

## Stack

| Layer | Technology |
| :--- | :--- |
| Rendering | Three.js · WebGPU · TSL |
| Physics | Rapier3D |
| Tooling | Vite |
| Motion | GSAP |
| Audio | Howler.js |

Based on [Bruno Simon’s folio-2025](https://github.com/brunosimon/folio-2025) under MIT.

---

## Project layout

```text
Parking/
├── sources/
│   ├── Game/
│   │   └── World/          # Town, parking, studio, interactive stops
│   ├── data/               # Developers, achievements, profile
│   ├── style/              # Settings-matched UI overlays
│   └── index.html
├── static/                 # Runtime assets (map, photos, UI)
├── resources/              # Source images & textures
└── scripts/                # Terrain / helper generators
```

---

## Configuration

Copy `.env.example` → `.env` and adjust as needed:

| Variable | Purpose | Default |
| :--- | :--- | :---: |
| `VITE_SERVER_URL` | WebSocket server for shared whispers / sync | empty |
| `VITE_WHISPERS_COUNT` | Max whisper slots | `30` |
| `VITE_MUSIC` | Enable music | `1` |
| `VITE_COMPRESSED` | Prefer compressed assets | empty |
| `VITE_PLAYER_SPAWN` | Initial spawn name | `landing` |
| `VITE_GAME_PUBLIC` | Expose `window.game` | empty |

---

## Credits

| | |
| :--- | :--- |
| **Project** | Urmia · ParkinoX |
| **Developers** | Mahdi Pourghaffar · Soheil Jalali |
| **Contact** | [@MPHXQ](https://t.me/MPHXQ) |
| **Base** | [folio-2025](https://github.com/brunosimon/folio-2025) by Bruno Simon |
| **Music** | Kounine · [CC0](https://choosealicense.com/licenses/cc0-1.0/) · plus *Feel My Pain* |

---

<div align="center">

**Made in Urmia**

*Drive carefully · Leave a whisper · Leave the town better than you found it- Also don't forget to get you coffee:)*

</div>

# 🕹️ Pac-Man Lab — 2D & 3D Maze Game

[![CI](https://github.com/anritsetskhla10/PAC-MAN/actions/workflows/ci.yml/badge.svg)](https://github.com/anritsetskhla10/PAC-MAN/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React%2019-20232a?logo=react&logoColor=61DAFB)
![Three.js](https://img.shields.io/badge/Three.js-black?logo=three.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-38B2AC?logo=tailwind-css&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white)

**Pac-Man Lab** is a modern reimagining of the arcade classic, built from scratch with **React 19**, **Three.js** and **React Three Fiber**. The same game runs in three views — **Classic 2D**, **3D Spectator** and **3D First-Person** — sharing a single game engine, with a Georgian "feast" food theme, custom 3D characters, full English/Georgian UI and installable PWA support.

**🔗 Live demo:** https://pac-man-lab.vercel.app/

---

## 📸 Screenshots

| | |
|---|---|
| ![Classic 2D](screenshots/1.png) | ![3D Spectator](screenshots/2.png) |
| ![First-person](screenshots/3.png) | ![Settings & themes](screenshots/4.png) |

---

## ✨ Features

- **Three views, one engine** — Classic 2D, 3D Spectator and immersive First-Person (FPS), switchable at runtime.
- **Arcade-accurate ghost AI** — Blinky, Pinky, Inky and Clyde with their original targeting personalities and scatter/chase waves.
- **Custom 3D characters** — a Georgian "feast" theme with bespoke models and food (mchadi, kebab, khinkali…).
- **Installable PWA** — works offline and installs natively on iOS/Android.
- **Localized UI** — English and Georgian via `i18next`.
- **Responsive controls** — keyboard on desktop, on-screen D-pad on mobile, mouse-look in FPS.
- **Themeable** — maze/food/background colours, difficulty, audio mix and camera mode.

---

## 🎮 Controls

| Action | Desktop | Mobile |
|---|---|---|
| Move | `WASD` / Arrow keys | On-screen D-pad |
| Look around (FPS) | Mouse | — |
| Pause / resume | `Esc` | Pause button |

> First-Person (FPS) mode is desktop-only and uses pointer-lock for mouse-look.

---

## 🧠 How the ghost AI works

Each ghost reproduces the personality of the original arcade (`src/utils/ghostLogic.ts`):

- **Blinky (red)** — targets Pac-Man's tile directly. Turns into "Cruise Elroy" (faster) when few dots remain.
- **Pinky (pink)** — aims four tiles *ahead* of Pac-Man, including the original "up" overflow bug.
- **Inky (cyan)** — targets along a vector drawn from Blinky through a point ahead of Pac-Man (also with the up-bug).
- **Clyde (orange)** — chases while far away, but retreats to his home corner once within eight tiles.

A global timer alternates **SCATTER** and **CHASE** waves, nudging every ghost between its home corner and the hunt. Eating a **power pellet** turns the ghosts blue (**SCARED** → **FLASHING**), where they wander semi-randomly; an eaten ghost becomes a pair of eyes that path-finds home via BFS. Difficulty tunes how often a ghost takes the optimal turn versus a random one.

---

## 🏗️ Architecture & performance

The project keeps the game simulation deliberately decoupled from React's render cycle.

- **Game loop off the render path** — `useGameLoop` runs a fixed-step (50 ms) simulation on `requestAnimationFrame`. Player and ghost positions live in **refs**, and a tiny subscription notifies only the renderers, so React does not re-render on every frame.
- **Frequency-split context** — state is divided into `metrics` (score/lives/time), `layout`, `session`, stable `refs` and `actions`. High-frequency updates (score, timer) never re-render the 3D scene.
- **2D actor overlay** — the static maze and food render once; Pac-Man, ghosts and bonuses are a separate overlay, so moving an actor never re-renders the ~285 maze tiles.
- **Instanced 3D food** — all dots/pellets are drawn with a single `InstancedMesh` allocated at a fixed capacity; eating a dot changes only the rendered `count`, never the buffer, so the mesh is never recreated.
- **Lazy 3D** — `Board3D` and Three.js are code-split and loaded on demand, so a 2D-only session avoids the WebGL bundle.

```text
src/
├── components/
│   ├── Game/           # 2D + 3D gameplay (Board, InstancedFood, Ghost3D, Player…)
│   ├── layout/         # App shell (Header, MobileControls)
│   └── UI/             # Overlays, Settings, Modals, Loader
├── context/            # GameProvider / ThemeProvider (frequency-split contexts)
├── hooks/              # useGameLoop, useGameAudio, usePlayerHeading, useIsMobile
├── locales/            # i18n translations (en, ka)
├── pages/              # Routes (GamePage, SettingsPage, Showcases)
├── tests/              # Vitest unit + integration tests
├── types/              # Shared TypeScript types
└── utils/              # Pure game logic (physics, ghostLogic, constants)
```

---

## 🛠️ Tech stack

- **Framework:** React 19, React Router 7, TypeScript 5.9
- **3D:** Three.js, `@react-three/fiber`, `@react-three/drei`
- **Styling:** Tailwind CSS 4
- **Tooling:** Vite 7, `vite-plugin-pwa`, ESLint
- **Testing:** Vitest 4, React Testing Library
- **Other:** `i18next`, `use-sound`

---

## 🚀 Getting started

No environment variables are required.

**Prerequisites:** Node.js 20.19+ (or 22.12+) and npm.

```bash
git clone https://github.com/anritsetskhla10/PAC-MAN.git
cd PAC-MAN
npm install
npm run dev     # http://localhost:5173
```

### Scripts

```bash
npm run dev            # start the dev server
npm run build          # type-check and build for production
npm run preview        # preview the production build
npm run lint           # run ESLint
npm test               # run the Vitest suite (watch)
npm run test:coverage  # run tests once with a coverage report
```

---

## 🧪 Testing

The core game logic — state management, the game loop, ghost AI and collision — is covered by a **Vitest** unit-test suite (`src/tests/`). Run `npm run test:coverage` for a v8 coverage report.

---

## 📄 License

Released under the [MIT License](LICENSE).

# web-app/ (React + Vite + Tailwind)

One codebase for web and Android (Android is packaged from here with Capacitor).

Every file already has a header comment saying **who owns it and what it should do**. Replace the header's `Status: not started` with `in progress` / `done` as you go.

## First-time setup (team lead, once)
The Vite project files (`package.json`, `vite.config.js`, `index.html`) are not in the repo yet. Run this once, then commit:
```bash
cd web-app
npm create vite@latest . -- --template react
npm install
npm install firebase react-router-dom recharts
npm install -D tailwindcss
```
When asked about existing files, keep them (do not overwrite `src/`).

## Everyone else
```bash
cd web-app
npm install
npm run dev
```

## Rules
- Screens never call Firebase or the ML service directly. They go through `src/services/api.js`.

# Kahoot Clone

A real-time multiplayer quiz app. Host creates quizzes with image reveals, players join via link or QR code, and live leaderboards keep everyone engaged.

---

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or later

---

## Install

```bash
npm run install:all
```

---

## Development mode (two terminals)

**Terminal 1 — backend:**
```bash
npm run dev:server
```
Server runs on `http://localhost:3001`

**Terminal 2 — frontend:**
```bash
npm run dev:client
```
Vite runs on `http://localhost:5173` — open this in your browser.

---

## Production / single-port mode

Build the client and serve everything from Express on port 3001:

```bash
npm run build    # builds client/dist
npm start        # serves client + API from localhost:3001
```

---

## Exposing to the internet with Cloudflare Tunnel

Cloudflare Tunnel creates a public HTTPS URL that forwards to your local server — no account, no port-forwarding needed. **The URL changes every session.**

### First-time setup

1. Download the `cloudflared` binary (Linux x64):
   ```bash
   curl -L https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 -o /tmp/cloudflared
   chmod +x /tmp/cloudflared
   ```

2. Start the tunnel with auto `.env` update (server must already be running on port 3001):
   ```bash
   /tmp/cloudflared tunnel --url http://localhost:3001 2>&1 | while IFS= read -r line; do
     echo "$line"
     if [[ "$line" =~ (https://[a-zA-Z0-9-]+\.trycloudflare\.com) ]]; then
       sed -i "s|CLIENT_ORIGIN=.*|CLIENT_ORIGIN=${BASH_REMATCH[1]}|" server/.env
       echo ">>> Updated .env: CLIENT_ORIGIN=${BASH_REMATCH[1]} — restart the server"
     fi
   done
   ```
   When you see the `>>> Updated .env` line, restart the server.

### Each session

Every time you start a new tunnel you get a **new URL**. Run the command above — it detects the URL automatically and updates `server/.env`, then restart the server.

### Full startup sequence

```bash
# 1. Build + start server
npm run build
npm start

# 2. In another terminal, start tunnel (auto-updates server/.env)
/tmp/cloudflared tunnel --url http://localhost:3001 2>&1 | while IFS= read -r line; do
  echo "$line"
  if [[ "$line" =~ (https://[a-zA-Z0-9-]+\.trycloudflare\.com) ]]; then
    sed -i "s|CLIENT_ORIGIN=.*|CLIENT_ORIGIN=${BASH_REMATCH[1]}|" server/.env
    echo ">>> Updated .env: CLIENT_ORIGIN=${BASH_REMATCH[1]} — restart the server"
  fi
done

# 3. Restart server (Ctrl+C the first npm start, then run again)
npm start
```

---

## Environment variables (`server/.env`)

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: `3001`) |
| `CLIENT_ORIGIN` | Public URL used to generate QR codes and join links. Must match the active Cloudflare tunnel URL. |

---

## Useful scripts

| Command | What it does |
|---------|-------------|
| `npm run install:all` | Install dependencies for server + client |
| `npm run dev:server` | Start backend with nodemon |
| `npm run dev:client` | Start Vite dev server |
| `npm run build` | Build client to `client/dist/` |
| `npm start` | Build client then start Express (serves everything on port 3001) |

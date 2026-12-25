# Starling

Starling is a short browser game for a Cloud9 event booth. A fan taps bright signals, skips hollow rings, and tries to beat the local high score. One Booth Run lasts 75 seconds.

This project was made for the Cloud9 x JetBrains: Sky's The Limit Hackathon 2026, Category 3 (Event Mini Game). It uses original names, art, and sound. It does not use Riot Games or Cloud9 logos or game assets.

## What you need

- Node.js 20 or newer
- A current browser (Chrome, Firefox, Safari, or Edge)
- No account, API key, or internet connection after install

Everything used to build and run Starling is free. There are no paid APIs, asset packs, or hosted services.

## Run it

```bash
npm install
npm run dev
```

Open the URL Vite prints, usually `http://localhost:5173`.

For a production build:

```bash
npm run build
npm run preview
```

## Run with Docker

You need Docker Desktop. On Windows, use Docker Desktop with WSL.

Build and start the game:

```bash
docker compose up -d --build
```

Then open:

- Game: http://localhost:8080
- Booth mode: http://localhost:8080/?booth=1
- Leaderboard: http://localhost:8080/display.html
- Staff tools: http://localhost:8080/?staff=1

Stop the game:

```bash
docker compose down
```

## How to play

- Tap or click a bright cyan signal before its ring runs out.
- If a gold **GOLD** signal is on screen, tap that one first.
- A moving cyan **MOVE** signal still counts. Lead the tap.
- Do not tap a hollow **SKIP** ring.
- A fast clean hit scores more. A streak raises the combo.
- The last 15 seconds are Overtime. Points double.

Modes:

- **Booth Run**: 75 seconds. Scores go on the booth board.
- **Daily Signal**: 75 seconds. Everyone gets the same signal pattern for that calendar day.
- **Warmup**: 45 seconds. Practice only. These scores are not saved.

On a phone, tap the signals. On a computer, click them.

## Booth setup

1. Open the game on the play screen: `http://localhost:5173/?booth=1`
2. Open the leaderboard on a second screen, in the same browser: `http://localhost:5173/display.html`
3. Scores stay in that browser. The board updates without Wi-Fi.
4. Booth mode returns to the menu if the score screen sits idle, and shows a tap-to-play screen if the menu sits idle.
5. Staff can clear scores at `http://localhost:5173/?staff=1`

Press Escape to leave a run and return to the menu.

## Screenshots

Screenshots of the running game are in `docs/screenshots/`.

## Tests

```bash
npm test
```

## Project files

- `src/` game code
- `display.html` second-screen leaderboard
- `SUBMISSION.md` draft Devpost text
- `VIDEO_SCRIPT.md` script for Muhammad to read in his own voice
- `LICENSE` MIT license

## Fonts

The title uses Fraunces. The rest of the text uses IBM Plex Sans. Both are free fonts under the SIL Open Font License.

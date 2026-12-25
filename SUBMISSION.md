# Draft Devpost submission

This is draft text only. Nothing here has been submitted.

**Project name:** Starling  
**Category:** Category 3, Event Mini Game  
**Entrant:** Muhammad Muzammil, solo  
**Hackathon:** Cloud9 x JetBrains: Sky's The Limit Hackathon 2026  
**Deadline:** 12 January 2027, 11:00 AM Pacific

Starling stayed in the Event Mini Game category. The VALORANT and League of Legends categories need a coaching tool built on match data. Official GRID data is free for this hackathon, but it may not be copied into a project repo, and a booth game can be shown in full without that data. A finished playable loop is the stronger fit for this entry.

## Short description

Starling is a 75-second browser game for a Cloud9 booth. Fans tap bright signals, skip hollow rings, and chase a local high score. It runs on a computer or a phone, resets cleanly between players, and can show a live leaderboard on a second screen with no Wi-Fi.

## Full description

Starling is built for a line at an event booth. A fan can read the rule in one glance: tap the bright signal, skip the hollow ring, and if a gold signal is up, take that one first.

A Booth Run lasts 75 seconds. Early waves are slow and large. Later waves add decoys, moving signals, and a gold priority target. The last 15 seconds are Overtime, and points double. The score screen shows the rank, accuracy, best combo, hits, and misses. A top score can be saved with three initials.

Replay comes from three things:

- Combo and speed bonuses, so a cleaner run beats a rushed one
- Daily Signal, which uses the same pattern for everyone on that calendar day
- A local top-10 board that other fans can see on a second monitor

Booth mode is meant for repeated use. The menu can fall back to a tap-to-play screen, and the score screen returns to the menu if nobody continues. Scores are stored in the browser on that machine.

The game is original. It does not use VALORANT or League of Legends names, maps, agents, champions, logos, or art.

## JetBrains tools used

**TODO for Muhammad:** fill this in only after you open and work on the project in a JetBrains IDE yourself. Stage 1 requires at least one JetBrains tool. Do not list a tool you did not use.

Suggested honest starting point, to edit after you actually do the work:

- TODO: Which JetBrains tool did you open? For this TypeScript browser game, WebStorm is the natural fit. Rider is recommended by the hackathon for Unity, Unreal, or Godot, which this project does not use.
- TODO: What did you do in that tool? For example: opened the repo, ran the game, read the code, fixed a bug, changed a rule, or used inspections.
- TODO: Did you use JetBrains Air or Junie? If yes, say what you asked it to do and what you kept or rejected. If no, say you did not use it.

Do not write that a JetBrains tool was used during the first AI build. It was not.

## Methodology

The category asks for a game a fan can learn at once, finish in a few minutes, and play again while a booth line moves.

Starling answers that with one input: tap or click. There is no tutorial screen. The play field itself shows the rule: bright signals, hollow rings, and a gold core when priority matters.

The useful gamer skills are target priority, flick aim, and tracking a moving target. Those skills are shown with original signals, not with a copy of a Riot game.

The run is short on purpose. Booth Run and Daily Signal last 75 seconds. Warmup lasts 45 seconds and does not touch the board. After the run, the game shows a clear ending and a score.

For booth use, the game keeps state in one run object. Starting again creates a fresh run. The leaderboard uses browser storage and a same-browser message, so a second screen can show scores with no network.

The project does not use GRID data. Category 3 allows any data, and this game does not need match data to be playable.

## AI-Powered Workflow Story

This section is a truthful draft for the optional bonus. The bonus rules ask for experience with JetBrains IDEs, Junie, or JetBrains Air. This first build did **not** use those tools. Do not submit this section as a JetBrains workflow story until you have used one of those tools and rewritten the parts that describe your own work.

What actually happened:

- Muhammad asked for a new hackathon project for Category 3, with a working browser game, an MIT license, a README, draft submission text, a video script, and screenshots.
- A Cursor cloud agent, running Grok, read the public hackathon pages and built the first version of Starling.
- The agent wrote the game code, tests, README, this draft, and the video script. It ran the tests and played the game in a local browser to capture screenshots.
- The agent did not open WebStorm, Rider, IntelliJ, PyCharm, JetBrains Air, or Junie.
- Muhammad still needs to open the project in a JetBrains IDE, check the game, and add his own notes here.

**TODO for Muhammad:** after you use a JetBrains tool, replace this paragraph with what you did, what the tool helped with, and what you changed yourself.

The bonus also needs a direct URL to the write-up or video. That URL does not exist yet, because nothing has been published.

## Cost

This project was built and run with free tools only: Node.js, npm, Vite, TypeScript, Vitest, and two open-license fonts. It needs no paid API, no paid hosting, and no card.

## What is not done yet

- The repo is local and private. It has not been made public.
- The game has not been published.
- No Devpost submission has been made.
- No demo video has been recorded.
- JetBrains tool use is still a TODO for Muhammad.

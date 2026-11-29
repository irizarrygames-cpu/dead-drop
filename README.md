# Dead Drop

A side-scrolling zombie platformer that runs in the browser. Swing in with your grappling rope, shoot your way through endless random stages, farm coins for the shop and take down a new boss every few stages.

Everything (art, sound and music) is made in code. It's one file with no downloads or dependencies.

## Play

- **Online:** the Render link (see "Deploy on Render" below)
- **On your computer:** run `python -m http.server 8000` in this folder, then open http://localhost:8000/zombie.html

Works with keyboard + mouse, gamepads, and touch screens (phones in landscape).

## Features

- Grapple that pulls you to walls, ledges and ceilings (hold to hang)
- Endless stages: rooftops, hotel, boss garage, then again, harder each time
- Smart zombies that climb walls and find their way to you, plus elites
- Generated bosses with random looks, attacks and traits
- 10 guns, gun upgrades, turrets, player upgrades and a coin shop
- 1-3 player modes (teammates are bots for now)
- 15 dance emotes, a full tutorial, and phone controls

## Files

| File | What it is |
|---|---|
| `zombie.html` | Dead Drop (the game) |
| `garden.html` | Garden Panic, an earlier survivor-like prototype |
| `index.html` | The very first platformer prototype |
| `tools/zombie-test.js` | Automated tests for Dead Drop (`node tools/zombie-test.js`) |
| `render.yaml` | Settings for hosting on Render |
| `privacy.html` | Privacy Policy (linked from the sign-in box) |
| `supabase/setup.sql` | One-time database setup for accounts (run it in Supabase) |

## Deploy on Render

1. Sign in at render.com with GitHub.
2. Click **New +** then **Blueprint**, and pick this repository.
3. Render reads `render.yaml`, builds the site and gives you a link like `https://dead-drop-zombies.onrender.com`.

Every push to `main` updates the site automatically.

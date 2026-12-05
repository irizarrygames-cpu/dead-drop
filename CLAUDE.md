# Game Project Notes

Claude reads this file at the start of every session, so it keeps the project's context
even after compaction or in a new chat. Update it as the game changes.
After any compaction, resume work immediately; never ask questions.

## Current game: Garden Panic (survivor-like with planting)
- Pitch: You're a gardener defending your garden from endless swarms of bugs and weeds.
  Your tools fire on their own. You don't level up from XP: every bug you squash drops its
  own kind of seed, and you **plant those seeds in your garden plots to grow new tools**.
  Then you have to keep the bugs from eating your crops while they grow.
- Genre: top-down survivor-like (auto-attack, swarms) + light garden defense.
- Art style: bright, cartoony and chunky, with thick dark outlines, round squishy enemies
  and juicy hit effects (flash, squash, pop particles, damage numbers). Inspired by the
  feel of mobile survivor games, but all characters, art, names and systems are our own.
- Platform: browser, single file `garden.html` (canvas, plain JS, no dependencies, all art drawn in code)
- Play: `python -m http.server 8000` (in `.claude/launch.json` as "game"), then open /garden.html

## What makes it ours (the twist)
- **No XP bar, no "pick 1 of 3" menu.** Upgrades are physical: seeds -> packets -> plots -> harvest.
- **The enemy decides the upgrade.** Want Bee Buddies? Hunt wasps. Each enemy type drops a seed
  type that grows into one specific tool. You steer your build by choosing what to fight.
- **Defend the crops.** Growing plants are a second thing to protect, so you choose between
  roaming far for seeds and staying home to guard your plots.

## Core loop
1. Move with WASD/arrows (later: touch joystick). Tools fire automatically.
2. Squashed enemies drop typed seeds (colored to match their enemy). Walk over to collect.
3. Every 5 seeds of one type fill 1 **seed packet** of that type (HUD shows packets + progress).
4. Stand on an empty garden plot for ~1 second to plant your fullest packet.
5. The plant grows in ~20 s (sprout -> bud -> full). Aphids are drawn to growing plants and
   chew them (growth goes backwards). If growth hits 0 the plant is eaten and the seed is lost.
6. Walk onto a fully grown plot to **harvest**: new tool, or +1 level if you already have it.
   If you already have 6 tools or that tool is Lv 5, the harvest becomes **compost** (heals 25 HP).
7. Survive 10:00 while waves grow, beat mini-bosses at 3:00 and 6:00 and the Giant Snail at 10:00.
8. Death or win shows the results screen.

## Map
- Bounded field ~3000x3000 with grass tiles, flower patches, rocks (blockers) and a few paths.
- **Home garden** in the center: a fenced square with gaps for gates.
- Plots: start with **2 plots**. Beating each mini-boss unlocks +1 plot (max 4).
- Enemies spawn off-screen around the player. The farther from home, the more seeds you find
  (and the farther you are from guarding your plants).

## Seeds -> Tools
| Enemy drops | Seed look | Grows into |
|-------------|-----------|------------|
| Aphid | small green seed | Rake |
| Beetle | brown nut | Thorn Vines |
| Wasp | yellow striped seed | Bee Buddies |
| Dandelion | white fluff seed | Seed Bombs |
| Slug | blue droplet seed | Hose |
| Ant | red seed | Sprinklers |
| Any enemy (rare, ~1%) / mini-boss (always) | **golden seed** | a Perk (see below) |

## Tools (weapons): max 6, each Lv 1-5
| Tool | Lv 1 | Upgrades (Lv 2-5) |
|------|------|-------------------|
| Rake (starter) | Swipes an arc in front of you | +damage, wider arc, Lv 3 swipes both sides, faster |
| Hose | Water stream at nearest enemy, knocks back | +range, +knockback, Lv 4 splits into 2 streams |
| Seed Bombs | Lobs a bomb at a random nearby spot | +bombs per volley, bigger blast, Lv 5 leaves a damaging patch |
| Bee Buddies | 2 bees orbit you, sting on contact | +1 bee per level, +damage, faster orbit |
| Sprinklers | Plants a sprinkler where you stand, sprays in a circle | longer lasting, +1 sprinkler, +spin speed |
| Thorn Vines | Thorn ring around you, damages + slows | bigger radius, +damage, stronger slow |

## Perks (from golden seeds)
- Planting a golden seed grows in ~10 s, then blooms into **3 flowers** on the ground around
  the plot. Walk into one to take that perk; the others wilt. Each perk stacks up to 5.
- Green Thumb (+damage), Sun Hat (+max HP), Boots (+speed), Fertilizer (plants grow faster),
  Big Pockets (+pickup range), Fast Hands (-cooldown), Scarecrow (plots take less chewing).

## Enemies
| Enemy | Role | Notes |
|-------|------|-------|
| Aphid | Swarm fodder | Tiny, weak, huge numbers. Some go for growing plants instead of you |
| Ant | Marcher | Walks in lines of 6-10 across the map, sturdy |
| Beetle | Tank | Slow, lots of HP, pushes through crowds |
| Wasp | Diver | Hovers, then dashes at you |
| Dandelion | Turret | Rooted weed, shoots puff seeds in a spread |
| Slug | Zone | Leaves a slime trail that slows you |
| Giant Mole (3:00) | Mini-boss | Burrows, pops up under you, throws dirt clods. Drops golden seed + unlocks plot 3 |
| Queen Wasp (6:00) | Mini-boss | Summons wasp escorts, stinger barrages. Drops golden seed + unlocks plot 4 |
| Giant Snail (10:00) | Final boss | Shell spin charge, slime waves, hides in shell (armor) |

## Wave timeline
| Time | What spawns |
|------|-------------|
| 0:00-1:00 | Aphids only, slow trickle |
| 1:00-3:00 | + Ants (lines), + Beetles |
| 3:00 | **Giant Mole** |
| 3:00-6:00 | + Wasps, + Dandelions, bigger aphid swarms |
| 6:00 | **Queen Wasp** |
| 6:00-10:00 | + Slugs, all types mixed, swarm "rushes" every minute |
| 10:00 | **Giant Snail**: beat it to win |

Spawn rate and enemy HP scale smoothly with time. Max ~300 enemies on screen.

## Player
- The Gardener: round body, straw hat, overalls. HP 100, speed medium, 0.5 s invulnerability after a hit.
- Starts with Lv 1 Rake and 0 packets.

## Pickups
- Seeds (typed, see table) and golden seeds.
- Watering can: heals 20 HP and gives all growing plots a +25% growth boost.
- Compost magnet: pulls in every seed on the map.

## HUD and screens
- HUD: HP bar, timer, packet slots (icon + count + fill progress), tool icons with levels,
  small arrow pointing home when you're off-screen from the garden, plot status icons.
- Results screen (win or lose): time survived, bugs squashed, harvests, plants lost, tools + levels.
- Later: title screen, pause menu.

## Build milestones
1. **Core**: map + camera, player movement, aphids chasing, Rake auto-attack, HP + death, timer,
   aphid seeds -> packets -> 2 plots -> plant/grow/chew/harvest -> Rake levels up. (first playable)
2. **Tools & seeds**: Ant, Beetle, Wasp, Slug, Dandelion enemies with their seeds; Hose, Seed Bombs,
   Bee Buddies, Sprinklers, Thorn Vines; compost; golden seeds + flower perks.
3. **Juice**: outlines, squash/stretch, hit flash, particles, damage numbers, screen shake, plant grow animations.
4. **Content**: wave timeline, Giant Mole, Queen Wasp, plot unlocks, Giant Snail, win/results screen.
5. **Polish**: sound effects (WebAudio, generated in code), title screen, pause, mobile touch joystick, balancing.
6. **Later ideas**: cross-pollination (two grown plants next to each other evolve a tool, e.g.
   Hose + Sprinklers = Rain Cloud), unlockable gardeners, coins + permanent upgrades between runs, more maps/seasons.

## Tech notes
- Canvas 960x540, scaled to the window. Game loop with delta time (cap dt).
- Many enemies: plain arrays, simple circle collision, a spatial grid if it gets slow.
- Everything drawn with canvas shapes (no image files).
- Keep tuning numbers (growth time, seeds per packet, spawn rates) in one `CONFIG` object at the top.

## Zombie platformer: Dead Drop (`zombie.html`, demo)
- Side-scrolling zombie platformer, one file (canvas + plain JS, art + WebAudio sound in code). Open /zombie.html.
- Grapple ("dropper"): fires at any solid tile within 520 px and PULLS you there (`pullStep`/`arrive`).
  Hitting a ledge top pops you up onto it; HOLD the button to hang (can shoot while hanging); JUMP mid-pull = sling.
  Hooking a zombie yanks + stuns it. Co-op: hook a teammate to zip to them (S + grapple auto-targets), or drag a downed one.
- Moves: run, sprint, jump (coyote + buffer), wall slide/jump, slide (kicks zombies, fits 1-tile gaps), crouch, drop-through planks.
- Modes (title menu): 1P SOLO (special V = ADRENALINE slow-mo), 2P PARTNERS (plates need 2 players, stand on heads,
  revive, team meter -> RALLY), 3P SQUAD (roles: GUNNER +40% dmg + SMG/BULLET STORM, MEDIC team heals/HEAL PULSE,
  ENGINEER 1.4x rope + fast search/TURRET; plates need 3). Co-op 0 HP = downed 25 s, hold USE to revive; bleed out = out until next level.
- For now 2P/3P = YOU + BOTS (`CONFIG.botTeammates: true`, user's choice; online friends later). You use the solo
  controls; P2/P3 run `botInput(p, dt)`, which builds the same input object a human would: follow you, jump gaps, grapple up
  to you, stand on free plates, revive, shoot the nearest visible enemy, dodge boss shockwaves, heal, use specials.
  `botLeash` teleports a stuck bot back to you. Camera follows you; only you must reach the exit; you bleeding out = game over.
- Controls: KM_SOLO (mouse + keys); KM_MULTI (local keyboard players) only used if botTeammates is false; gamepad 0 = you.
- Touch (phones/tablets): first touch turns on `touchUI`: joystick on the left half (push far = sprint, down = slide),
  buttons JUMP / FIRE / GRAB (grapple, hold = hang) / USE / + / GUN / V (special), pause button top right, taps work the menus,
  "turn your phone sideways" overlay in portrait. Co-op panels move to the top on touch screens.
- Levels are generated fresh every load (`genRooftops`, `genBuilding`, `genArena`, seeded `makeRng`); death = retry on a new layout
  with the guns you had at level start. L1 rooftops (jump gaps, grapple gaps with beams, walls to grapple up, plate gate),
  L2 hotel (3-4 floors, random rooms + decor, plate gate, plank stairs, shafts, slide vents, key cabinet -> horde, exit door),
  L3 garage boss: GRUMBLE / MAMA ROT / BULLDOZER (slam shockwaves, barrel throws, charge -> stun = 2x dmg, phase 2 summons).
- Zombies: walker, runner, spitter (acid arcs), brute. Smart pathing: `buildNav` graph + `updateFlow` BFS flow field;
  light zombies climb walls and jump 3 tiles, brutes can't climb. 5% loot (brute 35%).
- Look: dark levels use a light overlay (`drawLights`: lamps, flashlight cones, muzzle flashes); map + decor pre-rendered (`renderMap`).
- Test: `node tools/zombie-test.js` (540 generated layouts checked beatable with a reachability search, grapple, zombie climbing,
  plates per mode, revive/bleed, specials, both boss fights, level flow, retry = new layout, 45k-tick fuzz).
- ENDLESS: `G.stage` 1, 2, 3... cycles rooftops -> hotel -> boss forever (`nextLevel`). Per stage: zombie HP x(1+0.18*(stage-1)) (`zScale`),
  enemy damage +7%/stage (in `hurtPlayer`), speed up to +35%, more duplicates, elites (`makeElite`: 2x HP, bigger, red glow, 3x coins).
  Boss HP +45% per loop, shorter wind-ups. Best stage saved in localStorage `dd_best`.
- Coins (`G.coins`, kept through deaths): zombie kills, cabinets, level clear bonus, boss bonus. Coin magnet pulls them in.
- SHOP (B, pause menu, or the clear screen; `shopItems`/`buyItem`): buy guns, upgrade the current gun (Lv 0-5: +25% dmg,
  +20% mag, faster reload via `magOf`/`reloadOf`/`gunDmgMul`), turrets (place with Z / TUR, 35 s), bandages, ammo, and upgrades
  in `p.up`: hp (+20 max), armor (-10% dmg), speed, rope, magnet. Buying updates `p.snap` so retries keep it.
- 10 guns in `GUNS` (pistol, shotgun, smg, revolver, rifle, sniper, flamer, launcher, raygun, minigun). Bullet props: pierce,
  boom (player grenades never hurt players: `explode(..., owner)`), grav, flame (sets zombies on fire), ray.
- Bosses are generated (`genBoss`): 18x18 names, hat, size, colors, attack weights (slam, throw, charge, summon, leap, acid)
  and traits (armored 0.6x dmg, fast, tank 1.4x HP, swarm). Hundreds of combos.
- 15 dance emotes (`EMOTES`, `emotePose`, `drawDancer`): N menu (1-9/0 or click), DANCE touch button; bots join in; moving stops it.
- Extra art: ~28 new decor pieces (solar, laundry, neon, pigeons, chandelier, piano, aquarium, fireplace, vending, arcade, rug,
  bunkbed, cones, tires, scooter...), 8 zombie hats + eyepatch/tie/bandage (`drawZAcc`), 8 boss hats, rainy rooftops with lightning.
- HUD (compact, user asked for less space): `youCard` top-left (face, HP, bandages, key, special meter), `mateBadge`
  per bot under it, `weaponPill` bottom-right (hidden on touch, ammo shows by FIRE). No bottom panels.
- Game over (solo death, whole team down, or you bleed out) -> `retryLevel` starts the run over at stage 1 (best is kept).
- Tutorial (`genTutorial`, `TUT` 13 steps, `tutorialTick`, banner + green arrow): title button HOW TO PLAY (T).
  Steps: walk, jump, sprint-jump, slide, grapple ledge, hang, shoot, search, bandage, shop, turret, dance, finish flag.
  HP never drops below 40 there. Finishing saves `dd_tut`. A scripted bot in the test finishes it.
- UI kit (user asked for a professional look everywhere): `UI` colors/font, `ui()` clean text, `panel()` glass panels,
  `button()` (hover + key hint chip), `keyChip()`, `pill()`, `heading()`. Used by title, controls (key chips), pause, shop,
  dance menu, stage clear, game over (MENU / START OVER buttons), tutorial banner, HUD. `txt()` (chunky outline) stays for the logo + world text.
- Online version: https://claude.ai/artifact/HrJj4WyVUYE7LB3Dq1vBBo (private; republish zombie.html to update it).
- GitHub: https://github.com/irizarrygames-cpu/dead-drop (public, branch main; gh CLI at C:\Program Files\GitHub CLI\gh.exe, logged in).
  Render: `render.yaml` Blueprint, static site named dead-drop-zombies (dead-drop.onrender.com is someone else's site!),
  build copies zombie.html to site/index.html. Deploy link: https://render.com/deploy?repo=https://github.com/irizarrygames-cpu/dead-drop
  Pushing to main redeploys. Commits use the noreply email 293257977+irizarrygames-cpu@users.noreply.github.com.
- Hotbar (Roblox-style, user asked): `hotbarSlots` (each gun, then bandage, then turret), `p.hold` ('gun'/'bandage'/'turret'),
  keys 1-9/0/-/= (`SLOT_KEYS`), click or tap a slot (`hotbarHit` -> `pendingSlot` -> input `swapTo`), T/wheel cycles.
  Click/FIRE uses the held item (`useBandage`, `tryPlaceTurret`); Q and Z still work. Ammo pill sits above the hotbar.
  `hotbarRects` keeps it clear of the controls box (desktop) and FIRE button (touch). Touch has no +/GUN/TUR buttons now.
- Accounts (user asked, 2026-11-29): Supabase via plain fetch (`Account` object, `SUPA` = {url, key}, empty = OFF, button hidden).
  Name + password only: name becomes <name>@players.dead-drop-zombies.onrender.com (no mail sent; Supabase "Confirm email" must be OFF).
  Saves only username, best_stage, total_kills, runs (runs still reset every play - user wants that). Sign-in box = HTML overlay
  (`openAccount`, `renderAccountBox`). Create account needs the Privacy Policy checkbox (privacy.html). DELETE ACCOUNT calls
  rpc delete_my_account. DB setup: supabase/setup.sql (RLS: own row only). Tests use a fake Supabase in tools/zombie-test.js.
- Supabase is LIVE: project dead-drop (ref pjahfkdvahdfjleyfors, org "Dead Drop Games", free, West US), setup.sql run,
  Confirm email OFF, publishable key "dead_drop_game" in SUPA. Live-tested: signup, save, restore, RLS, delete.
- Friends (multiplayer step 1, live): supabase/friends.sql (run on the live project): friendships table, no direct access,
  only via rpc send_friend_request / respond_friend_request / remove_friend / list_friends. Game: `Account.loadFriends/addFriend/
  answerFriend/removeFriend/requests`, FRIENDS title button (signed in, red badge = requests), `openFriends` overlay.
  Step 2 (live): online rooms. `RTClient` = tiny Phoenix client for Supabase Realtime (join payload MUST carry join_ref),
  `Net` = room logic: 5-char code (`ROOM_CHARS`), topic dd-room-CODE, presence {name, at}, host = earliest `at`, max 3.
  Messages: level {stage, idx, seed} (host only; `loadLevel(idx, retry, seed)` gives the same layout), pos (10/s), hello.
  Remote players live in `G.remotes` (drawn by `drawRemote`); screen "lobby"; PLAY ONLINE title button; online game over = REJOIN.
  Step 3 (live): host-authoritative co-op. Host runs zombies/boss/eshots; `Net.buildSnap` sends snap 10/s (zombies near
  friends: [nid,type,x,y,dir,hp,max,flags,vx,w,h], boss, eshots, plate bits, kill events [nid,x,y,type,elite,killer,w,h]).
  Friends: `Net.isClient()` -> no local zombies, `applySnap` makes proxies, `clientWorld` glides them; `hurtZombie`/`hurtBoss`
  only show FX + `Net.queueHit` -> "hits" (host `applyHits`, sanity-capped). Host targets friends via `zTargets`/`nearestTarget`,
  hurts them via `hitTarget` -> "dmg" (friend applies armor). Shared: gates (host decides, "gate"), doors ("door"), key horde
  ("horde" -> host spawns). Zombie looks come from `zLook(nid)` so everyone sees the same hats. Coins/loot are personal.
  Online death (done 2026-12-01): you go DOWN (no REJOIN); hits while down shorten bleed; friends hold E/HELP near you
  (`nearDownedFriend`, progress sent in pos rv/rvp, done = "revived"); bleed out = out until the next level. Host decides
  team game over (`Net.checkTeam`/`teamDown` -> "teamover"); host PLAY AGAIN = `Net.restartRun` (level msg fresh:1).
  First player to the exit clears the level for everyone ("cleared" -> `Net.teamClear`); next level respawns everyone.
- Invites (item 7, done): `Inbox` = each signed-in player listens on Realtime topic dd-inbox-<name lowercase>; Friends
  list INVITE button -> `Inbox.invite` (makes a room if needed, broadcasts invite {from, code}); pop-up only for accepted friends;
  JOIN -> `Inbox.accept` -> Net.open + `enterLobby`. Inbox.makeRT is swappable for tests.
- Middle level rotates by loop (`BUILDINGS`, `BUILDING_ORDER`, `buildingKind`): hotel, office, school, restaurant
  (all built by `genBuilding(R, kind)` with their own names, room styles 10-14 and decor).
- Next ideas: online co-op (input objects are already separate), more zombie types, unlocks between runs.
- ROADMAP (user approved 2026-11-29; everything except gun mods):
  1 online multiplayer (rooms + invite codes), 2 accounts + cloud saving, 3 leaderboard, 4 hundreds of maps
  (hospital, mall, subway, farm, prison, sewer, stadium...), 5 many new monsters (crawler, exploder, shield, jumper, flyer),
  6 theme-specific zombies, 7 more bosses per theme, 8 events (Halloween/holiday maps), 9 characters + skins bought with coins,
  10 daily challenges, 12 sound settings (music / effects volume), 13 installable phone app (PWA).
  NOT doing: gun mods. Suggested order: saving -> multiplayer -> content.
- NEW LIST (user, 2026-11-30), main focus first. User said (2026-12-01): DO ALL LISTS IN ORDER, test + deploy each. DONE: 1-12 (8: no plate gates generated; 9: aimCone 1.3 + multi-point targets; 10: minigun dmg 12, mag 160, pierce 1;
  11: Mini Strikers UI kit - Lilita One in fonts/ (render.yaml copies it), INK #161a33 outlines, white panels, chunky buttons,
  `surfaceFor` maps old fills, `uiSurf` makes small text dark on white panels; 12: `drawCuteHead` chibi heads, googly zombie eyes).
  13 (done): 110 guns = 10 families x 10 versions (`GUN_VARIANTS`: frost slow, toxic poison, thunder `chainZap`, neon bounce,
  shadow/royal pierce), `GUN_TIERS` rarity, `GUN_LIST`, max 8 guns (`giveGun` swaps the held one, never the pistol), shop tabs
  GEAR/GUNS + 15-per-page (`shopPageItems`), `randomGun` by stage tier.
  FULL SCREEN (user ask, done): W/H follow the window (`fit`; PC H = clamp(innerHeight, 540, 760), touch H = 540, W >= 960),
  menus drawn in centered 960x540 menu space (`inMenuSpace`, clicks via `toVirt`), `relayout` anchors touch buttons,
  `tryFullscreen` on start. Layout consts are computed at 960x540 while loading (layoutReady). Test: tools/zombie-test-bigwindow.js.
  14+18 (done): 7 more building themes (hospital, mall, prison, subway, sewer, farm, stadium = 11 in BUILDING_ORDER), THEME_LOOK
  zombie outfits, events: currentEvent()/EVENT (October = halloween, Dec-Jan 6 = winter, ?event=halloween|winter|none): snow, santa/pumpkin hats.
  15+16 (done): ZTYPES crawler (low), exploder (fuse -> boomDamage, death blast FX for friends), shield (shieldBlock: front bullets x0.12
  unless boom/flame/ray/pierce), jumper (big leaps), flyer (stepFlyer: no nav, rises over walls, dives). THEME_MONS per theme via themeMon(R, kind).
  ZT_LIST / ES_LIST: only ever append (online sends indexes). zContact = shared bite/kick code.
  17 (done): THEME_BOSS (title + signature attacks per theme), new boss attacks mines / rain / quake (JUMP!) / spin; eshots 'mine', 'bone'.
  22+23 (done): SFX.vol {music, fx} + SFX.fx gain, SETTINGS panel (openSettings, also in pause menu, key O). PWA: app/ folder (manifest.json,
  sw.js network-first, icons made by PIL) copied to the site root by render.yaml; INSTALL APP title button (beforeinstallprompt / iOS steps).
  19-21 (done): Bank (coin bank: every picked-up coin, kept forever; dd_bank + profile wallet/skins/skin), SKINS (14, screen 'skins'),
  Daily (3 per day from the date, dd_daily, pays bank coins, screen 'daily'), leaderboard (rpc leaderboard, screen 'ranks').
  supabase/extras.sql adds wallet/skins/skin + leaderboard(): the USER must run it in the SQL editor (auto mode blocked me) - game works without it.
  LIST 3 (done 2026-12-01): level creator. Data = {v,w,theme,tiles (w*18 chars . # = - D),ents [[k,x,y,opt]]}; cleanLevelData() checks
  everything from the internet. Screens: 'mylevels' (Drafts in dd_drafts + cloud via syncMyLevels), 'create' (editor: ED_TOOLS, ED_BAR,
  drag paints tiles, tap places things, tap a tool twice = next type, digit keys pick tools), TEST = playCustom(data,'test') -> win
  'lvdone' marks draft.beaten = levelHash (must match to PUBLISH), 'levels' (online: FEATURED/NEWEST/POPULAR + search), lvdone LIKE/REPORT.
  buildCustom() makes the playable level (LV.custom, exitX/exitY flag, doors from D columns). No bank coins/daily/account stats in custom.
  Server: supabase/levels.sql (table levels + rpc save/delete/publish/my/list/get/play/like/report; 3 reports hide a level; feature in dashboard).
  !! PENDING (user must click Run): supabase/extras.sql + supabase/levels.sql in the Supabase SQL editor. Until then leaderboard and
  online levels show "not set up yet"; bank + drafts still save on the device. Visual check: open the live site in the
  built-in browser, stop the loop (window.requestAnimationFrame = () => 0) and call drawPlayer/drawZombie on a blank canvas.
  1 online death = DOWNED, not game over; no REJOIN button online; game keeps running for everyone; zombies keep attacking
  2 teammate revives you (hold HELP/REVIVE, big touch button) 3 whole team down = game over for all, back to stage 1
  4 downed players respawn when a teammate clears the level 5 online death never reloads the level (doors/cabinets stay)
  6 solo death = game over -> Play Again / Menu (keep) 7 REMOVE pressure-plate gates everywhere
  8 touch auto-aim must aim up/down (boss + zombies on platforms), not straight only
  9 INVITE friends from the Friends list (realtime pop-up "X invited you" -> JOIN) instead of sharing codes
  10 UI restyle like the user's game "Mini Strikers" (GitHub irizarrygames-cpu/mini-strikers; bright, shiny, polished)
  11 cuter, friendlier art (Survivor.io-style thick outlines, bouncy) - user says current look is stiff / "AI-looking".
  12 ~100 more guns 13 buff the Buzzsaw Minigun (user: "not that good").
  User said (2026-11-30): NOT working on anything right now - wait for them to pick.
- LIST 3 (user, 2026-11-30): LEVEL CREATOR, like Geometry Dash's creator + online levels:
  a CREATE section with a level builder (place blocks, platforms, beams, zombies, cabinets, key/door, items, start + exit)
  b test-play your level, save drafts to your account c upload/publish levels online
  d browse + play other players' levels (search, newest/popular) e likes/ratings + play counts
  f (suggested) beat-your-own-level check before publishing, report button, simple moderation, featured levels.
- User's goal (2026-11-29): the live site is just the DEMO. Plan to grow it a lot: hundreds of maps, many more monsters,
  and real online multiplayer with other people (replace bots). Multiplayer will need a server (e.g. a Render web
  service with WebSockets) feeding each player's input object into `stepPlayer`.

## Old game
- `index.html` = first prototype, a 2D platformer (1 level, 9 coins, pits, goal flag). Kept as-is.

## Decisions log
- 2026-11-26: Project started. Notes live in this file. Folder: Desktop/MyGame.
- 2026-11-26: Chose browser game; first prototype was a platformer (index.html).
- 2026-11-26: Switched to a survivor-like with a cartoony mobile-survivor art style.
  Picked "Garden Panic" from 4 original pitches. New game goes in garden.html.
- 2026-11-26: Replaced XP/3-card level-ups with plant-your-upgrades: each enemy drops its own
  seed type, seeds fill packets, plant them in plots, defend them from aphids, harvest tools.
  Golden seeds bloom into perk flowers. Added Ant enemy (-> Sprinklers). Full plan written.
- 2026-11-27: Added Slug (spawns from 2:30, slime trail slows player) -> Hose (water stream at nearest
  enemy, pierces + knockback, Lv 4 = 2 streams).
- 2026-11-27: Added Ant (from 1:10, columns of 6-10 march straight across every 11 s, break off to chase
  when close) -> Sprinklers (planted where you stand every 4 s, 3 spinning spray arms; max 1/2/2/3/3).
- 2026-11-27: Added Dandelion (from 1:50, rooted turret, max 12 alive, puffs up then shoots 5 fluff
  puffs in a spread within 430 px; despawns if >1500 px away) -> Seed Bombs (every 2.2 s lobs bombs at
  nearby bugs, 1/2/2/3/3 per volley, Lv 5 leaves a damaging slowing patch). All 6 enemies + 6 tools done.
- 2026-11-27: Added golden seeds (1.2% drop from any bug, 1 seed = 1 packet, planted first, grows in 10 s)
  -> bloom into 3 random non-maxed perk flowers (PERKS const) that become pickable after 0.6 s; plot state
  'bloom' until one is picked. HUD shows a PERKS panel top right. If all perks are maxed, it becomes compost.
- 2026-11-27: Full 10:00 run + bosses (CONFIG.bosses, bossAI(), drawBoss()). Timeline: beetle 1:00,
  ant 1:15, Giant Mole 3:00, wasp 3:10, dandelion 3:30, Queen Wasp 6:00, slug 6:10, aphid rushes at
  2:30/4:30 and every minute after 6:30, Giant Snail 10:00 (beat it to win; no time win anymore).
  Mole: chase + throw clods, burrow (untouchable), pop up under you + clod ring. Queen: circles you,
  summons 4 wasps, stinger fans. Snail: crawl + slime, charge, hide in shell (takes 20% dmg) + slime waves.
  Mini-bosses drop a golden seed + 8 seeds and unlock plot 3 (Mole) / plot 4 (Queen). Boss HP bar under timer.
- 2026-11-27: Sound effects: SFX engine (WebAudio, generated tones + filtered noise, no files) right after
  `store`. SFX.play(name, minGap) with per-sound throttling; M toggles mute (saved as gp_mute). 23 sounds
  hooked into hits, squashes, pickups, packets, planting, harvest, perks, player hurt/death, bombs, puffs,
  boss warn/spawn/defeat, win. Audio starts on first key/click (browser autoplay rule).
- 2026-11-27: Balancing pass using `tools/balance-bot.js` (Node bot that plays full runs; `node tools/balance-bot.js <seed>`).
  Changes: player iframes 0.7, aphid dmg 4, rake cd 0.75 / arc 2.4 / range 82, growTime 16 + 3 s per tool level,
  chewRate 0.05, pest waves every 8-12 s, spawn curve 0.75 + 0.6*min + 0.07*min^2, enemyHpPerMin 0.3,
  water 2%, golden seeds 0.35%, boss HP 1300/2400/5500, Mole pop 16 dmg, clods 8.
  Planting now skips packets whose tool is maxed (picks the fullest useful packet; compost only as fallback).
  Result: bot wins ~8/10, bosses take ~25-90 s, 11-20 perks per run. Giant Mole (3:00) is the main wall.
- 2026-11-27: Touch joystick (JOY, joyVec, drawJoystick right after the canvas setup): press anywhere on the
  game canvas and drag; analog speed; base follows the finger past the rim; works with mouse too. After the
  first touch a pause button appears right of the timer. Canvas has touch-action: none.
- 2026-11-27: Background music inside SFX (SONG.calm C-Am-F-G at 112 bpm, SONG.boss minor at 140 bpm with
  busier drums during any boss). Scheduler runs every 60 ms, only while mode === 'play'; M mutes it too.
  setMode() calls SFX.music(). tools/balance-bot.js stubs setInterval so Node can exit.
  Next ideas: cross-pollination, title screen polish, unlockable gardeners, coins + permanent upgrades.
- 2026-11-27: Started a new game, Dead Drop (zombie.html): zombie platformer with a grappling "dropper" rope.
  User found garden.html too busy; wants something skill-driven that could go online later.
- 2026-11-27: Dead Drop v2: grapple now pulls you (user's request), 1/2/3-player modes with their own twists, 3 levels
  generated new every time (also on every death), boss fight, smart wall-climbing zombies, lighting + furnished rooms.
- 2026-11-27: 2P/3P are you + bot teammates for now (user: "for now it should be bots"). Added phone touch controls.
- 2026-11-27: Endless harder stages, coins + shop (guns, gun upgrades, turrets, player upgrades), 7 new guns, generated bosses,
  elite zombies, 15 dance emotes, lots of new decor/hats/weather.
- 2026-11-27: Smaller HUD, game over = restart from stage 1, tutorial level. Ledge pop now finishes the climb on its own.
- 15 ZOMBIE TYPES (user ask, 2026-12-01): walker, runner, spitter, brute, crawler, exploder, shield, jumper, flyer + late-game tank (stage 6), charger (8),
  screamer (9), summoner (10), berserker (12), juggernaut (14) (`UNLOCK`, `upgradeType`, `spawnZ` swaps ordinary zombies in generated levels/waves/horde; never in
  creator or tutorial levels; creator can place any). `heavy` flag (brute/tank/juggernaut) = slam, low knockback. Charger: windT -> chargeT (560 px/s, wall = self-stun);
  screamer `scream()` rages zombies (z.rage) + hurts close players; summoner `summonMinions` (max 8, z.minion); berserker faster/harder under 50% HP. Art in `zExtras`.
  ZT_LIST only ever appended (online sends the index).
- CAREER + GIFT + EASIER (user ask, 2026-12-02): title button PLAY CAREER (key C, under PLAY ONLINE; `Career` saves dd_career at every stage start/shop buy; `startCareer(resume)`,
  `careerRetry` = same stage again with a fresh layout, guns/coins as at stage start; single player only; does not touch best stage / leaderboard / daily 'stage').
  Difficulty per stage halved (`DIFFSTEP` hp .09, dmg .035, spd .0125; elites/dupes/upgrade chance halved). Elite bosses: `bossTier` (stage 15 = 1, 20 = 2 ... max 6):
  more HP, METEOR attack (`meteorWind`), stronger helpers (`summonAdds` uses spawnZ). DAILY GIFT: `Streak` (dd_streak, 7-day streak 40/60/90/130/180/250/600 into the Bank),
  popup 'reward' screen on first title frame, DAILY button shows GIFT! when claimable. 3 new map types: gen 13 THE HIVE (nests lock the exit), 14 MINE SHAFT (descend),
  15 CATACOMBS (cyan portals forward on a top ledge, red decoys send you back) = 491 maps, 15 types, all usable in the creator via existing pieces.
- GEAR (user ask, 2026-12-02): SHIELDS (`p.shield` up to 50, `p.shields` carried up to 9, +10 each; item type 'shield' drops from zombies/cabinets/floor, hotbar slot, key X,
  `useShield`, absorbed first in `hurtPlayer`), 25 THROWABLES (`THROWS`, `throwItem`, `stepThrows`/`stepZones`/`throwBoom`; key G or hold the throw hotbar slot + click, press
  the slot again to switch type; bought in shop tab THROW, stacks up to 12; never hurt players) and 30 ABILITIES (`ABILS`, equip 2: keys C and Y, touch A1/A2, shop tab SKILLS,
  owned skills click = equip/unequip; cooldowns in `p.abil.cd`). Status effects use `zStatus` (friends send stun/slow to the host in `hitsQ` elements 8/9). All kept by
  `snapOf` (retries) and Career save. KM_SOLO lost G (rope) and C (special) for this. Tests: block "SHIELDS, 25 THROWABLES, 30 ABILITIES" in tools/zombie-test.js.
- 122 BOSSES (user ask, 2026-12-02): `BOSS_SPECIES` (20 body types: brute = old look, spider, blob, tank, worm, mech, golem, crab, king, tree, turtle = walk; skull, ghost, bat, demon,
  eye, dragon = hover (fly); plant, hydra, kraken = static) x `BOSS_VARIANTS` (name, title, 2 colours, feature crown/horns/spikes/glow/armor/scar/frost/flame/cape, favourite attack)
  -> `BOSS_DEFS`; `genBoss(R, stage, kind)` picks one from the level seed (so online friends get the same one); `bossCan(move, atk)` decides which attacks a body can do
  (hover: no slam/charge/leap; static: no charge/leap; only hover dives). New attacks: `dive` (flying swoop) and `volley` (fast fan of shots). Drawing: `BOSS_DRAW[species]`
  returns a head anchor for `bossFeat`; `bossOverlay` = stun/charge/dive/volley telegraphs. Brute species still uses the old `drawBoss` body + hats. Boss HP x `hpm`, speed x `spd`.
  Tests: block "122 DIFFERENT BOSSES" (draws every boss in every state, 25 s fight vs each, attack rules). Boss tests that force an attack use a brute (`tryAtk`).
- 100 MORE MAPS (user ask, 2026-12-02): 10 new map types gen 16-25 (BRIDGES, TEMPLE, FLOODED CITY (rising acid), WARP ZONE (portals), WAREHOUSE (barrels), TESLA YARD (electric + belts),
  SWAMP, BUNKER (levers + gates), TRAIN TOP, WAR ZONE (waves)), 5 names x 2 flavors (normal/long) = 10 maps each = 591 maps, 25 types (+ boss arenas). All built from proven obstacle sizes
  (2-high walls, 3-wide pits, 2-row steps) so the reach() test passes. `putP` places a zombie on a plank (putZ only works on solid floor). Tests: block "10 MORE MAP TYPES".
- CAREER ENDING + MUSIC (user ask, 2026-12-05): `CAREER_END` = 250: in career, stage 250 gets `FINAL_BOSS` (OMEGA, THE DEAD KING: brute body scale 2.0, hpm 2, tank+swarm, all attacks, goes berserk at 25% = `b.p3` + 8 helpers).
  Killing it -> `careerWin()` -> screen 'careerwin' (CAREER COMPLETE; +5000 bank coins the first time, +1000 after; `dd_career_won` star on the title; save moves to stage 251); KEEP GOING = endless
  (`careerKeepGoing` -> nextLevel). `G.careerWon` stops it repeating. Music: `makeSong` builds a song per map type from `SONG_SPECS` (bpm, key, scale, bass/lead sounds, drums, seeded melody + 4-bar chord
  progression); `songFor()` picks it from `currentPlace()` (boss arenas keep 'garage'). 34 songs.
- TEE ART (user ask, 2026-12-05, user loves it: keep it): Teeworlds-like round characters (`teeBall`, `teeFoot`; `drawCuteHead` = tee body, used for portraits too), tee zombies, blue sky + clouds + hills (`makeHills`), grass on dirt (`grassCap`). Bosses unchanged. Old look = git tag `before-tee-art`.
- WORLDS + 2.5D (user ask, 2026-12-05): `WORLDS` (one look per map type: sky, 2 scenery strips via `makeScene`, block/cap/plank materials, wall art, floating bits, foreground), `VARIANTS` day/sunset/night/mist from mapId, `drawDepth` = top + side faces + shadows. New shapes: `mound` (warehouse/ice/stampede), subway trenches, factory/tesla upper decks, per-building floor/width `SHAPE`. Feet walk forwards.
- GRAPPLE LIMIT + LOCKED EXIT (user ask, 2026-12-05): 2 grapple charges (`hookCharges`), 0.7 s on the ground refills (`hookRefill`), a kill gives 1 back, dragging a downed mate is free. Exit locked until half the level's starting zombies are killed (quarter on acid/chase maps; none on boss/wave/nest/tutorial/custom); `G.got/need/left`, `killGoalStep` lowers the goal if zombies are lost otherwise.
- ZOMBIE STUCK FIX (2026-12-05): `mantle()` keeps a climb going until the body clears the lip, nav jumps keep their sideways speed (`z.hop`), heavy zombies hop 2 tiles, `bodyNode` uses the supporting tile at edges.
- 2026-12-05: user moved the career ending to stage 100 (`CAREER_END = 100`).

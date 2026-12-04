# Deadshot

A 2D jetpack arena shooter that runs in the browser, on desktop and on phones. No installs, no downloads, no image or sound files: everything is drawn and synthesised in code.

## Play

- **Easiest:** double-click `index.html` (or the single-file build `dist/deadshot.html`).
- **Dev server:** `node serve.mjs` then open http://localhost:5180
- **With friends:** see *Online play* below.

## Install on a phone

When the game is served by `server.mjs` over https (for example on Render), it is an installable app:
- **Android (Chrome, Edge, Samsung Internet):** tap **Install app** in the lobby's top bar, or use the browser menu → *Install app*.
- **iPhone / iPad (Safari):** tap **Install app** for the steps, or tap **Share** → **Add to Home Screen**.

Installed, it opens full screen in landscape from its own icon. The game is cached on the phone, so it opens quickly and solo play works offline or while a sleeping free server wakes up (online play and accounts still need the server). In the browser, starting a match on a phone switches to full screen and landscape where the browser allows it; holding the phone upright shows a "turn your phone sideways" prompt.

## Online play

Up to 10 fighters. One player hosts and gets a 4-letter code; the others press **Online**, type the code and join. The host's mode, map and bot skill from the main menu are used. In the lobby the host picks how many bots join, from 0 (players only) to 8; there are never more than 10 fighters. If a player leaves mid-match, a bot takes over their fighter, or with 0 bots their fighter simply leaves. Players who join during a match wait in the lobby for the next one.

There are two ways to connect, picked on the Online screen:

| Connection | How | Good for |
|---|---|---|
| **Game server** | Run `node server.mjs` (needs Node 18+, no installs). Everyone opens the address it prints, e.g. `http://192.168.1.20:8080`. | Same Wi-Fi / home network. Or put `server.mjs` with the game files on any Node host (Render, Railway, Fly.io, a VPS); it reads `PORT` from the environment. |
| **Peer-to-peer** | Works from the plain `index.html` or `dist/deadshot.html`. Browsers connect directly; the free public PeerJS service only introduces them. | Friends on different networks, without running a server. Needs internet access. A few strict networks (some offices, mobile carriers) block direct connections; use the game server then. |

Notes:
- The first time you run `server.mjs` on Windows, allow it through the firewall so other devices can reach it.
- The host's computer runs the match, so the host should have the best connection. Keep the host's tab open; switching tabs is fine.
- How it works: the host runs the full simulation (bots, damage, pickups, scoring) and sends 30 snapshots a second. Each player moves their own fighter locally, so controls feel instant, and other fighters are shown about 0.1 s in the past so their movement stays smooth.

## Host it online with accounts (Render + Supabase)

Put the game on a public address where players make accounts, keep career stats and climb a leaderboard. Both services have free plans. Allow about 20 minutes.

**What players get**
- Sign up with email and password (and Google, if you turn it on). Each account has a callsign, armour colour and favourite weapon that follow them to any device.
- A profile page with an online record (matches, wins, kills, deaths, K/D) and a record of every match, bots included (accuracy, best streak), plus recent matches.
- A leaderboard ranked by wins, then kills, then K/D.
- Guests can still play everything without an account.

**What counts on the leaderboard:** only matches played through the game server with at least 2 signed-in people, lasting at least 45 seconds. The server times the match and saves the results itself, so players can't post fake scores from the browser. Matches against bots are saved to the player's own profile but never reach the leaderboard. Peer-to-peer matches aren't recorded.

### 1. Supabase: the accounts database

1. Create a free account at [supabase.com](https://supabase.com) and a **New project**. Note the database password somewhere safe; the game doesn't need it.
2. Open **SQL Editor → New query**, paste all of [supabase/schema.sql](supabase/schema.sql) and press **Run**. It creates the profiles and match results tables, the stats views and the security rules. Running it again is safe.
3. Open **Project Settings → API** and copy three values:
   - **Project URL** → `SUPABASE_URL`
   - **anon public** key → `SUPABASE_ANON_KEY` (safe to show in the page; the security rules protect the data)
   - **service_role** key → `SUPABASE_SERVICE_ROLE_KEY` (secret: only ever put it in Render, never in the game files or a commit)

### 2. GitHub: where Render gets the code

1. Create a free account at [github.com](https://github.com) and a **new repository**, for example `deadshot`.
2. Upload this whole folder (`index.html`, `style.css`, `server.mjs`, `package.json`, `render.yaml`, the `js`, `dist` and `supabase` folders). On the website use **Add file → Upload files**, or from a terminal in this folder:

   ```
   git init
   git add .
   git commit -m "Deadshot"
   git branch -M main
   git remote add origin https://github.com/YOUR-NAME/deadshot.git
   git push -u origin main
   ```

### 3. Render: the game server

1. Create a free account at [render.com](https://render.com) and connect your GitHub.
2. Choose **New → Blueprint**, pick the repository. Render reads `render.yaml`.
3. When asked, paste the three Supabase values. Press **Apply**. After a minute or two the game is live at an address like `https://deadshot-xxxx.onrender.com`.
4. Open that address. The Render log should say `Deadshot server running with accounts`.

(Without the blueprint: **New → Web Service**, pick the repo, Runtime *Node*, Build command blank, Start command `node server.mjs`, then add the three values under **Environment**.)

### 4. Point Supabase sign-in at your address

In Supabase open **Authentication → URL Configuration**:
- **Site URL**: your Render address, e.g. `https://deadshot-xxxx.onrender.com`
- **Redirect URLs**: add the same address.

This makes the confirmation and password-reset emails link back to your game. By default Supabase asks new players to confirm their email; you can switch that off under **Authentication → Providers → Email** for testing. Supabase's built-in email sender is limited to a few emails an hour; for a real launch add your own SMTP under **Authentication → Emails**.

### 5. Optional: Sign in with Google

1. In [Google Cloud Console](https://console.cloud.google.com) create an **OAuth client ID** (type *Web application*). Add the **Callback URL** that Supabase shows under **Authentication → Providers → Google** as an authorised redirect URI.
2. Paste Google's client ID and secret into that Supabase Google provider and enable it.
3. In Render set `AUTH_GOOGLE` to `1`. The sign-in screen then shows **Continue with Google**.

### Good to know
- **Free Render servers sleep** after 15 minutes without visitors. The first visit after that takes 30–60 seconds to load. A paid instance (about $7/month) stays awake.
- Everyone online plays through your Render server, and every message crosses it twice (player → server → host → server → player), so the server's region matters most for lag. `render.yaml` uses **Singapore** (closest to India); change `region:` to `oregon`, `ohio`, `virginia` or `frankfurt` for players elsewhere. Render can't move a running service, so changing the region (and the `name:`) makes a new service with a new address.
- Updating the game: push to GitHub and Render redeploys on its own.
- The match host's browser runs the simulation. The server checks results (time played, kills per second, one row per account), but a determined cheater who hosts could still bend their own numbers. Remove a bad row in Supabase's **Table Editor → match_results**.
- **Updating an existing database:** if you ran `schema.sql` before Gun Game was added, also run [supabase/002_gun_game.sql](supabase/002_gun_game.sql) once in the SQL Editor. Without it, Gun Game results and the new primary weapons can't be saved. If you ran it before the Armory was added, run [supabase/003_armory.sql](supabase/003_armory.sql) once too; until then signed-in players see "The Armory table is missing". And run [supabase/004_more_weapons.sql](supabase/004_more_weapons.sql) so signed-in players can save the newer weapons (crossbow, flamethrower, blades and so on) as their primary. Then run [supabase/005_classes_maps.sql](supabase/005_classes_maps.sql) so Capture the Flag results, the Catacombs, Outpost and Random maps and the six newest weapons can be saved (it also makes new arsenals start with 300 tokens).
- To run it locally with accounts: set the same three variables, then `node server.mjs`. In PowerShell: `$env:SUPABASE_URL="..."; $env:SUPABASE_ANON_KEY="..."; $env:SUPABASE_SERVICE_ROLE_KEY="..."; node server.mjs`.

## Modes and maps

| Mode | Rules |
|---|---|
| Free-for-all | First to 15 kills, 5 minutes |
| Team Clash | Blue vs Orange, first team to 30 kills, 6 minutes |
| Last Standing | Drop in with a pistol, 18 s to loot before weapons unlock, one life, shrinking storm |
| Capture the Flag | Blue vs Orange, 8 minutes. Grab the enemy flag (it gives you 50 armour, but you run 10% slower), bring it to your own base while your flag is home. First to 3 captures. A dropped flag goes home after 15 s, or at once if a teammate touches it |
| Gun Game | Every kill swaps your gun for the next of 17, ending with the combat knife. A knife kill on the last level wins. Get knifed, fall or blow yourself up and you drop a level. 7 minutes; highest level wins on time |

Maps: **Ember Canyon** (sunset mesas and mine tunnels), **Glacier Rift** (hollow ice peak under the aurora), **Verdant Works** (overgrown factory with multi-floor buildings), **Catacombs** (torch-lit brick crypts cut into solid rock: tomb rooms, narrow halls, skull niches, a great hall), **Outpost** (desert base: watchtower, barracks, sandbag walls, HQ and a bunker tunnel underneath), **Random** (a new seeded map every match: caves, islands or a valley in a random style; online, everyone gets the same one).

**Bots:** the lobby slider sets 0 to 8 bots (0 is an empty map to practise in). Rookie bots react slowly, miss more and deal 55% damage to players; Veteran 75%; Deadeye 95%.

## Fighters

Eight heroes, picked under **Fighter** in the Loadout panel. They are drawn after the game's own character art: the picker and the lobby portrait show that artwork (`js/heroart.js`), and in a match each one wears its painted head, cut from that same artwork, on a body drawn in code (armour, cloak and cape in the fighter's colours) so it can run, aim and hold any weapon. Until the artwork has loaded, a drawn head stands in. Each fighter keeps its own colour scheme; in a match the outline shows sides (green for you, blue for allies, red for enemies).

| Fighter | Title | Look |
|---|---|---|
| Infernus | The Flame Warden | Black horned helm with a flame-shaped red mask, burning eyes, a crown of fire, spiked black armour and a red cape |
| Frostbane | The Arctic Phantom | Tall pointed white hood over an empty face with icy eyes, blue scarf, fur collar, white cloak, floating ice shards |
| Voidreaper | The Shadow Operative | Dark hood with a violet void crystal and two crescent horns, purple scarf, shadow cape, drifting purple smoke |
| Thunderfang | The Storm Vanguard | Swept silver hair, gold V crest with a blue gem, glowing ear ring, white and gold armour, crackling lightning |
| Verdantis | The Nature Sentinel | Green hood with branching antlers, green eyes, leather armour, a cloak of leaves, falling leaves |
| Nebulon | The Cosmic Archivist | Gold-trimmed violet hood, a halo, a star gem, a starry cape and two orbiting planets |
| Crimsonhowl | The Blood Hunter | White-maned wolf with red war paint and eyes, fur collar, dark armour and a blood-red cape |
| Radiantex | The Light Exorcist | White hood with gold wing crests, a halo, golden eyes, white and gold armour and big feathered wings |

Everyone flies on boot flames in their own colour, stands on a glowing ring, and pulls their knees up in flight.

The heroes look different but play the same; your class decides your bonus and ultimate. Their art is in `js/heroes.js`.

## Classes and ultimates

Pick a class in the Loadout panel. Weapons of your own class do **20% more damage** (the lobby marks them), and every class has an ultimate. The meter fills from damage you deal, kills and slowly over time; press **X** (or **ULT** on a phone) when it is full.

| Class | Bonus weapons | Ultimate |
|---|---|---|
| Assault | Warden, Vandal, Tempest, Striker, Hornet, Viper, Swarm | **Overdrive**: 6 s of faster fire, endless ammo and extra speed |
| Sniper | Longbow, Thunderbolt, Ranger, Quarrel, Arclight, Judge | **Deadeye**: for 6 s every shot is a rail that goes through walls and enemies |
| Samurai | Katana, Ion Saber, Reaper, Ironclad, Sledge, knife | **Blade Storm**: flash through up to 4 nearby enemies, slashing each one |
| Heavy | Breaker, Hailstorm, Ripper, Mauler, Goliath, Thumper, Comet, Nova, Scorcher, Buzzsaw | **Airstrike**: 7 rockets rain down on the spot you aim at |

Bots pick classes too and use their ultimates.

**Changing loadout mid-match:** while you wait to respawn, a Loadout panel opens at the bottom of the screen. Pick a class and one of its weapons; you come back with them (press **B** to hide or show the panel). This works online too, and the host checks the choice. It is not shown in Gun Game or Last Squad Standing, where the mode decides your gun.

Weapons (30), the first 24 also on the poster [art/deadshot-arsenal-poster.jpg](art/deadshot-arsenal-poster.jpg):

| Type | Weapons |
|---|---|
| Rifles | Warden (assault), Vandal (battle rifle), Tempest (3-round burst), Striker (fast carbine) |
| Close range | Hornet SMG, Viper machine pistol, Breaker pump shotgun, Ripper double-barrel, Hailstorm auto shotgun, Scorcher flamethrower (short-range fire stream) |
| Long range | Ranger marksman rifle, Longbow sniper, Thunderbolt heavy sniper, Quarrel crossbow (heavy bolts that drop with distance) |
| Heavy | Mauler light machine gun, Goliath rotary gun, Comet launcher, Thumper grenade launcher (lobbed shells), Arclight charge beam, Nova plasma cannon (slow orb that shocks enemies it passes, then a huge blast) |
| Special | Buzzsaw disc launcher (discs ricochet off walls up to 3 times), Swarm seeker SMG (rounds curve towards enemies) |
| Sidearms | Kestrel pistol, Judge revolver |
| Melee (fire to swing) | Ion Saber (dashes at an enemy in front of you), Ironclad greatsword (wide, heavy swing), Sledge war hammer (shockwave knocks back everyone near), Katana (fast lunging slash), Reaper scythe (long, wide reap), combat knife (Gun Game) |

Plus frag grenades and melee. Pick your primary in the lobby's Loadout panel (23 choices, everything except the Comet, Nova and the knife); the lobby shows each weapon's numbers. Every weapon also turns up as loot on the maps.

**Aim assist** (lobby → Settings): *On* pulls your aim gently towards an enemy near your crosshair and keeps it there as they move (touch), and bends shots that only just miss (mouse and touch). *Strong* does more; *Off* turns it off.

## Armory: weapon rarities

Every loadout weapon (the 23 in the Loadout panel, melee weapons included) comes in five rarities. Melee weapons get the damage upgrade only. Open **Armory** in the lobby.

| Rarity | Upgrade over the plain gun | Look |
|---|---|---|
| Common | The plain gun | Plain |
| Uncommon | +4% damage, 5% faster reload | Green finish, engraved trim and runes |
| Rare | +8% damage, 10% faster reload, +10% magazine, 5% tighter spread | Blue finish, crystal shards, glowing runes |
| Epic | +12% damage, 15% faster reload, +20% magazine, 10% tighter spread | Purple finish, crystal cluster, energy core, filigree, crystals orbiting the gun |
| Legendary | +16% damage, 20% faster reload, +30% magazine, 20% tighter spread | Gold plating, a large crystal crown, a crystal on the stock, a bright core, more orbiting crystals |

The Armory shows the whole ladder for the chosen weapon; click a rarity to preview it.

- **Draw:** pick a weapon and draw ×1, ×10 or ×100 copies of it (1 token each). Each draw is Common 90%, Uncommon 9%, Rare 0.9%, Epic 0.09%, Legendary 0.009% (odds 10000 : 1000 : 100 : 10 : 1).
- **Fuse:** 10 copies of a rarity make 1 of the next, so 10000 Common = 1000 Uncommon = 100 Rare = 10 Epic = 1 Legendary. **Fuse all** does every fuse it can.
- You always fight with the best rarity you own of each gun, in every mode (also when you pick one up). Bots use plain guns.
- **Tokens:** every player starts with 300. A finished match of at least 30 seconds pays 25, plus 5 a kill, plus 40 for a win; online matches pay 1.5×, up to 300 a match.
- **Guests** keep their Armory in the browser. **Signed-in players** keep it on their account: the game server does every draw and fuse itself and only adds tokens for matches it saw, so editing the browser can't create tokens or rarities. On the game server, other players see your real rarities from your account, and guests fight with Common guns. Peer-to-peer matches trust each browser.
- To change the odds, costs, token rewards or upgrades, edit `js/arsenal.js`; the game server uses the same file.

## Controls

| Desktop | Phone |
|---|---|
| A / D run, W or Space jetpack, S crouch / drop through grating | Left stick: move, push up to fly |
| Mouse aim, left click fire, right click scope | Right stick: aim, push to the edge to fire |
| R reload, Q / 1 / 2 / wheel swap, E take weapon | LOAD, SWAP, TAKE buttons |
| G hold-and-release grenade, F melee, X ultimate, Tab scores, Esc pause | NADE, HIT, SCOPE, ULT dial, II (pause) |

## Code map

| File | What it does |
|---|---|
| `js/maps.js` | Map layouts (built from islands, carved tunnels, rooms cut from solid rock, metal and platforms), their art themes, and the Random map generator |
| `js/classes.js` | Classes, their weapons and damage bonus, ultimate meter rules |
| `js/world.js` | Collision mask, distance field, bot navigation grid, and pre-rendered scenery |
| `js/weapons.js` | Every weapon's numbers and its vector art, plus rarity versions |
| `js/arsenal.js`, `js/armory.js` | Rarity rules, draws, fusing and tokens (shared with the server); the Armory screen |
| `js/player.js` | Movement, jetpack, shooting, recoil, the fighter rig, ragdolls |
| `js/heroes.js` | The eight heroes: heads, armour, wings, capes and tails |
| `js/bot.js` | Bot brains: perception, goals, pathfinding, human-like aim |
| `js/game.js` | Match rules, bullets, rockets, grenades, damage, pickups, storm, flags, ultimates, camera |
| `js/render.js` | Scene drawing, dynamic lighting, WebGL post-processing (bloom, shockwaves, grading) |
| `js/net.js` | Online play: host snapshots, client prediction and interpolation, WebSocket and peer-to-peer transports |
| `js/hud.js`, `js/input.js`, `js/audio.js`, `js/main.js` | HUD, keyboard/mouse/touch, synthesised sound, menus, lobby and main loop |
| `server.mjs` | Serves the game and relays online matches (dependency-free WebSocket server) |

To tune a weapon, change its numbers in `js/weapons.js`. To change a map, edit its `build` function in `js/maps.js`; spawns and pickup pads are placed automatically.

`node build.mjs` writes the single-file version to `dist/deadshot.html`.

## Performance

The game picks a graphics level automatically and keeps frames on time: on a 120/144 Hz screen it can't fill, it draws on every second refresh (an even 72 fps instead of a jittery 90 to 110); if frames are still late it lowers the resolution a step at a time, and as a last resort drops the graphics level for that match (your saved choice is kept). The scene behind the menus is drawn at lower resolution. On a slow machine, choose **Low** under Graphics in the menu.

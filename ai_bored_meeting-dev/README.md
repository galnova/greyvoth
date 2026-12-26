# AI Bored Meeting

A 16-bit office brawler-platformer. The AI took your desk. Punch your way up the building
and crash the board meeting.

## Play

Double-click **`play.bat`** (or open `greyvoth.com/public_html/ai_bored_meeting/index.html` in Chrome, Edge or Firefox). No install, no server.

| Action | Keyboard | Gamepad |
| --- | --- | --- |
| Move | ← → (or A D) | D-pad / left stick |
| Crouch (duck memos and lasers) | ↓ | Down |
| Jump (hold for higher) | Space / ↑ / W | A |
| Drop through desks and ducts | ↓ + Jump | Down + A |
| Wall jump | Jump while sliding down a crate or cabinet | |
| Punch (hold ↓: low punch, in the air: jump punch) | Z (or J) | X |
| Kick (hold ↓: low sweep, in the air: flying kick) | X (or K) | B / Y |
| Dodge roll (invincible) | Double-tap ← or → | Double-tap left/right |
| Grab a reeling robot | Walk into it right after hitting it | |
| Knee / throw (while holding) | Z / X | X / B |
| Take the elevator | ↑ at the elevator (needs the keycard) | Up |
| Pause / mute | P or Esc / M | Start / Select |
| Settings (music and sound volume, warp to any level) | O on the title or pause screen (⚙ on touch) | |

Thom has hand-written a letter to save his team and must reach HR. Each level opens with a Star Wars style crawl (Enter skips).
Levels: **One: The Old Timers Floor**, **Two: The Server Farm**, **Three: The Sewers** (the AI hijacks the elevator;
drippy sewer tunnels and a spotless executive washroom, jump the sludge pits), **Four: The Mainframe** (sub-boss: THOM.EXE,
an evil AI clone that copies your moves), **Five: Human Resources** (boss: the AI Consultant, with the CEO tied up in the background).
Volumes are saved in the browser. Beat the boss for the good ending; fall to him and you get the bad ending.

Hits landed close together build a **combo** for bonus points; jump attacks hit hardest. Tap faster and Thom
attacks faster: presses during an attack chain straight into the next one.
**High scores** are saved in the browser: enter your name after the ending, or press Esc on the game-over
screen to give up and record your score. The table also cycles on the title screen.
Enemies roll around on skates: **AssistantBot** (a coworker bot, one hit), **OfficeBot** and **ManagerBot** (tough). Zaps, lasers and live wires
electrocute Thom; other hits knock him out. After either ending the credits roll, followed by the closing message.

## Play on a phone or tablet

The game has touch controls (D-pad, JUMP / PUNCH / KICK, pause, mute, full screen) that appear automatically on phones.
Phones can't open files from your PC directly, so pick one:

- **Same Wi-Fi (quickest):** double-click **`serve.bat`**, then type the `http://...:8000` address it shows into your
  phone's browser. Keep the window open while playing. Turn the phone sideways.
- **Anywhere (share with friends):** upload the `game` folder to itch.io as an HTML5 game (zip the folder's contents).
- Tip: in the phone browser choose **Add to Home Screen** and it opens full screen with its own icon.
- To try the touch layout on a PC, open `greyvoth.com/public_html/ai_bored_meeting/index.html?touch=1`.

## Testing shortcuts

Add these to the URL, for example `index.html?level=3&god=1`:

- `?level=2` starts on that level (1 to 5)
- `?god=1` makes you invincible
- `?mute=1` starts muted
- `?future=1` adds the two prepared levels (The Break Room, The Rooftop) before the final level
- `?touch=1` shows the phone controls on a PC

Automated checks: `tests/run.sh` drives the real game in headless Chrome with scripted input and
saves a screenshot showing the game state and any JavaScript errors:

```bash
tests/run.sh start "0:tap:Enter,20:tap:Enter,40:tap:Enter,60:down:ArrowRight,@200"
tests/run.sh boss  "0:tap:Enter,20:tap:Enter,40:tap:Enter,x:44,bosshp1,punchstun,@2300" "?level=5&god=1"
```

Scenario steps: `frame:tap|down|up:KeyCode`, `@frames` total, `x:tile` teleports the player,
`k` gives the keycard, `bosshp1` / `punchstun` speed up the boss test. Output goes to `tests/out/`.

## Project layout

```
greyvoth.com/public_html/ai_bored_meeting/   (in the website, not here)
                 the playable game (self-contained: zip this folder to share it)
  index.html     page + canvas
  game.js        engine: player, robots, boss, physics, HUD, game flow
  levels.js      level layouts and intro crawls, plus FUTURE_LEVELS (two finished levels ready to add)
  story.js       ending crawls, rescue dialog, credits and the closing message
  touch.js       on-screen controls for phones and tablets
  music.js       chiptune sequencer + eight tracks (title, crawl, office, server, sewer, mainframe, boss, credits)
  assets.js      generated frame data (do not edit)
  assets/        generated sprite sheets (do not edit)
art/
  tools/         Lua scripts that draw every sprite in Aseprite, plus build scripts
  hero/ robot/ boss/ tiles/   .aseprite sources, sheets, previews (older versions in v1/ v2/ v3/)
tests/           headless test harness
docs/ROADMAP.md  what it takes to make this a finished game
```

## Changing the art

All art is generated from the Lua scripts in `art/tools/` by Aseprite's command line, so every
change is repeatable. After editing a script, rebuild everything and re-export it into the game:

```powershell
powershell -ExecutionPolicy Bypass -File art\tools\build_all.ps1                  # default midnight hair
powershell -ExecutionPolicy Bypass -File art\tools\build_all.ps1 -Hair ginger     # or platinum, violet, brown
```

You can also open any `.aseprite` file and paint by hand. Note that `build_all.ps1` regenerates them,
so if you start hand-editing, stop running the build for that file (or move your edits into the script).

- `build_hero.lua`: the hero's skeleton poses (joint angles per frame), head, torso and tie
- `build_robot.lua`: OfficeBot, ManagerBot and AssistantBot (on roller skates)
- `build_boss.lua`: The AI Consultant
- `build_tiles.lua`: every office, server and boardroom tile and prop
- `lib_pixel.lua`: shared drawing helpers (shaded capsules, selective outlines)

## Adding the two prepared levels

The game's `levels.js` ends with `FUTURE_LEVELS`: **The Break Room** (cafeteria tiles) and **The Rooftop** (sky, railings,
AC units, water tower). They're finished and playable. To make them part of the game, cut them out of
`FUTURE_LEVELS` and paste them into `LEVELS` just above the final VIP FLOOR level. The "LEVEL ONE/TWO/..." titles
renumber themselves.

## Version control (git)

`.gitignore` already leaves out test screenshots, preview renders and the old `v1`-`v4` backup folders
(they stay on your PC; git history replaces them). The game's `assets/` and `assets.js` *are* committed so the
repo is playable straight after cloning. First-time setup from this folder:

```bash
git init
git add .
git commit -m "AI Bored Meeting: first commit"
```

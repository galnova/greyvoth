# AI Bored Meeting: road to a real game

Where it stands: a playable vertical slice with three levels, two enemy types, a boss, music,
gamepad support and a repeatable art pipeline. This is what it takes to turn it into something
people pay for, roughly in order.

## 1. Find the fun (now)

The slice exists to answer one question: is punching robots across an office satisfying?

- Play it a lot, and watch 3 to 5 friends play it without helping them. Note where they die, get
  lost, or get bored.
- Tune the feel first. The numbers at the top of the player section in `game.js` (`RUN`, `JUMP_V`,
  `GRAV`, attack timings) and `ROBOT_KINDS` (enemy speed, health, attack cooldown) control most of it.
- Robots are probably too aggressive right now: in tests the hero lost 2 hits walking into the
  first one. Start with longer cooldowns and grow difficulty across the levels.

## 2. Core features worth adding next

- **A signature move.** A throwable coffee mug or stapler (limited ammo) gives the office theme a
  mechanic, not just a look.
- **Grab and throw** robots into each other, a brawler staple.
- **More enemy types.** Each one should force a different answer: a drone that flies (jump kick),
  a shielded "Compliance Bot" (attack from behind), a printer that shoots paper (duck), an HR bot
  that pulls you in.
- **Checkpoints, lives and a continue screen.**
- **Saving progress** (unlocked levels, best scores) in `localStorage`.
- **A short story.** Cutscene cards between floors, a rival coworker, a twist about who installed
  the AI.

## 3. Content

A full game of this kind runs about 1 to 2 hours: about 8 to 12 levels and 3 to 4 bosses.
Possible floors: Mailroom, Open Office, Accounting, Server Farm, R&D lab, Cafeteria, Parking garage,
Rooftop, Boardroom. Every level here is plain data in `levels.js`, and new tiles go in
`build_tiles.lua`. A simple in-browser level editor would pay for itself once you pass 5 levels.

## 4. Audio

The built-in sequencer works for prototyping. For the real thing:

- Compose in a chiptune tracker such as **FamiStudio**, **Furnace** or **BeepBox** and export OGG
  files, then play them with an `<audio>` element or Web Audio buffers.
- Or hire a chiptune musician (itch.io and r/gamemusic are good places to find one). Budget
  roughly $50 to $200 per track.
- Add more sound effects: footsteps, robot voices, the elevator ding, a "you're fired" stinger.

## 5. Art polish

- Hand-touch the generated sprites in Aseprite: key poses, smear frames on punches, an anticipation
  frame before the kick.
- More hero animations: run, a punch combo (jab, jab, uppercut), jump kick, getting up, victory.
- Parallax city behind the windows, screen-wide lighting per floor, animated background coworkers
  (scared humans hiding under desks).

## 6. Shipping

- **itch.io (free, easiest).** Zip the `greyvoth.com/public_html/ai_bored_meeting/` folder and upload it as an HTML5 game. It runs in
  the browser on the game page. Good for a demo and early feedback.
- **Steam / desktop.** Wrap `greyvoth.com/public_html/ai_bored_meeting/` with **Electron** or **Tauri** to get a Windows/Mac/Linux app.
  Steam charges $100 per game. Add Steam achievements and cloud saves later.
- **Moving engines.** If the game outgrows a single JS file, **Godot** (free) is the natural next
  step for 2D pixel games. The sprite sheets and level data carry over directly.
- Before launch: a settings menu (volume, key remapping, screen scale), a credits screen, and
  testing on low-end laptops and on Steam Deck.

## 7. Business basics

- Build a following while you develop: post short GIFs (the punch hitstop, the laser, the boss) to
  X, TikTok, Reddit (r/IndieGaming, r/PixelArt) and a devlog on itch.io.
- Make a Steam page with a trailer about 3 to 6 months before launch to collect wishlists.
- Typical price for a game this size: $5 to $10.

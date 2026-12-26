-- Builds Thom, the hero (v5: heroic 16-bit proportions, 64x64 cells), and the CEO.
-- Run: Aseprite.exe -b --script-param out=<dir> --script-param tools=<dir>
--      [--script-param hair=<name>] [--script-param variants=1] --script build_hero.lua
-- Head and torso are hand-drawn grids; arms and legs are shaded capsules posed
-- by joint angles (0 = pointing down, +90 = pointing forward). Feet snap to the
-- ground line automatically unless a pose is airborne.
-- Design notes: a tall action-hero silhouette (broad shoulders, V taper, long legs,
-- swept hair) with martial-arts poses (side kick, flying kick, low punch), dressed
-- as an office worker: rolled sleeves, red tie, glasses.

local tools = app.params["tools"] or app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
local L = dofile(app.fs.joinPath(tools, "lib_pixel.lua"))
local hex = L.hex

local outDir = app.params["out"] or "."
local hairName = app.params["hair"] or "midnight"
local FW, FH, GROUND = 64, 64, 61

-- Hair ramps: shine, highlight, base, dark, deepest, outline.
local HAIR = {
  midnight = { "9cc4ff", "5a7fd0", "34427e", "262b52", "1b1a36", "0e0c20" },
  platinum = { "ffffff", "e4e8f2", "b8bfd4", "8a91aa", "646b86", "2b2f4f" },
  ginger   = { "ffd890", "ff9c40", "e0621f", "a63c1a", "6e2414", "3a120c" },
  violet   = { "f2c0ff", "c274ea", "8a3cc0", "5c2488", "3a165c", "1c0a30" },
  brown    = { "e08a5a", "ab5236", "742f29", "52263a", "422136", "1e0f1c" },
}

local PAL = {
  K = hex("161a2e"),                                                   -- brows / pupils
  S = hex("ffd6b4"), s = hex("eda886"), z = hex("c47a62"),             -- skin
  G = hex("8592bc"), n = hex("ffffff"), O = hex("ffffff"),             -- glasses frame (light steel), eye white, glint
  m = hex("a8405a"),                                                   -- mouth
  W = hex("fffaf2"), u = hex("dde4f2"), w = hex("a9b2cc"), v = hex("767c9e"), -- shirt
  c = hex("2a8cff"),                                                   -- pen
  r = hex("ff6f8e"), T = hex("ec1846"), t = hex("8e1238"),             -- tie
  P = hex("4c5678"), q = hex("363d5a"), p = hex("2f3452"), o = hex("22263c"), -- slacks near/far
  B = hex("3a2622"), b = hex("8a6a5e"), y = hex("ffd23c"),             -- shoes, buckle
  D = hex("5ac8ff"), Y = hex("ffd23c"),                                -- sweat, sparks
}
local SEL = {}
local function sel(chars, c) for ch in chars:gmatch(".") do SEL[ch] = c end end
local function setHair(name)
  local hr = HAIR[name]
  PAL.j, PAL.h, PAL.H, PAL.d, PAL.e = hex(hr[1]), hex(hr[2]), hex(hr[3]), hex(hr[4]), hex(hr[5])
  sel("jhHde", hex(hr[6]))
end
setHair(hairName)
sel("SszmK", hex("5a2a2e"))
sel("GnO", hex("0c1430"))
sel("Wuwvc", hex("2c3150"))
sel("rTt", hex("4a0c28"))
sel("PqpoBby", hex("12101e"))
local OL = hex("161a2e")
local SHADOW = hex("111d35", 80)

---------------------------------------------------------------- hand-drawn parts
-- Head 15x16, facing right: swept-back hair, strong jaw, profile glasses.
local HEAD = { -- spiky swept-back cut: jagged spikes at the back, a peak on top, a forelock over the brow
  "...e....ee.....",
  "...ee..eHHe.e..",
  "..eHHe.eHjHeHe.",
  ".eHHHHeHjjHHHe.",
  "eHHHHHHhjjhHHHe",
  ".eHHHHHHhhHHHHe",
  "eeHHdHHHHHHHHHe",
  ".eHdHHHdHHHHHHe",
  "eHdHHdHSdSHHHe.",
  "edHHHdSSSdSSHe.",
  "edHHsGGGGGGSS..",
  "eHdzzSSSGnKGSS.",
  "edHzsSSSGnKGSSS",
  ".eHzsSSSSGGSSs.",
  ".edzsSSSSSSmSS.",
  "..ezsSSSSSSSSS.",
  "...ezzsSSSSSs..",
  ".....zsSSs.....",
}
local function variant(base, rows)
  local r = {}
  for i, row in ipairs(base) do r[i] = rows[i] or row end
  return r
end
local HEADS = {
  head = HEAD,
  hurt = variant(HEAD, { [12] = "eHdzzSSSGKKGSS.", [13] = "edHzsSSSGSSGSSS", [15] = ".edzsSSSSSKKSS." }),
  ko = variant(HEAD, { [12] = "eHdzzSSSGKKGSS.", [13] = "edHzsSSSGKKGSSS", [15] = ".edzsSSSSmmmSS." }),
  focus = variant(HEAD, { [12] = "eHdzzSSSGKKGSS.", [13] = "edHzsSSSGnKGSSS", [15] = ".edzsSSSSSKSSS." }),
  -- facing the camera: the in-between frame when he turns around
  front = {
    ".......e.......",
    ".....e...e.....",
    "..e..eHeeHe..e.",
    "..eHeHHjhHHeHe.",
    ".eHHHHjjhHHHHe.",
    "eHHHHHhhHHHHHHe",
    "eHHHHHHHHHHHHHe",
    "eHHdHHHdHHHdHHe",
    "eHdHSdSSSdSHdHe",
    "edHSSSSSSSSSHde",
    "esGGGGGSGGGGGse",
    "esGnKGSSSGKnGse",
    "esSGGGSSSGGGSse",
    ".sSSSSSzSSSSSs.",
    "..sSSSSmSSSSs..",
    "...sSSSSSSSs...",
    "....zsSSSsz....",
    ".....zsSsz.....",
  },
  -- seen from behind: all hair, just the ears and the back of the neck (windmill spin)
  back = {
    ".......e.......",
    ".....e...e.....",
    "..e..eHeeHe..e.",
    "..eHeHHjhHHeHe.",
    ".eHHHHjjhHHHHe.",
    "eHHHHHhhHHHHHHe",
    "eHHHHHHHHHHHHHe",
    "eHHdHHHdHHHdHHe",
    "eHdHHdHHHdHHdHe",
    "edHHdHHHHdHHHde",
    "eHHdHHHdHHHdHHe",
    "eHdHHHdHHHdHdHe",
    "esHdHHHHHHHdHse",
    ".sdHdHHdHHdHds.",
    "..edHHdHHdHde..",
    "...eddHHHdde...",
    "....zsSSSsz....",
    ".....zsSsz.....",
  },
  -- electrocuted: hair on end, eyes wide, mouth open
  shock = variant(HEAD, { [1] = "..e.e.e.e.e....", [2] = "..eHeHeHeHe....", [3] = ".eHHHHHHHHHe...",
                          [4] = "eHHHHHHHHHHHe..", [5] = "eHHHHHHhhHHHHe.",
                          [12] = "eHdzzSSSGnnGSS.", [13] = "edHzsSSSGnKGSSS", [15] = ".edzsSSSSKKKSS." }),
}

-- Torso 14x17: broad shoulders tapering to the belt; hips are the last two rows.
local TORSO = {
  "....uWWWWu....",
  "..uWWWsSWWWu..",
  ".uWWWWWsWWWWWu",
  "wuWWWWWWWWWWWW",
  "wuWWWWWWWWWWWW",
  "wwuWcwwWWWWWWW",
  "wwuWwwwWWWWWWw",
  "vwwuWWWWWWWWWw",
  "vwwuWWWuWWWWWw",
  ".vwwuWWWuWWWw.",
  ".vwwuWWWWWWWw.",
  ".vwwuWWWWWWWw.",
  "..vwwuWWWWWw..",
  "..vwwuWWWWWw..",
  "..BBBBBBByBB..",
  "..qqPPPPPPPP..",
  "..qqPPPPPPPq..",
}

-- The tie is the hero's flag: it never stops moving.
local TIES = {
  none = { "" }, -- back view: the tie is hidden
  hang = { ".tT.", ".TT.", ".rT.", ".TTt", ".rTt", ".TTt", ".rTt", ".TTt", ".rTt", ".TTt", ".TTt", ".TTt", ".TT.", ".TT.", "..T." },
  sway = { ".tT.", ".TT.", ".rT.", ".TTt", ".rTt", "..TTt", "..rTt", "..TTt", "..rTt", "...TTt", "...TTt", "...TTt", "...TT.", "....TT", "....T" },
  back = { ".tT.", ".TT.", ".rT.", ".TTt", "TTt.", "rTt.", "TTt.", "rTt.", "TTt.", "TTt.", "TTt.", "TT..", "TT..", "T...", "" },
  fly  = { "........tT", ".....rTTTT", "...TTTTTt.", ".rTTTTt...", "TTTTt.....", "TTt.......", "T........." },
}

---------------------------------------------------------------- skeleton
local function dir(a)
  local r = math.rad(a)
  return math.sin(r), math.cos(r)
end

local function leg(lay, hx, hy, th, sh, ft, near)
  local f, s = near and "P" or "p", near and "q" or "o"
  local tx, ty = dir(th)
  local kx, ky = hx + tx * 12, hy + ty * 12
  local sx, sy = dir(sh)
  local ax, ay = kx + sx * 11, ky + sy * 11
  L.capsule(lay, hx, hy, kx, ky, 3.1, f, s)
  L.capsule(lay, kx, ky, ax, ay, 2.6, f, s)
  local fx, fy = dir(ft or sh + 90)
  L.capsule(lay, ax - fx * 1.5, ay - fy * 1.5 + 0.6, ax + fx * 5, ay + fy * 5 + 0.6, 2.0, "B", "B", "b")
end

local function arm(lay, sx, sy, up, fo, near)
  local sleeve, sleeveSh = near and "W" or "w", near and "w" or "v"
  local skin, skinSh = near and "S" or "s", near and "s" or "z"
  local ux, uy = dir(up)
  local ex, ey = sx + ux * 9, sy + uy * 9
  local fx, fy = dir(fo)
  local wx, wy = ex + fx * 8, ey + fy * 8
  L.capsule(lay, ex + fx * 2, ey + fy * 2, wx, wy, 2.0, skin, skinSh)
  L.disc(lay, wx + fx * 1.4, wy + fy * 1.4, 2.5, skin, skinSh, near and "S" or nil)
  L.capsule(lay, ex, ey, ex + fx * 2, ey + fy * 2, 2.4, near and "u" or "w", sleeveSh)
  L.capsule(lay, sx, sy, ex, ey, 2.7, sleeve, sleeveSh, near and "W" or nil)
  return wx + fx * 1.4, wy + fy * 1.4
end

-- Compose one 64x64 frame from a pose table:
--  fl/bl = {thigh, shin[, foot]} front/back leg angles, fa/ba = {upper, fore} arm angles,
--  lean = torso x shift, dy = breathing offset for the upper body, head = HEADS key,
--  tie = TIES key, air = skip ground snap + shadow, lift = extra pixels up,
--  under(img, joints) draws behind the body, fx(img, joints) draws on top.
local function compose(o)
  local hx, hy = 31, 36
  local tx, ty = hx - 6 + (o.lean or 0), hy - 15 + (o.dy or 0)
  local backArm, backLeg, frontLeg, torso, tie, head, frontArm =
    L.layer(), L.layer(), L.layer(), L.layer(), L.layer(), L.layer(), L.layer()

  local flat = (not o.air) and 90 or nil
  leg(backLeg, hx - 2, hy + 1, o.bl[1], o.bl[2], o.bl[3] or flat, false)
  leg(frontLeg, hx + 2, hy + 1, o.fl[1], o.fl[2], o.fl[3] or flat, true)
  L.grid(torso, TORSO, tx, ty)
  L.grid(tie, TIES[o.tie or "hang"], tx + (o.tieX or 10), ty + 1)
  local hd = HEADS[o.head or "head"]
  L.grid(head, hd, tx + (o.hdx or 0), ty - (#hd - 1) + (o.hdy or 0))
  arm(backArm, tx + 5, ty + 3, o.ba[1], o.ba[2], false)
  local fistX, fistY = arm(frontArm, tx + 7, ty + 3, o.fa[1], o.fa[2], true)

  local off = 0
  if not o.air then off = GROUND - math.max(backLeg.maxY, frontLeg.maxY) end
  if o.lift then off = off - o.lift end
  local joints = { fist = { fistX, fistY + off }, head = { tx, ty - 15 + off }, hip = { hx, hy + off },
                   torso = { tx, ty + off } }

  local img = Image(FW, FH, ColorMode.RGB)
  if not o.air then
    for x = -12, 12 do
      local w = (x >= -10 and x <= 10) and 2 or 1
      for j = 0, w - 1 do img:drawPixel(hx + x, GROUND + 1 + j, SHADOW) end
    end
  end
  if o.under then o.under(img, joints) end
  L.stamp(img, backArm, PAL, SEL, OL, "full", 0, off)
  L.stamp(img, backLeg, PAL, SEL, OL, "full", 0, off)
  L.stamp(img, frontLeg, PAL, SEL, OL, "full", 0, off)
  L.stamp(img, torso, PAL, SEL, OL, "soft", 0, off)
  L.stamp(img, tie, PAL, SEL, OL, "none", 0, off)
  L.stamp(img, head, PAL, SEL, OL, "soft", 0, off)
  L.stamp(img, frontArm, PAL, SEL, OL, "full", 0, off)
  if o.fx then o.fx(img, joints) end
  return img
end

---------------------------------------------------------------- effects
local function px(img, x, y, c)
  x, y = math.floor(x + 0.5), math.floor(y + 0.5)
  if x >= 0 and y >= 0 and x < FW and y < FH then img:drawPixel(x, y, c) end
end
local function spark(img, cx, cy, big)
  local Y, O = PAL.Y, PAL.O
  local pts = big and { { 0, -3, Y }, { 0, -2, O }, { -3, 0, Y }, { -2, 0, O }, { 2, 0, O }, { 3, 0, Y },
                        { 0, 2, O }, { 0, 3, Y }, { 0, 0, O }, { -1, 0, O }, { 1, 0, O }, { 0, -1, O }, { 0, 1, O },
                        { -2, -2, Y }, { 2, -2, Y }, { -2, 2, Y }, { 2, 2, Y } }
                  or { { 0, -1, Y }, { -1, 0, Y }, { 1, 0, Y }, { 0, 1, Y }, { 0, 0, O } }
  for _, p in ipairs(pts) do px(img, cx + p[1], cy + p[2], p[3]) end
end
-- Smear: a two-tone arc around a joint, from angle a0 to a1 (0 = down, 90 = forward, 180 = up),
-- showing the path a fast fist or foot just travelled.
local function smear(img, cx, cy, r, a0, a1, width)
  local step = (a1 > a0) and 2 or -2
  for a = a0, a1, step do
    local t = (a - a0) / (a1 - a0) -- 0 at the tail, 1 at the head
    for k = 0, (width or 2) - 1 do
      local sx, sy = math.sin(math.rad(a)) * (r - k), math.cos(math.rad(a)) * (r - k)
      local c = (k == 0 and t > 0.35) and hex("fffaf2") or (t > 0.15 and hex("bfeaff") or hex("5ac8ff"))
      if t > 0.08 or k == 0 then px(img, cx + sx, cy + sy, c) end
    end
  end
end
-- Recolor every opaque pixel by brightness (used for the electric flash and the charred look).
local function recolor(img, ramp)
  local out = Image(img.width, img.height, ColorMode.RGB)
  for y = 0, img.height - 1 do
    for x = 0, img.width - 1 do
      local c = img:getPixel(x, y)
      local a = app.pixelColor.rgbaA(c)
      if a > 0 then
        if a < 255 then out:drawPixel(x, y, c) else
          local l = (app.pixelColor.rgbaR(c) * 3 + app.pixelColor.rgbaG(c) * 6 + app.pixelColor.rgbaB(c)) / 2550
          out:drawPixel(x, y, ramp[math.min(#ramp, 1 + math.floor(l * #ramp))])
        end
      end
    end
  end
  return out
end
local ELECTRIC = { hex("0c1a5a"), hex("1e5ad8"), hex("5ac8ff"), hex("bfeaff"), hex("ffffff") }
local XRAY = { hex("060814"), hex("0c1a5a"), hex("1e5ad8"), hex("ffffff"), hex("ffffff") }
local SOOT = { hex("0e0c12"), hex("1e1a22"), hex("2e2834"), hex("4a4250"), hex("6e6474") }
local function tint(img, col, amt)
  local out = Image(img.width, img.height, ColorMode.RGB)
  local tr, tg, tb = app.pixelColor.rgbaR(col), app.pixelColor.rgbaG(col), app.pixelColor.rgbaB(col)
  for y = 0, img.height - 1 do for x = 0, img.width - 1 do
    local c = img:getPixel(x, y)
    if app.pixelColor.rgbaA(c) > 0 then
      local r, g, b = app.pixelColor.rgbaR(c), app.pixelColor.rgbaG(c), app.pixelColor.rgbaB(c)
      local l = (r * 3 + g * 6 + b) / 2550
      out:drawPixel(x, y, app.pixelColor.rgba(math.floor(r + (tr * l - r) * amt), math.floor(g + (tg * l * 1.15 - g) * amt),
                                               math.floor(b + (tb * l - b) * amt), 255))
    end
  end end
  return out
end
local function bubbles(img, seed, y0)
  for i = 0, 3 do
    local x, y = 18 + ((i * 11 + seed * 7) % 28), (y0 or 20) - ((i * 9 + seed * 5) % 16)
    px(img, x, y, hex("8ac060")); px(img, x + 1, y - 1, hex("c8f090")); px(img, x - 1, y - 1, hex("8ac060")); px(img, x, y - 2, hex("5a8a40"))
  end
end
local function smoke(img, seed)
  for i = 0, 5 do
    local x, y = 24 + ((i * 7 + seed * 3) % 16), 6 + ((i * 5 + seed * 4) % 14)
    px(img, x, y, hex("6e6474")); px(img, x + 1, y, hex("4a4250")); px(img, x, y - 1, hex("8890a6"))
  end
end
local function bolts(img, seed)
  local pts = { { 8, 14 }, { 54, 18 }, { 6, 40 }, { 56, 42 }, { 30, 4 } }
  for i, p in ipairs(pts) do
    local x, y = p[1], p[2]
    for k = 0, 5 do
      px(img, x, y, (k + seed) % 2 == 0 and PAL.Y or PAL.O)
      x = x + (((i + k + seed) % 3) - 1); y = y + 1
    end
  end
end

---------------------------------------------------------------- poses & animations
-- Relaxed stance: arms hang at the sides with a slight bend. Attacks raise the fists.
local GUARD_FA, GUARD_BA = { 6, 16 }, { -6, 6 }
local FIGHT_BA = { 55, 125 }
local STANCE_FL, STANCE_BL = { 12, 4 }, { -10, -15 }
local function base(t)
  local r = { fl = STANCE_FL, bl = STANCE_BL, fa = GUARD_FA, ba = GUARD_BA }
  for k, v in pairs(t or {}) do r[k] = v end
  return r
end

-- Walk: legs swing on a sine, the swing leg bends its knee, each arm swings
-- opposite its leg and bends at the elbow on the forward swing.
local function walkFrame(k, n)
  local ph = (k / n) * 2 * math.pi
  local function legAt(p)
    local th = 32 * math.cos(p)
    local bend = 60 * math.max(0, -math.sin(p))
    local shin = th - bend - 4
    return { th, shin, bend < 8 and 90 or shin + 110 }
  end
  local function armAt(sw) return { sw, sw + (sw > 0 and 10 + sw * 0.9 or 6) } end
  local sw = 26 * math.cos(ph)
  return base({ fl = legAt(ph), bl = legAt(ph + math.pi), lean = 1, tie = (k % 4 < 2) and "back" or "sway",
                fa = armAt(-sw), ba = armAt(sw) })
end

local CROUCH_FL, CROUCH_BL = { 75, -15 }, { 5, -80, -95 } -- front shin upright; back knee down, toes behind

local ANIMS = {
  { "idle", {
    { base({}), 260 },
    { base({ fa = { 5, 14 }, ba = { -5, 5 } }), 260 },
    { base({ dy = 1, fa = { 4, 12 }, ba = { -4, 4 }, tie = "sway" }), 260 },
    { base({ dy = 1, fa = { 5, 14 }, ba = { -5, 5 }, tie = "sway" }), 260 },
  } },
  { "walk", (function()
    local fr = {}
    for k = 0, 7 do fr[#fr + 1] = { walkFrame(k, 8), 80 } end
    return fr
  end)() },
  { "turn", { -- turning around: facing the camera for a beat
    { base({ fl = { 4, 0 }, bl = { -4, 0 }, fa = { 12, 8 }, ba = { -12, -6 }, head = "front", tieX = 5 }), 90 },
  } },
  { "punch", {
    { base({ fa = { -30, 60 }, ba = FIGHT_BA, lean = -1, head = "focus", tie = "back" }), 60 },
    { base({ fa = { 88, 90 }, ba = FIGHT_BA, lean = 2, head = "focus", tie = "back", fl = { 20, 6 }, bl = { -18, -24 },
             fx = function(img, j) spark(img, j.fist[1] + 4, j.fist[2], true) end }), 110 },
    { base({ fa = { 86, 90 }, ba = FIGHT_BA, lean = 2, head = "focus", tie = "sway", fl = { 20, 6 }, bl = { -18, -24 } }), 70 },
    { base({ fa = { 50, 110 }, ba = FIGHT_BA, lean = 1 }), 80 },
  } },
  { "kick", {
    { base({ fl = { 75, -25, 70 }, bl = { -4, -9 }, fa = { 30, 130 }, ba = FIGHT_BA, lean = -1, head = "focus", tie = "sway" }), 80 },
    { base({ fl = { 90, 92, 178 }, bl = { -8, -13 }, lean = -3, hdx = -1, head = "focus", tie = "back",
             fa = { 10, 100 }, ba = { 60, 140 },
             fx = function(img, j) spark(img, j.hip[1] + 29, j.hip[2] - 1, true) end }), 140 },
    { base({ fl = { 88, 90, 178 }, bl = { -8, -13 }, lean = -3, hdx = -1, head = "focus", tie = "back",
             fa = { 10, 100 }, ba = { 60, 140 } }), 80 },
    { base({ fl = { 60, -12, 75 }, bl = { -4, -9 }, fa = { 30, 130 }, ba = FIGHT_BA, lean = -1, tie = "sway" }), 80 },
  } },
  { "jumpkick", { -- flying side kick
    { base({ air = true, fl = { 80, -30 }, bl = { 30, -100 }, fa = { 40, 140 }, ba = FIGHT_BA, lean = -1,
             head = "focus", tie = "fly" }), 90 },
    { base({ air = true, fl = { 92, 92, 178 }, bl = { 25, -95 }, fa = { 20, 110 }, ba = { 60, 150 }, lean = -2,
             head = "focus", tie = "fly", fx = function(img, j) spark(img, j.hip[1] + 29, j.hip[2] - 1, true) end }), 400 },
  } },
  { "crouchpunch", { -- low punch from the crouch
    { base({ fl = CROUCH_FL, bl = CROUCH_BL, fa = { -20, 70 }, ba = FIGHT_BA, lean = 0, head = "focus" }), 60 },
    { base({ fl = CROUCH_FL, bl = CROUCH_BL, fa = { 84, 88 }, ba = FIGHT_BA, lean = 2, head = "focus", tie = "back",
             fx = function(img, j) spark(img, j.fist[1] + 4, j.fist[2], true) end }), 130 },
    { base({ fl = CROUCH_FL, bl = CROUCH_BL, fa = { 30, 130 }, ba = FIGHT_BA, lean = 1 }), 80 },
  } },
  { "crouchkick", { -- low sweep along the floor
    { base({ fl = { 60, -40 }, bl = CROUCH_BL, fa = { 40, 140 }, ba = { -30, 30 }, lean = -1, head = "focus" }), 60 },
    { base({ fl = { 84, 92, 160 }, bl = CROUCH_BL, fa = { 40, 140 }, ba = { -40, 20 }, lean = -2, head = "focus",
             tie = "back", fx = function(img, j) spark(img, j.hip[1] + 29, j.hip[2] + 4, true) end }), 150 },
    { base({ fl = CROUCH_FL, bl = CROUCH_BL, fa = { 30, 130 }, ba = FIGHT_BA }), 80 },
  } },
  { "jumppunch", { -- downward punch in mid-air
    { base({ air = true, fl = { 50, -40 }, bl = { 15, -70 }, fa = { -30, 60 }, ba = FIGHT_BA, head = "focus", tie = "fly" }), 70 },
    { base({ air = true, fl = { 50, -40 }, bl = { 15, -70 }, fa = { 100, 110 }, ba = FIGHT_BA, head = "focus", tie = "fly",
             lean = 2, fx = function(img, j) spark(img, j.fist[1] + 4, j.fist[2], true) end }), 400 },
  } },
  { "jump", {
    { base({ air = true, fl = { 55, -35 }, bl = { 15, -60 }, fa = { 60, 160 }, ba = { -30, 20 }, tie = "fly" }), 150 },
    { base({ air = true, fl = { 20, 6 }, bl = { -18, -40 }, fa = { 70, 70 }, ba = { -50, -10 }, tie = "fly" }), 150 },
  } },
  { "crouch", {
    { base({ fl = CROUCH_FL, bl = CROUCH_BL, fa = { 30, 130 }, ba = FIGHT_BA, lean = 1 }), 200 },
  } },
  { "hurt", {
    { base({ lean = -3, hdx = -2, hdy = 1, head = "hurt", fa = { -55, -110 }, ba = { -75, -140 }, tie = "sway",
             fl = { 18, 8 }, bl = { -18, -26 },
             fx = function(img, j)
               px(img, j.head[1] + 16, j.head[2] + 4, PAL.D); px(img, j.head[1] + 16, j.head[2] + 5, PAL.D)
               px(img, j.head[1] + 17, j.head[2] + 6, PAL.D)
             end }), 250 },
  } },
  { "ko", { -- knocked flat: flung back, bounce, lie still
    { base({ lean = -4, hdx = -3, hdy = 2, head = "hurt", fa = { -80, -150 }, ba = { -95, -160 }, tie = "fly",
             fl = { 30, 20 }, bl = { -4, -10 } }), 160 },
    { "lying_bounce", 90 },
    { "lying", 1200 },
  } },
  { "punch2", { -- 2nd hit of a punch chain: the rear hand crosses through while the front hand pulls back to guard
    { base({ fa = { 30, 130 }, ba = { -25, 70 }, lean = 0, head = "focus", tie = "back", fl = { 18, 6 }, bl = { -16, -22 } }), 60 },
    { base({ fa = { 30, 130 }, ba = { 86, 90 }, lean = 3, head = "focus", tie = "back", fl = { 24, 8 }, bl = { -22, -30 },
             fx = function(img, j) spark(img, j.torso[1] + 24, j.torso[2] + 3, true) end }), 110 },
    { base({ fa = { 30, 130 }, ba = { 84, 92 }, lean = 3, head = "focus", tie = "sway", fl = { 24, 8 }, bl = { -22, -30 } }), 70 },
    { base({ fa = { 30, 130 }, ba = FIGHT_BA, lean = 1 }), 80 },
  }, { from = { "punch", 2 } } },
  { "kick2", { -- 2nd hit of a kick chain: the rear knee drives up and snaps a front kick
    { base({ bl = { 82, -40 }, fl = { 8, 2 }, fa = { 30, 130 }, ba = FIGHT_BA, lean = -1, head = "focus", tie = "sway" }), 80 },
    { base({ bl = { 92, 90, 178 }, fl = { 2, -4 }, fa = { 20, 110 }, ba = { 60, 140 }, lean = -3, hdx = -1, head = "focus", tie = "back",
             fx = function(img, j) spark(img, j.hip[1] + 27, j.hip[2] - 1, true) end }), 140 },
    { base({ bl = { 90, 92, 178 }, fl = { 2, -4 }, fa = { 20, 110 }, ba = { 60, 140 }, lean = -3, hdx = -1, head = "focus", tie = "back" }), 80 },
    { base({ bl = { 55, -20 }, fl = { 8, 2 }, fa = { 30, 130 }, ba = FIGHT_BA, lean = -1, tie = "sway" }), 80 },
  }, { from = { "kick", 2 } } },
  { "uppercut", { -- punch-combo finisher: dip and coil, explode upward onto the toes, fist overhead
    { base({ fl = { 42, -16 }, bl = { -2, -44 }, dy = 3, lean = 1, fa = { 18, 150 }, ba = FIGHT_BA, head = "focus", tie = "sway" }), 70 },
    { base({ fl = { 14, 6 }, bl = { -14, -20 }, lean = 2, fa = { 138, 166 }, ba = { -40, 20 },
             head = "focus", tie = "fly",
             fx = function(img, j)
               smear(img, j.torso[1] + 7, j.torso[2] + 3, 17, 40, 138, 3)
               spark(img, j.fist[1] + 1, j.fist[2] - 3, true)
             end }), 120 },
    { base({ fl = { 14, 6 }, bl = { -14, -20 }, lean = 2, fa = { 146, 170 }, ba = { -40, 20 },
             head = "focus", tie = "fly" }), 100 },
    { base({ fa = { 60, 110 }, ba = FIGHT_BA, lean = 1, tie = "sway" }), 90 },
  }, { from = { "punch2", 2 } } },
  { "crescent", { -- kick-combo finisher: chamber, swing the straight leg up and over in a big arc, slam down
    { base({ fl = { 70, -30 }, bl = { -6, -10 }, fa = { 30, 130 }, ba = FIGHT_BA, lean = -1, head = "focus", tie = "sway" }), 70 },
    { base({ fl = { 145, 143, 225 }, bl = { -10, -14 }, lean = -5, hdx = -2, fa = { 20, 110 }, ba = { 70, 150 },
             head = "focus", tie = "fly",
             fx = function(img, j) smear(img, j.hip[1] + 2, j.hip[2] + 1, 24, 100, 147, 3) end }), 90 },
    { base({ fl = { 122, 120, 200 }, bl = { -10, -14 }, lean = -4, hdx = -1, fa = { 10, 100 }, ba = { 60, 140 },
             head = "focus", tie = "back",
             fx = function(img, j)
               smear(img, j.hip[1] + 2, j.hip[2] + 1, 24, 160, 125, 3)
               spark(img, j.hip[1] + 23, j.hip[2] - 12, true)
             end }), 140 },
    { base({ fl = { 70, 40, 110 }, bl = { -6, -12 }, lean = -2, fa = { 30, 130 }, ba = FIGHT_BA, tie = "sway" }), 90 },
    { base({ fa = { 30, 130 }, ba = FIGHT_BA, lean = -1 }), 80 },
  }, { from = { "kick2", 2 } } },
  { "roundhouse", { -- rage move: spin away from the camera with the knee chambered, then a high whipping kick
    { base({ fl = { 70, -40 }, bl = { -6, -10 }, fa = { 30, 130 }, ba = FIGHT_BA, head = "back", tie = "none", lean = -1 }), 80 },
    { base({ fl = { 112, 110, 192 }, bl = { -10, -14 }, lean = -4, hdx = -2, head = "focus", tie = "fly",
             fa = { 10, 100 }, ba = { 60, 140 },
             fx = function(img, j) spark(img, j.hip[1] + 25, j.hip[2] - 9, true); spark(img, j.hip[1] + 18, j.hip[2] - 16, false) end }), 170 },
    { base({ fl = { 60, -12, 75 }, bl = { -4, -9 }, fa = { 30, 130 }, ba = FIGHT_BA, lean = -1, tie = "sway" }), 110 },
  } },
  { "windmill", { -- rage ultimate: arms straight out, spinning (the game plays side, front, mirrored side, back)
    { base({ fa = { 90, 90 }, ba = { -90, -90 }, fl = { 24, 10 }, bl = { -24, -18 }, head = "focus", tie = "fly", lean = 0 }), 60 },
    { base({ fa = { 90, 90 }, ba = { -90, -90 }, fl = { 16, 8 }, bl = { -16, -8 }, head = "front", tieX = 5, tie = "sway" }), 60 },
    { base({ fa = { 90, 90 }, ba = { -90, -90 }, fl = { 16, 8 }, bl = { -16, -8 }, head = "back", tie = "none" }), 60 },
  } },
  { "shock", { -- electrocuted: jerks between two rigid poses, flashing normal / electric / x-ray, then smokes and falls charred
    { "shock_a", 60 }, { "shock_b", 60 }, { "shock_x", 60 }, { "shock_a2", 60 }, { "shock_b2", 60 }, { "shock_x2", 60 },
    { "shock_a", 60 }, { "shock_x", 60 }, { "shock_b2", 60 }, { "shock_a2", 60 }, { "shock_x2", 60 }, { "shock_b", 60 },
    { "shock_a", 60 }, { "shock_x", 60 }, { "shock_b2", 60 }, { "shock_x2", 60 },
    { "smoking", 220 }, { "smoking2", 220 }, { "charred_fall", 120 },
    { "charred", 1200 },
  } },
  { "poison", { -- sewer sludge: clutches his throat as he turns green, staggers, drops to his knees, collapses
    { "poison_1", 160 }, { "poison_2", 160 }, { "poison_1", 140 }, { "poison_3", 180 }, { "poison_4", 160 },
    { "poison_5", 220 }, { "poison_6", 120 }, { "poison_dead", 1200 },
  } },
}

local SHOCK_POSE2 = base({ air = true, lift = -1, fl = { 34, 40 }, bl = { -18, -10 }, fa = { 105, 165 }, ba = { -155, -120 },
                          head = "shock", tie = "fly", lean = 1 })
-- poison: hands at the throat, staggering, knees buckling
local POISON_POSES = {
  base({ fa = { 125, 215 }, ba = { 115, 205 }, head = "hurt", tie = "sway", lean = -1 }),
  base({ fa = { 125, 215 }, ba = { 115, 205 }, head = "hurt", tie = "sway", lean = -3, hdx = -1, fl = { 30, -6 }, bl = { -12, -30 } }),
  base({ fa = { 120, 210 }, ba = { 110, 200 }, head = "ko", tie = "sway", lean = 2, hdx = 1, fl = { 40, -12 }, bl = { -4, -40 } }),
  base({ fa = { 30, 20 }, ba = { 20, 10 }, head = "ko", tie = "hang", lean = 3, hdx = 2, hdy = 1, fl = { 60, -12 }, bl = { 8, -60 } }),
  base({ fa = { 15, 5 }, ba = { 10, 0 }, head = "ko", tie = "hang", lean = 3, hdx = 2, hdy = 2, fl = { 75, -15 }, bl = { 5, -80, -95 } }),
}
local SHOCK_POSE = base({ air = true, lift = -2, fl = { 26, 26 }, bl = { -26, -26 }, fa = { 130, 145 }, ba = { -130, -145 },
                          head = "shock", tie = "fly" })

-- Lying frame: the straight pose rotated onto its back, resting on the ground.
local function lying(raise, headName, ramp)
  local up = compose(base({ air = true, fl = { 2, 0 }, bl = { -2, 0 }, fa = { 8, 8 }, ba = { -8, -8 }, head = headName or "ko" }))
  local rot = L.rotateCCW(up)
  if ramp then rot = recolor(rot, ramp) end
  local img = Image(FW, FH, ColorMode.RGB)
  local shift = GROUND - L.bottomRow(rot) - (raise or 0)
  for x = 4, 60 do img:drawPixel(x, GROUND + 1, SHADOW) end
  img:drawImage(rot, Point(0, shift))
  if not ramp then spark(img, 10, GROUND - 16, false); spark(img, 16, GROUND - 19, false); spark(img, 22, GROUND - 16, false) end
  return img
end

local function frameImage(f)
  if f == "lying" then return lying(0) end
  if f == "lying_bounce" then return lying(3) end
  if f == "shock_a" then local img = compose(SHOCK_POSE); bolts(img, 0); return img end
  if f == "shock_b" then local img = recolor(compose(SHOCK_POSE), ELECTRIC); bolts(img, 1); return img end
  if f == "shock_x" then local img = recolor(compose(SHOCK_POSE), XRAY); bolts(img, 2); return img end
  if f == "shock_a2" then local img = compose(SHOCK_POSE2); bolts(img, 3); return img end
  if f == "shock_b2" then local img = recolor(compose(SHOCK_POSE2), ELECTRIC); bolts(img, 4); return img end
  if f == "shock_x2" then local img = recolor(compose(SHOCK_POSE2), XRAY); bolts(img, 5); return img end
  if f == "smoking" or f == "smoking2" then
    local img = recolor(compose(base({ fa = { 20, 10 }, ba = { -20, -10 }, head = "shock", tie = "hang", lean = -1 })), SOOT)
    smoke(img, f == "smoking" and 0 or 1); return img
  end
  if f == "charred_fall" then
    local img = recolor(compose(base({ lean = -4, hdx = -3, hdy = 2, head = "ko", fa = { -80, -150 }, ba = { -95, -160 }, tie = "fly",
                                       fl = { 30, 20 }, bl = { -4, -10 } })), SOOT)
    smoke(img, 2); return img
  end
  local pn = type(f) == "string" and f:match("^poison_(%d)$")
  if pn then
    local k = tonumber(pn)
    local img = compose(k == 6 and base({ lean = 4, hdx = 3, hdy = 3, head = "ko", fa = { 40, 30 }, ba = { 30, 20 }, tie = "hang",
                                          fl = { 80, -10 }, bl = { 10, -85, -95 } }) or POISON_POSES[k])
    img = tint(img, hex("6ad040"), math.min(0.75, 0.15 * k))
    bubbles(img, k, 20 + k * 3); return img
  end
  if f == "poison_dead" then
    local img = tint(lying(0, "ko"), hex("6ad040"), 0.8)
    bubbles(img, 7, GROUND - 12); bubbles(img, 8, GROUND - 6); return img
  end
  if f == "charred" then
    local img = lying(0, "ko", SOOT)
    for _, p in ipairs({ { 14, 44 }, { 18, 40 }, { 22, 43 }, { 30, 38 } }) do px(img, p[1], p[2], hex("8890a6")) end
    return img
  end
  return compose(f)
end

---------------------------------------------------------------- tweening
-- Fighting moves are authored as a few key poses. Between each pair of keys we generate in-between
-- frames by easing every joint angle (and lean / lift / breathing offsets) from one pose to the next,
-- like a tweening library but on the skeleton, so the result stays crisp pixel art. Each key keeps
-- most of its time; the in-betweens borrow the end of it, so move timing and hit windows don't change.
-- Moves that end on the ground also ease back toward the fighting stance.
local TWEEN = { punch = 2, kick = 2, punch2 = 2, kick2 = 2, crouchpunch = 2, crouchkick = 2, uppercut = 2, crescent = 2,
                roundhouse = 2, jumpkick = 2, jumppunch = 2, hurt = 0, turn = 0 }
local RECOVER = { punch = true, kick = true, punch2 = true, kick2 = true, crouchpunch = false, crouchkick = false, uppercut = true,
                  crescent = true, roundhouse = true }
local function smoothstep(t) return t * t * (3 - 2 * t) end
local function lerpPose(a, b, t)
  local r = {}
  for k, v in pairs(a) do r[k] = v end
  for k, v in pairs(b) do if r[k] == nil then r[k] = v end end
  for _, k in ipairs({ "fl", "bl", "fa", "ba" }) do
    local u, w = a[k], b[k]
    if u and w then
      local out = {}
      for i = 1, math.max(#u, #w) do
        if u[i] and w[i] then out[i] = u[i] + (w[i] - u[i]) * t else out[i] = nil end
      end
      r[k] = out
    end
  end
  for _, k in ipairs({ "lean", "dy", "lift", "hdx", "hdy", "tieX" }) do
    local u, w = a[k] or 0, b[k] or 0
    if a[k] or b[k] then r[k] = u + (w - u) * t end
  end
  for _, k in ipairs({ "head", "tie" }) do r[k] = (t < 0.5) and a[k] or b[k] end
  r.fx, r.under = nil, nil -- sparks and smears belong to the key frames only
  return r
end
local function animByName(name)
  for _, a in ipairs(ANIMS) do if a[1] == name then return a end end
end
local function tweened(anim)
  local steps, frames = TWEEN[anim[1]], anim[2]
  if not steps or steps == 0 then return frames end
  local keys = {}
  for i, f in ipairs(frames) do keys[i] = { f[1], f[2] } end
  -- chained hit: open with in-betweens that blend out of the previous hit's key pose,
  -- borrowing time from this move's first key (so its hit timing stays the same)
  local lead = {}
  local opt = anim[3]
  if opt and opt.from then
    local src = animByName(opt.from[1])
    local fromPose = src and src[2][opt.from[2]] and src[2][opt.from[2]][1]
    if type(fromPose) == "table" and type(keys[1][1]) == "table" then
      local each = math.max(17, math.floor(keys[1][2] * 0.6 / steps))
      for k = 1, steps do lead[#lead + 1] = { lerpPose(fromPose, keys[1][1], smoothstep(k / (steps + 1))), each } end
      keys[1][2] = math.max(17, keys[1][2] - each * steps)
    end
  end
  if RECOVER[anim[1]] then keys[#keys + 1] = { base({}), 0, recover = true } end
  local out = {}
  for i = 1, #keys - 1 do
    local a, b = keys[i], keys[i + 1]
    if type(a[1]) ~= "table" or type(b[1]) ~= "table" or a[1].air ~= b[1].air then
      out[#out + 1] = { a[1], a[2] }
    else
      local share = b.recover and 0.5 or 0.45
      local tweenTime = math.max(steps * 17, math.floor(a[2] * share))
      local hold = math.max(17, a[2] - tweenTime)
      out[#out + 1] = { a[1], hold }
      local each = math.max(17, math.floor((a[2] - hold) / steps))
      for k = 1, steps do out[#out + 1] = { lerpPose(a[1], b[1], smoothstep(k / (steps + 1))), each } end
    end
  end
  if not keys[#keys].recover then out[#out + 1] = { keys[#keys][1], keys[#keys][2] } end
  for i = #lead, 1, -1 do table.insert(out, 1, lead[i]) end
  return out
end

---------------------------------------------------------------- build sprite
local function buildSprite(anims, name, file)
  local spr = Sprite(FW, FH, ColorMode.RGB)
  spr.layers[1].name = name
  local frameNo, ranges = 0, {}
  for _, anim in ipairs(anims) do
    local first = frameNo + 1
    for _, f in ipairs(tweened(anim)) do
      frameNo = frameNo + 1
      if frameNo > 1 then spr:newEmptyFrame(frameNo) end
      spr:newCel(spr.layers[1], frameNo, frameImage(f[1]), Point(0, 0))
      spr.frames[frameNo].duration = f[2] / 1000
    end
    ranges[#ranges + 1] = { anim[1], first, frameNo }
  end
  -- Tags are added after all frames exist; appending frames would stretch them.
  for _, r in ipairs(ranges) do
    local tag = spr:newTag(r[2], r[3])
    tag.name = r[1]
  end
  spr:saveAs(outDir .. "/" .. file)
  spr:close()
end

buildSprite(ANIMS, "hero", "hero.aseprite")

---------------------------------------------------------------- THOM.EXE (the evil AI clone sub-boss)
do
  local saved, savedSel = {}, {}
  for k, v in pairs(PAL) do saved[k] = v end
  for k, v in pairs(SEL) do savedSel[k] = v end
  HAIR.clone = { "ff6f8e", "5a2a4a", "2e1a36", "1e1228", "140a1c", "08040e" }
  setHair("clone")
  PAL.S, PAL.s, PAL.z = hex("b8c4d8"), hex("8a96b0"), hex("5e6a88")        -- cold synthetic skin
  PAL.W, PAL.u, PAL.w, PAL.v = hex("2e3248"), hex("40465e"), hex("1e2232"), hex("12141e") -- black shirt
  PAL.T, PAL.r, PAL.t = hex("3cffe0"), hex("c0fff4"), hex("1aa898")         -- glowing cyan tie
  PAL.P, PAL.q, PAL.p, PAL.o = hex("3a2a50"), hex("2a1e3c"), hex("22182e"), hex("160f20")
  PAL.G, PAL.n, PAL.K = hex("ff3c5a"), hex("ff9cb0"), hex("ffffff")         -- red glowing glasses
  PAL.c, PAL.m = hex("ff3c5a"), hex("5e6a88")
  sel("Wuwvc", hex("05060c")); sel("rTt", hex("0a3a3a")); sel("SszmK", hex("1c2238"))
  buildSprite(ANIMS, "clone", "clone.aseprite")
  for k, v in pairs(saved) do PAL[k] = v end
  for k, v in pairs(savedSel) do SEL[k] = v end
end

if app.params["variants"] then
  -- One idle frame per hair color, side by side, for picking a look.
  local names = { "midnight", "platinum", "ginger", "violet", "brown" }
  local sheet = Image(FW * #names, FH, ColorMode.RGB)
  for i, name in ipairs(names) do
    setHair(name)
    sheet:drawImage(compose(base({})), Point((i - 1) * FW, 0))
  end
  sheet:saveAs(outDir .. "/hair_variants.png")
end

---------------------------------------------------------------- the CEO (rescued in the final level)
setHair("platinum")
local CEO_HEAD = {
  "...............",
  ".....eeeeee....",
  "...eeHHhhHHe...",
  "..eHHHhjjhHHe..",
  ".eHHHSSSSSSHe..",
  ".eHHSSSSSSSSSe.",
  "eHHdSSSSSSSSS..",
  "eHHdSSSSKKKKS..",
  "edHHsSSSSSSSS..",
  "edHzzSSSnKSSS..",
  "eHHzsSSSSSSSSSS",
  ".eHzsSSSSSSSs..",
  ".eHzzsSddddS...",
  "..eHzsSSmmSs...",
  "...ezzsSSSSs...",
  ".....zsSSs.....",
}
HEADS = {
  head = CEO_HEAD,
  gag = variant(CEO_HEAD, { [10] = "edHzzSSSKKSSS..", [14] = "..eHzsnnnnnn..." }),
  happy = variant(CEO_HEAD, { [14] = "..eHzsSmSSmSs..", [15] = "...ezzsSmmSs..." }),
}
-- navy suit, gold tie and pocket square
PAL.W, PAL.u, PAL.w, PAL.v = hex("3e4878"), hex("525e94"), hex("2a3258"), hex("1c2240")
PAL.c, PAL.r, PAL.T, PAL.t = hex("ffd23c"), hex("fff0a0"), hex("ffd23c"), hex("c08a1c")
PAL.B, PAL.b = hex("1c1418"), hex("5a4a52")
sel("Wuwvc", hex("10142a")); sel("rTt", hex("4a3208"))
local ROPE1, ROPE2 = hex("d8a868"), hex("8a6236")
local CHAIR_PAL = { A = hex("8e2a3a"), a = hex("5e1a2a"), l = hex("c44a5a"), M = hex("5c6680") }
local CHAIR_SEL = { A = hex("2a0810"), a = hex("2a0810"), l = hex("2a0810"), M = hex("161a2e") }

local function tied(k)
  return base({
    fl = { 88, 2 }, bl = { 84, -2 }, fa = { -40, -20 }, ba = { -50, -30 }, head = "gag", tie = "hang",
    lean = (k == 1) and 1 or 0, hdx = (k == 1) and 1 or 0,
    under = function(img, j) -- executive chair behind him
      local hx, hy = j.hip[1], j.hip[2]
      local chair = L.layer()
      L.rrect(chair, hx - 12, hy - 30, 21, 32, 5, "A", "a", "l")
      L.rrect(chair, hx - 14, hy - 1, 30, 6, 2, "A", "a", "l")
      L.capsule(chair, hx + 1, hy + 5, hx + 1, GROUND - 2, 1.2, "M", "M")
      L.capsule(chair, hx - 8, GROUND - 1, hx + 10, GROUND - 1, 1.0, "M", "M")
      L.stamp(img, chair, CHAIR_PAL, CHAIR_SEL, OL, "full")
    end,
    fx = function(img, j) -- ropes around chest and arms
      local tx, ty = j.torso[1], j.torso[2]
      for _, y in ipairs({ ty + 6, ty + 11 }) do
        for x = tx - 3, tx + 15 do px(img, x, y, ((x + y) % 3 == 0) and ROPE2 or ROPE1); px(img, x, y + 1, ROPE2) end
      end
    end,
  })
end

local CEO_ANIMS = {
  { "tied", { { tied(0), 380 }, { tied(1), 380 } } },
  { "freed", { { base({ head = "happy" }), 400 } } },
  { "cheer", { { base({ head = "happy", fa = { 125, 150 }, ba = { 165, 178 }, dy = -1 }), 220 },
               { base({ head = "happy", fa = { 100, 135 }, ba = { 140, 165 } }), 220 } } },
}
buildSprite(CEO_ANIMS, "ceo", "ceo.aseprite")

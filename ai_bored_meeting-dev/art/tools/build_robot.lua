-- Builds the enemy robots in Aseprite (v2: 64x64 cells, matches the v4 hero).
-- Run: Aseprite.exe -b --script-param out=<dir> --script-param tools=<dir> --script build_robot.lua
-- Writes robot.aseprite (OfficeBot), manager.aseprite (ManagerBot, suited, with a tie)
-- and intern.aseprite (AssistantBot, the weakest one: a full-size coworker bot with a sleek bob,
-- blouse collar and pencil skirt). All of them ride roller skates.

local tools = app.params["tools"] or app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
local L = dofile(app.fs.joinPath(tools, "lib_pixel.lua"))
local hex = L.hex
local outDir = app.params["out"] or "."
local FW, FH, GROUND = 64, 64, 61

local BASE = {
  W = "fbfcff", u = "dde4f2", w = "a9b2cc", v = "767c9e",   -- shell
  c = "3cffe0", C = "1aa898",                               -- teal accents
  k = "1c2132", K = "2c3348",                               -- screen
  r = "ff3c5a", R = "a81838", O = "ffffff",                 -- eye
  m = "9ea8be", M = "5c6680",                               -- claws / bolts
  f = "ffffff", y = "7fd4ff", b = "2a8cff",                 -- thruster / zap
  Y = "ffd23c", T = "ec1846", t = "8e1238",                 -- sparks, tie
  h = "4a2a5e", H = "7a4c96", j = "2e1a3c",                 -- AssistantBot's hair and skirt
}
local MANAGER = { W = "5a6280", u = "4a5170", w = "3a3f5a", v = "2a2e44", c = "ffd23c", C = "c08a1c" }
local INTERN = { W = "f6eaf6", u = "fff6fc", w = "cdb0d8", v = "8e6aa0", c = "ff6fb0", C = "b83a7a",
                 r = "ff6fb0", R = "b83a7a" }

local function palette(over)
  local pal = {}
  for k, v in pairs(BASE) do pal[k] = hex((over and over[k]) or v) end
  return pal
end
local function selFor(over)
  local sel = {}
  local function s(chars, c) for ch in chars:gmatch(".") do sel[ch] = hex(c) end end
  s("WuwvmM", over and "10121e" or "232842")
  s("cC", over and "4a3208" or "0a3a3a")
  s("kKrRO", "0a0e1a")
  s("Tt", "4a0c28")
  s("hHj", "1a0e24")
  return sel
end
local OL = hex("161a2e")
local SHADOW = hex("111d35", 80)

-- One robot frame. o: dy (bob), eye ("idle"|"angry"|"x"), arm ("idle"|"back"|"strike"|"none"),
-- legs = { near = {thigh, shin}, far = {thigh, shin} } joint angles (0 = down, + = forward),
-- lean, tie (manager), fallen (lying on its back), fx(img, j). sc scales the whole robot.
local function dir(a)
  local r = math.rad(a)
  return math.sin(r), math.cos(r)
end
local function compose(o, pal, sel, sc)
  sc = sc or 1
  local function S(n) return math.floor(n * sc + 0.5) end
  local legLen = S(4)
  local cx = 31 + (o.lean or 0)
  -- the body rides on short struts and roller skates: top of head = ground - (body + struts + skate)
  local top = GROUND - S(33) - legLen * 2 - S(5) + (o.dy or 0)
  local farLeg, nearLeg, far, body, head, near = L.layer(), L.layer(), L.layer(), L.layer(), L.layer(), L.layer()

  -- metal struts ending in roller-skate boots; wheel hubs rotate with o.spin (0..3)
  local legs = o.legs or { near = { 4, 4 }, far = { -4, -4 } }
  local function skate(lay, hx, a, isNear)
    local hy = top + S(32)
    local tx, ty = dir(a[1])
    local kx, ky = hx + tx * legLen, hy + ty * legLen
    local sx, sy = dir(a[2])
    local ax, ay = kx + sx * legLen, ky + sy * legLen
    L.capsule(lay, hx, hy, kx, ky, 1.5 * sc + 0.2, isNear and "m" or "M", "M")
    L.capsule(lay, kx, ky, ax, ay, 1.4 * sc + 0.2, isNear and "m" or "M", "M")
    local wy = ay + math.max(3, S(4))
    local spin = o.spin or 0
    local wheels = { ax - S(1), ax + S(5) }
    if o.front then -- seen from the front: a narrow boot over one wheel
      L.rrect(lay, ax - S(2), ay - S(1), S(5), math.max(3, S(4)), 1, isNear and "W" or "w", "v", isNear and "u" or nil)
      wheels = { ax + 0.5 }
    else
      L.rrect(lay, ax - S(3), ay - S(1), S(10), math.max(3, S(4)), 1, isNear and "W" or "w", "v", isNear and "u" or nil)
      L.set(lay, ax + S(6), ay, "c") -- toe light
    end
    for _, wx in ipairs(wheels) do
      L.disc(lay, wx, wy, 1.4 * sc + 0.5, "k", "K")
      local hub = ({ { 0, -1 }, { 1, 0 }, { 0, 1 }, { -1, 0 } })[spin % 4 + 1]
      L.set(lay, wx + hub[1], wy + hub[2], "m")
    end
  end
  skate(farLeg, cx - S(3), legs.far, false)
  skate(nearLeg, cx + S(3), legs.near, true)

  -- far arm, mostly hidden behind the body
  L.capsule(far, cx - S(4), top + S(23), cx - S(9), top + S(29), 2.0 * sc, "w", "v")

  -- body + neck + chest band
  L.rrect(body, cx - S(3), top + S(16), S(7), S(4), 1, "v", "v")
  if o.fem then
    L.rrect(body, cx - S(7), top + S(19), S(15), S(10), S(4), "W", "w", "u")      -- blouse
    L.grid(body, { "O...O", ".O.O.", "..c.." }, cx - 2, top + S(19))                 -- collar
    L.rrect(body, cx - S(8), top + S(27), S(17), S(6), S(2), "h", "j", "H")         -- pencil skirt
    for x = cx - S(6), cx + S(6) do L.set(body, x, top + S(27), "c") end              -- belt
  else
    L.rrect(body, cx - S(8), top + S(19), S(17), S(14), S(5), "W", "w", "u")
    L.rrect(body, cx - S(6), top + S(24), S(13), math.max(2, S(3)), 1, "c", "C")
  end
  if o.tie then
    L.grid(body, { "tT", "TT", "Tt", "TT", ".T" }, cx + S(3), top + S(20))
  end
  if o.badge then -- intern lanyard badge
    L.grid(body, { "c.", ".c", "YY", "YY" }, cx + S(2), top + S(19))
  end

  -- head: shell, screen, eye, ear bolt, antenna
  L.capsule(head, cx, top + 1, cx, top - S(5), 0.8, "m", "M")
  L.disc(head, cx, top - S(6), 1.7 * sc + 0.2, o.eye == "angry" and "r" or "c", o.eye == "angry" and "R" or "C")
  L.rrect(head, cx - S(11), top, S(23), S(17), S(5), "W", "w", "u")
  L.rrect(head, cx - S(8), top + S(3), S(17), S(11), S(2), "k", "k")
  for y = top + S(4), top + S(12), 2 do for x = cx - S(7), cx + S(7) do L.set(head, x, y, "K") end end
  if o.fem then
    L.rrect(head, cx - S(12), top - S(2), S(20), S(6), S(3), "h", "j", "H")           -- crown
    L.rrect(head, cx - S(14), top, S(7), S(19), S(2), "h", "j", "H")                  -- bob falling to the jaw
    if o.front then L.rrect(head, cx + S(8), top, S(7), S(19), S(2), "h", "j", "H")
    else L.capsule(head, cx - S(3), top + S(2), cx + S(9), top + S(3), 1.6 * sc, "h", "j") end -- side-swept bangs
  end
  L.rrect(head, cx - S(13), top + S(6), math.max(2, S(3)), S(6), 1, "m", "M")
  if o.fem then L.set(head, cx - S(12), top + S(14), "Y"); L.set(head, cx - S(12), top + S(15), "Y") end -- earring
  local ex, ey = cx + (o.front and 0 or S(4)), top + S(8)
  if o.front then L.rrect(head, cx + S(11), top + S(6), math.max(2, S(3)), S(6), 1, "m", "M") end
  if o.eye == "x" then
    local r = math.max(1, S(2))
    for k = -r, r do L.set(head, ex + k, ey + k, "r"); L.set(head, ex + k, ey - k, "r") end
  elseif o.eye == "angry" then
    L.disc(head, ex, ey, 3.4 * sc, "r", "R"); L.disc(head, ex + 0.5, ey - 0.5, 1.4 * sc, "O", "O")
    for k = -S(4), S(3) do L.set(head, ex + k, ey - S(4) - math.floor((k + S(4)) / 4), "r") end
  else
    L.disc(head, ex, ey, 2.6 * sc, "r", "R"); L.set(head, ex + 1, ey - 1, "O")
  end
  if o.fem and o.eye ~= "x" then
    for k = -1, 2 do L.set(head, ex + k, ey - S(4), "O") end
    L.set(head, ex + S(3), ey - S(5), "O")
  end

  -- near arm with a robot fist
  local sx, sy = cx + S(2), top + S(22)
  local hx, hy
  if o.arm == "strike" then
    L.capsule(near, sx, sy, sx + S(16), sy, 2.2 * sc, "W", "w", "u"); hx, hy = sx + S(18), sy
  elseif o.arm == "back" then
    L.capsule(near, sx, sy, sx - S(7), sy + S(4), 2.2 * sc, "W", "w", "u"); hx, hy = sx - S(9), sy + S(5)
  elseif o.arm ~= "none" then
    L.capsule(near, sx, sy, sx + S(6), sy + S(6), 2.2 * sc, "W", "w", "u"); hx, hy = sx + S(8), sy + S(7)
  end
  if hx then -- robot hand: a metal wrist cuff, a round mitten fist with a highlight, and a little thumb
    L.capsule(near, hx - S(2), hy, hx - S(1), hy, 1.7 * sc, "M", "M")
    L.disc(near, hx + S(1), hy, 2.5 * sc, "m", "M")
    L.capsule(near, hx, hy - S(2), hx + S(2), hy - S(3), 0.9 * sc, "m", "M")
    L.set(near, hx + S(1), hy - S(1), "W")
  end

  local img = Image(FW, FH, ColorMode.RGB)
  for x = -S(11), S(11) do
    img:drawPixel(cx + 1 + x, GROUND + 1, SHADOW)
    if math.abs(x) < S(9) then img:drawPixel(cx + 1 + x, GROUND + 2, SHADOW) end
  end
  -- snap the lowest wheel onto the ground line (its outline lands on GROUND), like Thom's feet
  local off = 0
  if not o.fallen then off = (GROUND - 1) - math.max(farLeg.maxY, nearLeg.maxY) end
  L.stamp(img, farLeg, pal, sel, OL, "full", 0, off)
  L.stamp(img, far, pal, sel, OL, "full", 0, off)
  L.stamp(img, nearLeg, pal, sel, OL, "full", 0, off)
  L.stamp(img, body, pal, sel, OL, "full", 0, off)
  L.stamp(img, head, pal, sel, OL, "full", 0, off)
  L.stamp(img, near, pal, sel, OL, "full", 0, off)
  if o.fallen then img = L.rotateCCW(img); local out = Image(FW, FH, ColorMode.RGB)
    out:drawImage(img, Point(0, GROUND - L.bottomRow(img))); img = out end
  if o.fx then o.fx(img, { hand = { hx, hy and hy + off }, head = { cx, top + off } }, pal) end
  return img
end

local function px(img, x, y, c)
  x, y = math.floor(x + 0.5), math.floor(y + 0.5)
  if x >= 0 and y >= 0 and x < FW and y < FH then img:drawPixel(x, y, c) end
end
local function zap(img, j, pal)
  local x0, y0 = j.hand[1] + 3, j.hand[2]
  for i = 0, 10 do
    local yy = y0 + ((i % 4 < 2) and -1 or 1) * (i % 2)
    px(img, x0 + i, yy, pal.f); px(img, x0 + i, yy - 1, pal.y)
  end
  for _, p in ipairs({ { 11, -3 }, { 12, 2 }, { 9, -4 }, { 13, 0 } }) do px(img, x0 + p[1], y0 + p[2], pal.y) end
end
local function sparks(img, cx, cy, pal)
  for _, p in ipairs({ { 0, -2 }, { -2, 0 }, { 2, 0 }, { 0, 2 }, { -3, -3 }, { 3, -3 }, { 3, 3 } }) do
    px(img, cx + p[1], cy + p[2], pal.Y)
  end
  px(img, cx, cy, pal.O)
end

-- Skating cycle: glide on both skates, push off with the far skate, glide, push with the near one.
local SKATE = {
  { near = { 6, 6 }, far = { -4, -4 } },
  { near = { 8, 8 }, far = { -30, -30 } },
  { near = { 4, 4 }, far = { -6, -6 } },
  { near = { -28, -28 }, far = { 2, 2 } },
}
local function anims(tie, badge, fem)
  local function b(t) t.tie = tie; t.badge = badge; t.fem = fem; return t end
  return {
    { "move", {
      { b({ legs = SKATE[1], spin = 0, lean = 1 }), 120 },
      { b({ legs = SKATE[2], spin = 1, lean = 2, dy = 1 }), 120 },
      { b({ legs = SKATE[3], spin = 2, lean = 1 }), 120 },
      { b({ legs = SKATE[4], spin = 3, lean = 2, dy = 1 }), 120 },
    } },
    { "turn", {
      { b({ front = true, legs = { near = { 0, 0 }, far = { 0, 0 } }, arm = "none" }), 90 },
    } },
    { "attack", {
      { b({ eye = "angry", arm = "back", lean = -2, legs = { near = { 20, 20 }, far = { -20, -20 } } }), 260 },
      { b({ eye = "angry", arm = "strike", lean = 2, legs = { near = { 24, 24 }, far = { -24, -24 } }, fx = zap }), 200 },
    } },
    { "hurt", {
      { b({ eye = "x", lean = -3, legs = { near = { -14, -14 }, far = { 12, 12 } }, spin = 1,
            fx = function(img, j, pal) sparks(img, j.head[1] + 9, j.head[2] - 3, pal) end }), 220 },
    } },
    { "dead", {
      { b({ eye = "x", dy = 3, lean = -3, arm = "none", legs = { near = { 30, 30 }, far = { -30, -30 } }, spin = 2,
            fx = function(img, j, pal) sparks(img, j.head[1] - 8, j.head[2] + 4, pal); sparks(img, j.head[1] + 12, j.head[2] + 14, pal) end }), 150 },
      { b({ eye = "x", arm = "none", fallen = true, legs = { near = { 40, 10 }, far = { 20, -10 } },
            fx = function(img, j, pal) sparks(img, 20, GROUND - 14, pal) end }), 300 },
    } },
  }
end

local function build(file, over, tie, sc, badge, fem)
  local pal, sel = palette(over), selFor(over)
  local spr = Sprite(FW, FH, ColorMode.RGB)
  spr.layers[1].name = "robot"
  local frameNo, ranges = 0, {}
  for _, anim in ipairs(anims(tie, badge, fem)) do
    local first = frameNo + 1
    for _, f in ipairs(anim[2]) do
      frameNo = frameNo + 1
      if frameNo > 1 then spr:newEmptyFrame(frameNo) end
      spr:newCel(spr.layers[1], frameNo, compose(f[1], pal, sel, sc), Point(0, 0))
      spr.frames[frameNo].duration = f[2] / 1000
    end
    ranges[#ranges + 1] = { anim[1], first, frameNo }
  end
  for _, r in ipairs(ranges) do
    local tag = spr:newTag(r[2], r[3])
    tag.name = r[1]
  end
  spr:saveAs(outDir .. "/" .. file)
  spr:close()
end

build("robot.aseprite", nil, false)
build("manager.aseprite", MANAGER, true)
-- AssistantBot: the weakest robot, a full-size coworker: lilac shell, plum bob and pencil skirt, ID badge.
build("intern.aseprite", INTERN, false, 1, true, true)

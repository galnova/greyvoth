-- Builds the final boss, THE CHAIRMAN: an AI exec in a jet-powered executive chair (96x96 cells).
-- Run: Aseprite.exe -b --script-param out=<dir> --script-param tools=<dir> --script build_boss.lua

local tools = app.params["tools"] or app.fs.filePath(debug.getinfo(1, "S").source:sub(2))
local L = dofile(app.fs.joinPath(tools, "lib_pixel.lua"))
local hex = L.hex
local outDir = app.params["out"] or "."
local FW, FH, GROUND = 96, 96, 93

local PAL = {}
for k, v in pairs({
  A = "8e2a3a", a = "5e1a2a", l = "c44a5a",                   -- leather chair
  g = "3a4058", G = "262a3e", h = "5a6280",                   -- monitor shell
  Y = "ffd23c", y = "c08a1c",                                 -- gold trim
  k = "0e1220", K = "1c2132",                                 -- screen
  r = "ff3c5a", R = "a81838", O = "ffffff", e = "ffb0c0",     -- eyes
  N = "2a3050", n = "1c2038", j = "3e4670",                   -- suit
  W = "fffaf2", w = "c8cee0", T = "ec1846", t = "8e1238",     -- shirt, tie
  m = "9ea8be", M = "5c6680",                                 -- robot hands, metal
  f = "ffffff", c = "7fd4ff", b = "2a8cff",                   -- jets
  s = "3cffe0",                                               -- static
}) do PAL[k] = hex(v) end
local SEL = {}
local function sel(chars, c) for ch in chars:gmatch(".") do SEL[ch] = hex(c) end end
sel("Aal", "2a0810"); sel("gGh", "0a0c18"); sel("Yy", "4a3208"); sel("kKrROes", "05070e")
sel("Nnj", "0a0c18"); sel("WwTt", "2c3150"); sel("mM", "1a1e30")
local OL = hex("0e1020")
local SHADOW = hex("111d35", 80)

-- o: dy, eyes ("idle"|"charge"|"laser"|"hurt"|"dead"), arms ("rest"|"throw"|"wide"), jet (1|2), crack
local function compose(o)
  local cx, cy = 46, 14 + (o.dy or 0)
  local chair, jets, armFar, body, head, armNear = L.layer(), L.layer(), L.layer(), L.layer(), L.layer(), L.layer()

  -- chair: tall tufted back, seat, armrests, jets
  L.rrect(chair, cx - 22, cy + 6, 34, 58, 8, "A", "a", "l")
  for y = cy + 16, cy + 52, 9 do for x = cx - 16, cx + 6, 8 do L.set(chair, x, y, "a"); L.set(chair, x + 1, y - 1, "l") end end
  L.rrect(chair, cx - 22, cy + 58, 50, 9, 3, "A", "a", "l")
  L.rrect(chair, cx - 4, cy + 50, 30, 5, 2, "a", "a", "A")
  L.rrect(chair, cx - 14, cy + 66, 6, 6, 1, "M", "M", "m")
  L.rrect(chair, cx + 14, cy + 66, 6, 6, 1, "M", "M", "m")
  local fl = o.jet == 2 and 10 or 7
  for _, jx in ipairs({ cx - 11, cx + 17 }) do
    L.capsule(jets, jx, cy + 72, jx, cy + 72 + fl, 3, "c", "b")
    L.capsule(jets, jx, cy + 73, jx, cy + 70 + fl, 1.4, "f", "f")
  end

  -- far arm
  if o.arms == "wide" then L.capsule(armFar, cx - 2, cy + 36, cx - 20, cy + 30, 3.5, "n", "n")
  else L.capsule(armFar, cx - 2, cy + 36, cx + 6, cy + 50, 3.5, "n", "n") end

  -- suited body: jacket, lapels, shirt V, tie
  L.rrect(body, cx - 12, cy + 30, 30, 26, 8, "N", "n", "j")
  L.grid(body, {
    "....WWWWWW....",
    ".....WTTW.....",
    "..jN.WTTW.Nj..",
    "..jNN.TT.NNj..",
    "...jN.TT.Nj...",
    "...jNNTTNNj...",
    "....jN.TNj....",
    "....jNNtNj....",
  }, cx - 5, cy + 30)
  L.set(body, cx + 10, cy + 40, "Y")

  -- monitor head with gold trim and an angry two-eyed face
  L.rrect(head, cx - 18, cy - 8, 42, 34, 6, "g", "G", "h")
  L.rrect(head, cx - 14, cy - 4, 34, 24, 3, "k", "k")
  for y = cy - 3, cy + 18, 2 do for x = cx - 13, cx + 18 do L.set(head, x, y, "K") end end
  for x = cx - 12, cx + 18 do L.set(head, x, cy + 24, "Y") end
  L.rrect(head, cx - 2, cy + 25, 10, 5, 1, "M", "M", "m")
  local function eye(ex, ey)
    if o.eyes == "dead" then
      for i = -2, 2 do L.set(head, ex + i, ey + i, "R"); L.set(head, ex + i, ey - i, "R") end
    elseif o.eyes == "hurt" then
      for i = -3, 3 do L.set(head, ex + i, ey, "r") end
    elseif o.eyes == "charge" or o.eyes == "laser" then
      L.disc(head, ex, ey, 4, "e", "r"); L.disc(head, ex, ey, 2.2, "O", "O")
    else
      L.disc(head, ex, ey, 3.4, "r", "R"); L.disc(head, ex + 1, ey - 1, 1.2, "O", "O")
    end
  end
  eye(cx - 3, cy + 8); eye(cx + 11, cy + 8)
  if o.eyes ~= "dead" then
    for i = 0, 6 do L.set(head, cx - 7 + i, cy + 1 + math.floor(i / 3), "r"); L.set(head, cx + 7 + i, cy + 3 - math.floor(i / 3), "r") end
    if o.eyes == "laser" or o.eyes == "charge" then for x = cx - 2, cx + 10 do L.set(head, x, cy + 15, "r") end
    else for x = cx, cx + 8 do L.set(head, x, cy + 15 + ((x == cx or x == cx + 8) and 0 or 1), "r") end end
  end
  if o.eyes == "hurt" or o.crack then
    for _, p in ipairs({ { -10, 0 }, { -6, 14 }, { 14, 2 }, { 4, 17 }, { 16, 12 } }) do
      L.set(head, cx + p[1], cy + p[2], "s"); L.set(head, cx + p[1] + 1, cy + p[2], "s")
    end
  end
  if o.crack then
    for i = 0, 10 do L.set(head, cx + 2 + i - (i % 3), cy - 3 + i * 2, "O") end
  end

  -- near arm
  local hx, hy
  if o.arms == "throw" then
    L.capsule(armNear, cx + 8, cy + 36, cx + 14, cy + 18, 3.6, "N", "n", "j")
    L.capsule(armNear, cx + 14, cy + 18, cx + 24, cy + 10, 3.2, "N", "n", "j")
    hx, hy = cx + 27, cy + 8
  elseif o.arms == "wide" then
    L.capsule(armNear, cx + 8, cy + 36, cx + 24, cy + 30, 3.6, "N", "n", "j")
    hx, hy = cx + 28, cy + 29
  else
    L.capsule(armNear, cx + 8, cy + 36, cx + 16, cy + 46, 3.6, "N", "n", "j")
    L.capsule(armNear, cx + 16, cy + 46, cx + 24, cy + 48, 3.2, "N", "n", "j")
    hx, hy = cx + 27, cy + 48
  end
  L.disc(armNear, hx - 2, hy, 2.2, "W", "w")
  L.disc(armNear, hx + 1, hy, 3, "m", "M")

  local img = Image(FW, FH, ColorMode.RGB)
  for x = -22, 22 do
    img:drawPixel(cx + 3 + x, GROUND, SHADOW)
    if x > -18 and x < 18 then img:drawPixel(cx + 3 + x, GROUND + 1, SHADOW) end
  end
  L.stamp(img, jets, PAL, SEL, OL, "none")
  L.stamp(img, chair, PAL, SEL, OL, "full")
  L.stamp(img, armFar, PAL, SEL, OL, "full")
  L.stamp(img, body, PAL, SEL, OL, "soft")
  L.stamp(img, head, PAL, SEL, OL, "full")
  L.stamp(img, armNear, PAL, SEL, OL, "full")
  if o.arms == "throw" then
    -- memo in hand
    for y = -4, 0 do for x = 0, 6 do img:drawPixel(hx + x - 2, hy + y - 3, PAL.W) end end
    for x = 0, 6 do img:drawPixel(hx + x - 2, hy - 8, OL) end
  end
  return img
end

local ANIMS = {
  { "idle", { { { dy = 0, jet = 1 }, 200 }, { { dy = 1, jet = 2 }, 200 }, { { dy = 2, jet = 1 }, 200 }, { { dy = 1, jet = 2 }, 200 } } },
  { "charge", { { { eyes = "charge", arms = "wide", dy = 0, jet = 2 }, 90 }, { { eyes = "charge", arms = "wide", dy = 1, jet = 1 }, 90 } } },
  { "laser", { { { eyes = "laser", arms = "wide", dy = 0, jet = 2 }, 100 } } },
  { "throw", { { { arms = "throw", dy = -1, jet = 2 }, 220 }, { { arms = "rest", dy = 1, jet = 1 }, 160 } } },
  { "hurt", { { { eyes = "hurt", dy = 2, jet = 1 }, 240 } } },
  { "dead", { { { eyes = "dead", crack = true, dy = 6, jet = 1, arms = "wide" }, 300 }, { { eyes = "dead", crack = true, dy = 14, arms = "rest" }, 600 } } },
}

local spr = Sprite(FW, FH, ColorMode.RGB)
spr.layers[1].name = "boss"
local frameNo, ranges = 0, {}
for _, anim in ipairs(ANIMS) do
  local first = frameNo + 1
  for _, f in ipairs(anim[2]) do
    frameNo = frameNo + 1
    if frameNo > 1 then spr:newEmptyFrame(frameNo) end
    spr:newCel(spr.layers[1], frameNo, compose(f[1]), Point(0, 0))
    spr.frames[frameNo].duration = f[2] / 1000
  end
  ranges[#ranges + 1] = { anim[1], first, frameNo }
end
for _, r in ipairs(ranges) do
  local tag = spr:newTag(r[2], r[3])
  tag.name = r[1]
end
spr:saveAs(outDir .. "/boss.aseprite")

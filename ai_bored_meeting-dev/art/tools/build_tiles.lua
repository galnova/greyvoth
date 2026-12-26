-- Builds the 16-bit office tileset in Aseprite (v2: scaled for the 54px-tall v4 hero).
-- Run: Aseprite.exe -b --script-param out=<dir> [--script-param hero=<hero.aseprite>] --script build_tiles.lua
-- Wall/floor textures are 16x16 and tile seamlessly; props are drawn at their real size.
-- Pieces are shelf-packed into the sheet automatically. Writes tileset.aseprite,
-- tileset.png, tileset.json (name -> rect) and mockup.png (a sample room).
--
-- Room layout these pieces are drawn for (384x216 screen):
--   0-15 ceiling | 16-111 wall | 112-127 rail | 128-151 wainscot | 152-167 baseboard | 168 floor top

local outDir = app.params["out"] or "."
local heroPath = app.params["hero"]
local SHEET_W = 512

local function hex(s, a)
  return app.pixelColor.rgba(tonumber(s:sub(1, 2), 16), tonumber(s:sub(3, 4), 16),
                             tonumber(s:sub(5, 6), 16), a or 255)
end

local C = {}
for k, v in pairs({
  wall1 = "eee3c8", wall2 = "dccdab", wall3 = "c6b592", wall4 = "a08e6c", wall5 = "7a6a50",
  wsc1 = "8e9aba", wsc2 = "707c9e", wsc3 = "566082", wsc4 = "3e4664",
  wood1 = "e8b07a", wood2 = "c08050", wood3 = "905a36", wood4 = "5e3622", wood5 = "3e2216",
  base1 = "5e5876", base2 = "3e3956", base3 = "28243a",
  pil1 = "f6f2ea", pil2 = "dcd6ca", pil3 = "b4ad9e", pil4 = "847c6e",
  crp1 = "7a86a8", crp2 = "5a6486", crp3 = "4a5272", crp4 = "2e3450",
  rc1 = "c44a5a", rc2 = "9a2e40", rc3 = "761e30", rc4 = "4e1020",
  slab1 = "6a6676", slab2 = "524e5e", slab3 = "413e4c", slab4 = "2e2b38",
  ceil1 = "eef1f6", ceil2 = "d2d7e2", ceil3 = "aab0c0",
  lite1 = "ffffff", lite2 = "eaf8ff", lite3 = "bfe6ff",
  alu1 = "e6eaf2", alu2 = "b6bece", alu3 = "8890a6", alu4 = "5a6178",
  sky1 = "0c1030", sky2 = "151b48", sky3 = "222c6c", sky4 = "34408e",
  day1 = "5ab4f0", day2 = "7ec8f8", day3 = "a6dcff", day4 = "cdeeff", cloud = "ffffff", cloud2 = "dcecfa",
  dfar = "9cb0d0", dnear = "6e7fa6", dnear2 = "56648a", glint = "e8f6ff",
  far = "2a3274", city = "121838",
  yel = "ffd23c", gold2 = "c08a1c", org = "ff9c40", cyan = "7fd4ff", blue = "2a8cff",
  fab1 = "8292ba", fab2 = "6878a2", fab3 = "525e86",
  met1 = "cbd2e0", met2 = "9ea8be", met3 = "747e96", met4 = "4c546c",
  grn1 = "b6f07a", grn2 = "5cc060", grn3 = "2e8644", grn4 = "1a4e2e",
  pot1 = "e8845a", pot2 = "b8542e", pot3 = "7a321e",
  red = "ff3c5a", red2 = "a81838", red3 = "6a1028", led = "3cff8a",
  teal = "3cffe0", teal2 = "1aa898", teal3 = "0e5a5a",
  blk = "0e1424", blk2 = "1c2132", blk3 = "2c3348", blk4 = "3e465e",
  wht = "fffaf2", paper = "f2eee2", card1 = "d8a868", card2 = "b0804a", card3 = "7e5630",
  lth1 = "c44a5a", lth2 = "8e2a3a", lth3 = "5e1a2a",
}) do C[k] = hex(v) end

local img = Image(SHEET_W, 1024, ColorMode.RGB)
local OX, OY, PW, PH = 0, 0, 0, 0
local MANIFEST = {}
local shelfX, shelfY, shelfH = 0, 0, 0

-- Start drawing a named piece of w x h pixels; it is packed into the next free shelf slot.
local function piece(name, w, h)
  if shelfX + w > SHEET_W then shelfX, shelfY, shelfH = 0, shelfY + shelfH, 0 end
  OX, OY, PW, PH = shelfX, shelfY, w, h
  MANIFEST[#MANIFEST + 1] = { name = name, x = OX, y = OY, w = w, h = h }
  shelfX = shelfX + w
  if h > shelfH then shelfH = h end
end
-- Start a new shelf row (keeps related pieces together).
local function newRow() if shelfX > 0 then shelfX, shelfY, shelfH = 0, shelfY + shelfH, 0 end end

local function px(x, y, c)
  if x >= 0 and y >= 0 and x < PW and y < PH then img:drawPixel(OX + x, OY + y, c) end
end
local function rect(x, y, w, h, c) for j = 0, h - 1 do for i = 0, w - 1 do px(x + i, y + j, c) end end end
local function hl(x, y, w, c) rect(x, y, w, 1, c) end
local function vl(x, y, h, c) rect(x, y, 1, h, c) end
local function bevel(x, y, w, h, fill, hi, sh)
  rect(x, y, w, h, fill)
  hl(x, y, w, hi); vl(x, y, h, hi)
  hl(x, y + h - 1, w, sh); vl(x + w - 1, y, h, sh)
end
local function outline(x, y, w, h, c) hl(x, y, w, c); hl(x, y + h - 1, w, c); vl(x, y, h, c); vl(x + w - 1, y, h, c) end
local function hash(x, y, s)
  local n = (x * 374761393 + y * 668265263 + (s or 0) * 2246822519) & 0x7fffffff
  n = ((n ~ (n >> 13)) * 1274126177) & 0x7fffffff
  return (n % 10000) / 10000
end
-- Sprinkle color c over a rect (tileable on a 16px period).
local function noise(x, y, w, h, c, d, seed)
  for j = 0, h - 1 do
    for i = 0, w - 1 do
      if hash((x + i) % 16, (y + j) % 16, seed) < d then px(x + i, y + j, c) end
    end
  end
end
local function dither(x, y, w, h, c, phase)
  for j = 0, h - 1 do for i = 0, w - 1 do if (i + j + (phase or 0)) % 2 == 0 then px(x + i, y + j, c) end end end
end
local function art(x, y, grid, map)
  for j, row in ipairs(grid) do
    for i = 1, #row do
      local ch = row:sub(i, i)
      if map[ch] then px(x + i - 1, y + j - 1, map[ch]) end
    end
  end
end
local function disc(cx, cy, r, c)
  for y = math.floor(cy - r), math.ceil(cy + r) do
    for x = math.floor(cx - r), math.ceil(cx + r) do
      if (x - cx) ^ 2 + (y - cy) ^ 2 <= r * r then px(x, y, c) end
    end
  end
end

---------------------------------------------------------------- textures (16x16, tileable)
local function wall(x, y, h)
  rect(x, y, 16, h, C.wall2)
  for j = 0, h - 1, 2 do px(x + 7, y + j, C.wall1); px(x + 15, y + j + 1, C.wall3) end
  noise(x, y, 16, h, C.wall3, 0.03, 1)
  -- small damask diamonds, offset every other row so the pattern reads as wallpaper
  for _, d in ipairs({ { 3, 4 }, { 11, 12 } }) do
    local cx, cy = d[1], d[2]
    if cy + 2 < h then
      art(x + cx - 2, y + cy - 2, { "..a..", ".aba.", "abwba", ".aba.", "..a.." }, { a = C.wall3, b = C.wall2, w = C.wall1 })
    end
  end
end
local function panel(y, h)
  rect(0, y, 16, h, C.wsc2)
  vl(0, y, h, C.wsc1); vl(15, y, h, C.wsc4)
  hl(3, y + 2, 10, C.wsc3); vl(3, y + 2, h - 4, C.wsc3)
  hl(3, y + h - 3, 10, C.wsc1); vl(12, y + 2, h - 4, C.wsc1)
  noise(4, y + 3, 8, h - 6, C.wsc3, 0.04, 3)
  vl(5, y + 4, h - 8, C.wsc1) -- glossy highlight streak
end
local function slab(y0)
  rect(0, y0, 16, 16 - y0, C.slab2)
  noise(0, y0, 16, 16 - y0, C.slab3, 0.12, 41)
  noise(0, y0, 16, 16 - y0, C.slab1, 0.04, 42)
  for y = y0, 15 do
    if y % 8 == 0 then hl(0, y, 16, C.slab4) elseif y % 8 == 1 then hl(0, y, 16, C.slab1) end
    local off = ((y // 8) % 2) * 4
    for x = off, 15, 8 do if y % 8 ~= 0 then px(x, y, C.slab4); px((x + 1) % 16, y, C.slab3) end end
  end
end
local function ceiling()
  rect(0, 0, 16, 16, C.ceil2)
  noise(1, 1, 14, 14, C.ceil3, 0.08, 51); noise(1, 1, 14, 14, C.ceil1, 0.05, 52)
  hl(0, 15, 16, C.ceil3); vl(15, 0, 16, C.ceil3); hl(0, 0, 16, C.ceil1)
end
local function woodPanel(y, h)
  rect(0, y, 16, h, C.wood3)
  for j = 0, h - 1 do
    for i = 0, 15 do
      local g = hash(i // 2, (y + j) // 3, 61)
      if g < 0.18 then px(i, y + j, C.wood4) elseif g > 0.9 then px(i, y + j, C.wood2) end
    end
  end
  vl(0, y, h, C.wood2); vl(15, y, h, C.wood5)
end

piece("wall", 16, 16); wall(0, 0, 16)
piece("wall_top", 16, 16); wall(0, 0, 16)
hl(0, 0, 16, C.wall5); hl(0, 1, 16, C.wall4); dither(0, 2, 16, 1, C.wall4); dither(0, 3, 16, 1, C.wall3, 1)
piece("wall_crack", 16, 16); wall(0, 0, 16)
art(2, 1, {
  ".....k.......", "....kk.......", "....k........", "...kk...k....", "...k...kk....", "..kkk.kk.....",
  ".k...kk......", ".k....k......", "k.....kk.....", "k......k.....", "........k....",
}, { k = C.wall5 })
piece("rail", 16, 16); wall(0, 0, 10)
hl(0, 9, 16, C.wall4); hl(0, 10, 16, C.wood1); rect(0, 11, 16, 3, C.wood2); hl(0, 14, 16, C.wood3); hl(0, 15, 16, C.wood4)
piece("wainscot", 16, 24); panel(0, 24)
piece("baseboard", 16, 16); panel(0, 10)
hl(0, 10, 16, C.base1); rect(0, 11, 16, 3, C.base2); rect(0, 14, 16, 2, C.base3)
piece("floor_top", 16, 16)
hl(0, 0, 16, C.crp1); rect(0, 1, 16, 4, C.crp2)
noise(0, 1, 16, 4, C.crp3, 0.2, 43)
for x = 0, 15, 4 do px(x, 2, C.crp1); px(x + 2, 3, C.crp1); px(x + 1, 4, C.crp3) end -- woven pattern
vl(15, 1, 4, C.crp3); hl(0, 5, 16, C.crp4); hl(0, 6, 16, C.base3)
slab(7); hl(0, 7, 16, C.slab1); hl(0, 8, 16, C.slab3)
piece("floor_fill", 16, 16); slab(0)
piece("floor_pipe", 16, 16); slab(0)
hl(0, 5, 16, C.met1); rect(0, 6, 16, 2, C.met2); hl(0, 8, 16, C.met3); hl(0, 9, 16, C.met4)
rect(6, 4, 3, 7, C.alu4); vl(6, 4, 7, C.alu3)
piece("ceiling", 16, 16); ceiling()
local function lightHalf(left)
  ceiling()
  local x0, w = left and 2 or 0, 14
  rect(x0, 3, w, 9, C.alu2)
  rect(x0 + (left and 1 or 0), 4, w - 1, 7, C.lite2)
  for x = x0 + 1, x0 + w - 1, 3 do vl(x, 4, 7, C.lite3) end
  hl(x0, 7, w, C.lite1); hl(x0, 12, w, C.alu3)
end
piece("ceiling_light_l", 16, 16); lightHalf(true)
piece("ceiling_light_r", 16, 16); lightHalf(false)
piece("ceiling_vent", 16, 16); ceiling()
bevel(3, 3, 10, 10, C.met2, C.met1, C.met4)
for y = 5, 10, 2 do hl(4, y, 8, C.met4) end
local function duct(capL, capR)
  hl(0, 0, 16, C.met1); rect(0, 1, 16, 8, C.met2); hl(0, 9, 16, C.met3); hl(0, 10, 16, C.met4)
  hl(0, 4, 16, C.met3); hl(0, 5, 16, C.met1)
  for x = 3, 15, 8 do px(x, 2, C.met4); px(x, 7, C.met4) end
  if capL then rect(0, 0, 2, 11, C.met3); vl(0, 0, 11, C.met1); vl(1, 0, 11, C.met4) end
  if capR then rect(14, 0, 2, 11, C.met3); vl(14, 0, 11, C.met1); vl(15, 0, 11, C.met4) end
  vl(7, 11, 5, C.alu4); vl(8, 11, 5, C.alu3)
end
piece("duct_l", 16, 16); duct(true, false)
piece("duct_m", 16, 16); duct(false, false)
piece("duct_r", 16, 16); duct(false, true)
local function circuit(seed, glow)
  rect(0, 0, 16, 16, C.blk3)
  noise(0, 0, 16, 16, C.blk4, 0.08, seed)
  local tr = glow and C.teal or C.teal2
  hl(0, 4, 6, tr); vl(5, 4, 6, tr); hl(5, 9, 11, tr)
  vl(11, 0, 9, tr); hl(2, 13, 9, tr); vl(2, 13, 3, tr)
  for _, p in ipairs({ { 5, 4 }, { 11, 9 }, { 2, 13 }, { 10, 13 } }) do
    art(p[1] - 1, p[2] - 1, { "ttt", "tOt", "ttt" }, { t = C.teal3, O = tr })
  end
end
piece("circuit_wall", 16, 16); circuit(31, false)
piece("circuit_wall_glow", 16, 16); circuit(31, true)
art(6, 6, { ".tt.", "tOOt", "tOOt", ".tt." }, { t = C.teal2, O = C.wht })
piece("circuit_floor_top", 16, 16)
rect(0, 0, 16, 16, C.blk2)
hl(0, 0, 16, C.teal); hl(0, 1, 16, C.teal2); hl(0, 2, 16, C.blk4); hl(0, 5, 16, C.blk)
for x = 1, 15, 4 do px(x, 3, C.teal3) end
noise(0, 6, 16, 10, C.blk3, 0.15, 33)
piece("hazard_block", 16, 16)
for y = 0, 15 do for x = 0, 15 do px(x, y, ((x + y) // 4) % 2 == 0 and C.yel or C.blk2) end end
outline(0, 0, 16, 16, C.blk); hl(1, 1, 14, C.wht)
piece("wood_panel", 16, 16); woodPanel(0, 16)
piece("wood_panel_top", 16, 16); woodPanel(0, 16)
rect(0, 0, 16, 5, C.wood2); hl(0, 0, 16, C.wood1); hl(0, 4, 16, C.wood4); hl(0, 5, 16, C.wood5)
piece("wood_rail", 16, 16); woodPanel(0, 16)
hl(0, 9, 16, C.wood5); hl(0, 10, 16, C.yel); rect(0, 11, 16, 3, C.wood1); hl(0, 14, 16, C.wood4); hl(0, 15, 16, C.wood5)
piece("wood_wainscot", 16, 24)
rect(0, 0, 16, 24, C.wood4)
bevel(2, 2, 12, 20, C.wood3, C.wood5, C.wood2)
vl(0, 0, 24, C.wood3)
piece("red_carpet_top", 16, 16)
hl(0, 0, 16, C.rc1); rect(0, 1, 16, 4, C.rc2)
noise(0, 1, 16, 4, C.rc3, 0.25, 71); noise(0, 1, 16, 4, C.rc1, 0.06, 72)
for x = 0, 15, 8 do px(x + 2, 2, C.yel); px(x + 3, 3, C.gold2) end
hl(0, 5, 16, C.rc4); hl(0, 6, 16, C.base3)
slab(7); hl(0, 7, 16, C.slab1); hl(0, 8, 16, C.slab3)
piece("pillar_top", 24, 16); piece("pillar", 24, 16); piece("pillar_base", 24, 16)
do
  local function body(name, y0, y1)
    for _, m in ipairs(MANIFEST) do if m.name == name then OX, OY, PW, PH = m.x, m.y, m.w, m.h end end
    for y = y0, y1 do
      px(2, y, C.pil4); px(3, y, C.pil1); px(4, y, C.pil1)
      for x = 5, 18 do px(x, y, C.pil2) end
      px(9, y, C.pil3); px(14, y, C.pil3); px(19, y, C.pil3); px(20, y, C.pil3); px(21, y, C.pil4)
    end
  end
  body("pillar_top", 4, 15)
  bevel(0, 0, 24, 2, C.pil2, C.pil1, C.pil3); bevel(1, 2, 22, 2, C.pil2, C.pil1, C.pil4)
  body("pillar", 0, 15)
  body("pillar_base", 0, 11)
  bevel(1, 12, 22, 2, C.pil2, C.pil1, C.pil4); bevel(0, 14, 24, 2, C.pil3, C.pil2, C.pil4)
end

---------------------------------------------------------------- small items
newRow()
piece("pickup_coffee", 16, 16)
art(3, 2, {
  "...c..c...", "..c..c....", "...c..c...", "..........",
  ".wwwwwww..", ".wrrrrrwkk", ".wwwwwww.k", ".wwwwwww.k", ".wwwwwwwkk", ".wwwwwww..", "..wwwww...",
}, { c = C.ceil2, w = C.wht, r = hex("6a3a1e"), k = C.ceil3 })
piece("pickup_wipes", 16, 16) -- hand wipes: the sewer's health pickup
art(2, 3, {
  "....wwww....", "...wwfwww...", ".kkkwwwwkkk.", "kbbbbbbbbbbk", "kbllllllllbk", "kblggllcclbk", "kblggllllcbk", "kbllllllllbk", "kbbbbbbbbbbk", ".kkkkkkkkkk.",
}, { w = C.wht, f = hex("c8d4dc"), k = C.blk3, b = C.blue, l = hex("8ad8f0"), g = hex("3cc870"), c = C.wht })
piece("pickup_keycard", 16, 16)
art(3, 4, {
  "kkkkkkkkkk", "kbbbbbbbbk", "kbwwbcccbk", "kbwwbbbbbk", "kbbbbcccbk", "kbyybbbbbk", "kkkkkkkkkk",
}, { k = C.blk3, b = C.blue, w = C.wht, c = C.cyan, y = C.yel })
piece("memo", 16, 12) -- boss projectile: a paper airplane memo
art(0, 1, {
  "kk..............", "kwwkk...........", ".kwwwwkk........", ".kwwwwwwwkk.....", "..kwwwwwwwwwkk..",
  "..kuuuuuuuuuuuk.", "...kuuuuukkkk...", "...kuuukk.......", "....kkk.........",
}, { k = C.blk3, w = C.wht, u = C.ceil3 })
piece("clock", 16, 16)
art(3, 2, {
  "..kkkkk...", ".kwwwwwk..", "kwwwkwwwk.", "kwwwkwwwk.", "kwwwkkkwk.", "kwwwwwwwk.", "kwwwwwwwk.", ".kwwwwwk..", "..kkkkk...",
}, { k = C.blk3, w = C.wht })
piece("calendar", 16, 20)
rect(2, 2, 12, 16, C.paper); rect(2, 2, 12, 4, C.red); outline(2, 2, 12, 16, C.blk3)
for y = 8, 16, 2 do for x = 3, 12, 2 do px(x, y, C.ceil3) end end
art(9, 12, { "r.r", ".r.", "r.r" }, { r = C.red })
piece("camera", 18, 12)
art(0, 1, {
  "kk................", "kk................", "kkkkk.............", ".kmmmmmmmmmmk.....",
  ".kmMMMMMMMMMmkkkk.", ".kmmmmmmmmmmkkrrk.", "..kkkkkkkkkkkkkkk.",
}, { k = C.blk, m = C.met3, M = C.met2, r = C.red })
piece("light_switch", 8, 12); bevel(0, 0, 8, 12, C.wht, C.lite1, C.ceil3); rect(3, 3, 2, 5, C.ceil2); hl(3, 3, 2, C.lite1)
piece("outlet", 8, 10); bevel(0, 0, 8, 10, C.wht, C.lite1, C.ceil3)
px(2, 3, C.blk3); px(5, 3, C.blk3); px(2, 6, C.blk3); px(5, 6, C.blk3)
piece("trash", 16, 18)
art(1, 1, {
  "..pp.ww.p.....", ".pwwwwpwwp....", "kkkkkkkkkkkkkk", "kmkmkmkmkmkmkk", ".kmkmkmkmkmkk.", ".mkmkmkmkmkmk.",
  ".kmkmkmkmkmkk.", ".mkmkmkmkmkmk.", ".kmkmkmkmkmkk.", ".mkmkmkmkmkmk.", ".kmkmkmkmkmkk.", ".mkmkmkmkmkmk.",
  "..kkkkkkkkkk..",
}, { p = C.paper, w = C.wht, k = C.met4, m = C.met2 })
local function spark(phase)
  art(0, 12, { "kkkkkkkkkkkk..........", "............kkk.......", "...............kkkkkkk" }, { k = C.blk })
  local pts = phase == 0 and { { 12, 9 }, { 15, 6 }, { 10, 5 }, { 17, 10 }, { 13, 2 }, { 19, 7 }, { 8, 8 } }
                         or { { 14, 8 }, { 9, 9 }, { 17, 5 }, { 12, 4 }, { 19, 10 }, { 7, 6 }, { 15, 2 } }
  for i, p in ipairs(pts) do px(p[1], p[2], i % 2 == 0 and C.yel or C.wht) end
  art(12, 9, { "yyy", "ywy", ".y." }, { y = C.yel, w = C.wht })
end
piece("spark_a", 24, 16); spark(0)
piece("spark_b", 24, 16); spark(1)
piece("exit_sign", 26, 12)
rect(0, 0, 26, 12, C.blk2); outline(0, 0, 26, 12, C.blk)
art(3, 3, {
  "ggg.g...g.g.ggggg", "g....g.g..g...g..", "gg....g...g...g..", "g....g.g..g...g..", "ggg.g...g.g...g..",
}, { g = C.led })
piece("extinguisher", 12, 26)
rect(4, 0, 4, 3, C.blk3); art(7, 1, { "kkk", "..k", "..k", "..k" }, { k = C.blk3 })
bevel(2, 3, 8, 22, C.red, hex("ff8aa0"), C.red2)
rect(2, 10, 8, 5, C.wht); hl(3, 12, 6, C.red2); rect(3, 24, 6, 2, C.blk3)
piece("poster", 24, 32)
rect(0, 0, 24, 32, C.blk3); outline(0, 0, 24, 32, C.blk)
for y = 2, 20 do hl(2, y, 20, y < 10 and C.org or y < 15 and C.red or C.red2) end
disc(15, 7, 3, C.yel)
art(2, 11, {
  ".........w..........", "........www.........", ".......wwkww........", "......wwkkkkw...w...",
  ".....wkkkkkkkw.www..", "....wkkkkkkkkkwkkkw.", "...wkkkkkkkkkkkkkkkw", "kkkkkkkkkkkkkkkkkkkk", "kkkkkkkkkkkkkkkkkkkk",
}, { w = C.wht, k = C.wsc3 })
hl(4, 23, 16, C.wht); hl(6, 25, 12, C.ceil3); hl(8, 27, 8, C.ceil3)
piece("employee_photo", 20, 24)
bevel(0, 0, 20, 24, C.wood1, C.yel, C.wood3)
rect(3, 3, 14, 14, C.lite3)
art(4, 4, {
  "...kkkkkk...", "..kmmmmmmk..", ".kmkkkkkkmk.", ".kmkrrkrrkmk.", ".kmkkkkkkkmk.", ".kmmmmmmmmmk.",
  "..kkkkkkkk..", "....kmmk....", "..kkmmmmkk..", ".kmmmmmmmmk.", ".kmmmmmmmmk.",
}, { k = C.blk3, m = C.met2, r = C.red })
rect(3, 19, 14, 3, C.paper); hl(5, 20, 10, C.ceil3)
piece("portrait", 24, 32) -- boardroom: oil portrait of a robot board member
bevel(0, 0, 24, 32, C.yel, hex("fff0a0"), C.gold2)
outline(2, 2, 20, 28, C.gold2)
rect(3, 3, 18, 26, hex("2a1a2a"))
art(4, 5, {
  "....kkkkkkkk....", "...kggggggggk...", "...kgkkkkkkgk...", "...kgkrkkrkgk...", "...kgkkkkkkgk...",
  "...kgkkrrkkgk...", "...kggggggggk...", "....kkkmmkkk....", "..kkNNNWTWNNNkk.", ".kNNNNNWTWNNNNNk",
  "kNNNNNNWTWNNNNNN", "kNNNNNNNTNNNNNNN", "kNNNNNNNTNNNNNNN", "kNNNNNNNNNNNNNNN",
}, { k = C.blk, g = C.blk4, r = C.red, m = C.met3, N = hex("2a3050"), W = C.wht, T = C.red })
rect(8, 27, 8, 2, C.yel)
piece("wet_floor", 18, 26)
art(0, 0, {
  "........kk........", ".......kyyk.......", ".......kyyk.......", "......kyyyyk......", "......kykkyk......",
  ".....kyykkyyk.....", ".....kyykkyyk.....", "....kyyykkyyyk....", "....kyyykkyyyk....", "...kyyyyyyyyyyk...",
  "...kyyyykkyyyyk...", "..kyyyyykkyyyyyk..", "..kyyyyyyyyyyyyk..", ".kyyyyyyyyyyyyyyk.", "kkkkkkkkkkkkkkkkkk",
  "k................k", "k................k", "k................k", "k................k", "k................k",
  "k................k", "k................k", "k................k", "kk..............kk",
}, { k = C.blk3, y = C.yel })
piece("metal_crate", 32, 32)
bevel(0, 0, 32, 32, C.met2, C.met1, C.met4)
outline(3, 3, 26, 26, C.met3); outline(4, 4, 24, 24, C.met1)
for i = 0, 23 do px(4 + i, 4 + i, C.met3); px(27 - i, 4 + i, C.met3); px(5 + i, 4 + i, C.met1) end
for _, p in ipairs({ { 1, 1 }, { 30, 1 }, { 1, 30 }, { 30, 30 } }) do px(p[1], p[2], C.wht) end
piece("cardboard_box", 24, 20)
bevel(0, 2, 24, 18, C.card1, C.wall1, C.card3)
hl(0, 2, 24, C.card2); vl(11, 2, 6, C.card3); vl(12, 2, 6, C.wall1)
rect(3, 11, 9, 4, C.paper); hl(4, 12, 7, C.card3)

---------------------------------------------------------------- furniture
newRow()
piece("desk", 48, 28)
hl(0, 0, 48, C.wood1); hl(0, 1, 48, C.wood2); hl(0, 2, 48, C.wood3); hl(0, 3, 48, C.wood4)
rect(1, 4, 4, 24, C.wood3); vl(1, 4, 24, C.wood2); vl(4, 4, 24, C.wood4)
rect(5, 4, 26, 13, C.wood2); hl(5, 4, 26, C.wood4); hl(5, 16, 26, C.wood3)
bevel(31, 4, 16, 24, C.wood2, C.wood1, C.wood4)
for i = 0, 2 do
  local y = 6 + i * 7
  bevel(33, y, 12, 6, C.wood2, C.wood1, C.wood3)
  hl(37, y + 2, 4, C.met1); hl(37, y + 3, 4, C.met3)
end
local function monitor(evil)
  art(0, 14, { ".www..", "wwwwkk", "wcwwk.", "wwwwk.", "wwwwk.", ".ww..." }, { w = C.wht, c = C.red, k = C.ceil3 })
  art(1, 10, { ".c", "c.", ".c" }, { c = C.ceil2 })
  rect(18, 17, 4, 4, C.met3); vl(18, 17, 4, C.met2)
  bevel(13, 21, 14, 3, C.met2, C.met1, C.met4)
  rect(8, 0, 24, 17, C.blk3); outline(8, 0, 24, 17, C.blk)
  if evil then
    rect(10, 2, 20, 13, C.red2)
    for y = 2, 14, 2 do hl(10, y, 20, C.red3) end
    disc(20, 8, 4, C.red); disc(20, 8, 1.6, C.wht)
    hl(14, 3, 4, C.red); hl(22, 3, 4, C.red)
  else
    rect(10, 2, 20, 13, C.blue)
    hl(10, 2, 20, C.cyan)
    for y = 5, 13, 2 do hl(12, y, 4 + (y * 5) % 11, C.lite3) end
    rect(26, 11, 2, 2, C.wht)
  end
end
piece("monitor", 32, 24); monitor(false)
piece("monitor_ai", 32, 24); monitor(true)
piece("chair", 22, 34)
art(0, 2, {
  "..kkkkkk..............", ".kbbbbbbk.............", ".kbBBBBbk.............", ".kbBBBBbk.............",
  ".kbBBBBbk.............", ".kbBBBBbk.............", ".kbBBBBbk.............", ".kbBBBBbk.............",
  ".kbBBBBbk.............", ".kbBBBBbk.............", ".kbBBBBbk.............", ".kbbbbbbk.............",
  "..kkbbkk..............", "...kbbk...kkkkkk......", "...kbbk...kbbbbk......", "..kkbbkkkkkkkkkkkkkkk.",
  ".kbbbbbbbbbbbbbbbbbbbk", ".kBBBBBBBBBBBBBBBBBBBk", ".kkkkkkkkkkkkkkkkkkkk.", ".........kmmk.........",
  ".........kmmk.........", ".........kmmk.........", ".........kmmk.........", ".........kmmk.........",
  ".........kmmk.........", ".........kmmk.........", "..kkkkkkkkkkkkkkkkkk..", ".kbbbbbbbbbbbbbbbbbbk.",
  "..kkkkkkkkkkkkkkkkkk..", "..kk.....kk.....kk....", ".kook...kook...kook...", "..kk.....kk.....kk....",
}, { k = C.blk, b = C.blk3, B = C.blk4, m = C.met3, o = C.met2 })
local function cubicle(postL, postR)
  hl(0, 0, 16, C.alu1); hl(0, 1, 16, C.alu2); hl(0, 2, 16, C.alu4)
  rect(0, 3, 16, 47, C.fab2)
  for x = 1, 15, 3 do vl(x, 3, 47, C.fab1) end
  noise(0, 3, 16, 47, C.fab3, 0.1, 61)
  hl(0, 26, 16, C.fab3); hl(0, 27, 16, C.fab1)
  rect(0, 50, 16, 6, C.blk3); hl(0, 50, 16, C.blk4)
  if postL then rect(0, 0, 3, 56, C.alu2); vl(0, 0, 56, C.alu1); vl(2, 0, 56, C.alu3) end
  if postR then rect(13, 0, 3, 56, C.alu2); vl(13, 0, 56, C.alu1); vl(15, 0, 56, C.alu3) end
end
piece("cubicle_l", 16, 56); cubicle(true, false)
piece("cubicle_m", 16, 56); cubicle(false, false)
piece("cubicle_r", 16, 56); cubicle(false, true)
piece("filing_cabinet", 20, 44)
bevel(0, 0, 20, 44, C.met2, C.met1, C.met4)
vl(18, 1, 42, C.met3)
for i = 0, 3 do
  local y = 2 + i * 10
  bevel(2, y, 15, 9, C.met2, C.met1, C.met3)
  hl(6, y + 3, 7, C.met4); hl(6, y + 4, 7, C.met1)
  rect(8, y + 5, 3, 2, C.paper)
end
piece("water_cooler", 18, 50)
rect(5, 0, 8, 3, C.blue)
rect(3, 3, 12, 15, C.cyan); vl(3, 3, 15, C.lite3); vl(14, 3, 15, C.blue); hl(3, 3, 12, C.lite3)
vl(6, 4, 12, C.lite1); hl(3, 10, 12, C.blue)
bevel(2, 18, 14, 32, C.wht, C.lite1, C.ceil3)
vl(13, 19, 30, C.ceil2)
rect(4, 23, 2, 2, C.blue); rect(12, 23, 2, 2, C.red); rect(4, 25, 10, 1, C.met3)
rect(3, 30, 12, 3, C.met2); hl(3, 30, 12, C.met1)
rect(3, 45, 12, 5, C.ceil3)
piece("plant", 22, 50)
for _, b in ipairs({ { 4, 12 }, { 7, 4 }, { 10, 0 }, { 13, 6 }, { 16, 13 }, { 8, 16 }, { 14, 18 }, { 5, 22 } }) do
  local x, top = b[1], b[2]
  for y = top, 34 do
    px(x, y, C.grn3); px(x + 1, y, C.grn2); px(x + 2, y, C.grn3)
    if (y - top) % 5 == 1 then px(x + 1, y, C.grn1) end
  end
  px(x + 1, top - 1, C.grn2)
  vl(x - 1, top + 1, 34 - top, C.grn4)
end
rect(4, 34, 14, 3, C.pot1); hl(4, 34, 14, C.wall1)
rect(5, 37, 12, 13, C.pot2); vl(5, 37, 13, C.pot1); vl(16, 37, 13, C.pot3); hl(5, 49, 12, C.pot3)
piece("coffee_machine", 24, 44)
bevel(0, 0, 24, 44, C.blk3, C.blk4, C.blk)
rect(2, 2, 20, 5, C.blk2); for x = 3, 21, 2 do vl(x, 2, 5, C.blk4) end
rect(3, 9, 18, 6, C.teal3); hl(5, 11, 8, C.teal); hl(5, 13, 5, C.teal2); rect(17, 11, 2, 2, C.red)
rect(4, 18, 16, 18, C.blk); rect(10, 18, 4, 3, C.met2)
art(7, 27, { "wwwwww.", "wwwwwwk", "wcccwwk", "wwwwww.", ".wwww.." }, { w = C.wht, k = C.ceil3, c = C.red })
rect(4, 36, 16, 2, C.met2)
local function server(seed)
  rect(0, 0, 26, 76, C.blk2); outline(0, 0, 26, 76, C.blk); vl(1, 1, 74, C.blk4)
  for u = 0, 16 do
    local y = 3 + u * 4
    bevel(3, y, 20, 3, C.blk3, C.blk4, C.blk)
    for i = 0, 5 do
      local r = hash(u, i, seed)
      px(5 + i * 2, y + 1, r < 0.45 and C.led or r < 0.6 and C.red or r < 0.8 and C.teal or C.blk)
    end
    hl(18, y + 1, 3, C.blk4)
  end
  hl(3, 72, 20, C.teal2); hl(3, 73, 20, C.teal3)
end
piece("server_a", 26, 76); server(71)
piece("server_b", 26, 76); server(72)
piece("copier", 44, 40)
bevel(1, 8, 42, 32, C.ceil1, C.lite1, C.ceil3)
bevel(3, 3, 34, 6, C.met1, C.lite1, C.met3)
rect(28, 10, 13, 6, C.blk3); hl(30, 12, 6, C.led); rect(37, 12, 2, 2, C.red); px(38, 14, C.cyan)
for i = 0, 2 do
  local y = 18 + i * 6
  bevel(4, y, 36, 5, C.ceil2, C.ceil1, C.ceil3)
  hl(16, y + 2, 12, C.met4)
end
rect(0, 11, 3, 6, C.met2); art(0, 6, { "ppp", "ppp", "ppp", "ppp", "ppp" }, { p = C.paper })
rect(1, 37, 42, 3, C.blk3)
piece("vending", 32, 72)
bevel(0, 0, 32, 72, C.red2, C.red, C.red3)
rect(2, 4, 20, 50, C.blk2)
for r = 0, 5 do
  local y = 6 + r * 8
  hl(2, y + 7, 20, C.met3)
  for i = 0, 4 do
    local cc = ({ C.yel, C.teal, C.org, C.grn2, C.cyan })[(r + i) % 5 + 1]
    rect(3 + i * 4, y + 1, 3, 6, cc); px(3 + i * 4, y + 1, C.wht)
  end
end
vl(2, 4, 50, C.cyan); vl(3, 4, 50, hex("3a4a6a"))
rect(24, 8, 6, 8, C.blk); px(26, 10, C.led); px(27, 12, C.led)
rect(24, 20, 6, 14, C.met3); for y = 22, 32, 2 do hl(25, y, 4, C.met2) end
rect(4, 58, 16, 8, C.blk); hl(4, 58, 16, C.blk4)
art(5, 1, { "wwwwwwwwwwwwwwwwwwww" }, { w = C.wht })
piece("bookshelf", 32, 72)
rect(0, 0, 32, 72, C.wood3); outline(0, 0, 32, 72, C.wood5)
for s = 0, 4 do
  local y = 2 + s * 14
  for i = 0, 8 do
    local cc = ({ C.wsc2, C.red2, C.wood1, C.grn3, C.wall1, C.blue, C.yel })[(s * 3 + i) % 7 + 1]
    local hgt = 9 + math.floor(hash(i, s, 91) * 4)
    rect(2 + i * 3, y + 12 - hgt, 3, hgt, cc); px(2 + i * 3, y + 12 - hgt, C.wht)
    vl(4 + i * 3, y + 12 - hgt, hgt, C.wood5)
  end
  hl(1, y + 12, 30, C.wood1); hl(1, y + 13, 30, C.wood4)
end
piece("door", 32, 72)
rect(0, 0, 32, 72, C.wood4)
bevel(3, 3, 26, 69, C.wood2, C.wood1, C.wood3)
outline(6, 32, 20, 34, C.wood3)
rect(16, 8, 8, 18, C.lite3); vl(16, 8, 18, C.cyan); px(18, 10, C.lite1); px(19, 11, C.lite1); px(18, 12, C.lite1)
outline(15, 7, 10, 20, C.wood4)
rect(6, 38, 4, 3, C.met1); px(9, 40, C.met3)
rect(6, 10, 7, 4, C.paper); hl(7, 11, 5, C.ceil3)
piece("elevator", 52, 92)
rect(12, 0, 28, 10, C.blk2); outline(12, 0, 28, 10, C.blk)
art(15, 2, { "..y..", ".yyy.", "yyyyy" }, { y = C.yel })
art(24, 2, { "oo.ooo", ".o...o", ".o.ooo", ".o...o", "oo.ooo" }, { o = C.org })
rect(0, 12, 52, 80, C.alu3); bevel(1, 13, 50, 79, C.alu2, C.alu1, C.alu4)
for x = 5, 46 do
  for y = 16, 91 do
    local c = (x % 3 == 0) and C.met2 or C.met1
    if hash(x, y, 81) < 0.08 then c = C.alu2 end
    px(x, y, c)
  end
end
vl(25, 16, 76, C.blk3); vl(26, 16, 76, C.blk); vl(5, 16, 76, C.met3); vl(46, 16, 76, C.met3)
local function windowFrame(w, h)
  rect(0, 0, w, h, C.alu3); bevel(1, 1, w - 2, h - 2, C.alu2, C.alu1, C.alu4); outline(2, 2, w - 4, h - 4, C.alu4)
end
local function cityGlass(x0, y0, w, h, seed)
  for j = 0, h - 1 do
    local t = j / h
    hl(x0, y0 + j, w, t < 0.3 and C.sky1 or t < 0.6 and C.sky2 or t < 0.85 and C.sky3 or C.sky4)
  end
  for i = 0, w - 1 do
    for j = 0, math.floor(h * 0.4) do
      if hash(i, j, seed) < 0.02 then px(x0 + i, y0 + j, hash(i, j, seed + 1) < 0.5 and C.wht or C.cyan) end
    end
  end
  local x = 0
  while x < w do
    local bw = 3 + math.floor(hash(x, 1, seed) * 5)
    local top = math.floor(h * (0.42 + hash(x, 2, seed) * 0.25))
    rect(x0 + x, y0 + top, math.min(bw, w - x), h - top, C.far)
    x = x + bw
  end
  x = 1
  while x < w do
    local bw = 5 + math.floor(hash(x, 3, seed) * 5)
    local top = math.floor(h * (0.58 + hash(x, 4, seed) * 0.25))
    local ww = math.min(bw, w - x)
    rect(x0 + x, y0 + top, ww, h - top, C.city)
    for j = top + 2, h - 1, 2 do
      for i = 1, ww - 2, 2 do
        local r = hash(x + i, j, seed + 7)
        if r < 0.32 then px(x0 + x + i, y0 + j, r < 0.24 and C.yel or C.cyan) end
      end
    end
    x = x + bw + 1
  end
end
piece("window", 48, 56)
windowFrame(48, 56); cityGlass(3, 3, 42, 50, 11)
for i = 0, 14 do px(6 + i, 24 - i, C.sky4); px(7 + i, 24 - i, C.sky3); px(26 + i, 50 - i, C.sky4) end
art(32, 7, { ".ww.", "wwwc", "wwcc", ".cc." }, { w = C.wht, c = C.cyan })
vl(23, 3, 50, C.alu2); vl(24, 3, 50, C.alu3); hl(3, 27, 42, C.alu2); hl(3, 28, 42, C.alu3)
piece("window_blinds", 48, 56)
windowFrame(48, 56); cityGlass(3, 3, 42, 50, 23)
for y = 3, 46, 3 do hl(3, y, 42, C.alu1); hl(3, y + 1, 42, C.alu2) end
for i = 0, 7 do px(12 + i, 22 + (i < 4 and i or 7 - i) // 2, C.alu3) end
vl(41, 3, 40, C.alu4); art(40, 43, { ".k.", "kkk", ".k." }, { k = C.alu3 })
-- Daytime versions for the first floor: blue sky, sun, clouds, sunlit skyline.
local function dayGlass(x0, y0, w, h, seed)
  for j = 0, h - 1 do
    local t = j / h
    hl(x0, y0 + j, w, t < 0.25 and C.day1 or t < 0.5 and C.day2 or t < 0.75 and C.day3 or C.day4)
  end
  disc(x0 + w - 10, y0 + 8, 4, C.yel); disc(x0 + w - 10, y0 + 8, 2.5, C.wht)
  local function cloud(cx, cy, r)
    disc(cx, cy, r, C.cloud); disc(cx + r, cy + 1, r - 1, C.cloud); disc(cx - r, cy + 1, r - 1, C.cloud)
    hl(cx - r * 2 + 1, cy + r - 1, r * 4 - 2, C.cloud2)
  end
  cloud(x0 + 9, y0 + 9, 3); cloud(x0 + 24, y0 + 16, 2)
  local x = 0
  while x < w do
    local bw = 3 + math.floor(hash(x, 1, seed) * 5)
    local top = math.floor(h * (0.45 + hash(x, 2, seed) * 0.22))
    rect(x0 + x, y0 + top, math.min(bw, w - x), h - top, C.dfar)
    x = x + bw
  end
  x = 1
  while x < w do
    local bw = 5 + math.floor(hash(x, 3, seed) * 5)
    local top = math.floor(h * (0.6 + hash(x, 4, seed) * 0.22))
    local ww = math.min(bw, w - x)
    rect(x0 + x, y0 + top, ww, h - top, C.dnear)
    vl(x0 + x + ww - 1, y0 + top, h - top, C.dnear2)
    for j = top + 2, h - 1, 3 do
      for i = 1, ww - 2, 2 do
        px(x0 + x + i, y0 + j, hash(x + i, j, seed + 7) < 0.3 and C.glint or C.dfar)
      end
    end
    x = x + bw + 1
  end
end
piece("window_day", 48, 56)
windowFrame(48, 56); dayGlass(3, 3, 42, 50, 11)
for i = 0, 14 do px(6 + i, 24 - i, C.day4); px(26 + i, 50 - i, C.day4) end
vl(23, 3, 50, C.alu2); vl(24, 3, 50, C.alu3); hl(3, 27, 42, C.alu2); hl(3, 28, 42, C.alu3)
piece("window_blinds_day", 48, 56)
windowFrame(48, 56); dayGlass(3, 3, 42, 50, 23)
for y = 3, 46, 3 do hl(3, y, 42, C.alu1); hl(3, y + 1, 42, C.alu2) end
for i = 0, 7 do px(12 + i, 22 + (i < 4 and i or 7 - i) // 2, C.alu3) end
vl(41, 3, 40, C.alu4); art(40, 43, { ".k.", "kkk", ".k." }, { k = C.alu3 })

---------------------------------------------------------------- boardroom
newRow()
piece("conference_table", 112, 30)
rect(0, 0, 112, 6, C.wood2); hl(0, 0, 112, C.wood1); hl(0, 1, 112, hex("f4c890"))
for x = 4, 108, 9 do px(x, 3, C.wood3); px(x + 3, 2, C.wood1) end
hl(0, 5, 112, C.wood4); hl(0, 6, 112, C.wood5)
rect(4, 7, 104, 8, C.wood4); hl(4, 7, 104, C.wood5); hl(4, 14, 104, C.wood3)
for _, lx in ipairs({ 10, 96 }) do bevel(lx, 15, 6, 15, C.wood3, C.wood2, C.wood5) end
rect(48, 15, 16, 15, C.wood4); bevel(46, 26, 20, 4, C.wood3, C.wood2, C.wood5)
art(20, -1, { "..k.", ".kwk", "kwwk" }, { k = C.blk3, w = C.wht })
art(80, -1, { ".kk.", "kcck" }, { k = C.blk3, c = C.teal })
piece("exec_chair", 24, 44)
rect(3, 0, 16, 30, C.lth2); outline(3, 0, 16, 30, C.lth3)
vl(4, 1, 28, C.lth1); hl(4, 1, 14, C.lth1)
for y = 6, 24, 6 do for x = 7, 15, 4 do px(x, y, C.lth3); px(x + 1, y - 1, C.lth1) end end
rect(1, 28, 22, 5, C.lth2); hl(1, 28, 22, C.lth1); hl(1, 32, 22, C.lth3)
rect(10, 33, 3, 6, C.met3); vl(10, 33, 6, C.met2)
hl(2, 39, 19, C.blk3); art(1, 40, { "kk......kk......kk", "oo......oo......oo" }, { k = C.blk, o = C.met2 })
local function boardScreen(frame)
  rect(0, 0, 80, 48, C.blk); outline(0, 0, 80, 48, C.blk3); outline(1, 1, 78, 46, C.blk4)
  rect(3, 3, 74, 38, hex("120a18"))
  for y = 3, 40, 2 do hl(3, y, 74, hex("1c1024")) end
  local o = frame == 0 and 0 or 1
  disc(28, 20, 7, C.red); disc(28 + o, 20, 3, C.wht)
  disc(52, 20, 7, C.red); disc(52 + o, 20, 3, C.wht)
  for i = 0, 10 do px(18 + i, 9 + i // 3, C.red); px(62 - i, 9 + i // 3, C.red) end
  hl(32, 33, 16, C.red); px(31, 32, C.red); px(48, 32, C.red)
  art(4, 4, { "AI.CORP" }, {})
  hl(6, 38, 14 + frame * 4, C.teal)
  rect(36, 41, 8, 4, C.blk3); rect(30, 45, 20, 3, C.blk3)
end
piece("board_screen_a", 80, 48); boardScreen(0)
piece("board_screen_b", 80, 48); boardScreen(1)
-- the same screen once the AI Consultant is beaten: sad blue face, a tear rolling down
local function sadScreen(frame)
  rect(0, 0, 80, 48, C.blk); outline(0, 0, 80, 48, C.blk3); outline(1, 1, 78, 46, C.blk4)
  rect(3, 3, 74, 38, hex("0a1020"))
  for y = 3, 40, 2 do hl(3, y, 74, hex("101a30")) end
  local B, B2 = hex("5ab4ff"), hex("2a6ab0")
  for _, ex in ipairs({ 28, 52 }) do
    disc(ex, 22, 6, B2); disc(ex, 23, 4, B); rect(ex - 7, 15, 15, 5, hex("0a1020")) -- droopy half-closed eyes
    hl(ex - 6, 19, 13, B2)
  end
  for i = 0, 10 do px(18 + i, 13 - i // 3, B); px(62 - i, 13 - i // 3, B) end -- brows tilted up in the middle
  hl(33, 35, 14, B); px(32, 36, B); px(31, 37, B); px(47, 36, B); px(48, 37, B) -- frown
  local ty = 27 + frame * 5
  px(24, ty, hex("c8e8ff")); px(24, ty + 1, B); px(23, ty + 1, B2)
  art(4, 4, { "AI.CORP" }, {})
  hl(6, 38, 4, hex("ff3c5a"))
  rect(36, 41, 8, 4, C.blk3); rect(30, 45, 20, 3, C.blk3)
end
piece("board_screen_sad_a", 80, 48); sadScreen(0)
piece("board_screen_sad_b", 80, 48); sadScreen(1)
piece("panorama", 64, 88)
windowFrame(64, 88); cityGlass(3, 3, 58, 82, 37)
vl(31, 3, 82, C.alu2); vl(32, 3, 82, C.alu3)
art(44, 10, { ".www.", "wwwwc", "wwwcc", "wwccc", ".ccc." }, { w = C.wht, c = C.cyan })
for i = 0, 20 do px(6 + i, 40 - i, C.sky4); px(36 + i, 78 - i, C.sky4) end

---------------------------------------------------------------- break room (future level)
newRow()
piece("cafe_wall", 16, 16) -- white subway tiles
rect(0, 0, 16, 16, C.ceil1)
for y = 0, 15, 4 do
  hl(0, y + 3, 16, C.ceil3)
  local off = ((y // 4) % 2) * 4
  for x = off, 15, 8 do vl(x, y, 3, C.ceil3) end
  for x = off + 1, 15, 8 do px(x, y, C.lite1) end
end
piece("cafe_band", 16, 16) -- teal tile band for the lower wall
rect(0, 0, 16, 16, C.teal2)
for y = 0, 15, 8 do hl(0, y + 7, 16, C.teal3); hl(0, y, 16, hex("5ee8d0")) end
vl(7, 0, 16, C.teal3); vl(15, 0, 16, C.teal3)
piece("cafe_floor_top", 16, 16) -- black and white checker floor
for y = 0, 6 do for x = 0, 15 do px(x, y, ((x // 4 + y // 4) % 2 == 0) and C.ceil1 or C.blk3) end end
hl(0, 0, 16, C.lite1); hl(0, 6, 16, C.base3)
slab(7); hl(0, 7, 16, C.slab1); hl(0, 8, 16, C.slab3)
piece("counter", 64, 30)
rect(0, 0, 64, 4, C.met2); hl(0, 0, 64, C.met1); hl(0, 3, 64, C.met4)
rect(20, 1, 16, 2, C.met4); hl(21, 1, 14, C.blk3) -- sink basin
art(26, -1, { "kk.", "k..", "k.." }, { k = C.met3 })
for i = 0, 3 do
  bevel(1 + i * 16, 4, 15, 26, C.wood2, C.wood1, C.wood4)
  rect(6 + i * 16, 9, 5, 1, C.met1)
end
piece("fridge", 24, 56)
bevel(0, 0, 24, 56, C.lite1, C.wht, C.ceil3)
hl(1, 20, 22, C.ceil3); hl(1, 21, 22, C.wht)
rect(19, 6, 2, 10, C.met3); rect(19, 26, 2, 16, C.met3)
art(4, 28, { "rr.yy", "rr.yy", ".....", ".bb..", ".bb.." }, { r = C.red, y = C.yel, b = C.blue })
rect(5, 36, 8, 6, C.paper); hl(6, 38, 6, C.ceil3); hl(6, 40, 4, C.ceil3)
piece("microwave", 22, 13)
bevel(0, 0, 22, 13, C.ceil2, C.ceil1, C.ceil3)
rect(2, 2, 13, 9, C.blk2); hl(3, 3, 6, C.blk4)
rect(16, 3, 4, 2, C.led); for y = 6, 10, 2 do hl(16, y, 4, C.met3) end
piece("cafe_table", 32, 24)
rect(0, 0, 32, 3, C.wht); hl(0, 0, 32, C.lite1); hl(0, 2, 32, C.ceil3); hl(1, 3, 30, C.ceil3)
rect(14, 4, 4, 16, C.met3); vl(14, 4, 16, C.met2)
rect(7, 20, 18, 2, C.met3); hl(7, 20, 18, C.met2); rect(5, 22, 22, 2, C.met4)
piece("cafe_chair", 14, 24)
art(0, 0, {
  ".kkk..........", ".krk..........", ".krk..........", ".krk..........", ".krk..........",
  ".krk..........", ".krkkkkkkkkkk.", ".krrrrrrrrrrk.", ".kkkkkkkkkkkk.", "..k........k..",
  "..k........k..", "..k........k..", "..k........k..", "..k........k..", "..k........k..",
  "..k........k..", "..k........k..", ".kk........kk.",
}, { k = C.blk, r = C.red })
piece("menu_board", 48, 30)
rect(0, 0, 48, 30, C.wood3); outline(0, 0, 48, 30, C.wood5)
rect(2, 2, 44, 26, hex("2a3a30"))
for _, ln in ipairs({ { 5, 5, 20 }, { 5, 10, 30 }, { 5, 15, 26 }, { 5, 20, 16 } }) do
  for x = ln[1], ln[1] + ln[3] - 1 do if hash(x, ln[2], 5) < 0.75 then px(x, ln[2], C.wht) end end
end
art(34, 18, { ".www.", "w...w", "w.w.w", "w...w", ".www." }, { w = C.yel })

---------------------------------------------------------------- rooftop (future level)
newRow()
piece("skyline", 64, 56) -- distant daytime city; tiles horizontally
do
  local x = 0
  while x < 64 do
    local bw = 6 + math.floor(hash(x, 1, 91) * 8)
    local top = 6 + math.floor(hash(x, 2, 91) * 30)
    local ww = math.min(bw, 64 - x)
    rect(x, top, ww, 56 - top, C.dfar)
    for j = top + 3, 55, 4 do for i = 2, ww - 2, 3 do px(x + i, j, C.day4) end end
    x = x + bw
  end
  x = 2
  while x < 62 do
    local bw = 8 + math.floor(hash(x, 3, 92) * 8)
    local top = 26 + math.floor(hash(x, 4, 92) * 18)
    local ww = math.min(bw, 62 - x)
    rect(x, top, ww, 56 - top, C.dnear); vl(x + ww - 1, top, 56 - top, C.dnear2)
    for j = top + 2, 55, 3 do for i = 1, ww - 2, 2 do px(x + i, j, hash(x + i, j, 93) < 0.3 and C.glint or C.dfar) end end
    x = x + bw + 2
  end
end
piece("roof_top", 16, 16) -- gravel roof with a lit parapet edge
rect(0, 0, 16, 7, C.slab1); noise(0, 1, 16, 6, C.slab2, 0.35, 61); noise(0, 1, 16, 6, C.ceil3, 0.12, 62)
hl(0, 0, 16, C.ceil2); hl(0, 6, 16, C.slab4)
slab(7); hl(0, 7, 16, C.slab1); hl(0, 8, 16, C.slab3)
piece("railing", 16, 24)
hl(0, 0, 16, C.met1); hl(0, 1, 16, C.met3); hl(0, 10, 16, C.met2)
vl(0, 0, 24, C.met2); vl(1, 0, 24, C.met4); vl(8, 2, 22, C.met3)
piece("hvac", 48, 40)
bevel(0, 4, 48, 36, C.met2, C.met1, C.met4)
rect(4, 0, 18, 5, C.met3); hl(4, 0, 18, C.met1)
disc(32, 20, 11, C.met4); disc(32, 20, 9, C.blk3)
for k = -8, 8, 4 do hl(24, 20 + k, 17, C.met3); vl(32 + k, 12, 17, C.met3) end
disc(32, 20, 2, C.met1)
for y = 10, 34, 3 do hl(4, y, 12, C.met3) end
piece("antenna", 16, 72)
for y = 4, 71 do px(4 + y // 24, y, C.met3); px(11 - y // 24, y, C.met3) end
for y = 8, 70, 8 do hl(5, y, 6, C.met4); px(5 + (y // 8) % 6, y + 4, C.met4) end
disc(8, 3, 2, C.red); px(7, 2, C.wht)
piece("water_tower", 48, 72)
rect(6, 0, 36, 6, C.wood4); hl(6, 0, 36, C.wood2)
rect(4, 6, 40, 34, C.wood3)
for x = 4, 43, 4 do vl(x, 6, 34, C.wood4) end
hl(4, 14, 40, C.met3); hl(4, 30, 40, C.met3); vl(5, 6, 34, C.wood2)
for _, lx in ipairs({ 8, 22, 38 }) do rect(lx, 40, 3, 32, C.met3); vl(lx, 40, 32, C.met2) end
for y = 46, 70, 12 do for i = 0, 29 do px(9 + i, y + (i % 12) // 2, C.met4) end end
piece("roof_door", 32, 48)
bevel(0, 0, 32, 48, C.slab1, C.ceil3, C.slab4)
rect(0, 0, 32, 4, C.slab2); hl(0, 0, 32, C.ceil2)
bevel(8, 14, 16, 34, C.met2, C.met1, C.met4); rect(10, 30, 3, 2, C.yel)
rect(10, 6, 12, 5, C.blk2); art(11, 7, { "ggg.g.g.g.g", "g...g.g.g.g", "ggg.g.ggg.g" }, {})
piece("vent_pipe", 12, 20)
rect(3, 6, 6, 14, C.met3); vl(3, 6, 14, C.met1); vl(8, 6, 14, C.met4)
rect(0, 2, 12, 5, C.met2); hl(0, 2, 12, C.met1); hl(0, 6, 12, C.met4)

---------------------------------------------------------------- sewer (level: The Sewers)
newRow()
do
  local B1, B2, B3, M1 = hex("4e605c"), hex("3a4a48"), hex("2c3836"), hex("1e2826")
  local MOSS, SLIME, SLIME2 = hex("4a6a3a"), hex("8ac060"), hex("5a8a40")
  local MORTAR = hex("32403e")
  local function bricks(y0, h, seed)
    -- two courses of 16x8 stones per tile, the second course offset by half a stone
    for course = 0, h // 8 - 1 do
      local cy = y0 + course * 8
      local off = (course % 2) * 8
      for sx = -off, 15, 16 do
        local r = hash(sx + 40, course, seed); local shade = r < 0.75 and B2 or (r < 0.88 and hex("45564f") or hex("34423f"))
        local x0, x1 = math.max(0, sx), math.min(15, sx + 15)
        rect(x0, cy, x1 - x0 + 1, 8, shade)
        hl(x0, cy, x1 - x0 + 1, shade == B3 and B2 or hex("5e706c")) -- lit top edge of each stone
        if sx >= 0 then vl(sx, cy, 8, MORTAR) end
        if sx + 15 <= 15 and sx + 15 >= 0 then vl(sx + 15, cy + 1, 7, B3) end
      end
      hl(0, cy + 7, 16, MORTAR)
    end
    noise(0, y0, 16, h, B3, 0.05, seed)
  end
  piece("sewer_wall", 16, 16); bricks(0, 16, 101)
  piece("sewer_wall_slime", 16, 16); bricks(0, 16, 103)
  for x = 3, 12 do
    local len = 4 + math.floor(hash(x, 1, 7) * 10)
    for y = 0, len do px(x, y, (y == len) and SLIME or ((x + y) % 5 == 0 and SLIME or MOSS)) end
  end
  piece("sewer_wall_top", 16, 16); bricks(0, 16, 105)
  rect(0, 0, 16, 4, M1); dither(0, 4, 16, 2, M1)
  piece("sewer_floor_top", 16, 16) -- wet stone walkway with a shine
  rect(0, 0, 16, 7, hex("5a6668")); hl(0, 0, 16, hex("b8d0d8")); hl(0, 1, 16, hex("7a8a90"))
  noise(0, 2, 16, 4, hex("46525a"), 0.3, 107); for x = 2, 15, 6 do px(x, 1, hex("e8f8ff")) end
  hl(0, 6, 16, M1)
  slab(7); hl(0, 7, 16, C.slab1)
  local function sludge(ph) -- murky pit: bright skin on top, darker the deeper it goes, one slow bubble
    for y = 0, 15 do hl(0, y, 16, y < 4 and hex("3e6a2e") or (y < 9 and hex("2a4a22") or hex("182c16"))) end
    for x = 0, 15 do
      local w = ((x + ph * 3) % 8 < 4) and 0 or 1
      px(x, w, hex("8ac060")); px(x, w + 1, hex("5a8a40"))
    end
    dither(0, 3, 16, 2, hex("2a4a22"))
    local bx = 4 + ph * 6
    px(bx, 1, hex("c8f090")); px(bx + 1, 1, hex("8ac060")); px(bx, 0, hex("5a8a40"))
  end
  piece("sludge_a", 16, 16); sludge(0)
  piece("sludge_b", 16, 16); sludge(1)
  piece("pipe_big", 32, 16) -- horizontal sewer main
  rect(0, 2, 32, 12, hex("5e7068")); hl(0, 2, 32, hex("8aa098")); hl(0, 3, 32, hex("7a9088"))
  hl(0, 12, 32, hex("3e4c48")); hl(0, 13, 32, hex("2a3432"))
  for _, bx in ipairs({ 6, 24 }) do rect(bx, 1, 3, 14, hex("4a5a54")); vl(bx, 1, 14, hex("9ab0a8")) end
  noise(0, 4, 32, 8, hex("8a6a3a"), 0.06, 111)
  piece("pipe_drip", 16, 32) -- pipe coming out of the wall, dripping
  rect(4, 0, 9, 18, hex("5e7068")); vl(4, 0, 18, hex("8aa098")); vl(12, 0, 18, hex("3e4c48"))
  rect(2, 16, 13, 4, hex("4a5a54")); hl(2, 16, 13, hex("9ab0a8"))
  rect(6, 20, 5, 2, hex("2a3432")); px(8, 23, SLIME); px(8, 26, SLIME); px(8, 30, hex("c8f090"))
  piece("grate", 24, 24)
  disc(12, 12, 11, M1); disc(12, 12, 10, hex("4a5a54"))
  for x = 4, 20, 3 do vl(x, 4, 17, M1) end
  disc(12, 12, 3, hex("1a201e"))
  piece("sewer_ladder", 16, 56) -- repeats every 8px, so it can be stacked to any height
  for _, lx in ipairs({ 2, 12 }) do
    rect(lx, 0, 2, 56, hex("6a7a80")); vl(lx, 0, 56, hex("b8c8d0")); vl(lx + 2, 0, 56, hex("1e2826"))
  end
  for y = 3, 55, 8 do hl(4, y, 8, hex("8a9aa0")); hl(4, y + 1, 8, hex("3a4648")) end
  for y = 7, 55, 16 do px(1, y, hex("2a3432")); px(14, y, hex("2a3432")) end -- wall brackets
  piece("sewer_arch", 48, 56) -- tunnel mouth: stone ring, deep opening, sludge glow at the bottom
  local function inside(x, y, r) local dx, dy = x - 23.5, math.max(0, 24 - y); return dx * dx + dy * dy < r * r end
  for y = 0, 55 do for x = 0, 47 do
    if inside(x, y, 23) and not inside(x, y, 17) then -- ring of wedge stones
      local ang = math.atan(24 - y, x - 23.5)
      local k = math.floor((ang + 0.2) / (math.pi / 9))
      local edge = math.abs(((ang + 0.2) / (math.pi / 9)) - k) < 0.12
      px(x, y, edge and MORTAR or (k % 2 == 0 and B1 or B2))
    elseif inside(x, y, 17) then -- the dark tunnel, darker the deeper it goes
      local d = (y < 24) and 0 or (y - 24) / 32
      px(x, y, (d < 0.3) and hex("1a2422") or (d < 0.65 and hex("111816") or hex("0a0f0e")))
    end
  end end
  for x = 8, 39 do if inside(x, 48, 17) then px(x, 50, hex("4a8a3a")); px(x, 51, hex("2e5a2a")) end end -- sludge stream
  for x = 10, 37, 5 do px(x, 49, hex("8ac060")) end
  for y = 0, 55 do for x = 0, 47 do -- crisp outline around the ring
    if inside(x, y, 23.6) and not inside(x, y, 23) then px(x, y, M1) end
  end end
  rect(0, 54, 7, 2, MORTAR); rect(41, 54, 7, 2, MORTAR)
end

---------------------------------------------------------------- executive bathroom (same level)
newRow()
do
  local MW, MV, MV2, GOLD, GOLD2 = hex("f6f3ee"), hex("d4cfc8"), hex("b8b2aa"), C.yel, C.gold2
  local function marble(y0, h, seed)
    rect(0, y0, 16, h, MW)
    local x = hash(1, y0, seed) * 16
    for y = y0, y0 + h - 1 do
      x = x + (hash(y, 2, seed) - 0.5) * 2.4
      px(math.floor(x) % 16, y, MV); px((math.floor(x) + 1) % 16, y, MV2)
    end
    noise(0, y0, 16, h, hex("ebe6de"), 0.12, seed + 3)
  end
  piece("marble_wall", 16, 16); marble(0, 16, 121)
  piece("marble_rail", 16, 16); marble(0, 10, 123)
  hl(0, 10, 16, GOLD); hl(0, 11, 16, hex("fff0a0")); rect(0, 12, 16, 2, GOLD); hl(0, 14, 16, GOLD2); hl(0, 15, 16, hex("7a5a1c"))
  piece("marble_wainscot", 16, 16); marble(0, 16, 125)
  outline(2, 2, 12, 12, MV2); hl(3, 3, 10, hex("ffffff"))
  piece("bath_floor_top", 16, 16) -- polished black and white diamonds
  for y = 0, 6 do for x = 0, 15 do
    local d = (math.abs((x % 8) - 4) + math.abs(y - 3)) <= 3
    px(x, y, d and hex("1c1e2a") or MW)
  end end
  hl(0, 0, 16, hex("ffffff")); px(3, 1, hex("ffffff")); px(11, 2, hex("ffffff")); hl(0, 6, 16, hex("8a8478"))
  slab(7); hl(0, 7, 16, C.slab1)
  piece("stall", 32, 56)
  rect(0, 0, 32, 50, hex("d8e8e0")); outline(0, 0, 32, 50, hex("9ab0a8"))
  bevel(4, 4, 24, 44, hex("e8f4ee"), hex("ffffff"), hex("a8c0b8"))
  rect(22, 24, 3, 4, GOLD); px(23, 25, hex("fff0a0"))
  rect(10, 10, 12, 5, hex("ffffff")); art(12, 11, { "kk..k.k", "k.k.kkk", "kk..k.k" }, { k = C.blk3 })
  rect(0, 50, 2, 6, GOLD2); rect(30, 50, 2, 6, GOLD2)
  piece("sink", 48, 30)
  rect(0, 0, 48, 6, MW); hl(0, 0, 48, hex("ffffff")); hl(0, 5, 48, MV2)
  noise(0, 1, 48, 4, MV, 0.15, 127)
  rect(16, 2, 16, 3, hex("c8d4dc")); hl(17, 2, 14, hex("e8f0f4"))
  art(22, -1, { ".gg.", "g..g", "g..." }, { g = GOLD })
  for i = 0, 2 do bevel(1 + i * 16, 6, 15, 24, hex("3a2a2a"), hex("5a4040"), hex("1e1414")); px(8 + i * 16, 16, GOLD) end
  piece("mirror", 32, 28)
  bevel(0, 0, 32, 28, GOLD, hex("fff0a0"), GOLD2)
  rect(3, 3, 26, 22, hex("bcd8e8"))
  for i = 0, 10 do px(6 + i, 20 - i, hex("ffffff")); px(7 + i, 20 - i, hex("e0f0f8")); px(16 + i, 22 - i, hex("e0f0f8")) end
  piece("toilet", 22, 26)
  rect(2, 0, 10, 12, MW); outline(2, 0, 10, 12, MV2); rect(4, 2, 4, 2, GOLD)
  rect(2, 12, 18, 5, MW); outline(2, 12, 18, 5, MV2); hl(3, 12, 16, hex("ffffff"))
  rect(6, 17, 10, 7, MW); vl(15, 17, 7, MV2); rect(4, 24, 14, 2, MV2)
  piece("hand_dryer", 16, 14)
  bevel(1, 0, 14, 11, hex("c8d0dc"), hex("ffffff"), hex("8890a6")); rect(5, 11, 6, 3, hex("8890a6")); px(12, 3, C.led)
  piece("wc_sign", 24, 12)
  rect(0, 0, 24, 12, GOLD); outline(0, 0, 24, 12, GOLD2)
  art(3, 3, { "k...k.kkk.kkk", "k.k.k.k...k..", ".k.k..kkk.kkk" }, { k = hex("3a2a1c") })
end

---------------------------------------------------------------- mainframe (level: The Mainframe)
newRow()
do
  local BK, GRID, CY, MG, CY2 = hex("0a0c18"), hex("1a2040"), C.teal, hex("ff3cd2"), C.teal2
  piece("mf_wall", 16, 16)
  rect(0, 0, 16, 16, BK); hl(0, 7, 16, GRID); vl(7, 0, 16, GRID); hl(0, 15, 16, GRID); vl(15, 0, 16, GRID)
  px(7, 7, CY); px(15, 15, MG); noise(0, 0, 16, 16, hex("121630"), 0.06, 131)
  piece("mf_wall_glow", 16, 16)
  rect(0, 0, 16, 16, BK); hl(0, 7, 16, CY2); vl(7, 0, 16, GRID); hl(0, 15, 16, GRID)
  for x = 0, 15, 2 do px(x, 7, CY) end; disc(7, 7, 1.5, hex("c0fff4"))
  piece("mf_wall_top", 16, 16)
  rect(0, 0, 16, 16, BK); rect(0, 0, 16, 3, hex("1c2240")); hl(0, 3, 16, MG); hl(0, 4, 16, hex("7a1c6a"))
  vl(7, 5, 11, GRID)
  piece("mf_floor_top", 16, 16) -- glossy black with a neon edge
  rect(0, 0, 16, 7, hex("12142a")); hl(0, 0, 16, CY); hl(0, 1, 16, CY2)
  for x = 3, 15, 8 do vl(x, 2, 4, hex("1e2448")) end; px(10, 3, hex("2a3060"))
  hl(0, 6, 16, hex("05060c"))
  slab(7); rect(0, 7, 16, 9, hex("10121e")); noise(0, 8, 16, 8, hex("1a1e30"), 0.3, 133); hl(0, 7, 16, hex("2a2e48"))
  piece("mf_ceiling", 16, 16)
  rect(0, 0, 16, 16, hex("10121e")); hl(0, 15, 16, hex("2a2e48"))
  for x = 1, 15, 5 do vl(x, 0, 12, hex("1c2038")); px(x, 12, MG) end
  local function rack(seed)
    rect(0, 0, 32, 88, hex("0c0e1a")); outline(0, 0, 32, 88, hex("2a2e48")); vl(1, 1, 86, hex("3a4068"))
    for u = 0, 19 do
      local y = 3 + u * 4
      rect(3, y, 26, 3, hex("161a30")); hl(3, y, 26, hex("22284a"))
      for i = 0, 7 do
        local r = hash(u, i, seed)
        px(5 + i * 3, y + 1, r < 0.35 and CY or r < 0.55 and MG or r < 0.7 and hex("6a5aff") or hex("0c0e1a"))
      end
    end
    rect(3, 83, 26, 2, MG)
  end
  piece("mf_rack_a", 32, 88); rack(141)
  piece("mf_rack_b", 32, 88); rack(142)
  piece("holo", 48, 32) -- holographic dashboard
  rect(0, 0, 48, 32, hex("06202a")); outline(0, 0, 48, 32, CY2)
  for y = 2, 30, 2 do hl(1, y, 46, hex("08303c")) end
  local hgt = { 6, 10, 8, 14, 12, 18, 16, 22 }
  for i, h in ipairs(hgt) do rect(4 + (i - 1) * 5, 28 - h, 3, h, i % 2 == 0 and CY or CY2) end
  for i = 0, 20 do px(4 + i * 2, 8 + math.floor(math.sin(i * 0.7) * 3), MG) end
  piece("data_core", 32, 80) -- glowing energy column
  bevel(4, 0, 24, 8, hex("2a2e48"), hex("4a5078"), hex("12142a"))
  bevel(4, 72, 24, 8, hex("2a2e48"), hex("4a5078"), hex("12142a"))
  rect(9, 8, 14, 64, hex("0a3a4a"))
  for y = 8, 71 do
    local g = (y % 12 < 2) and hex("c0fff4") or (y % 12 < 4) and CY or nil
    if g then hl(9, y, 14, g) end
  end
  vl(15, 8, 64, hex("7affea")); vl(16, 8, 64, hex("c0fff4"))
  piece("cable_hang", 16, 32)
  for _, c in ipairs({ { 3, hex("2a2e48") }, { 7, hex("3a1a4a") }, { 11, hex("1a3a4a") } }) do
    for y = 0, 24 + (c[1] % 3) * 3 do px(c[1] + math.floor(math.sin(y * 0.3) * 1.2), y, c[2]) end
  end
end

---------------------------------------------------------------- sewer extras: pipe platforms and a falling drip
newRow()
local RUST1, RUST2, RUST3, MOSS, WATER, WET = hex("c07040"), hex("8a4a2a"), hex("5a2e1c"), hex("4e7a36"), hex("5ac8a0"), hex("c8f0e0")
local function rustPipe(capL, capR)
  hl(0, 0, 16, RUST1); rect(0, 1, 16, 6, RUST2); hl(0, 2, 16, RUST1); hl(0, 7, 16, RUST3)
  for x = 4, 15, 8 do rect(x, 0, 2, 8, RUST3); px(x, 1, RUST1) end
  noise(0, 1, 16, 6, MOSS, 0.06, 85)
  if capL then rect(0, 0, 3, 8, RUST3); vl(0, 0, 8, RUST1) end
  if capR then rect(13, 0, 3, 8, RUST3); vl(15, 0, 8, RUST2) end
  vl(7, 8, 8, RUST3); vl(8, 8, 8, RUST2)
end
piece("pipe_l", 16, 16); rustPipe(true, false)
piece("pipe_m", 16, 16); rustPipe(false, false)
piece("pipe_r", 16, 16); rustPipe(false, true)
local function drip(phase)
  vl(3, 0, 6, MOSS); vl(4, 0, 4, WATER)
  if phase == 0 then disc(4, 8, 1.2, WATER); px(4, 7, WET)
  else disc(4, 18, 1.2, WATER); px(4, 17, WET); px(4, 13, WATER) end
end
piece("drip_a", 8, 24); drip(0)
piece("drip_b", 8, 24); drip(1)

---------------------------------------------------------------- save tileset
local usedH = shelfY + shelfH
local sheet = Image(SHEET_W, usedH, ColorMode.RGB)
sheet:drawImage(img, Point(0, 0))
local spr = Sprite(SHEET_W, usedH, ColorMode.RGB)
spr:newCel(spr.layers[1], 1, sheet, Point(0, 0))
spr.layers[1].name = "tiles"
for _, m in ipairs(MANIFEST) do
  local s = spr:newSlice(Rectangle(m.x, m.y, m.w, m.h))
  s.name = m.name
end
spr:saveAs(outDir .. "/tileset.aseprite")
sheet:saveAs(outDir .. "/tileset.png")

local f = io.open(outDir .. "/tileset.json", "w")
f:write("{\n  \"pieces\": {\n")
for i, m in ipairs(MANIFEST) do
  f:write(string.format("    \"%s\": { \"x\": %d, \"y\": %d, \"w\": %d, \"h\": %d }%s\n",
    m.name, m.x, m.y, m.w, m.h, i < #MANIFEST and "," or ""))
end
f:write("  }\n}\n")
f:close()

---------------------------------------------------------------- mockup room
local byName = {}
for _, m in ipairs(MANIFEST) do byName[m.name] = m end
local SW, SH, FLOOR = 384, 216, 168
local scene = Image(SW, SH, ColorMode.RGB)
local function put(name, x, y)
  local m = byName[name]
  for j = 0, m.h - 1 do
    for i = 0, m.w - 1 do
      local c = sheet:getPixel(m.x + i, m.y + j)
      if app.pixelColor.rgbaA(c) > 0 and x + i >= 0 and x + i < SW and y + j < SH then scene:drawPixel(x + i, y + j, c) end
    end
  end
end
local function onFloor(name, x) put(name, x, FLOOR - byName[name].h) end
for c = 0, SW // 16 - 1 do
  local x = c * 16
  put(c % 6 == 2 and "ceiling_light_l" or c % 6 == 3 and "ceiling_light_r" or "ceiling", x, 0)
  put("wall_top", x, 16)
  for y = 32, 96, 16 do put("wall", x, y) end
  put("rail", x, 112); put("wainscot", x, 128); put("baseboard", x, 152)
  put("floor_top", x, FLOOR); put("floor_fill", x, 184); put("floor_pipe", x, 200)
end
put("pillar_top", 0, 16); for y = 32, 144, 16 do put("pillar", 0, y) end; put("pillar_base", 0, 152)
put("window", 40, 44); put("window_blinds", 104, 44); put("clock", 170, 40); put("poster", 196, 52)
put("employee_photo", 236, 60); put("exit_sign", 292, 40); put("camera", 350, 22)
onFloor("door", 160); onFloor("plant", 196)
onFloor("cubicle_l", 220); onFloor("cubicle_m", 236); onFloor("cubicle_r", 252)
onFloor("desk", 30); put("monitor", 44, FLOOR - 28 - 24); onFloor("chair", 80)
onFloor("filing_cabinet", 108); onFloor("water_cooler", 132)
onFloor("server_a", 300); onFloor("server_b", 326); onFloor("trash", 356)
put("pickup_coffee", 236, 96)
if heroPath and app.fs.isFile(heroPath) then
  local hs = app.open(heroPath)
  local hero = Image(hs.width, hs.height, ColorMode.RGB)
  hero:drawSprite(hs, 1)
  scene:drawImage(hero, Point(260, FLOOR - 61))
  hs:close()
end
scene:saveAs(outDir .. "/mockup.png")

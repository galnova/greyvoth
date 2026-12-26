-- Shared pixel-art helpers for the build_*.lua scripts.
-- A "layer" is a sparse grid of material characters. Shapes are drawn into
-- layers, then stamp() rasterizes a layer with a palette and a 1px selective
-- outline (each outline pixel takes a dark tint of the material it borders).

local L = {}

function L.hex(s, a)
  return app.pixelColor.rgba(tonumber(s:sub(1, 2), 16), tonumber(s:sub(3, 4), 16),
                             tonumber(s:sub(5, 6), 16), a or 255)
end

function L.layer() return { px = {}, minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9 } end

function L.set(lay, x, y, ch)
  x, y = math.floor(x + 0.5), math.floor(y + 0.5)
  lay.px[y * 4096 + x] = ch
  if x < lay.minX then lay.minX = x end
  if y < lay.minY then lay.minY = y end
  if x > lay.maxX then lay.maxX = x end
  if y > lay.maxY then lay.maxY = y end
end

function L.get(lay, x, y) return lay.px[y * 4096 + x] end

-- Copy an ascii grid into a layer ('.' is transparent).
function L.grid(lay, g, ox, oy)
  for j, row in ipairs(g) do
    for i = 1, #row do
      local ch = row:sub(i, i)
      if ch ~= "." then L.set(lay, ox + i - 1, oy + j - 1, ch) end
    end
  end
end

-- Thick segment from (ax,ay) to (bx,by). Pixels on the side away from the
-- light (left of the segment direction, i.e. back/bottom) get `shade`;
-- `hi` (optional) marks the lit edge.
function L.capsule(lay, ax, ay, bx, by, r, fill, shade, hi)
  local dx, dy = bx - ax, by - ay
  local len2 = dx * dx + dy * dy
  local len = math.sqrt(len2)
  for y = math.floor(math.min(ay, by) - r - 1), math.ceil(math.max(ay, by) + r + 1) do
    for x = math.floor(math.min(ax, bx) - r - 1), math.ceil(math.max(ax, bx) + r + 1) do
      local t = 0
      if len2 > 0 then t = math.max(0, math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2)) end
      local cx, cy = ax + dx * t, ay + dy * t
      local ox, oy = x - cx, y - cy
      if ox * ox + oy * oy <= r * r then
        local s = len > 0 and (dx * oy - dy * ox) / len or 0
        local ch = fill
        if s > r * 0.3 then ch = shade elseif hi and s < -r * 0.55 then ch = hi end
        L.set(lay, x, y, ch)
      end
    end
  end
end

function L.disc(lay, cx, cy, r, fill, shade, hi)
  for y = math.floor(cy - r - 1), math.ceil(cy + r + 1) do
    for x = math.floor(cx - r - 1), math.ceil(cx + r + 1) do
      local ox, oy = x - cx, y - cy
      if ox * ox + oy * oy <= r * r then
        local ch = fill
        if ox - oy < -r * 0.6 then ch = shade elseif hi and ox - oy > r * 0.7 then ch = hi end
        L.set(lay, x, y, ch)
      end
    end
  end
end

-- Filled rounded rectangle with a lit top/left band and shaded bottom/right band.
function L.rrect(lay, x, y, w, h, rad, fill, shade, hi)
  for j = 0, h - 1 do
    for i = 0, w - 1 do
      local cx = math.max(rad, math.min(w - 1 - rad, i))
      local cy = math.max(rad, math.min(h - 1 - rad, j))
      local ox, oy = i - cx, j - cy
      if ox * ox + oy * oy <= rad * rad + 0.5 then
        local ch = fill
        if hi and (j == 0 or i == 0) then ch = hi end
        if shade and (j >= h - 2 or i >= w - 2) then ch = shade end
        L.set(lay, x + i, y + j, ch)
      end
    end
  end
end

-- Rasterize a layer onto img at offset (ox, oy).
-- mode: "full" outline always, "soft" outline only onto empty pixels, "none".
function L.stamp(img, lay, pal, sel, ol, mode, ox, oy)
  ox, oy = ox or 0, oy or 0
  if lay.minX > lay.maxX then return end
  local function inside(px, py) return px >= 0 and py >= 0 and px < img.width and py < img.height end
  if mode ~= "none" then
    for y = lay.minY - 1, lay.maxY + 1 do
      for x = lay.minX - 1, lay.maxX + 1 do
        if not L.get(lay, x, y) then
          -- prefer the pixel below/behind so feet and backs get the darkest line
          local n = L.get(lay, x, y + 1) or L.get(lay, x - 1, y) or L.get(lay, x + 1, y) or L.get(lay, x, y - 1)
          if n then
            local px, py = x + ox, y + oy
            if inside(px, py) and (mode == "full" or app.pixelColor.rgbaA(img:getPixel(px, py)) == 0) then
              img:drawPixel(px, py, sel[n] or ol)
            end
          end
        end
      end
    end
  end
  for y = lay.minY, lay.maxY do
    for x = lay.minX, lay.maxX do
      local ch = L.get(lay, x, y)
      if ch and pal[ch] and inside(x + ox, y + oy) then img:drawPixel(x + ox, y + oy, pal[ch]) end
    end
  end
end

-- Rotate an image 90 degrees counter-clockwise (used for knocked-out poses).
function L.rotateCCW(src)
  local dst = Image(src.height, src.width, ColorMode.RGB)
  for y = 0, src.height - 1 do
    for x = 0, src.width - 1 do
      local c = src:getPixel(x, y)
      if app.pixelColor.rgbaA(c) > 0 then dst:drawPixel(y, src.width - 1 - x, c) end
    end
  end
  return dst
end

-- Lowest opaque row of an image (or -1).
function L.bottomRow(img)
  for y = img.height - 1, 0, -1 do
    for x = 0, img.width - 1 do
      if app.pixelColor.rgbaA(img:getPixel(x, y)) > 0 then return y end
    end
  end
  return -1
end

return L

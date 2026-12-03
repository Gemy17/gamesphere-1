'use strict';
// Game District scripting: a Roblox-style Lua API (game, workspace, Instance, Vector3, CFrame, Color3, TweenService ...)
// running on fengari (Lua 5.3 in JavaScript). Instances live in the engine (gdengine.js); Lua talks to it through a small bridge.
window.GDE_LUA = String.raw`
local js = require "js"
local B = js.global.__GDE_IN
local OUT = js.global.__GDE_OUT
local sqrt, sin, cos, abs, floor, atan2, asin, pi = math.sqrt, math.sin, math.cos, math.abs, math.floor, math.atan, math.asin, math.pi
local rad, deg = math.rad, math.deg
local tointeger = math.tointeger
local function clean(v) if type(v) == "number" then return tointeger(v) or v end return v end

------------------------------------------------------------------ Vector3
local Vector3 = {}
local V3 = {}
local function V3new(x, y, z) return setmetatable({ X = x or 0, Y = y or 0, Z = z or 0 }, V3) end
local V3m = {}
V3.__index = function(v, k)
  if k == "Magnitude" or k == "magnitude" then return sqrt(v.X * v.X + v.Y * v.Y + v.Z * v.Z) end
  if k == "Unit" or k == "unit" then local m = sqrt(v.X * v.X + v.Y * v.Y + v.Z * v.Z); if m == 0 then return V3new(0, 0, 0) end return V3new(v.X / m, v.Y / m, v.Z / m) end
  if k == "x" then return v.X elseif k == "y" then return v.Y elseif k == "z" then return v.Z end
  return V3m[k]
end
V3.__add = function(a, b) return V3new(a.X + b.X, a.Y + b.Y, a.Z + b.Z) end
V3.__sub = function(a, b) return V3new(a.X - b.X, a.Y - b.Y, a.Z - b.Z) end
V3.__mul = function(a, b)
  if type(a) == "number" then return V3new(a * b.X, a * b.Y, a * b.Z) end
  if type(b) == "number" then return V3new(a.X * b, a.Y * b, a.Z * b) end
  return V3new(a.X * b.X, a.Y * b.Y, a.Z * b.Z)
end
V3.__div = function(a, b)
  if type(b) == "number" then return V3new(a.X / b, a.Y / b, a.Z / b) end
  if type(a) == "number" then return V3new(a / b.X, a / b.Y, a / b.Z) end
  return V3new(a.X / b.X, a.Y / b.Y, a.Z / b.Z)
end
V3.__unm = function(a) return V3new(-a.X, -a.Y, -a.Z) end
V3.__eq = function(a, b) return a.X == b.X and a.Y == b.Y and a.Z == b.Z end
V3.__tostring = function(a) return tostring(clean(a.X)) .. ", " .. tostring(clean(a.Y)) .. ", " .. tostring(clean(a.Z)) end
V3.__type = "Vector3"
function V3m.Dot(a, b) return a.X * b.X + a.Y * b.Y + a.Z * b.Z end
function V3m.Cross(a, b) return V3new(a.Y * b.Z - a.Z * b.Y, a.Z * b.X - a.X * b.Z, a.X * b.Y - a.Y * b.X) end
function V3m.Lerp(a, b, t) return V3new(a.X + (b.X - a.X) * t, a.Y + (b.Y - a.Y) * t, a.Z + (b.Z - a.Z) * t) end
function V3m.Abs(a) return V3new(abs(a.X), abs(a.Y), abs(a.Z)) end
function V3m.Floor(a) return V3new(floor(a.X), floor(a.Y), floor(a.Z)) end
function V3m.Ceil(a) return V3new(math.ceil(a.X), math.ceil(a.Y), math.ceil(a.Z)) end
function V3m.Min(a, b) return V3new(math.min(a.X, b.X), math.min(a.Y, b.Y), math.min(a.Z, b.Z)) end
function V3m.Max(a, b) return V3new(math.max(a.X, b.X), math.max(a.Y, b.Y), math.max(a.Z, b.Z)) end
function V3m.FuzzyEq(a, b, e) e = e or 1e-5; return abs(a.X - b.X) <= e and abs(a.Y - b.Y) <= e and abs(a.Z - b.Z) <= e end
Vector3.new = V3new
Vector3.zero = V3new(0, 0, 0); Vector3.one = V3new(1, 1, 1)
Vector3.xAxis = V3new(1, 0, 0); Vector3.yAxis = V3new(0, 1, 0); Vector3.zAxis = V3new(0, 0, 1)

------------------------------------------------------------------ Vector2
local Vector2 = {}
local V2 = {}
local function V2new(x, y) return setmetatable({ X = x or 0, Y = y or 0 }, V2) end
V2.__index = function(v, k)
  if k == "Magnitude" then return sqrt(v.X * v.X + v.Y * v.Y) end
  if k == "Unit" then local m = sqrt(v.X * v.X + v.Y * v.Y); if m == 0 then return V2new() end return V2new(v.X / m, v.Y / m) end
  if k == "x" then return v.X elseif k == "y" then return v.Y end
  if k == "Lerp" then return function(a, b, t) return V2new(a.X + (b.X - a.X) * t, a.Y + (b.Y - a.Y) * t) end end
  if k == "Dot" then return function(a, b) return a.X * b.X + a.Y * b.Y end end
end
V2.__add = function(a, b) return V2new(a.X + b.X, a.Y + b.Y) end
V2.__sub = function(a, b) return V2new(a.X - b.X, a.Y - b.Y) end
V2.__mul = function(a, b) if type(a) == "number" then return V2new(a * b.X, a * b.Y) end if type(b) == "number" then return V2new(a.X * b, a.Y * b) end return V2new(a.X * b.X, a.Y * b.Y) end
V2.__div = function(a, b) if type(b) == "number" then return V2new(a.X / b, a.Y / b) end return V2new(a.X / b.X, a.Y / b.Y) end
V2.__unm = function(a) return V2new(-a.X, -a.Y) end
V2.__eq = function(a, b) return a.X == b.X and a.Y == b.Y end
V2.__tostring = function(a) return tostring(clean(a.X)) .. ", " .. tostring(clean(a.Y)) end
V2.__type = "Vector2"
Vector2.new = V2new; Vector2.zero = V2new(0, 0); Vector2.one = V2new(1, 1)

------------------------------------------------------------------ Color3
local Color3 = {}
local C3 = {}
local function C3new(r, g, b) return setmetatable({ R = r or 0, G = g or 0, B = b or 0 }, C3) end
local C3m = {}
C3.__index = function(c, k) if k == "r" then return c.R elseif k == "g" then return c.G elseif k == "b" then return c.B end return C3m[k] end
C3.__eq = function(a, b) return a.R == b.R and a.G == b.G and a.B == b.B end
C3.__tostring = function(c) return tostring(clean(c.R)) .. ", " .. tostring(clean(c.G)) .. ", " .. tostring(clean(c.B)) end
C3.__type = "Color3"
function C3m.Lerp(a, b, t) return C3new(a.R + (b.R - a.R) * t, a.G + (b.G - a.G) * t, a.B + (b.B - a.B) * t) end
function C3m.ToHex(c) return string.format("%02X%02X%02X", floor(c.R * 255 + 0.5), floor(c.G * 255 + 0.5), floor(c.B * 255 + 0.5)) end
function C3m.ToHSV(c)
  local r, g, b = c.R, c.G, c.B
  local mx, mn = math.max(r, g, b), math.min(r, g, b)
  local h, s, v = 0, 0, mx
  local d = mx - mn
  if mx > 0 then s = d / mx end
  if d > 0 then
    if mx == r then h = (g - b) / d % 6 elseif mx == g then h = (b - r) / d + 2 else h = (r - g) / d + 4 end
    h = h / 6
  end
  return h, s, v
end
Color3.new = C3new
function Color3.fromRGB(r, g, b) return C3new((r or 0) / 255, (g or 0) / 255, (b or 0) / 255) end
function Color3.fromHSV(h, s, v)
  local i = floor(h * 6); local f = h * 6 - i
  local p, q, t = v * (1 - s), v * (1 - f * s), v * (1 - (1 - f) * s)
  i = i % 6
  if i == 0 then return C3new(v, t, p) elseif i == 1 then return C3new(q, v, p) elseif i == 2 then return C3new(p, v, t)
  elseif i == 3 then return C3new(p, q, v) elseif i == 4 then return C3new(t, p, v) else return C3new(v, p, q) end
end
function Color3.toHSV(c) return C3m.ToHSV(c) end
function Color3.fromHex(h)
  h = tostring(h):gsub("#", "")
  return C3new(tonumber(h:sub(1, 2), 16) / 255, tonumber(h:sub(3, 4), 16) / 255, tonumber(h:sub(5, 6), 16) / 255)
end

------------------------------------------------------------------ BrickColor
local BrickColor = {}
local BCM = {}
local PALETTE = {
  { "White", 242, 243, 243 }, { "Institutional white", 248, 248, 248 }, { "Light stone grey", 229, 228, 223 }, { "Medium stone grey", 163, 162, 165 },
  { "Dark stone grey", 99, 95, 98 }, { "Black", 27, 42, 53 }, { "Really black", 17, 17, 17 }, { "Bright red", 196, 40, 28 }, { "Really red", 255, 0, 0 },
  { "Bright orange", 218, 133, 65 }, { "Neon orange", 213, 115, 61 }, { "Bright yellow", 245, 205, 48 }, { "New Yeller", 255, 255, 0 },
  { "Bright green", 75, 151, 75 }, { "Lime green", 0, 255, 0 }, { "Dark green", 40, 127, 71 }, { "Earth green", 39, 70, 45 }, { "Sea green", 52, 142, 64 },
  { "Bright blue", 13, 105, 172 }, { "Really blue", 0, 0, 255 }, { "Deep blue", 33, 84, 185 }, { "Cyan", 4, 175, 236 }, { "Toothpaste", 0, 255, 255 },
  { "Navy blue", 0, 32, 96 }, { "Bright violet", 107, 50, 124 }, { "Royal purple", 98, 37, 209 }, { "Magenta", 170, 0, 170 }, { "Hot pink", 255, 0, 191 },
  { "Pink", 255, 102, 204 }, { "Brown", 124, 92, 70 }, { "Reddish brown", 105, 64, 40 }, { "Nougat", 204, 142, 105 }, { "Gold", 239, 184, 56 },
  { "Sand red", 149, 121, 119 }, { "Teal", 18, 238, 212 }, { "Pastel blue", 128, 187, 219 }, { "Light blue", 180, 210, 228 }, { "Lavender", 140, 91, 159 }
}
local BCByName, BCList = {}, {}
local BCmt = { __index = function(b, k) if k == "Color" then return b._c elseif k == "Name" then return b._n elseif k == "r" then return b._c.R elseif k == "g" then return b._c.G elseif k == "b" then return b._c.B end end,
  __tostring = function(b) return b._n end, __eq = function(a, b) return a._n == b._n end, __type = "BrickColor" }
for _, p in ipairs(PALETTE) do local o = setmetatable({ _n = p[1], _c = Color3.fromRGB(p[2], p[3], p[4]) }, BCmt); BCByName[p[1]] = o; BCList[#BCList + 1] = o end
local function nearestBC(c)
  local best, bd = BCList[1], math.huge
  for _, b in ipairs(BCList) do local d = (b._c.R - c.R) ^ 2 + (b._c.G - c.G) ^ 2 + (b._c.B - c.B) ^ 2; if d < bd then bd, best = d, b end end
  return best
end
function BrickColor.new(a, g, b)
  if type(a) == "string" then return BCByName[a] or BCByName["Medium stone grey"] end
  if type(a) == "table" and getmetatable(a) == C3 then return nearestBC(a) end
  if type(a) == "number" and g then return nearestBC(C3new(a, g, b)) end
  return BCByName["Medium stone grey"]
end
function BrickColor.random() return BCList[math.random(#BCList)] end
function BrickColor.palette(i) return BCList[(i or 0) % #BCList + 1] end
for _, n in ipairs({ "White", "Black", "Red", "Yellow", "Green", "Blue", "Gray", "DarkGray" }) do end
BrickColor.White = function() return BCByName["White"] end; BrickColor.Black = function() return BCByName["Black"] end
BrickColor.Red = function() return BCByName["Bright red"] end; BrickColor.Yellow = function() return BCByName["Bright yellow"] end
BrickColor.Green = function() return BCByName["Bright green"] end; BrickColor.Blue = function() return BCByName["Bright blue"] end
BrickColor.Gray = function() return BCByName["Medium stone grey"] end; BrickColor.DarkGray = function() return BCByName["Dark stone grey"] end

------------------------------------------------------------------ CFrame
local CFrame = {}
local CF = {}
local function CFraw(x, y, z, a, b, c, d, e, f, g, h, i)
  return setmetatable({ x, y, z, a, b, c, d, e, f, g, h, i }, CF)
end
local function rotX(t) local c, s = cos(t), sin(t); return 1, 0, 0, 0, c, -s, 0, s, c end
local function rotY(t) local c, s = cos(t), sin(t); return c, 0, s, 0, 1, 0, -s, 0, c end
local function rotZ(t) local c, s = cos(t), sin(t); return c, -s, 0, s, c, 0, 0, 0, 1 end
local function mm(a, b) -- 3x3 multiply, each as 9 numbers in a table
  return {
    a[1] * b[1] + a[2] * b[4] + a[3] * b[7], a[1] * b[2] + a[2] * b[5] + a[3] * b[8], a[1] * b[3] + a[2] * b[6] + a[3] * b[9],
    a[4] * b[1] + a[5] * b[4] + a[6] * b[7], a[4] * b[2] + a[5] * b[5] + a[6] * b[8], a[4] * b[3] + a[5] * b[6] + a[6] * b[9],
    a[7] * b[1] + a[8] * b[4] + a[9] * b[7], a[7] * b[2] + a[8] * b[5] + a[9] * b[8], a[7] * b[3] + a[8] * b[6] + a[9] * b[9] }
end
local function rotOf(cf) return { cf[4], cf[5], cf[6], cf[7], cf[8], cf[9], cf[10], cf[11], cf[12] } end
local function fromRot(x, y, z, r) return CFraw(x, y, z, r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9]) end
local CFm = {}
CF.__index = function(cf, k)
  if k == "Position" or k == "p" then return V3new(cf[1], cf[2], cf[3]) end
  if k == "X" then return cf[1] elseif k == "Y" then return cf[2] elseif k == "Z" then return cf[3] end
  if k == "LookVector" or k == "lookVector" then return V3new(-cf[6], -cf[9], -cf[12]) end
  if k == "RightVector" then return V3new(cf[4], cf[7], cf[10]) end
  if k == "UpVector" then return V3new(cf[5], cf[8], cf[11]) end
  if k == "XVector" then return V3new(cf[4], cf[7], cf[10]) end
  if k == "YVector" then return V3new(cf[5], cf[8], cf[11]) end
  if k == "ZVector" then return V3new(cf[6], cf[9], cf[12]) end
  if k == "Rotation" then return fromRot(0, 0, 0, rotOf(cf)) end
  return CFm[k]
end
CF.__type = "CFrame"
CF.__tostring = function(cf) local t = {} for i = 1, 12 do t[i] = tostring(clean(cf[i])) end return table.concat(t, ", ") end
local function xform(cf, v) return V3new(cf[1] + cf[4] * v.X + cf[5] * v.Y + cf[6] * v.Z, cf[2] + cf[7] * v.X + cf[8] * v.Y + cf[9] * v.Z, cf[3] + cf[10] * v.X + cf[11] * v.Y + cf[12] * v.Z) end
local function xvec(cf, v) return V3new(cf[4] * v.X + cf[5] * v.Y + cf[6] * v.Z, cf[7] * v.X + cf[8] * v.Y + cf[9] * v.Z, cf[10] * v.X + cf[11] * v.Y + cf[12] * v.Z) end
CF.__mul = function(a, b)
  if getmetatable(b) == V3 then return xform(a, b) end
  local p = xform(a, V3new(b[1], b[2], b[3]))
  return fromRot(p.X, p.Y, p.Z, mm(rotOf(a), rotOf(b)))
end
CF.__add = function(a, v) return CFraw(a[1] + v.X, a[2] + v.Y, a[3] + v.Z, a[4], a[5], a[6], a[7], a[8], a[9], a[10], a[11], a[12]) end
CF.__sub = function(a, v) return CFraw(a[1] - v.X, a[2] - v.Y, a[3] - v.Z, a[4], a[5], a[6], a[7], a[8], a[9], a[10], a[11], a[12]) end
CF.__eq = function(a, b) for i = 1, 12 do if a[i] ~= b[i] then return false end end return true end
function CFm.Inverse(cf)
  local r = rotOf(cf)
  local t = { r[1], r[4], r[7], r[2], r[5], r[8], r[3], r[6], r[9] }
  local x = -(t[1] * cf[1] + t[2] * cf[2] + t[3] * cf[3])
  local y = -(t[4] * cf[1] + t[5] * cf[2] + t[6] * cf[3])
  local z = -(t[7] * cf[1] + t[8] * cf[2] + t[9] * cf[3])
  return fromRot(x, y, z, t)
end
function CFm.ToWorldSpace(a, b) return a * b end
function CFm.ToObjectSpace(a, b) return a:Inverse() * b end
function CFm.PointToWorldSpace(a, v) return xform(a, v) end
function CFm.PointToObjectSpace(a, v) return xform(a:Inverse(), v) end
function CFm.VectorToWorldSpace(a, v) return xvec(a, v) end
function CFm.VectorToObjectSpace(a, v) return xvec(a:Inverse(), v) end
function CFm.GetComponents(cf) return table.unpack(cf, 1, 12) end
CFm.components = CFm.GetComponents
function CFm.ToEulerAnglesXYZ(cf) local y = asin(math.max(-1, math.min(1, cf[6]))); return atan2(-cf[9], cf[12]), y, atan2(-cf[5], cf[4]) end
function CFm.ToEulerAnglesYXZ(cf) local x = asin(math.max(-1, math.min(1, -cf[9]))); return x, atan2(cf[6], cf[12]), atan2(cf[7], cf[8]) end
CFm.ToOrientation = CFm.ToEulerAnglesYXZ
local function quatOf(cf)
  local m00, m01, m02, m10, m11, m12, m20, m21, m22 = cf[4], cf[5], cf[6], cf[7], cf[8], cf[9], cf[10], cf[11], cf[12]
  local tr = m00 + m11 + m22
  local qw, qx, qy, qz
  if tr > 0 then local s = sqrt(tr + 1) * 2; qw = 0.25 * s; qx = (m21 - m12) / s; qy = (m02 - m20) / s; qz = (m10 - m01) / s
  elseif m00 > m11 and m00 > m22 then local s = sqrt(1 + m00 - m11 - m22) * 2; qw = (m21 - m12) / s; qx = 0.25 * s; qy = (m01 + m10) / s; qz = (m02 + m20) / s
  elseif m11 > m22 then local s = sqrt(1 + m11 - m00 - m22) * 2; qw = (m02 - m20) / s; qx = (m01 + m10) / s; qy = 0.25 * s; qz = (m12 + m21) / s
  else local s = sqrt(1 + m22 - m00 - m11) * 2; qw = (m10 - m01) / s; qx = (m02 + m20) / s; qy = (m12 + m21) / s; qz = 0.25 * s end
  return qx, qy, qz, qw
end
local function fromQuat(x, y, z, qx, qy, qz, qw)
  local n = sqrt(qx * qx + qy * qy + qz * qz + qw * qw); if n == 0 then n = 1 end
  qx, qy, qz, qw = qx / n, qy / n, qz / n, qw / n
  return CFraw(x, y, z,
    1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy - qz * qw), 2 * (qx * qz + qy * qw),
    2 * (qx * qy + qz * qw), 1 - 2 * (qx * qx + qz * qz), 2 * (qy * qz - qx * qw),
    2 * (qx * qz - qy * qw), 2 * (qy * qz + qx * qw), 1 - 2 * (qx * qx + qy * qy))
end
function CFm.Lerp(a, b, t)
  local ax, ay, az, aw = quatOf(a)
  local bx, by, bz, bw = quatOf(b)
  local d = ax * bx + ay * by + az * bz + aw * bw
  if d < 0 then bx, by, bz, bw, d = -bx, -by, -bz, -bw, -d end
  local s0, s1
  if d > 0.9995 then s0, s1 = 1 - t, t
  else local th = math.acos(d); local st = sin(th); s0, s1 = sin((1 - t) * th) / st, sin(t * th) / st end
  return fromQuat(a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t, ax * s0 + bx * s1, ay * s0 + by * s1, az * s0 + bz * s1, aw * s0 + bw * s1)
end
local function lookAt(pos, target, up)
  up = up or V3new(0, 1, 0)
  local f = (target - pos).Unit
  if f.Magnitude == 0 then return CFraw(pos.X, pos.Y, pos.Z, 1, 0, 0, 0, 1, 0, 0, 0, 1) end
  local r = f:Cross(up).Unit
  if r.Magnitude == 0 then r = V3new(1, 0, 0) end
  local u = r:Cross(f)
  return CFraw(pos.X, pos.Y, pos.Z, r.X, u.X, -f.X, r.Y, u.Y, -f.Y, r.Z, u.Z, -f.Z)
end
function CFrame.new(a, b, c, ...)
  local extra = select("#", ...)
  if a == nil then return CFraw(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1) end
  if type(a) == "table" then
    if b then return lookAt(a, b) end
    return CFraw(a.X, a.Y, a.Z, 1, 0, 0, 0, 1, 0, 0, 0, 1)
  end
  if extra == 9 then local d, e, f, g, h, i, j, k, l = ...; return CFraw(a, b, c, d, e, f, g, h, i, j, k, l) end
  if extra == 4 then local qx, qy, qz, qw = ...; return fromQuat(a, b, c, qx, qy, qz, qw) end
  return CFraw(a, b or 0, c or 0, 1, 0, 0, 0, 1, 0, 0, 0, 1)
end
function CFrame.Angles(x, y, z) return fromRot(0, 0, 0, mm(mm({ rotX(x or 0) }, { rotY(y or 0) }), { rotZ(z or 0) })) end
CFrame.fromEulerAnglesXYZ = CFrame.Angles
function CFrame.fromEulerAnglesYXZ(x, y, z) return fromRot(0, 0, 0, mm(mm({ rotY(y or 0) }, { rotX(x or 0) }), { rotZ(z or 0) })) end
CFrame.fromOrientation = CFrame.fromEulerAnglesYXZ
function CFrame.lookAt(a, b, up) return lookAt(a, b, up) end
function CFrame.fromAxisAngle(v, t)
  local u = v.Unit; local s = sin(t / 2)
  return fromQuat(0, 0, 0, u.X * s, u.Y * s, u.Z * s, cos(t / 2))
end
function CFrame.fromMatrix(p, vx, vy, vz)
  vz = vz or vx:Cross(vy)
  return CFraw(p.X, p.Y, p.Z, vx.X, vy.X, vz.X, vx.Y, vy.Y, vz.Y, vx.Z, vy.Z, vz.Z)
end
CFrame.identity = CFrame.new()

------------------------------------------------------------------ UDim / UDim2
local UDim, UDim2 = {}, {}
local UD, UD2 = { __type = "UDim" }, { __type = "UDim2" }
local function UDnew(s, o) return setmetatable({ Scale = s or 0, Offset = o or 0 }, UD) end
UD.__add = function(a, b) return UDnew(a.Scale + b.Scale, a.Offset + b.Offset) end
UD.__sub = function(a, b) return UDnew(a.Scale - b.Scale, a.Offset - b.Offset) end
UD.__eq = function(a, b) return a.Scale == b.Scale and a.Offset == b.Offset end
UD.__tostring = function(a) return tostring(clean(a.Scale)) .. ", " .. tostring(clean(a.Offset)) end
local function UD2new(xs, xo, ys, yo)
  if type(xs) == "table" then return setmetatable({ X = xs, Y = xo, Width = xs, Height = xo }, UD2) end
  local x, y = UDnew(xs, xo), UDnew(ys, yo)
  return setmetatable({ X = x, Y = y, Width = x, Height = y }, UD2)
end
UD2.__index = { Lerp = function(a, b, t) return UD2new(a.X.Scale + (b.X.Scale - a.X.Scale) * t, a.X.Offset + (b.X.Offset - a.X.Offset) * t, a.Y.Scale + (b.Y.Scale - a.Y.Scale) * t, a.Y.Offset + (b.Y.Offset - a.Y.Offset) * t) end }
UD2.__add = function(a, b) return UD2new(a.X.Scale + b.X.Scale, a.X.Offset + b.X.Offset, a.Y.Scale + b.Y.Scale, a.Y.Offset + b.Y.Offset) end
UD2.__sub = function(a, b) return UD2new(a.X.Scale - b.X.Scale, a.X.Offset - b.X.Offset, a.Y.Scale - b.Y.Scale, a.Y.Offset - b.Y.Offset) end
UD2.__eq = function(a, b) return a.X == b.X and a.Y == b.Y end
UD2.__tostring = function(a) return "{" .. tostring(a.X) .. "}, {" .. tostring(a.Y) .. "}" end
UDim.new = UDnew
UDim2.new = UD2new
function UDim2.fromScale(x, y) return UD2new(x, 0, y, 0) end
function UDim2.fromOffset(x, y) return UD2new(0, x, 0, y) end

------------------------------------------------------------------ Enum
local Enum = {}
local EI = { __type = "EnumItem", __tostring = function(e) return "Enum." .. e.EnumType .. "." .. e.Name end }
local ENUMS = {
  Material = { "Plastic", "SmoothPlastic", "Neon", "Wood", "WoodPlanks", "Grass", "Metal", "DiamondPlate", "Glass", "Brick", "Concrete", "Ice", "Sand", "Fabric", "Marble", "Slate", "Granite", "Foil", "ForceField", "Cobblestone", "Pebble", "CorrodedMetal" },
  PartType = { "Ball", "Block", "Cylinder", "Wedge" },
  NormalId = { "Right", "Top", "Back", "Left", "Bottom", "Front" },
  EasingStyle = { "Linear", "Sine", "Back", "Quad", "Quart", "Quint", "Bounce", "Elastic", "Exponential", "Circular", "Cubic" },
  EasingDirection = { "In", "Out", "InOut" },
  PlaybackState = { "Begin", "Delayed", "Playing", "Paused", "Completed", "Cancelled" },
  UserInputType = { "MouseButton1", "MouseButton2", "MouseButton3", "MouseWheel", "MouseMovement", "Touch", "Keyboard", "Focus", "Gamepad1", "None" },
  UserInputState = { "Begin", "Change", "End", "Cancel", "None" },
  HumanoidStateType = { "Running", "Jumping", "Freefall", "Landed", "Climbing", "Dead", "Seated", "Physics", "None" },
  Font = { "Legacy", "Arial", "ArialBold", "SourceSans", "SourceSansBold", "Gotham", "GothamBold", "GothamBlack", "FredokaOne", "LuckiestGuy", "Cartoon", "Arcade", "Code", "Bangers", "Oswald", "Roboto", "Ubuntu", "Nunito" },
  TextXAlignment = { "Left", "Center", "Right" },
  TextYAlignment = { "Top", "Center", "Bottom" },
  SortOrder = { "LayoutOrder", "Name" },
  CameraType = { "Custom", "Scriptable", "Fixed", "Follow", "Attach", "Track", "Watch", "Orbital" },
  MouseBehavior = { "Default", "LockCenter", "LockCurrentPosition" },
  ScaleType = { "Stretch", "Slice", "Tile", "Fit", "Crop" },
  FillDirection = { "Horizontal", "Vertical" },
  KeyCode = { "Unknown", "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z",
    "Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Space", "Return", "Tab", "Backspace", "Escape", "LeftShift", "RightShift",
    "LeftControl", "RightControl", "LeftAlt", "RightAlt", "Up", "Down", "Left", "Right", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12",
    "ButtonA", "ButtonB", "ButtonX", "ButtonY", "ButtonL1", "ButtonR1", "ButtonL2", "ButtonR2", "ButtonStart", "ButtonSelect", "DPadUp", "DPadDown", "DPadLeft", "DPadRight", "Thumbstick1", "Thumbstick2" }
}
for ename, items in pairs(ENUMS) do
  local t = {}
  for i, n in ipairs(items) do t[n] = setmetatable({ Name = n, Value = i - 1, EnumType = ename }, EI) end
  local list = {}
  for _, n in ipairs(items) do list[#list + 1] = t[n] end
  Enum[ename] = setmetatable(t, { __index = function(_, k) if k == "GetEnumItems" then return function() return list end end error(tostring(k) .. " is not a valid member of Enum." .. ename, 2) end })
end
setmetatable(Enum, { __index = function(_, k) error(tostring(k) .. " is not a valid EnumItem", 2) end })

------------------------------------------------------------------ TweenInfo / Random
local TweenInfo = {}
function TweenInfo.new(t, style, dir, rep, rev, delay)
  return setmetatable({ Time = t or 1, EasingStyle = style or Enum.EasingStyle.Quad, EasingDirection = dir or Enum.EasingDirection.Out, RepeatCount = rep or 0, Reverses = rev or false, DelayTime = delay or 0 }, { __type = "TweenInfo" })
end
local Random = {}
local RNGm = {}
local RNG = { __index = RNGm, __type = "Random" }
function Random.new(seed) return setmetatable({ s = (seed and floor(seed) or floor(os.time() * 1000 + math.random(1, 100000))) % 2147483647 }, RNG) end
local function rnext(r) r.s = (r.s * 48271) % 2147483647; if r.s == 0 then r.s = 1 end return r.s / 2147483647 end
function RNGm.NextNumber(r, a, b) a = a or 0; b = b or 1; return a + (b - a) * rnext(r) end
function RNGm.NextInteger(r, a, b) return floor(a + (b - a + 1) * rnext(r)) end
function RNGm.NextUnitVector(r) local t, z = rnext(r) * 2 * pi, rnext(r) * 2 - 1; local s = sqrt(1 - z * z); return V3new(s * cos(t), s * sin(t), z) end

------------------------------------------------------------------ typeof
local function typeof(v)
  local t = type(v)
  if t == "table" then
    local m = getmetatable(v)
    if m then
      if m.__type then return m.__type end
      if m.__inst then return "Instance" end
      if m.__sig then return "RBXScriptSignal" end
      if m.__conn then return "RBXScriptConnection" end
    end
  end
  return t
end

------------------------------------------------------------------ scheduler
local now = 0
local sleeping = {}
local deferred = {}
local WAITTIME, WAITSIG = {}, {}
local budget = 0
local threadNames = setmetatable({}, { __mode = "k" })
local function report(co, msg)
  msg = tostring(msg)
  local trace = debug.traceback(co, msg)
  B:print("error", trace and trace:gsub("\nstack traceback:.*", "") or msg)
end
local function hook() budget = budget + 1; if budget > 600 then budget = 0; error("Script timeout: exhausted allowed execution time", 2) end end
local function resume(co, ...)
  if coroutine.status(co) ~= "suspended" then return end
  budget = 0
  local ok, a, b = coroutine.resume(co, ...)
  if not ok then report(co, a) return end
  if coroutine.status(co) == "dead" then return end
  if a == WAITTIME then sleeping[#sleeping + 1] = { co = co, at = now + b, from = now } end
end
local function spawnThread(fn, ...)
  local co = type(fn) == "thread" and fn or coroutine.create(fn)
  debug.sethook(co, hook, "", 10000)
  resume(co, ...)
  return co
end
local function yieldFor(t)
  local from = now
  if not coroutine.isyieldable() then error("wait() can't be used here", 2) end
  coroutine.yield(WAITTIME, t)
  return now - from
end
local function wait(t) t = tonumber(t) or 0; if t < 0.03 then t = 0.03 end local d = yieldFor(t); return d, now end
local task = {}
function task.wait(t) t = tonumber(t) or 0; return yieldFor(t) end
function task.spawn(fn, ...) return spawnThread(fn, ...) end
function task.defer(fn, ...) local args = table.pack(...); deferred[#deferred + 1] = function() spawnThread(fn, table.unpack(args, 1, args.n)) end end
function task.delay(t, fn, ...) local args = table.pack(...); return spawnThread(function() yieldFor(tonumber(t) or 0); fn(table.unpack(args, 1, args.n)) end) end
function task.cancel(co) for i = #sleeping, 1, -1 do if sleeping[i].co == co then table.remove(sleeping, i) end end end
local function spawn(fn) task.defer(fn) end
local function delay(t, fn) task.delay(t, fn) end

------------------------------------------------------------------ signals
local SIGm = {}
local SIG = { __index = SIGm, __sig = true, __tostring = function() return "Signal" end }
local CONNm = {}
local CONN = { __conn = true, __index = function(c, k) if k == "Connected" then return c._on end return CONNm[k] end }
local function newSignal(onfirst) return setmetatable({ conns = {}, waiting = {}, onfirst = onfirst }, SIG) end
function SIGm.Connect(s, fn)
  if type(fn) ~= "function" then error("Attempt to connect failed: Passed value is not a function", 2) end
  local c = setmetatable({ fn = fn, sig = s, _on = true }, CONN)
  s.conns[#s.conns + 1] = c
  if s.onfirst then local f = s.onfirst; s.onfirst = nil; f() end
  return c
end
SIGm.connect = SIGm.Connect
function SIGm.Once(s, fn) local c; c = SIGm.Connect(s, function(...) c:Disconnect(); return fn(...) end); return c end
function SIGm.Wait(s)
  if s.onfirst then local f = s.onfirst; s.onfirst = nil; f() end
  local co = coroutine.running()
  s.waiting[#s.waiting + 1] = co
  return coroutine.yield(WAITSIG)
end
SIGm.wait = SIGm.Wait
function SIGm._fire(s, ...)
  local list = {}
  for i, c in ipairs(s.conns) do list[i] = c end
  for _, c in ipairs(list) do if c._on then spawnThread(c.fn, ...) end end
  local w = s.waiting; s.waiting = {}
  for _, co in ipairs(w) do resume(co, ...) end
end
function CONNm.Disconnect(c)
  if not c._on then return end
  c._on = false
  for i, x in ipairs(c.sig.conns) do if x == c then table.remove(c.sig.conns, i) break end end
end
CONNm.disconnect = CONNm.Disconnect

-- BindableEvent support (Lua only)
local function newBindable(id) end

------------------------------------------------------------------ instances
local cache = {}
local IMT = { __inst = true }
local function wrap(id)
  if id == nil or id == js.null or id < 0 then return nil end
  local o = cache[id]
  if not o then o = setmetatable({ __id = id }, IMT); cache[id] = o end
  return o
end
local function idOf(v, what)
  if v == nil then return -1 end
  if type(v) ~= "table" or getmetatable(v) ~= IMT then error((what or "value") .. " must be an Instance", 3) end
  return v.__id
end
local sigs = {}
local function instSignal(id, name)
  local t = sigs[id]
  if not t then t = {}; sigs[id] = t end
  local s = t[name]
  if not s then s = newSignal(function() B:listen(id, name) end); t[name] = s end
  return s
end
local propSigs = {}

local function getp(id, k, t)
  if t == "num" then return clean(B:get(id, k)) end
  if t == "int" then local v = B:get(id, k); return tointeger(v) or floor(v) end
  if t == "str" or t == "bool" then return B:get(id, k) end
  if t == "v3" then return V3new(B:comp(id, k, 0), B:comp(id, k, 1), B:comp(id, k, 2)) end
  if t == "v2" then return V2new(B:comp(id, k, 0), B:comp(id, k, 1)) end
  if t == "c3" then return C3new(B:comp(id, k, 0), B:comp(id, k, 1), B:comp(id, k, 2)) end
  if t == "bc" then return nearestBC(C3new(B:comp(id, "Color", 0), B:comp(id, "Color", 1), B:comp(id, "Color", 2))) end
  if t == "cf" then
    local x, y, z = B:comp(id, k, 0), B:comp(id, k, 1), B:comp(id, k, 2)
    local r = CFrame.fromEulerAnglesYXZ(rad(B:comp(id, k, 3)), rad(B:comp(id, k, 4)), rad(B:comp(id, k, 5)))
    return r + V3new(x, y, z)
  end
  if t == "udim2" then return UD2new(B:comp(id, k, 0), B:comp(id, k, 1), B:comp(id, k, 2), B:comp(id, k, 3)) end
  if t == "udim" then return UDnew(B:comp(id, k, 0), B:comp(id, k, 1)) end
  if t == "inst" then return wrap(B:get(id, k)) end
  if t:sub(1, 5) == "enum:" then local e = Enum[t:sub(6)]; return e[B:get(id, k)] end
  return nil
end
local function setp(id, k, t, v)
  local err
  if t == "num" or t == "int" then
    local n = tonumber(v); if n == nil then error("Unable to assign property " .. k .. ". number expected, got " .. typeof(v), 3) end
    err = B:set(id, k, n)
  elseif t == "str" then err = B:set(id, k, tostring(v))
  elseif t == "bool" then err = B:set(id, k, not not v)
  elseif t == "v3" then if typeof(v) ~= "Vector3" then error("Unable to assign property " .. k .. ". Vector3 expected, got " .. typeof(v), 3) end err = B:set(id, k, v.X, v.Y, v.Z)
  elseif t == "v2" then err = B:set(id, k, v.X, v.Y)
  elseif t == "c3" then if typeof(v) ~= "Color3" then error("Unable to assign property " .. k .. ". Color3 expected, got " .. typeof(v), 3) end err = B:set(id, k, v.R, v.G, v.B)
  elseif t == "bc" then local c = v.Color; err = B:set(id, "Color", c.R, c.G, c.B)
  elseif t == "cf" then
    if typeof(v) ~= "CFrame" then error("Unable to assign property " .. k .. ". CFrame expected, got " .. typeof(v), 3) end
    local rx, ry, rz = v:ToOrientation()
    err = B:set(id, k, v[1], v[2], v[3], deg(rx), deg(ry), deg(rz))
  elseif t == "udim2" then err = B:set(id, k, v.X.Scale, v.X.Offset, v.Y.Scale, v.Y.Offset)
  elseif t == "udim" then err = B:set(id, k, v.Scale, v.Offset)
  elseif t == "inst" then err = B:set(id, k, idOf(v, k))
  elseif t:sub(1, 5) == "enum:" then err = B:set(id, k, type(v) == "string" and v or (type(v) == "number" and ENUMS[t:sub(6)][v + 1]) or v.Name)
  end
  if err ~= nil and err ~= js.null then error(tostring(err), 3) end
end

local M = {}
local function inst(self) return self.__id end
function M.FindFirstChild(self, name, rec)
  local id = B:find(self.__id, tostring(name), rec and true or false)
  return wrap(id)
end
function M.FindFirstChildOfClass(self, c) return wrap(B:findc(self.__id, tostring(c), false, false)) end
function M.FindFirstChildWhichIsA(self, c, rec) return wrap(B:findc(self.__id, tostring(c), true, rec and true or false)) end
function M.FindFirstAncestor(self, name) local p = B:parent(self.__id); while p >= 0 do if B:get(p, "Name") == name then return wrap(p) end p = B:parent(p) end return nil end
function M.FindFirstAncestorOfClass(self, c) local p = B:parent(self.__id); while p >= 0 do if B:cls(p) == c then return wrap(p) end p = B:parent(p) end return nil end
function M.FindFirstAncestorWhichIsA(self, c) local p = B:parent(self.__id); while p >= 0 do if B:isa(p, c) then return wrap(p) end p = B:parent(p) end return nil end
function M.WaitForChild(self, name, timeout)
  local id = self.__id
  local start, warned = now, false
  while true do
    local c = B:find(id, tostring(name), false)
    if c >= 0 then return wrap(c) end
    if timeout and now - start >= timeout then return nil end
    if not warned and not timeout and now - start > 5 then warned = true; B:print("warn", "Infinite yield possible on '" .. B:fullname(id) .. ":WaitForChild(\"" .. tostring(name) .. "\")'") end
    yieldFor(0)
  end
end
function M.GetChildren(self) local t = {}; local id = self.__id; for i = 0, B:nkids(id) - 1 do t[#t + 1] = wrap(B:kid(id, i)) end return t end
M.getChildren = M.GetChildren
local function desc(id, t) for i = 0, B:nkids(id) - 1 do local c = B:kid(id, i); t[#t + 1] = wrap(c); desc(c, t) end end
function M.GetDescendants(self) local t = {}; desc(self.__id, t); return t end
function M.IsA(self, c) return B:isa(self.__id, tostring(c)) end
M.isA = M.IsA
function M.Destroy(self) B:destroy(self.__id) end
M.Remove = M.Destroy
function M.ClearAllChildren(self) for _, c in ipairs(M.GetChildren(self)) do B:destroy(c.__id) end end
function M.Clone(self) return wrap(B:clone(self.__id)) end
M.clone = M.Clone
function M.GetFullName(self) return B:fullname(self.__id) end
function M.IsDescendantOf(self, other) local p = B:parent(self.__id); local o = idOf(other); while p >= 0 do if p == o then return true end p = B:parent(p) end return false end
function M.IsAncestorOf(self, other) return M.IsDescendantOf(other, self) end
function M.GetAttribute(self, k) local t = B:attrtype(self.__id, tostring(k)); if t == "nil" then return nil end if t == "c3" then return C3new(B:attrc(self.__id, k, 0), B:attrc(self.__id, k, 1), B:attrc(self.__id, k, 2)) end if t == "v3" then return V3new(B:attrc(self.__id, k, 0), B:attrc(self.__id, k, 1), B:attrc(self.__id, k, 2)) end return clean(B:attr(self.__id, tostring(k))) end
function M.SetAttribute(self, k, v)
  local t = typeof(v)
  if t == "Color3" then B:setattr(self.__id, tostring(k), "c3", v.R, v.G, v.B)
  elseif t == "Vector3" then B:setattr(self.__id, tostring(k), "v3", v.X, v.Y, v.Z)
  elseif v == nil then B:setattr(self.__id, tostring(k), "nil")
  else B:setattr(self.__id, tostring(k), t, v) end
end
function M.GetAttributes(self) local t = {}; local n = B:attrcount(self.__id); for i = 0, n - 1 do local k = B:attrname(self.__id, i); t[k] = M.GetAttribute(self, k) end return t end
function M.GetPropertyChangedSignal(self, prop)
  local id = self.__id
  propSigs[id] = propSigs[id] or {}
  local s = propSigs[id][prop]
  if not s then
    s = newSignal(function() B:listen(id, "Changed") end)
    propSigs[id][prop] = s
  end
  return s
end
function M.GetAttributeChangedSignal(self, a) return M.GetPropertyChangedSignal(self, "@" .. a) end
-- services
function M.GetService(self, name) local id = B:service(tostring(name)); if id < 0 then error("'" .. tostring(name) .. "' is not a valid Service name", 2) end return wrap(id) end
M.FindService = M.GetService
function M.GetPlayers(self) local t = {}; local p = B:localplayer(); if p >= 0 then t[1] = wrap(p) end return t end
function M.GetPlayerFromCharacter(self, ch) if ch == nil then return nil end local p = B:playerof(idOf(ch)); return wrap(p) end
function M.GetPlayerByUserId(self, uid) local p = B:localplayer(); if p >= 0 and B:get(p, "UserId") == uid then return wrap(p) end return nil end
-- parts, models, characters
function M.MoveTo(self, v) B:call(self.__id, "MoveTo", v.X, v.Y, v.Z) end
function M.PivotTo(self, cf) local rx, ry, rz = cf:ToOrientation(); B:call(self.__id, "PivotTo", cf[1], cf[2], cf[3], deg(rx), deg(ry), deg(rz)) end
M.SetPrimaryPartCFrame = M.PivotTo
function M.GetPivot(self)
  local id = self.__id
  local x, y, z = B:call(id, "Pivot", 0), B:call(id, "Pivot", 1), B:call(id, "Pivot", 2)
  return CFrame.fromEulerAnglesYXZ(rad(B:call(id, "Pivot", 3)), rad(B:call(id, "Pivot", 4)), rad(B:call(id, "Pivot", 5))) + V3new(x, y, z)
end
M.GetPrimaryPartCFrame = M.GetPivot
function M.GetBoundingBox(self) return M.GetPivot(self), V3new(B:call(self.__id, "Extents", 0), B:call(self.__id, "Extents", 1), B:call(self.__id, "Extents", 2)) end
function M.ApplyImpulse(self, v) B:call(self.__id, "ApplyImpulse", v.X, v.Y, v.Z) end
function M.GetMass(self) local s = getp(self.__id, "Size", "v3"); return s.X * s.Y * s.Z * 0.7 end
function M.BreakJoints(self) end
function M.MakeJoints(self) end
function M.GetTouchingParts(self) local t = {}; local n = B:call(self.__id, "Touching", -1); for i = 0, n - 1 do t[#t + 1] = wrap(B:call(self.__id, "Touching", i)) end return t end
-- humanoid
function M.TakeDamage(self, n) B:call(self.__id, "TakeDamage", tonumber(n) or 0) end
function M.ChangeState(self, s) B:call(self.__id, "ChangeState", type(s) == "table" and s.Name or tostring(s)) end
function M.GetState(self) return Enum.HumanoidStateType[B:call(self.__id, "GetState")] end
function M.LoadAnimation(self, anim)
  local name = anim and B:get(anim.__id, "AnimationId") or ""
  local hum = self.__id
  local tr = { Stopped = newSignal(), Looped = false, IsPlaying = false }
  function tr:Play() tr.IsPlaying = true; B:call(hum, "Emote", name) end
  function tr:Stop() tr.IsPlaying = false; B:call(hum, "Emote", ""); tr.Stopped:_fire() end
  function tr:AdjustSpeed() end
  return tr
end
function M.Move(self, v) B:call(self.__id, "Move", v.X, v.Y, v.Z) end
function M.EquipTool() end
function M.UnequipTools() end
-- player
function M.LoadCharacter(self) B:call(self.__id, "LoadCharacter") end
function M.Kick(self, msg) B:call(self.__id, "Kick", tostring(msg or "")) end
function M.GetMouse(self) return { Hit = CFrame.new(), Target = nil, X = 0, Y = 0, Button1Down = newSignal(), Button1Up = newSignal(), Move = newSignal() } end
-- sounds
function M.Play(self) B:call(self.__id, "Play") end
function M.Stop(self) B:call(self.__id, "Stop") end
function M.Pause(self) B:call(self.__id, "Stop") end
function M.Resume(self) B:call(self.__id, "Play") end
-- particles
function M.Emit(self, n) B:call(self.__id, "Emit", tonumber(n) or 10) end
-- debris
function M.AddItem(self, it, t) local id = idOf(it, "Item"); task.delay(tonumber(t) or 10, function() B:destroy(id) end) end
-- user input
function M.IsKeyDown(self, k) return B:keydown(type(k) == "table" and k.Name or tostring(k)) end
function M.GetKeysPressed(self) return {} end
function M.IsMouseButtonPressed(self) return false end
-- run service
function M.IsClient() return true end
function M.IsServer() return true end
function M.IsStudio() return B:studio() end
function M.IsRunning() return true end
function M.BindToRenderStep(self, name, prio, fn) local s = instSignal(B:service("RunService"), "RenderStepped"); local c = s:Connect(fn); M._binds = M._binds or {}; M._binds[name] = c end
function M.UnbindFromRenderStep(self, name) if M._binds and M._binds[name] then M._binds[name]:Disconnect() end end
-- bindables
function M.Fire(self, ...) local s = instSignal(self.__id, "Event"); s:_fire(...) end
function M.Invoke(self, ...) local id = self.__id; local f = M._invokes and M._invokes[id]; if f then return f(...) end end
function M.FireServer(self, ...) local s = instSignal(self.__id, "OnServerEvent"); s:_fire(wrap(B:localplayer()), ...) end
function M.FireClient(self, plr, ...) local s = instSignal(self.__id, "OnClientEvent"); s:_fire(...) end
function M.FireAllClients(self, ...) local s = instSignal(self.__id, "OnClientEvent"); s:_fire(...) end
function M.InvokeServer(self, ...) local f = M._invokes and M._invokes[self.__id]; if f then return f(wrap(B:localplayer()), ...) end end
-- raycasts
function M.Raycast(self, origin, dir, params)
  local ignore = {}
  if params and params.FilterDescendantsInstances then for _, i in ipairs(params.FilterDescendantsInstances) do ignore[#ignore + 1] = i.__id end end
  local hit = B:raycast(origin.X, origin.Y, origin.Z, dir.X, dir.Y, dir.Z, table.concat(ignore, ","))
  if hit < 0 then return nil end
  return { Instance = wrap(hit), Position = V3new(B:rayr(0), B:rayr(1), B:rayr(2)), Normal = V3new(B:rayr(3), B:rayr(4), B:rayr(5)), Distance = B:rayr(6), Material = Enum.Material.Plastic }
end
-- data stores (saved on this device, per experience)
local function ser(v, depth)
  depth = depth or 0
  local t = type(v)
  if t == "number" or t == "boolean" then return tostring(v) end
  if t == "string" then return string.format("%q", v) end
  if t == "nil" then return "nil" end
  if t == "table" then
    if depth > 30 then error("DataStore value is nested too deeply", 3) end
    local parts = {}
    for k, x in pairs(v) do parts[#parts + 1] = "[" .. ser(k, depth + 1) .. "]=" .. ser(x, depth + 1) end
    return "{" .. table.concat(parts, ",") .. "}"
  end
  error("Cannot store " .. typeof(v) .. " in a data store", 3)
end
local function deser(s) local f = load("return " .. s, "=data", "t", {}); if f then local ok, v = pcall(f); if ok then return v end end return nil end
function M.GetDataStore(self, name, scope)
  local store = tostring(name) .. "/" .. tostring(scope or "global")
  local ds = {}
  function ds.GetAsync(_, k) local s = B:dsget(store, tostring(k)); if s == nil or s == js.null then return nil end return deser(s) end
  function ds.SetAsync(_, k, v) B:dsset(store, tostring(k), ser(v)) end
  function ds.UpdateAsync(_, k, fn) local nv = fn(ds:GetAsync(k)); if nv ~= nil then ds:SetAsync(k, nv) end return nv end
  function ds.IncrementAsync(_, k, d) local v = (tonumber(ds:GetAsync(k)) or 0) + (d or 1); ds:SetAsync(k, v); return v end
  function ds.RemoveAsync(_, k) local v = ds:GetAsync(k); B:dsset(store, tostring(k), "nil"); return v end
  return ds
end
M.GetOrderedDataStore = M.GetDataStore
M.GetGlobalDataStore = function(self) return M.GetDataStore(self, "global") end
-- badges, purchases
function M.AwardBadge(self, uid, badge) return B:call(self.__id, "AwardBadge", tostring(badge)) end
function M.UserHasBadgeAsync(self, uid, badge) return B:call(self.__id, "HasBadge", tostring(badge)) end
function M.GetBadgeInfoAsync(self, badge) return { Name = "Badge " .. tostring(badge), Description = "", IsEnabled = true } end
function M.UserOwnsGamePassAsync() return false end
function M.PlayerOwnsAsset() return false end
function M.PromptGamePassPurchase(self) B:call(self.__id, "Prompt") end
M.PromptProductPurchase = M.PromptGamePassPurchase
M.PromptPurchase = M.PromptGamePassPurchase
function M.GetProductInfo() return { Name = "", PriceInRobux = 0 } end
-- JSON
local function jenc(v, depth)
  depth = depth or 0
  local t = type(v)
  if t == "nil" then return "null" end
  if t == "boolean" then return v and "true" or "false" end
  if t == "number" then if v ~= v or v == math.huge or v == -math.huge then return "null" end return tostring(clean(v)) end
  if t == "string" then return '"' .. v:gsub('[%c"\\]', function(c) local m = { ['"'] = '\\"', ['\\'] = '\\\\', ['\n'] = '\\n', ['\r'] = '\\r', ['\t'] = '\\t' }; return m[c] or string.format("\\u%04x", c:byte()) end) .. '"' end
  if t == "table" then
    if depth > 50 then error("JSON nested too deeply", 3) end
    local n = #v
    local isArr = n > 0 or next(v) == nil
    if isArr then for k in pairs(v) do if type(k) ~= "number" or k < 1 or k > n or k % 1 ~= 0 then isArr = false break end end end
    local parts = {}
    if isArr then for i = 1, n do parts[i] = jenc(v[i], depth + 1) end return "[" .. table.concat(parts, ",") .. "]" end
    for k, x in pairs(v) do parts[#parts + 1] = jenc(tostring(k)) .. ":" .. jenc(x, depth + 1) end
    return "{" .. table.concat(parts, ",") .. "}"
  end
  error("Cannot JSONEncode " .. typeof(v), 3)
end
local function jdec(s)
  local i = 1
  local function ws() i = s:find("[^ \t\r\n]", i) or #s + 1 end
  local val
  local function str()
    i = i + 1
    local out = {}
    while true do
      local c = s:sub(i, i)
      if c == "" then error("Can't parse JSON", 4) end
      if c == '"' then i = i + 1 break end
      if c == "\\" then
        local e = s:sub(i + 1, i + 1)
        local map = { b = "\b", f = "\f", n = "\n", r = "\r", t = "\t" }
        if e == "u" then out[#out + 1] = utf8.char(tonumber(s:sub(i + 2, i + 5), 16)); i = i + 6
        else out[#out + 1] = map[e] or e; i = i + 2 end
      else out[#out + 1] = c; i = i + 1 end
    end
    return table.concat(out)
  end
  function val()
    ws()
    local c = s:sub(i, i)
    if c == "{" then
      i = i + 1; local t = {}; ws()
      if s:sub(i, i) == "}" then i = i + 1 return t end
      while true do ws(); local k = str(); ws(); i = i + 1; t[k] = val(); ws(); local d = s:sub(i, i); i = i + 1; if d == "}" then return t end end
    elseif c == "[" then
      i = i + 1; local t = {}; ws()
      if s:sub(i, i) == "]" then i = i + 1 return t end
      while true do t[#t + 1] = val(); ws(); local d = s:sub(i, i); i = i + 1; if d == "]" then return t end end
    elseif c == '"' then return str()
    elseif s:sub(i, i + 3) == "true" then i = i + 4 return true
    elseif s:sub(i, i + 4) == "false" then i = i + 5 return false
    elseif s:sub(i, i + 3) == "null" then i = i + 4 return nil
    else
      local num = s:match("^-?%d+%.?%d*[eE]?[-+]?%d*", i)
      if not num or num == "" then error("Can't parse JSON", 4) end
      i = i + #num
      return clean(tonumber(num))
    end
  end
  return val()
end
function M.JSONEncode(self, v) return jenc(v) end
function M.JSONDecode(self, s) return jdec(tostring(s)) end
function M.GenerateGUID(self, braces) local g = string.format("%08X-%04X-%04X-%04X-%06X%06X", math.random(0, 0x7fffffff), math.random(0, 0xffff), math.random(0, 0xffff), math.random(0, 0xffff), math.random(0, 0xffffff), math.random(0, 0xffffff)); if braces == false then return g end return "{" .. g .. "}" end
function M.UrlEncode(self, s) return (tostring(s):gsub("[^%w%-_%.~]", function(c) return string.format("%%%02X", c:byte()) end)) end
-- tags
function M.AddTag(self, inst, tag) B:call(inst.__id, "AddTag", tostring(tag)) end
function M.RemoveTag(self, inst, tag) B:call(inst.__id, "RemoveTag", tostring(tag)) end
function M.HasTag(self, inst, tag) return B:call(inst.__id, "HasTag", tostring(tag)) end
function M.GetTagged(self, tag) local t = {}; local n = B:call(self.__id, "TaggedCount", tostring(tag)); for i = 0, n - 1 do t[#t + 1] = wrap(B:call(self.__id, "Tagged", tostring(tag), i)) end return t end
function M.GetTags(self, inst) local t = {}; local s = B:call(inst.__id, "Tags"); if s ~= "" then for w in s:gmatch("[^\n]+") do t[#t + 1] = w end end return t end
-- ContextActionService
local cas = {}
local casConn
function M.BindAction(self, name, fn, touch, ...)
  cas[name] = { fn = fn, keys = { ... } }
  if not casConn then
    local uis = wrap(B:service("UserInputService"))
    local function handle(input, state)
      for n, b in pairs(cas) do for _, k in ipairs(b.keys) do if k == input.KeyCode or k == input.UserInputType then spawnThread(b.fn, n, state, input) end end end
    end
    casConn = true
    uis.InputBegan:Connect(function(input) handle(input, Enum.UserInputState.Begin) end)
    uis.InputEnded:Connect(function(input) handle(input, Enum.UserInputState.End) end)
  end
end
M.BindActionAtPriority = function(self, name, fn, touch, prio, ...) return M.BindAction(self, name, fn, touch, ...) end
function M.UnbindAction(self, name) cas[name] = nil end
-- chat / gui helpers
function M.SetCore() end
function M.SetCoreGuiEnabled() end
function M.Chat(self, part, msg) B:call(self.__id, "Chat", tostring(msg)) end
function M.CaptureFocus() end
function M.ReleaseFocus() end
function M.TweenPosition(self, pos, dir, style, t) local ti = TweenInfo.new(t or 1, style or Enum.EasingStyle.Quad, dir or Enum.EasingDirection.Out); OUT_TWEEN(self, ti, { Position = pos }):Play(); return true end
function M.TweenSize(self, size, dir, style, t) local ti = TweenInfo.new(t or 1, style or Enum.EasingStyle.Quad, dir or Enum.EasingDirection.Out); OUT_TWEEN(self, ti, { Size = size }):Play(); return true end

-- methods that only some classes have (everything else in M works on any Instance)
local CLASSM = {
  GetService = "DataModel", FindService = "DataModel", GetPlayers = "Players", GetPlayerFromCharacter = "Players", GetPlayerByUserId = "Players",
  MoveTo = "PVInstance", PivotTo = "PVInstance", SetPrimaryPartCFrame = "Model", GetPivot = "PVInstance", GetPrimaryPartCFrame = "Model", GetBoundingBox = "Model",
  ApplyImpulse = "BasePart", GetMass = "BasePart", BreakJoints = "PVInstance", MakeJoints = "PVInstance", GetTouchingParts = "BasePart",
  TakeDamage = "Humanoid", ChangeState = "Humanoid", GetState = "Humanoid", LoadAnimation = "Humanoid", Move = "Humanoid", EquipTool = "Humanoid", UnequipTools = "Humanoid",
  LoadCharacter = "Player", Kick = "Player", GetMouse = "Player",
  Play = "Sound", Stop = "Sound", Pause = "Sound", Resume = "Sound", Emit = "ParticleEmitter", AddItem = "Debris",
  IsKeyDown = "UserInputService", GetKeysPressed = "UserInputService", IsMouseButtonPressed = "UserInputService",
  IsClient = "RunService", IsServer = "RunService", IsStudio = "RunService", IsRunning = "RunService", BindToRenderStep = "RunService", UnbindFromRenderStep = "RunService",
  Fire = "BindableEvent", Invoke = "BindableFunction", FireServer = "RemoteEvent", FireClient = "RemoteEvent", FireAllClients = "RemoteEvent", InvokeServer = "RemoteFunction",
  Raycast = "Workspace", SetCore = "StarterGui", SetCoreGuiEnabled = "StarterGui", Chat = "Chat", CaptureFocus = "TextBox", ReleaseFocus = "TextBox",
  TweenPosition = "GuiObject", TweenSize = "GuiObject", Create = "TweenService",
  GetDataStore = "DataStoreService", GetOrderedDataStore = "DataStoreService", GetGlobalDataStore = "DataStoreService",
  AwardBadge = "BadgeService", UserHasBadgeAsync = "BadgeService", GetBadgeInfoAsync = "BadgeService",
  UserOwnsGamePassAsync = "MarketplaceService", PlayerOwnsAsset = "MarketplaceService", PromptGamePassPurchase = "MarketplaceService", PromptProductPurchase = "MarketplaceService", PromptPurchase = "MarketplaceService", GetProductInfo = "MarketplaceService",
  JSONEncode = "HttpService", JSONDecode = "HttpService", GenerateGUID = "HttpService", UrlEncode = "HttpService",
  AddTag = "CollectionService", RemoveTag = "CollectionService", HasTag = "CollectionService", GetTagged = "CollectionService", GetTags = "CollectionService",
  BindAction = "ContextActionService", BindActionAtPriority = "ContextActionService", UnbindAction = "ContextActionService"
}
local function hasm(id, k) local c = CLASSM[k]; return not c or B:isa(id, c) end
M._invokes = {}

IMT.__index = function(self, k)
  local id = rawget(self, "__id")
  if k == "Parent" then return wrap(B:parent(id)) end
  if type(k) ~= "string" then return nil end
  if B:hasev(id, k) then return instSignal(id, k) end
  local t = B:ptype(id, k)
  if t ~= nil and t ~= js.null then return getp(id, k, t) end
  local m = M[k]
  if m and k:sub(1, 1) ~= "_" and hasm(id, k) then return m end
  local c = B:find(id, k, false)
  if c >= 0 then return wrap(c) end
  if not B:alive(id) then error("The Parent property of " .. tostring(B:get(id, "Name")) .. " is locked, current parent: NULL", 2) end
  error(k .. " is not a valid member of " .. B:cls(id) .. ' "' .. B:fullname(id) .. '"', 2)
end
IMT.__newindex = function(self, k, v)
  local id = rawget(self, "__id")
  if k == "Parent" then
    if v ~= nil and (type(v) ~= "table" or getmetatable(v) ~= IMT) then error("Parent must be an Instance", 2) end
    local err = B:setparent(id, v and v.__id or -1)
    if err ~= nil and err ~= js.null then error(err, 2) end
    return
  end
  if k == "OnInvoke" or k == "OnServerInvoke" or k == "OnClientInvoke" then M._invokes[id] = v; return end
  local t = B:ptype(id, k)
  if t == nil or t == js.null then error(tostring(k) .. " is not a valid member of " .. B:cls(id) .. ' "' .. B:fullname(id) .. '"', 2) end
  setp(id, k, t, v)
end
IMT.__tostring = function(self) return tostring(B:get(rawget(self, "__id"), "Name")) end
IMT.__eq = function(a, b) return rawget(a, "__id") == rawget(b, "__id") end

local Instance = {}
function Instance.new(cls, parent)
  local id = B:new(tostring(cls))
  if id < 0 then error('Unable to create an Instance of type "' .. tostring(cls) .. '"', 2) end
  local o = wrap(id)
  if parent ~= nil then o.Parent = parent end
  return o
end

------------------------------------------------------------------ TweenService (runs in Lua)
local EASE = {}
EASE.Linear = function(t) return t end
EASE.Sine = function(t) return 1 - cos(t * pi / 2) end
EASE.Quad = function(t) return t * t end
EASE.Cubic = function(t) return t * t * t end
EASE.Quart = function(t) return t ^ 4 end
EASE.Quint = function(t) return t ^ 5 end
EASE.Exponential = function(t) return t == 0 and 0 or 2 ^ (10 * t - 10) end
EASE.Circular = function(t) return 1 - sqrt(1 - t * t) end
EASE.Back = function(t) local s = 1.70158; return t * t * ((s + 1) * t - s) end
EASE.Elastic = function(t) if t == 0 or t == 1 then return t end return -(2 ^ (10 * t - 10)) * sin((t * 10 - 10.75) * (2 * pi) / 3) end
local function bounceOut(t)
  local n, d = 7.5625, 2.75
  if t < 1 / d then return n * t * t elseif t < 2 / d then t = t - 1.5 / d; return n * t * t + 0.75 elseif t < 2.5 / d then t = t - 2.25 / d; return n * t * t + 0.9375 end
  t = t - 2.625 / d; return n * t * t + 0.984375
end
EASE.Bounce = function(t) return 1 - bounceOut(1 - t) end
local function ease(style, dir, t)
  local f = EASE[style] or EASE.Quad
  if dir == "In" then return f(t) end
  if dir == "Out" then return 1 - f(1 - t) end
  if t < 0.5 then return f(t * 2) / 2 end
  return 1 - f((1 - t) * 2) / 2
end
local function lerpv(a, b, t)
  local ta = typeof(a)
  if ta == "number" then return a + (b - a) * t end
  if ta == "Vector3" or ta == "Color3" or ta == "CFrame" or ta == "UDim2" or ta == "Vector2" then return a:Lerp(b, t) end
  if ta == "UDim" then return UDnew(a.Scale + (b.Scale - a.Scale) * t, a.Offset + (b.Offset - a.Offset) * t) end
  if ta == "boolean" then return t >= 1 and b or a end
  return t >= 1 and b or a
end
local tweens = {}
local TWm = {}
local TW = { __index = function(t, k) if k == "PlaybackState" then return Enum.PlaybackState[t._state] end return TWm[k] end, __type = "Tween" }
local function makeTween(obj, info, goals)
  if type(goals) ~= "table" then error("TweenService:Create property table expected", 3) end
  return setmetatable({ Instance = obj, TweenInfo = info or TweenInfo.new(), goals = goals, _state = "Begin", Completed = newSignal() }, TW)
end
OUT_TWEEN = makeTween
function TWm.Play(tw)
  for i = #tweens, 1, -1 do
    local o = tweens[i]
    if o ~= tw and o.Instance == tw.Instance then
      for k in pairs(tw.goals) do if o.goals[k] ~= nil then o._state = "Cancelled"; table.remove(tweens, i); break end end
    end
  end
  tw.from = {}
  for k in pairs(tw.goals) do tw.from[k] = tw.Instance[k] end
  tw.t0 = now + tw.TweenInfo.DelayTime
  tw.loops = 0
  tw.back = false
  if tw._state == "Paused" and tw.pausedAt then tw.t0 = now - tw.pausedAt end
  tw._state = "Playing"
  for _, o in ipairs(tweens) do if o == tw then return end end
  tweens[#tweens + 1] = tw
end
function TWm.Pause(tw) if tw._state == "Playing" then tw._state = "Paused"; tw.pausedAt = now - tw.t0; for i, o in ipairs(tweens) do if o == tw then table.remove(tweens, i) break end end end end
function TWm.Cancel(tw) tw._state = "Cancelled"; for i, o in ipairs(tweens) do if o == tw then table.remove(tweens, i) break end end end
function TWm.Destroy(tw) TWm.Cancel(tw) end
local function stepTweens()
  local done = {}
  for i = #tweens, 1, -1 do
    local tw = tweens[i]
    local info = tw.TweenInfo
    local el = now - tw.t0
    if el >= 0 then
      local d = math.max(info.Time, 1e-4)
      local a = math.min(1, el / d)
      local e = ease(info.EasingStyle.Name, info.EasingDirection.Name, a)
      if tw.back then e = 1 - e end
      local ok, err = pcall(function() for k, g in pairs(tw.goals) do tw.Instance[k] = lerpv(tw.from[k], g, e) end end)
      if not ok then table.remove(tweens, i); B:print("error", tostring(err))
      elseif a >= 1 then
        if info.Reverses and not tw.back then tw.back = true; tw.t0 = now
        elseif info.RepeatCount < 0 or tw.loops < info.RepeatCount then tw.loops = tw.loops + 1; tw.back = false; tw.t0 = now
        else table.remove(tweens, i); tw._state = "Completed"; done[#done + 1] = tw end
      end
    end
  end
  for _, tw in ipairs(done) do tw.Completed:_fire(Enum.PlaybackState.Completed) end
end
M.Create = function(self, obj, info, goals)
  if B:cls(self.__id) ~= "TweenService" then error("Create is not a valid member", 2) end
  return makeTween(obj, info, goals)
end

------------------------------------------------------------------ globals for scripts
local function fmt(...)
  local n = select("#", ...)
  local t = {}
  for i = 1, n do t[i] = tostring((select(i, ...))) end
  return table.concat(t, " ")
end
local SAFE = {
  print = function(...) B:print("print", fmt(...)) end,
  warn = function(...) B:print("warn", fmt(...)) end,
  error = error, assert = assert, pcall = pcall, xpcall = xpcall, select = select, type = type, typeof = typeof,
  tostring = tostring, tonumber = tonumber, pairs = pairs, ipairs = ipairs, next = next, unpack = table.unpack,
  rawget = rawget, rawset = rawset, rawequal = rawequal, rawlen = rawlen, setmetatable = setmetatable, getmetatable = getmetatable,
  string = string, table = table, coroutine = coroutine, utf8 = utf8,
  math = math, os = { time = os.time, clock = function() return now end, date = os.date, difftime = os.difftime },
  Vector3 = Vector3, Vector2 = Vector2, Color3 = Color3, BrickColor = BrickColor, CFrame = CFrame, UDim = UDim, UDim2 = UDim2,
  Enum = Enum, Instance = Instance, TweenInfo = TweenInfo, Random = Random,
  wait = wait, task = task, spawn = spawn, delay = delay, Delay = delay, Spawn = spawn, Wait = wait,
  tick = function() return os.time() + (now % 1) end, time = function() return now end, elapsedTime = function() return now end,
  RaycastParams = { new = function() return { FilterDescendantsInstances = {}, FilterType = "Exclude" } end },
  OverlapParams = { new = function() return {} end },
  NumberRange = { new = function(a, b) return { Min = a, Max = b or a } end },
  NumberSequence = { new = function(a) return { Keypoints = {}, v = a } end },
  ColorSequence = { new = function(a) return { Keypoints = {}, v = a } end },
  PhysicalProperties = { new = function() return {} end },
  Rect = { new = function(a, b, c, d) return { Min = V2new(a, b), Max = V2new(c, d) } end },
  shared = {}, _VERSION = "Luau"
}
-- Luau extras
math.clamp = function(x, a, b) if x < a then return a elseif x > b then return b end return x end
math.round = function(x) return floor(x + 0.5) end
math.sign = function(x) if x > 0 then return 1 elseif x < 0 then return -1 end return 0 end
math.noise = function(x, y, z) x = (x or 0) * 12.9898 + (y or 0) * 78.233 + (z or 0) * 37.719; return (sin(x) * 43758.5453) % 1 * 2 - 1 end
string.split = function(s, sep)
  sep = sep or ","
  local t = {}
  if sep == "" then for c in s:gmatch(".") do t[#t + 1] = c end return t end
  local i = 1
  while true do
    local a, b = s:find(sep, i, true)
    if not a then t[#t + 1] = s:sub(i) break end
    t[#t + 1] = s:sub(i, a - 1); i = b + 1
  end
  return t
end
table.find = function(t, v, init) for i = init or 1, #t do if t[i] == v then return i end end return nil end
table.clear = function(t) for k in pairs(t) do t[k] = nil end end
table.create = function(n, v) local t = {}; for i = 1, n do t[i] = v end return t end
table.freeze = function(t) return t end
table.isfrozen = function() return false end
table.clone = function(t) local c = {}; for k, v in pairs(t) do c[k] = v end return c end

SAFE.game = wrap(B:service("DataModel"))
SAFE.Game = SAFE.game
SAFE.workspace = wrap(B:service("Workspace"))
SAFE.Workspace = SAFE.workspace
SAFE._G = {}

local modules = {}
local function compile(id, src, kind)
  local name = B:fullname(id)
  local env = setmetatable({ script = wrap(id) }, { __index = SAFE })
  env.require = function(m)
    if type(m) == "table" and getmetatable(m) == IMT then
      local mid = m.__id
      if B:cls(mid) ~= "ModuleScript" then error("Attempted to call require with invalid argument(s).", 2) end
      local r = modules[mid]
      if r ~= nil then return r.v end
      local f, err = compile(mid, B:luasrc(mid), "module")
      if not f then error(err, 2) end
      local v = f()
      if v == nil then error("Module code did not return exactly one value", 2) end
      modules[mid] = { v = v }
      return v
    end
    error("Attempted to call require with invalid argument(s).", 2)
  end
  local f, err = load(src, "=" .. name, "t", env)
  if not f then return nil, tostring(err) end
  return f
end

------------------------------------------------------------------ engine entry points
OUT.run = function(_, id, src)
  local f, err = compile(id, src, "script")
  if not f then B:print("error", err) return end
  spawnThread(f)
end
OUT.fire = function(_, id, name, tag, a, b, c)
  local s = sigs[id] and sigs[id][name]
  local args
  if tag == "i" then args = { wrap(a) }
  elseif tag == "n" then args = { clean(a) }
  elseif tag == "nn" then args = { clean(a), clean(b) }
  elseif tag == "s" then args = { a }
  elseif tag == "b" then args = { a and true or false }
  elseif tag == "in" then
    local input = { KeyCode = Enum.KeyCode[a] or Enum.KeyCode.Unknown, UserInputType = Enum.UserInputType[b] or Enum.UserInputType.Keyboard, UserInputState = Enum.UserInputState.Begin, Position = V3new(0, 0, 0), Delta = V3new(0, 0, 0) }
    args = { input, c and true or false }
  elseif tag == "pc" then
    args = { a }
    local ps = propSigs[id] and propSigs[id][a]
    if ps then ps:_fire() end
    if B:isa(id, "ValueBase") and a == "Value" and s then local t = B:ptype(id, "Value"); s:_fire(getp(id, "Value", t)) return end
  else args = {} end
  if s then s:_fire(table.unpack(args)) end
end
OUT.step = function(_, dt, t)
  now = t
  if #deferred > 0 then local d = deferred; deferred = {}; for _, f in ipairs(d) do f() end end
  local due = {}
  for i = #sleeping, 1, -1 do
    local s = sleeping[i]
    if s.at <= now then table.remove(sleeping, i); due[#due + 1] = s end
  end
  for i = #due, 1, -1 do local s = due[i]; resume(s.co, now - s.from, now) end
  stepTweens()
  local rs = B:service("RunService")
  local r = sigs[rs]
  if r then
    if r.Stepped then r.Stepped:_fire(now, dt) end
    if r.RenderStepped then r.RenderStepped:_fire(dt) end
    if r.Heartbeat then r.Heartbeat:_fire(dt) end
    if r.PreSimulation then r.PreSimulation:_fire(dt) end
    if r.PostSimulation then r.PostSimulation:_fire(dt) end
  end
end
OUT.forget = function(_, id) cache[id] = nil; sigs[id] = nil; propSigs[id] = nil end
OUT.setinvoke = function(_, id) end
`;

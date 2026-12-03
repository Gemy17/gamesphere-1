'use strict';
// Starting templates and the Toolbox (ready-made parts, models and example scripts) for Game District Builder.
const GDB_T = (() => {
  const P = (n, p, k) => ({ c: 'Part', n, p: Object.assign({ Anchored: true }, p), k });
  const S = (n, src, cls = 'Script') => ({ c: cls, n, p: { Source: src.replace(/^\n/, '') } });
  const place = (name, ws, extra = {}) => ({ format: 'gdplace', v: 1, name, tree: { c: 'DataModel', n: 'Game', k: [{ c: 'Workspace', n: 'Workspace', k: ws }].concat(Object.entries(extra).map(([c, k]) => ({ c, n: c, k }))) } });

  const TEMPLATES = [
    { id: 'baseplate', name: 'Baseplate', desc: 'A big grey floor and a spawn. The classic place to start.', art: ['#5b5f69', '#a3a2a5'],
      make: () => place('Baseplate', [
        P('Baseplate', { Size: [512, 16, 512], Position: [0, -8, 0], Color: '#5b5f69', Material: 'Plastic', Locked: true }),
        { c: 'SpawnLocation', n: 'SpawnLocation', p: { Position: [0, 0.5, 0], Size: [12, 1, 12] } }
      ]) },
    { id: 'grass', name: 'Grassland', desc: 'Green hills, a few trees and a sunny sky.', art: ['#3f9b45', '#8fd06a'],
      make: () => {
        const ws = [P('Ground', { Size: [600, 16, 600], Position: [0, -8, 0], Color: '#4c9a3f', Material: 'Grass', Locked: true }), { c: 'SpawnLocation', n: 'SpawnLocation', p: { Position: [0, 0.5, 0], Color: '#e7e1cf', Material: 'Concrete' } }];
        const r = (a => () => (a = (a * 16807) % 2147483647) / 2147483647)(7);
        for (let i = 0; i < 18; i++) { const a = r() * Math.PI * 2, d = 40 + r() * 140; ws.push(tree(Math.cos(a) * d, Math.sin(a) * d, 0.8 + r() * 0.7)); }
        for (let i = 0; i < 6; i++) { const a = r() * Math.PI * 2, d = 60 + r() * 160, s = 20 + r() * 30; ws.push(P('Hill', { Shape: 'Ball', Size: [s * 2, s * 2, s * 2], Position: [Math.cos(a) * d, -s * 0.62, Math.sin(a) * d], Color: '#56a447', Material: 'Grass' })); }
        return place('Grassland', ws);
      } },
    { id: 'obby', name: 'Obby', desc: 'The full 30-stage Game District Obby to remix.', art: ['#7c3aed', '#f472b6'],
      make: () => JSON.parse(JSON.stringify(GDObby.course())) },
    { id: 'starter-obby', name: 'Starter Obby', desc: 'Five short stages with checkpoints. Add your own!', art: ['#0ea5e9', '#22d3ee'],
      make: () => {
        const ws = [{ c: 'SpawnLocation', n: 'SpawnLocation', p: { Position: [0, 0.5, 0], Color: '#38bdf8', Material: 'SmoothPlastic' } },
          P('Goo', { Size: [400, 2, 400], Position: [0, -30, 60], Color: '#7f1d1d', Material: 'Neon', KillBrick: true, Transparency: 0.1 })];
        let z = 10;
        for (let s = 1; s <= 5; s++) {
          const st = { c: 'Folder', n: 'Stage ' + s, k: [] };
          for (let j = 0; j < 3 + s; j++) { z += 7; st.k.push(P('Jump', { Size: [5, 1, 4], Position: [((j % 2) ? 3 : -3) * (s > 2 ? 1 : 0.4), j * 0.5 + s * 2, z], Color: ['#f43f5e', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7'][s - 1] })); }
          if (s === 3) st.k.push(P('Kill', { Size: [10, 1, 10], Position: [0, s * 2 - 1, z - 10], Color: '#ef4444', Material: 'Neon', KillBrick: true }));
          z += 9; st.k.push(P('Checkpoint', { Size: [10, 1, 10], Position: [0, s * 2 + 2, z], Color: s === 5 ? '#facc15' : '#e2e8f0', Material: 'SmoothPlastic', Checkpoint: s, WinPad: s === 5, SignText: s === 5 ? 'WIN' : String(s), SignFace: 'Top' }));
          ws.push(st);
        }
        return place('Starter Obby', ws);
      } },
    { id: 'empty', name: 'Empty', desc: 'Nothing at all. Just you and the sky.', art: ['#0f172a', '#334155'],
      make: () => place('Empty', [{ c: 'SpawnLocation', n: 'SpawnLocation', p: { Position: [0, 0.5, 0] } }]) }
  ];

  function tree(x, z, s = 1) {
    return { c: 'Model', n: 'Tree', k: [
      P('Trunk', { Shape: 'Cylinder', Size: [10 * s, 2 * s, 2 * s], Orientation: [0, 0, 90], Position: [x, 5 * s, z], Color: '#6b4226', Material: 'Wood' }),
      P('Leaves', { Shape: 'Ball', Size: [9 * s, 9 * s, 9 * s], Position: [x, 12 * s, z], Color: '#2f8a3a', Material: 'Grass' }),
      P('Leaves', { Shape: 'Ball', Size: [6 * s, 6 * s, 6 * s], Position: [x + 2.6 * s, 10 * s, z + 1 * s], Color: '#3aa04a', Material: 'Grass' })
    ] };
  }

  /* ---------------------------------------------------------------- toolbox ---------------------------------------------------------------- */
  // where: the service the thing goes in. Workspace things are moved to where you are looking.
  const killScript = `
-- Anything that touches this part loses all its health
local part = script.Parent

part.Touched:Connect(function(hit)
	local humanoid = hit.Parent:FindFirstChildOfClass("Humanoid")
	if humanoid then
		humanoid.Health = 0
	end
end)
`;
  const TOOLBOX = [
    { cat: 'Obby', name: 'Kill brick', col: '#ef4444', make: () => P('KillBrick', { Size: [8, 1, 8], Color: '#ef4444', Material: 'Neon', KillBrick: true }) },
    { cat: 'Obby', name: 'Checkpoint', col: '#e2e8f0', make: () => P('Checkpoint', { Size: [10, 1, 10], Color: '#e2e8f0', Material: 'SmoothPlastic', Checkpoint: 1, SignText: '1', SignFace: 'Top' }) },
    { cat: 'Obby', name: 'Win pad', col: '#facc15', make: () => P('WinPad', { Size: [12, 1, 12], Color: '#facc15', Material: 'Neon', WinPad: true, SignText: 'WIN', SignFace: 'Top' }) },
    { cat: 'Obby', name: 'Spinner', col: '#f97316', make: () => ({ c: 'Model', n: 'Spinner', k: [P('Base', { Size: [16, 1, 16], Color: '#94a3b8' }), P('Bar', { Size: [15, 1, 1.2], Position: [0, 1.5, 0], Color: '#f97316', Material: 'Neon', KillBrick: true, SpinSpeed: [0, 120, 0] })] }) },
    { cat: 'Obby', name: 'Moving platform', col: '#22c55e', make: () => P('MovingPlatform', { Size: [6, 1, 6], Color: '#22c55e', MoveOffset: [0, 0, 16], MoveTime: 3 }) },
    { cat: 'Obby', name: 'Elevator', col: '#14b8a6', make: () => P('Elevator', { Size: [6, 1, 6], Color: '#14b8a6', MoveOffset: [0, 20, 0], MoveTime: 4 }) },
    { cat: 'Obby', name: 'Bounce pad', col: '#a855f7', make: () => P('BouncePad', { Size: [6, 1, 6], Color: '#a855f7', Material: 'Neon', BouncePower: 120 }) },
    { cat: 'Obby', name: 'Conveyor', col: '#64748b', make: () => P('Conveyor', { Size: [6, 1, 24], Color: '#334155', Material: 'DiamondPlate', ConveyorSpeed: 14 }) },
    { cat: 'Obby', name: 'Vanishing tile', col: '#38bdf8', make: () => P('Vanish', { Size: [6, 1, 6], Color: '#38bdf8', Material: 'Glass', Disappearing: true }) },
    { cat: 'Obby', name: 'Truss', col: '#9ca3af', make: () => ({ c: 'TrussPart', n: 'Truss', p: { Size: [2, 20, 2], Anchored: true } }) },
    { cat: 'Obby', name: 'Coin', col: '#fbbf24', make: () => P('Coin', { Shape: 'Cylinder', Size: [0.5, 3, 3], Color: '#fbbf24', Material: 'Neon', Collectible: true, CanCollide: false, SpinSpeed: [0, 180, 0] }) },
    { cat: 'Obby', name: 'Lava floor', col: '#dc2626', make: () => P('Lava', { Size: [60, 1, 60], Color: '#dc2626', Material: 'Neon', KillBrick: true }) },
    { cat: 'Build', name: 'Spawn', col: '#a3a2a5', make: () => ({ c: 'SpawnLocation', n: 'SpawnLocation', p: { Size: [12, 1, 12] } }) },
    { cat: 'Build', name: 'Stairs', col: '#cbd5e1', make: () => ({ c: 'Model', n: 'Stairs', k: Array.from({ length: 8 }, (_, i) => P('Step', { Size: [8, 1, 2], Position: [0, i + 0.5, i * 2], Color: '#cbd5e1', Material: 'Concrete' })) }) },
    { cat: 'Build', name: 'Ramp', col: '#94a3b8', make: () => ({ c: 'WedgePart', n: 'Ramp', p: { Size: [8, 6, 12], Anchored: true, Color: '#94a3b8', Material: 'Concrete' } }) },
    { cat: 'Build', name: 'Wall', col: '#b45309', make: () => P('Wall', { Size: [20, 10, 1], Color: '#b45309', Material: 'Brick' }) },
    { cat: 'Build', name: 'Sign', col: '#fde68a', make: () => ({ c: 'Model', n: 'Sign', k: [P('Board', { Size: [10, 5, 0.6], Position: [0, 7, 0], Color: '#fde68a', Material: 'WoodPlanks', SignText: 'Hello!', SignFace: 'Front' }), P('Post', { Size: [0.8, 5, 0.8], Position: [0, 2.5, 0.2], Color: '#7c4a21', Material: 'Wood' })] }) },
    { cat: 'Build', name: 'Tree', col: '#2f8a3a', make: () => tree(0, 0, 1) },
    { cat: 'Build', name: 'House', col: '#e11d48', make: () => ({ c: 'Model', n: 'House', k: [
      P('Floor', { Size: [24, 1, 20], Position: [0, 0.5, 0], Color: '#a16207', Material: 'WoodPlanks' }),
      P('WallBack', { Size: [24, 12, 1], Position: [0, 7, 9.5], Color: '#fef3c7', Material: 'Concrete' }),
      P('WallLeft', { Size: [1, 12, 18], Position: [-11.5, 7, 0], Color: '#fef3c7', Material: 'Concrete' }),
      P('WallRight', { Size: [1, 12, 18], Position: [11.5, 7, 0], Color: '#fef3c7', Material: 'Concrete' }),
      P('WallFrontL', { Size: [9, 12, 1], Position: [-7.5, 7, -9.5], Color: '#fef3c7', Material: 'Concrete' }),
      P('WallFrontR', { Size: [9, 12, 1], Position: [7.5, 7, -9.5], Color: '#fef3c7', Material: 'Concrete' }),
      P('OverDoor', { Size: [6, 4, 1], Position: [0, 11, -9.5], Color: '#fef3c7', Material: 'Concrete' }),
      { c: 'WedgePart', n: 'RoofFront', p: { Anchored: true, Size: [26, 6, 11], Position: [0, 16, -5], Orientation: [0, 180, 0], Color: '#e11d48', Material: 'Slate' } },
      { c: 'WedgePart', n: 'RoofBack', p: { Anchored: true, Size: [26, 6, 11], Position: [0, 16, 5], Color: '#e11d48', Material: 'Slate' } }
    ] }) },
    { cat: 'Build', name: 'Lamp post', col: '#fef08a', make: () => ({ c: 'Model', n: 'LampPost', k: [P('Pole', { Size: [0.8, 12, 0.8], Position: [0, 6, 0], Color: '#1f2937', Material: 'Metal' }), P('Lamp', { Shape: 'Ball', Size: [2, 2, 2], Position: [0, 12.6, 0], Color: '#fef08a', Material: 'Neon' }, [{ c: 'PointLight', n: 'PointLight', p: { Range: 24, Brightness: 2, Color: '#fff1b8' } }])] }) },
    { cat: 'Build', name: 'Campfire', col: '#ea580c', make: () => P('Logs', { Shape: 'Cylinder', Size: [4, 1.2, 1.2], Color: '#6b4226', Material: 'Wood', Position: [0, 0.6, 0] }, [{ c: 'Fire', n: 'Fire', p: {} }, { c: 'PointLight', n: 'Glow', p: { Color: '#ff9a3c', Range: 18, Brightness: 2 } }]) },
    { cat: 'Scripts', name: 'Kill part (script)', col: '#ef4444', make: () => P('ScriptedKillPart', { Size: [8, 1, 8], Color: '#b91c1c' }, [S('KillScript', killScript)]) },
    { cat: 'Scripts', name: 'Speed pad', col: '#06b6d4', make: () => P('SpeedPad', { Size: [8, 1, 8], Color: '#06b6d4', Material: 'Neon' }, [S('SpeedScript', `
-- Touch this pad to run super fast for 5 seconds
local pad = script.Parent
local busy = {}

pad.Touched:Connect(function(hit)
	local humanoid = hit.Parent:FindFirstChildOfClass("Humanoid")
	if humanoid and not busy[humanoid] then
		busy[humanoid] = true
		humanoid.WalkSpeed = 40
		task.wait(5)
		humanoid.WalkSpeed = 16
		busy[humanoid] = nil
	end
end)
`)]) },
    { cat: 'Scripts', name: 'Opening door', col: '#a16207', make: () => P('Door', { Size: [6, 10, 1], Color: '#a16207', Material: 'WoodPlanks', Position: [0, 5, 0] }, [S('DoorScript', `
-- The door slides up when someone touches it, then closes again
local TweenService = game:GetService("TweenService")
local door = script.Parent
local closed = door.Position
local open = closed + Vector3.new(0, 9, 0)
local moving = false

door.Touched:Connect(function(hit)
	if moving or not hit.Parent:FindFirstChildOfClass("Humanoid") then return end
	moving = true
	TweenService:Create(door, TweenInfo.new(0.6), { Position = open }):Play()
	task.wait(3)
	TweenService:Create(door, TweenInfo.new(0.6), { Position = closed }):Play()
	task.wait(0.7)
	moving = false
end)
`)]) },
    { cat: 'Scripts', name: 'Leaderstats + saving', col: '#22c55e', where: 'ServerScriptService', make: () => S('Leaderstats', `
-- Gives every player Coins on the leaderboard and saves them between visits
local Players = game:GetService("Players")
local DataStoreService = game:GetService("DataStoreService")
local store = DataStoreService:GetDataStore("PlayerCoins")

Players.PlayerAdded:Connect(function(player)
	local leaderstats = Instance.new("Folder")
	leaderstats.Name = "leaderstats"
	leaderstats.Parent = player

	local coins = Instance.new("IntValue")
	coins.Name = "Coins"
	coins.Value = store:GetAsync(player.UserId) or 0
	coins.Parent = leaderstats

	coins.Changed:Connect(function()
		store:SetAsync(player.UserId, coins.Value)
	end)
end)
`) },
    { cat: 'Scripts', name: 'Coin pickup', col: '#fbbf24', make: () => P('ScriptCoin', { Shape: 'Ball', Size: [2, 2, 2], Color: '#fbbf24', Material: 'Neon', CanCollide: false, Position: [0, 3, 0] }, [S('CoinScript', `
-- Gives 1 Coin (needs the "Leaderstats + saving" script) and comes back after 5 seconds
local coin = script.Parent
local Players = game:GetService("Players")
local ready = true

coin.Touched:Connect(function(hit)
	local player = Players:GetPlayerFromCharacter(hit.Parent)
	if not player or not ready then return end
	ready = false
	local stats = player:FindFirstChild("leaderstats")
	if stats and stats:FindFirstChild("Coins") then
		stats.Coins.Value += 1
	end
	coin.Transparency = 1
	task.wait(5)
	coin.Transparency = 0
	ready = true
end)
`)]) },
    { cat: 'Scripts', name: 'Day and night', col: '#6366f1', where: 'ServerScriptService', make: () => S('DayNight', `
-- A full day passes every 2 minutes
local Lighting = game:GetService("Lighting")

while true do
	Lighting.ClockTime = (Lighting.ClockTime + 0.05) % 24
	task.wait(0.25)
end
`) },
    { cat: 'Scripts', name: 'Rainbow part', col: '#ec4899', make: () => P('RainbowPart', { Size: [6, 6, 6], Position: [0, 3, 0], Material: 'Neon' }, [S('Rainbow', `
-- Smoothly cycles through every colour
local part = script.Parent
local hue = 0

while true do
	hue = (hue + 0.01) % 1
	part.Color = Color3.fromHSV(hue, 0.8, 1)
	task.wait(0.03)
end
`)]) },
    { cat: 'Scripts', name: 'Teleporters', col: '#8b5cf6', make: () => ({ c: 'Model', n: 'Teleporters', k: [
      P('PadA', { Size: [6, 1, 6], Color: '#8b5cf6', Material: 'Neon', Position: [-12, 0.5, 0] }), P('PadB', { Size: [6, 1, 6], Color: '#22d3ee', Material: 'Neon', Position: [12, 0.5, 0] }),
      S('TeleportScript', `
-- Step on one pad to appear on the other
local model = script.Parent
local a, b = model.PadA, model.PadB
local cooldown = {}

local function link(from, to)
	from.Touched:Connect(function(hit)
		local character = hit.Parent
		local root = character:FindFirstChild("HumanoidRootPart")
		if root and not cooldown[character] then
			cooldown[character] = true
			character:PivotTo(CFrame.new(to.Position + Vector3.new(0, 4, 0)))
			task.wait(1)
			cooldown[character] = nil
		end
	end)
end

link(a, b)
link(b, a)
`)] }) },
    { cat: 'Scripts', name: 'Welcome message', col: '#0ea5e9', where: 'StarterGui', make: () => ({ c: 'ScreenGui', n: 'WelcomeGui', k: [
      { c: 'TextLabel', n: 'Welcome', p: { Text: 'Welcome to my game!', Size: [0.4, 0, 0, 56], Position: [0.3, 0, 0, 24], BackgroundColor3: '#111827', BackgroundTransparency: 0.25, TextColor3: '#ffffff', TextSize: 28, BorderSizePixel: 0 }, k: [{ c: 'UICorner', n: 'UICorner', p: { CornerRadius: [0, 14] } }] },
      S('HideLater', `
-- Hides the welcome message after 6 seconds
task.wait(6)
script.Parent.Welcome.Visible = false
`, 'LocalScript')] }) },
    { cat: 'Scripts', name: 'Click button', col: '#f59e0b', where: 'StarterGui', make: () => ({ c: 'ScreenGui', n: 'ButtonGui', k: [
      { c: 'TextButton', n: 'Button', p: { Text: 'Jump boost!', Size: [0, 180, 0, 50], Position: [1, -200, 1, -80], BackgroundColor3: '#f59e0b', TextColor3: '#111827', TextSize: 22, BorderSizePixel: 0 }, k: [{ c: 'UICorner', n: 'UICorner', p: { CornerRadius: [0, 12] } }] },
      S('ButtonScript', `
-- Clicking the button gives you a big jump
local player = game:GetService("Players").LocalPlayer
local button = script.Parent.Button

button.MouseButton1Click:Connect(function()
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if humanoid then
		humanoid.JumpPower = 90
		button.Text = "Boosted!"
	end
end)
`, 'LocalScript')] }) },
    { cat: 'Scripts', name: 'Empty script', col: '#94a3b8', where: 'ServerScriptService', make: () => S('Script', `
print("Hello world!")
`) },
    { cat: 'Scripts', name: 'Empty LocalScript', col: '#94a3b8', where: 'StarterPlayerScripts', make: () => S('LocalScript', `
local player = game:GetService("Players").LocalPlayer
print("Hello, " .. player.Name)
`, 'LocalScript') },
    { cat: 'Scripts', name: 'ModuleScript', col: '#94a3b8', where: 'ReplicatedStorage', make: () => S('ModuleScript', `
local module = {}

function module.greet(name)
	return "Hello, " .. name .. "!"
end

return module
`, 'ModuleScript') }
  ];
  return { TEMPLATES, TOOLBOX, tree };
})();

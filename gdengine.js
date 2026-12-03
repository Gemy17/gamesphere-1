'use strict';
// Game District engine, part 1: the instance tree (Roblox-style classes and properties), the 3D world that draws it,
// collision shapes, raycasts, place files and the Luau-to-Lua converter. Used by GameSphere (playing) and Game District Builder (editing).
// Standalone: needs only three.js (and avatar3d.js for characters).

const GDE = (() => {
  const T = window.THREE;
  const D2R = Math.PI / 180;

  /* ================================================================ classes ================================================================ */
  // property types: num int str bool v3 v2 c3 cf bc udim udim2 inst enum:<Name>
  const GUI = { Position: 'udim2', Size: 'udim2', AnchorPoint: 'v2', BackgroundColor3: 'c3', BackgroundTransparency: 'num', BorderSizePixel: 'int', BorderColor3: 'c3', Visible: 'bool', ZIndex: 'int', Rotation: 'num', LayoutOrder: 'int', ClipsDescendants: 'bool' };
  const TEXT = { Text: 'str', TextColor3: 'c3', TextSize: 'num', TextScaled: 'bool', Font: 'enum:Font', TextTransparency: 'num', TextStrokeTransparency: 'num', TextStrokeColor3: 'c3', TextXAlignment: 'enum:TextXAlignment', TextYAlignment: 'enum:TextYAlignment', TextWrapped: 'bool', RichText: 'bool' };
  const IMAGE = { Image: 'str', ImageColor3: 'c3', ImageTransparency: 'num' };
  const CLS = {
    Instance: { props: { Name: 'str', Archivable: 'bool' }, events: ['Changed', 'ChildAdded', 'ChildRemoved', 'DescendantAdded', 'DescendantRemoving', 'Destroying', 'AncestryChanged', 'AttributeChanged'] },
    DataModel: { base: 'Instance', service: 1, props: { PlaceId: 'int', GameId: 'int', JobId: 'str', CreatorId: 'int' } },
    PVInstance: { base: 'Instance' },
    BasePart: {
      base: 'PVInstance', events: ['Touched', 'TouchEnded'],
      props: {
        Position: 'v3', Size: 'v3', Orientation: 'v3', Rotation: 'v3', CFrame: 'cf', Color: 'c3', BrickColor: 'bc', Material: 'enum:Material', Transparency: 'num', Reflectance: 'num',
        Anchored: 'bool', CanCollide: 'bool', CanTouch: 'bool', CanQuery: 'bool', CastShadow: 'bool', Locked: 'bool', Massless: 'bool', Velocity: 'v3', AssemblyLinearVelocity: 'v3',
        // Game District behaviours (no scripting needed)
        KillBrick: 'bool', Checkpoint: 'int', SpinSpeed: 'v3', MoveOffset: 'v3', MoveTime: 'num', BouncePower: 'num', ConveyorSpeed: 'num', Disappearing: 'bool', WinPad: 'bool', Collectible: 'bool', Climbable: 'bool', SignText: 'str', SignFace: 'enum:NormalId'
      }
    },
    Part: { base: 'BasePart', props: { Shape: 'enum:PartType' } },
    SpawnLocation: { base: 'Part', props: { Neutral: 'bool', Enabled: 'bool', Duration: 'num' } },
    WedgePart: { base: 'BasePart' },
    CornerWedgePart: { base: 'BasePart' },
    TrussPart: { base: 'BasePart' },
    MeshPart: { base: 'BasePart', props: { MeshData: 'str', MeshSize: 'v3', TextureID: 'str' } },
    Model: { base: 'PVInstance', props: { PrimaryPart: 'inst' } },
    Folder: { base: 'Instance' }, Configuration: { base: 'Instance' },
    BaseScript: { base: 'Instance', props: { Disabled: 'bool', Enabled: 'bool' } },
    Script: { base: 'BaseScript', props: { Source: 'str' } }, LocalScript: { base: 'BaseScript', props: { Source: 'str' } },
    ModuleScript: { base: 'Instance', props: { Source: 'str' } },
    ValueBase: { base: 'Instance' },
    IntValue: { base: 'ValueBase', props: { Value: 'int' } }, NumberValue: { base: 'ValueBase', props: { Value: 'num' } }, StringValue: { base: 'ValueBase', props: { Value: 'str' } },
    BoolValue: { base: 'ValueBase', props: { Value: 'bool' } }, Color3Value: { base: 'ValueBase', props: { Value: 'c3' } }, Vector3Value: { base: 'ValueBase', props: { Value: 'v3' } },
    ObjectValue: { base: 'ValueBase', props: { Value: 'inst' } }, CFrameValue: { base: 'ValueBase', props: { Value: 'cf' } },
    Humanoid: { base: 'Instance', props: { Health: 'num', MaxHealth: 'num', WalkSpeed: 'num', JumpPower: 'num', JumpHeight: 'num', UseJumpPower: 'bool', DisplayName: 'str', HipHeight: 'num', AutoRotate: 'bool', Sit: 'bool', PlatformStand: 'bool', MoveDirection: 'v3', NameDisplayDistance: 'num' }, events: ['Died', 'HealthChanged', 'Jumping', 'Running', 'StateChanged', 'FreeFalling', 'MoveToFinished', 'Touched'] },
    Animation: { base: 'Instance', props: { AnimationId: 'str' } },
    Player: { base: 'Instance', props: { UserId: 'int', DisplayName: 'str', Character: 'inst', Team: 'inst', RespawnLocation: 'inst', AccountAge: 'int' }, events: ['CharacterAdded', 'CharacterRemoving', 'Chatted'] },
    PlayerGui: { base: 'Instance' }, Backpack: { base: 'Instance' }, PlayerScripts: { base: 'Instance' },
    Team: { base: 'Instance', props: { TeamColor: 'bc', AutoAssignable: 'bool' } },
    Light: { base: 'Instance', props: { Brightness: 'num', Color: 'c3', Enabled: 'bool', Shadows: 'bool', Range: 'num' } },
    PointLight: { base: 'Light' }, SpotLight: { base: 'Light', props: { Angle: 'num', Face: 'enum:NormalId' } }, SurfaceLight: { base: 'Light', props: { Angle: 'num', Face: 'enum:NormalId' } },
    Sound: { base: 'Instance', props: { SoundId: 'str', Volume: 'num', Playing: 'bool', Looped: 'bool', PlaybackSpeed: 'num', TimePosition: 'num', IsPlaying: 'bool' }, events: ['Ended', 'Played'] },
    Decal: { base: 'Instance', props: { Texture: 'str', Face: 'enum:NormalId', Transparency: 'num', Color3: 'c3' } },
    Texture: { base: 'Decal', props: { StudsPerTileU: 'num', StudsPerTileV: 'num' } },
    ParticleEmitter: { base: 'Instance', props: { Enabled: 'bool', Rate: 'num', Color: 'c3', Speed: 'num', Lifetime: 'num', Size: 'num' } },
    Fire: { base: 'Instance', props: { Enabled: 'bool', Size: 'num', Color: 'c3', SecondaryColor: 'c3', Heat: 'num' } },
    Sparkles: { base: 'Instance', props: { Enabled: 'bool', SparkleColor: 'c3' } },
    Smoke: { base: 'Instance', props: { Enabled: 'bool', Color: 'c3', Size: 'num', Opacity: 'num' } },
    WeldConstraint: { base: 'Instance', props: { Part0: 'inst', Part1: 'inst', Enabled: 'bool' } },
    Weld: { base: 'Instance', props: { Part0: 'inst', Part1: 'inst', Enabled: 'bool' } },
    Attachment: { base: 'Instance', props: { Position: 'v3' } },
    BindableEvent: { base: 'Instance', events: ['Event'] }, BindableFunction: { base: 'Instance' },
    RemoteEvent: { base: 'Instance', events: ['OnServerEvent', 'OnClientEvent'] }, RemoteFunction: { base: 'Instance' },
    Tool: { base: 'Instance', props: { ToolTip: 'str', Enabled: 'bool', RequiresHandle: 'bool', TextureId: 'str' }, events: ['Activated', 'Equipped', 'Unequipped', 'Deactivated'] },
    Camera: { base: 'Instance', props: { CFrame: 'cf', FieldOfView: 'num', CameraType: 'enum:CameraType', CameraSubject: 'inst', Focus: 'cf' } },
    // GUI
    LayerCollector: { base: 'Instance', props: { Enabled: 'bool', ResetOnSpawn: 'bool', DisplayOrder: 'int', IgnoreGuiInset: 'bool' } },
    ScreenGui: { base: 'LayerCollector' },
    BillboardGui: { base: 'LayerCollector', props: { Size: 'udim2', StudsOffset: 'v3', AlwaysOnTop: 'bool', Adornee: 'inst', MaxDistance: 'num' } },
    SurfaceGui: { base: 'LayerCollector', props: { Face: 'enum:NormalId', Adornee: 'inst' } },
    GuiObject: { base: 'Instance', props: GUI, events: ['MouseEnter', 'MouseLeave', 'InputBegan', 'InputEnded'] },
    Frame: { base: 'GuiObject' }, ScrollingFrame: { base: 'GuiObject', props: { CanvasSize: 'udim2', ScrollBarThickness: 'int' } },
    TextLabel: { base: 'GuiObject', props: TEXT }, TextButton: { base: 'GuiObject', props: TEXT, events: ['MouseButton1Click', 'MouseButton1Down', 'MouseButton1Up', 'Activated'] },
    TextBox: { base: 'GuiObject', props: Object.assign({ PlaceholderText: 'str', ClearTextOnFocus: 'bool' }, TEXT), events: ['FocusLost', 'Focused'] },
    ImageLabel: { base: 'GuiObject', props: IMAGE }, ImageButton: { base: 'GuiObject', props: IMAGE, events: ['MouseButton1Click', 'MouseButton1Down', 'MouseButton1Up', 'Activated'] },
    UICorner: { base: 'Instance', props: { CornerRadius: 'udim' } }, UIStroke: { base: 'Instance', props: { Color: 'c3', Thickness: 'num', Transparency: 'num' } },
    UIListLayout: { base: 'Instance', props: { Padding: 'udim', FillDirection: 'enum:FillDirection', SortOrder: 'enum:SortOrder' } },
    UIPadding: { base: 'Instance', props: { PaddingTop: 'udim', PaddingBottom: 'udim', PaddingLeft: 'udim', PaddingRight: 'udim' } },
    UIGradient: { base: 'Instance', props: { Rotation: 'num' } },
    // services
    Workspace: { base: 'Model', service: 1, props: { Gravity: 'num', FallenPartsDestroyHeight: 'num', CurrentCamera: 'inst' } },
    Players: { base: 'Instance', service: 1, props: { RespawnTime: 'num', LocalPlayer: 'inst', MaxPlayers: 'int', CharacterAutoLoads: 'bool' }, events: ['PlayerAdded', 'PlayerRemoving'] },
    Lighting: { base: 'Instance', service: 1, props: { ClockTime: 'num', Brightness: 'num', Ambient: 'c3', OutdoorAmbient: 'c3', FogEnd: 'num', FogStart: 'num', FogColor: 'c3', GlobalShadows: 'bool', TimeOfDay: 'str' } },
    ReplicatedStorage: { base: 'Instance', service: 1 }, ReplicatedFirst: { base: 'Instance', service: 1 }, ServerScriptService: { base: 'Instance', service: 1 }, ServerStorage: { base: 'Instance', service: 1 },
    StarterGui: { base: 'Instance', service: 1 }, StarterPack: { base: 'Instance', service: 1 },
    StarterPlayer: { base: 'Instance', service: 1, props: { CharacterWalkSpeed: 'num', CharacterJumpPower: 'num' } },
    StarterPlayerScripts: { base: 'Instance' }, StarterCharacterScripts: { base: 'Instance' },
    SoundService: { base: 'Instance', service: 1 }, Teams: { base: 'Instance', service: 1 }, Chat: { base: 'Instance', service: 1 }, TextChatService: { base: 'Instance', service: 1 },
    RunService: { base: 'Instance', service: 1, hidden: 1, events: ['Heartbeat', 'RenderStepped', 'Stepped', 'PreSimulation', 'PostSimulation'] },
    TweenService: { base: 'Instance', service: 1, hidden: 1 }, Debris: { base: 'Instance', service: 1, hidden: 1 },
    UserInputService: { base: 'Instance', service: 1, hidden: 1, props: { TouchEnabled: 'bool', KeyboardEnabled: 'bool', GamepadEnabled: 'bool', MouseEnabled: 'bool' }, events: ['InputBegan', 'InputEnded', 'InputChanged', 'JumpRequest'] },
    ContextActionService: { base: 'Instance', service: 1, hidden: 1 }, HttpService: { base: 'Instance', service: 1, hidden: 1 },
    DataStoreService: { base: 'Instance', service: 1, hidden: 1 }, BadgeService: { base: 'Instance', service: 1, hidden: 1 }, MarketplaceService: { base: 'Instance', service: 1, hidden: 1 },
    PhysicsService: { base: 'Instance', service: 1, hidden: 1 }, CollectionService: { base: 'Instance', service: 1, hidden: 1 }
  };
  // classes you can make with Instance.new / insert in the Builder
  const CREATABLE = new Set(['Part', 'SpawnLocation', 'WedgePart', 'TrussPart', 'MeshPart', 'Model', 'Folder', 'Configuration', 'Script', 'LocalScript', 'ModuleScript', 'IntValue', 'NumberValue', 'StringValue', 'BoolValue', 'Color3Value', 'Vector3Value', 'ObjectValue', 'CFrameValue',
    'Humanoid', 'Animation', 'Team', 'PointLight', 'SpotLight', 'SurfaceLight', 'Sound', 'Decal', 'Texture', 'ParticleEmitter', 'Fire', 'Sparkles', 'Smoke', 'WeldConstraint', 'Weld', 'Attachment', 'BindableEvent', 'BindableFunction', 'RemoteEvent', 'RemoteFunction', 'Tool',
    'ScreenGui', 'BillboardGui', 'SurfaceGui', 'Frame', 'ScrollingFrame', 'TextLabel', 'TextButton', 'TextBox', 'ImageLabel', 'ImageButton', 'UICorner', 'UIStroke', 'UIListLayout', 'UIPadding', 'UIGradient', 'StarterPlayerScripts', 'StarterCharacterScripts']);
  const SERVICES = ['Workspace', 'Players', 'Lighting', 'ReplicatedFirst', 'ReplicatedStorage', 'ServerScriptService', 'ServerStorage', 'StarterGui', 'StarterPack', 'StarterPlayer', 'Teams', 'SoundService', 'Chat', 'TextChatService'];

  const isa = (cls, base) => { for (let c = cls; c; c = CLS[c] && CLS[c].base) if (c === base) return true; return false; };
  const propsCache = {};
  function propsOf(cls) {
    if (propsCache[cls]) return propsCache[cls];
    const out = {};
    const chain = []; for (let c = cls; c; c = CLS[c] && CLS[c].base) chain.unshift(c);
    chain.forEach(c => Object.assign(out, (CLS[c] && CLS[c].props) || {}));
    return (propsCache[cls] = out);
  }
  const evCache = {};
  function eventsOf(cls) {
    if (evCache[cls]) return evCache[cls];
    const s = new Set(); for (let c = cls; c; c = CLS[c] && CLS[c].base) ((CLS[c] && CLS[c].events) || []).forEach(e => s.add(e));
    return (evCache[cls] = s);
  }
  // defaults (anything missing is 0 / '' / false)
  const DEF = {
    Instance: { Archivable: true },
    BasePart: { Position: [0, 0, 0], Size: [4, 1, 2], Orientation: [0, 0, 0], Color: '#a3a2a5', Material: 'Plastic', Transparency: 0, Reflectance: 0, Anchored: false, CanCollide: true, CanTouch: true, CanQuery: true, CastShadow: true, Velocity: [0, 0, 0], SpinSpeed: [0, 0, 0], MoveOffset: [0, 0, 0], MoveTime: 2, SignFace: 'Front' },
    Part: { Shape: 'Block' },
    SpawnLocation: { Size: [12, 1, 12], Anchored: true, Neutral: true, Enabled: true, Duration: 0, Color: '#a3a2a5' },
    TrussPart: { Size: [2, 10, 2], Color: '#a3a2a5', Material: 'Metal' },
    MeshPart: { MeshSize: [1, 1, 1] },
    BaseScript: { Enabled: true },
    Humanoid: { Health: 100, MaxHealth: 100, WalkSpeed: 16, JumpPower: 50, JumpHeight: 7.2, UseJumpPower: true, AutoRotate: true, NameDisplayDistance: 100, MoveDirection: [0, 0, 0] },
    Light: { Brightness: 1, Color: '#ffffff', Enabled: true, Range: 8, Angle: 90, Face: 'Front' },
    Sound: { Volume: 0.5, PlaybackSpeed: 1 },
    Decal: { Face: 'Front', Color3: '#ffffff', StudsPerTileU: 2, StudsPerTileV: 2 },
    ParticleEmitter: { Enabled: true, Rate: 20, Color: '#ffffff', Speed: 5, Lifetime: 1.5, Size: 1 },
    Fire: { Enabled: true, Size: 5, Color: '#ec8b2c', SecondaryColor: '#8b1a1a', Heat: 9 },
    Sparkles: { Enabled: true, SparkleColor: '#9064ff' }, Smoke: { Enabled: true, Color: '#ffffff', Size: 1, Opacity: 0.5 },
    WeldConstraint: { Enabled: true }, Weld: { Enabled: true },
    Tool: { Enabled: true, RequiresHandle: true },
    Camera: { FieldOfView: 70, CameraType: 'Custom' },
    LayerCollector: { Enabled: true, ResetOnSpawn: true },
    BillboardGui: { Size: [0, 200, 0, 50], StudsOffset: [0, 2, 0], MaxDistance: 120 },
    SurfaceGui: { Face: 'Front' },
    GuiObject: { Position: [0, 0, 0, 0], Size: [0, 100, 0, 100], AnchorPoint: [0, 0], BackgroundColor3: '#ffffff', BackgroundTransparency: 0, BorderSizePixel: 1, BorderColor3: '#1b2a35', Visible: true, ZIndex: 1 },
    TextLabel: { Text: 'Label', TextColor3: '#1b2a35', TextSize: 14, Font: 'SourceSans', TextXAlignment: 'Center', TextYAlignment: 'Center', TextStrokeTransparency: 1, TextStrokeColor3: '#000000' },
    TextButton: { Text: 'Button', TextColor3: '#1b2a35', TextSize: 14, Font: 'SourceSans', TextXAlignment: 'Center', TextYAlignment: 'Center', TextStrokeTransparency: 1, TextStrokeColor3: '#000000' },
    TextBox: { Text: '', TextColor3: '#1b2a35', TextSize: 14, Font: 'SourceSans', TextXAlignment: 'Center', TextYAlignment: 'Center', TextStrokeTransparency: 1, TextStrokeColor3: '#000000' },
    ImageLabel: { ImageColor3: '#ffffff' }, ImageButton: { ImageColor3: '#ffffff' },
    UICorner: { CornerRadius: [0, 8] }, UIStroke: { Color: '#000000', Thickness: 1 }, UIListLayout: { Padding: [0, 0], FillDirection: 'Vertical', SortOrder: 'LayoutOrder' },
    UIPadding: { PaddingTop: [0, 0], PaddingBottom: [0, 0], PaddingLeft: [0, 0], PaddingRight: [0, 0] },
    Workspace: { Gravity: 196.2, FallenPartsDestroyHeight: -500 },
    Players: { RespawnTime: 3, MaxPlayers: 20, CharacterAutoLoads: true },
    Lighting: { ClockTime: 14, Brightness: 2, Ambient: '#464646', OutdoorAmbient: '#808080', FogEnd: 100000, FogStart: 0, FogColor: '#c0c0c0', GlobalShadows: true, TimeOfDay: '14:00:00' },
    StarterPlayer: { CharacterWalkSpeed: 16, CharacterJumpPower: 50 },
    UserInputService: { KeyboardEnabled: true, MouseEnabled: true }
  };
  const ZERO = { num: 0, int: 0, str: '', bool: false, v3: [0, 0, 0], v2: [0, 0], c3: '#000000', udim: [0, 0], udim2: [0, 0, 0, 0], inst: null };
  function defaults(cls) {
    const p = {}, types = propsOf(cls);
    for (const k in types) {
      const t = types[k];
      if (t === 'cf' || t === 'bc' || k === 'Rotation') continue;
      p[k] = t.startsWith('enum:') ? '' : (Array.isArray(ZERO[t]) ? ZERO[t].slice() : ZERO[t]);
    }
    const chain = []; for (let c = cls; c; c = CLS[c] && CLS[c].base) chain.unshift(c);
    chain.forEach(c => { const d = DEF[c]; if (d) for (const k in d) p[k] = Array.isArray(d[k]) ? d[k].slice() : d[k]; });
    return p;
  }

  /* ================================================================ colors / math ================================================================ */
  const hex2rgb = h => { const n = parseInt(String(h).slice(1), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const rgb2hex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0')).join('');
  const eul = new T.Euler();
  function rotMatrix(o) { eul.set(o[0] * D2R, o[1] * D2R, o[2] * D2R, 'YXZ'); return new T.Matrix4().makeRotationFromEuler(eul); }

  /* ================================================================ procedural material textures ================================================================ */
  const MATS = ['Plastic', 'SmoothPlastic', 'Neon', 'Wood', 'WoodPlanks', 'Grass', 'Metal', 'DiamondPlate', 'Glass', 'Brick', 'Concrete', 'Ice', 'Sand', 'Fabric', 'Marble', 'Slate', 'Granite', 'Foil', 'ForceField', 'Cobblestone', 'Pebble', 'CorrodedMetal'];
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vnoise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += vnoise(x * f, y * f) * a; f *= 2; a *= 0.5; } return s; };
  const texCache = {};
  function matTexture(name) {
    if (name in texCache) return texCache[name];
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'), img = g.createImageData(N, N), d = img.data;
    const P = (fn) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = Math.max(0, Math.min(1, fn(x, y))) * 255, i = (y * N + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } g.putImageData(img, 0, 0); };
    const tile = (x, y) => (x < 2 || y < 2 || x > N - 3 || y > N - 3) ? -0.07 : 0;
    switch (name) {
      case 'Plastic': P((x, y) => 0.95 + (fbm(x / 22, y / 22, 3) - 0.5) * 0.05 + tile(x, y)); break;
      case 'Wood': P((x, y) => { const n = fbm(x / 60, y / 8, 4); return 0.72 + 0.16 * Math.sin(y / 5 + n * 9) + (hash(x, y) - 0.5) * 0.06; }); break;
      case 'WoodPlanks': P((x, y) => { const row = Math.floor(y / 32), off = (row % 2) * 90, n = fbm((x + off) / 50, y / 6, 3); let v = 0.74 + 0.14 * Math.sin(n * 10 + row) + (hash(row, 3) - 0.5) * 0.12; if (y % 32 < 2 || (x + off) % 180 < 2) v = 0.45; return v; }); break;
      case 'Grass': P((x, y) => 0.68 + fbm(x / 18, y / 18, 3) * 0.25 + (hash(x, y) - 0.5) * 0.22); break;
      case 'Metal': P((x, y) => 0.78 + (fbm(x / 160, y / 1.5, 2) - 0.5) * 0.22); break;
      case 'CorrodedMetal': P((x, y) => { const r = fbm(x / 30, y / 30, 4); return 0.7 + (fbm(x / 160, y / 1.5, 2) - 0.5) * 0.2 - (r > 0.58 ? (r - 0.58) * 1.6 : 0); }); break;
      case 'DiamondPlate': P((x, y) => { const u = ((x + y) % 32) / 32, v = ((x - y + 512) % 32) / 32, dd = Math.min(Math.abs(u - 0.5), Math.abs(v - 0.5)); return 0.74 + (dd < 0.07 ? 0.18 : 0) + (fbm(x / 120, y / 2, 2) - 0.5) * 0.12; }); break;
      case 'Brick': P((x, y) => { const row = Math.floor(y / 32), bx = (x + (row % 2) * 32) % 64; if (y % 32 < 4 || bx < 4) return 0.55 + hash(x, y) * 0.08; return 0.84 + (hash(row, Math.floor((x + (row % 2) * 32) / 64)) - 0.5) * 0.16 + (fbm(x / 10, y / 10, 2) - 0.5) * 0.1; }); break;
      case 'Concrete': P((x, y) => 0.82 + (fbm(x / 12, y / 12, 4) - 0.5) * 0.2 + (hash(x, y) - 0.5) * 0.08); break;
      case 'Slate': P((x, y) => 0.72 + (fbm(x / 40, y / 14, 5) - 0.5) * 0.4); break;
      case 'Granite': P((x, y) => 0.78 + (fbm(x / 6, y / 6, 3) - 0.5) * 0.3 + (hash(x, y) > 0.93 ? -0.25 : 0)); break;
      case 'Cobblestone': case 'Pebble': {
        const s = name === 'Pebble' ? 20 : 40, pts = []; for (let i = 0; i < (N / s) * (N / s) * 1.3; i++) pts.push([hash(i, 7) * N, hash(i, 13) * N]);
        P((x, y) => { let a = 1e9, b = 1e9; for (const p of pts) { let dx = Math.abs(x - p[0]), dy = Math.abs(y - p[1]); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy); const q = dx * dx + dy * dy; if (q < a) { b = a; a = q; } else if (q < b) b = q; } const e = Math.sqrt(b) - Math.sqrt(a); return e < 3 ? 0.45 : 0.78 + (fbm(x / 9, y / 9, 2) - 0.5) * 0.2; });
        break;
      }
      case 'Ice': P((x, y) => 0.92 + (fbm(x / 40, y / 40, 3) - 0.5) * 0.1 - (Math.abs(fbm(x / 25, y / 25, 4) - 0.5) < 0.012 ? 0.2 : 0)); break;
      case 'Sand': P((x, y) => 0.86 + (hash(x, y) - 0.5) * 0.16 + (fbm(x / 30, y / 12, 2) - 0.5) * 0.1); break;
      case 'Fabric': P((x, y) => 0.82 + ((x % 4 < 2) !== (y % 4 < 2) ? 0.06 : -0.04) + (hash(x, y) - 0.5) * 0.06); break;
      case 'Marble': P((x, y) => { const n = fbm(x / 40, y / 40, 5); return 0.95 - 0.35 * Math.pow(Math.abs(Math.sin(x / 30 + y / 50 + n * 9)), 9); }); break;
      case 'Foil': P((x, y) => 0.75 + (fbm(x / 8, y / 8, 3) - 0.5) * 0.45); break;
      default: texCache[name] = null; return null;
    }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    return (texCache[name] = t);
  }
  const TILE = { Grass: 8, Sand: 8, Brick: 6, WoodPlanks: 8, Cobblestone: 6, Pebble: 4, Concrete: 6, Granite: 6, Slate: 8, Marble: 10 };
  const matCache = new Map();
  function partMaterial(p) {
    const tr = Math.max(0, Math.min(1, +p.Transparency || 0)), m = p.Material || 'Plastic', key = [p.Color, m, tr.toFixed(2), (+p.Reflectance || 0).toFixed(2)].join('|');
    if (matCache.has(key)) return matCache.get(key);
    let mat;
    const color = new T.Color(p.Color || '#a3a2a5');
    if (m === 'Neon') mat = new T.MeshBasicMaterial({ color: color.clone().multiplyScalar(1.25) });
    else if (m === 'ForceField') mat = new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.35 * (1 - tr), depthWrite: false, blending: T.AdditiveBlending });
    else {
      const o = { color, roughness: 0.6, metalness: 0, map: matTexture(m) };
      if (m === 'SmoothPlastic') o.roughness = 0.38;
      if (m === 'Glass') Object.assign(o, { roughness: 0.05, metalness: 0.15, transparent: true, opacity: Math.min(0.6, 1 - tr) });
      if (m === 'Metal' || m === 'DiamondPlate') Object.assign(o, { roughness: 0.38, metalness: 0.55 });
      if (m === 'CorrodedMetal') Object.assign(o, { roughness: 0.7, metalness: 0.4 });
      if (m === 'Foil') Object.assign(o, { roughness: 0.22, metalness: 0.85 });
      if (m === 'Ice') Object.assign(o, { roughness: 0.08, transparent: true, opacity: Math.min(0.9, 1 - tr) });
      if (m === 'Marble') o.roughness = 0.25;
      if (m === 'Grass' || m === 'Sand' || m === 'Fabric') o.roughness = 0.95;
      if (+p.Reflectance > 0) { o.metalness = Math.min(1, (o.metalness || 0) + p.Reflectance); o.roughness = Math.max(0.05, o.roughness - p.Reflectance * 0.5); }
      mat = new T.MeshStandardMaterial(o);
    }
    if (tr > 0 && m !== 'ForceField' && m !== 'Glass') { mat.transparent = true; mat.opacity = 1 - tr; if (tr > 0.5) mat.depthWrite = false; }
    matCache.set(key, mat);
    return mat;
  }

  /* ================================================================ geometry ================================================================ */
  function boxGeo(sx, sy, sz, tile) {
    const g = new T.BoxGeometry(sx, sy, sz), uv = g.attributes.uv;
    // faces: +x, -x, +y, -y, +z, -z ; scale UVs so textures tile every few studs
    const dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
    for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
    return g;
  }
  function wedgeGeo(sx, sy, sz, tile) {
    const x = sx / 2, y = sy / 2, z = sz / 2;
    // high edge at the back (+z), slope faces the front (-z) and up
    const v = [[-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z], [-x, y, z], [x, y, z]];
    const tris = [[0, 2, 1], [0, 3, 2], /* bottom */ [3, 5, 2], [3, 4, 5], /* back */ [0, 1, 5], [0, 5, 4], /* slope */ [0, 4, 3], /* left */ [1, 2, 5] /* right */];
    const pos = [], uvs = [];
    tris.forEach(t => t.forEach(i => { pos.push(...v[i]); }));
    for (let i = 0; i < pos.length; i += 3) uvs.push((pos[i] + pos[i + 2]) / tile, (pos[i + 1] + pos[i + 2]) / tile);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    g.computeVertexNormals(); return g;
  }
  let trussTex;
  function trussMaterial(color) {
    if (!trussTex) {
      const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
      g.strokeStyle = '#fff'; g.lineWidth = 14; g.strokeRect(7, 7, 114, 114); g.lineWidth = 10; g.beginPath(); g.moveTo(10, 10); g.lineTo(118, 118); g.moveTo(118, 10); g.lineTo(10, 118); g.stroke();
      trussTex = new T.CanvasTexture(c); trussTex.wrapS = trussTex.wrapT = T.RepeatWrapping; trussTex.colorSpace = T.SRGBColorSpace;
    }
    return new T.MeshStandardMaterial({ color, map: trussTex, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.45, metalness: 0.5 });
  }
  const objLoader = window.OBJLoader ? new window.OBJLoader() : null;
  const meshCache = new Map();
  function parseMesh(text) {
    if (meshCache.has(text)) return meshCache.get(text);
    let geo = null;
    try {
      const grp = objLoader.parse(text), geos = [];
      grp.traverse(o => { if (o.isMesh) { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); geos.push(g.index ? g.toNonIndexed() : g); } });
      if (geos.length) {
        // merge
        const pos = [], nor = [];
        geos.forEach(g => { pos.push(...g.attributes.position.array); if (g.attributes.normal) nor.push(...g.attributes.normal.array); });
        geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        if (nor.length === pos.length) geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); else geo.computeVertexNormals();
        geo.computeBoundingBox(); const c = new T.Vector3(); geo.boundingBox.getCenter(c); geo.translate(-c.x, -c.y, -c.z); geo.computeBoundingBox();
      }
    } catch (e) { geo = null; }
    meshCache.set(text, geo);
    return geo;
  }
  function partGeometry(inst) {
    const p = inst.p, [sx, sy, sz] = p.Size.map(v => Math.max(0.05, v)), tile = TILE[p.Material] || 4;
    if (inst.cls === 'WedgePart' || inst.cls === 'CornerWedgePart') return wedgeGeo(sx, sy, sz, tile);
    if (inst.cls === 'MeshPart' && p.MeshData && objLoader) {
      const g = parseMesh(p.MeshData);
      if (g) { const b = g.boundingBox, s = new T.Vector3(); b.getSize(s); const c = g.clone(); c.scale(sx / Math.max(1e-3, s.x), sy / Math.max(1e-3, s.y), sz / Math.max(1e-3, s.z)); return c; }
    }
    const shape = p.Shape || 'Block';
    if (shape === 'Ball') { const r = Math.min(sx, sy, sz) / 2; return new T.SphereGeometry(r, 32, 20); }
    if (shape === 'Cylinder') { const r = Math.min(sy, sz) / 2, g = new T.CylinderGeometry(r, r, sx, 32); g.rotateZ(Math.PI / 2); return g; }
    if (shape === 'Wedge') return wedgeGeo(sx, sy, sz, tile);
    return boxGeo(sx, sy, sz, tile);
  }
  // collision / query shape of a part: 'box' | 'ball' | 'cyl' | 'wedge'
  function shapeOf(inst) {
    if (inst.cls === 'WedgePart' || inst.cls === 'CornerWedgePart' || inst.p.Shape === 'Wedge') return 'wedge';
    if (inst.p.Shape === 'Ball') return 'ball';
    if (inst.p.Shape === 'Cylinder') return 'cyl';
    return 'box';
  }

  /* ================================================================ text signs, decals ================================================================ */
  const FACES = { Front: [0, 0, -1], Back: [0, 0, 1], Top: [0, 1, 0], Bottom: [0, -1, 0], Right: [1, 0, 0], Left: [-1, 0, 0] };
  function faceDims(size, face) { const [x, y, z] = size; return face === 'Top' || face === 'Bottom' ? [x, z] : face === 'Left' || face === 'Right' ? [z, y] : [x, y]; }
  function facePlane(size, face, mat) {
    const [w, h] = faceDims(size, face), m = new T.Mesh(new T.PlaneGeometry(w, h), mat), n = FACES[face] || FACES.Front;
    m.position.set(n[0] * (size[0] / 2 + 0.01), n[1] * (size[1] / 2 + 0.01), n[2] * (size[2] / 2 + 0.01));
    if (face === 'Front') m.rotation.y = Math.PI; else if (face === 'Top') m.rotation.x = -Math.PI / 2; else if (face === 'Bottom') m.rotation.x = Math.PI / 2;
    else if (face === 'Right') m.rotation.y = Math.PI / 2; else if (face === 'Left') m.rotation.y = -Math.PI / 2;
    return m;
  }
  function signMaterial(text, size, face, color) {
    const [w, h] = faceDims(size, face), cw = 512, ch = Math.max(32, Math.round(cw * h / Math.max(0.1, w)));
    const c = document.createElement('canvas'); c.width = cw; c.height = Math.min(1024, ch); const g = c.getContext('2d');
    const lines = String(text).split('\n'), fs = Math.min(c.height / (lines.length * 1.25), cw / Math.max(...lines.map(l => l.length * 0.58), 1));
    g.font = `900 ${fs}px "Segoe UI", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const light = hex2rgb(color).reduce((a, b) => a + b) > 1.6;
    g.lineWidth = fs * 0.12; g.strokeStyle = light ? 'rgba(0,0,0,.55)' : 'rgba(0,0,0,.35)'; g.fillStyle = light ? '#1b1f2a' : '#fff';
    lines.forEach((l, i) => { const y = c.height / 2 + (i - (lines.length - 1) / 2) * fs * 1.2; if (!light) g.strokeText(l, cw / 2, y); g.fillText(l, cw / 2, y); });
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    return new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  }
  const imgTex = new Map();
  let ASSET_BASE = '';
  function imageTexture(src) {
    if (!src) return null;
    if (src === 'gd://logo') src = ASSET_BASE + 'assets/district/logo.png';
    if (!/^(data:image\/|assets\/|https:\/\/|\.\.?\/|file:)/.test(src) && !src.startsWith(ASSET_BASE)) return null;
    if (imgTex.has(src)) return imgTex.get(src);
    const t = new T.TextureLoader().load(src); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    imgTex.set(src, t); return t;
  }

  /* ================================================================ instances ================================================================ */
  class Inst {
    constructor(world, cls) {
      this.w = world; this.id = world.nextId++; this.cls = cls; this.name = cls; this.parent = null; this.kids = [];
      this.p = defaults(cls); this.attrs = {}; this.alive = true;
      world.ids.set(this.id, this);
    }
    get Name() { return this.name; }
    isA(c) { return isa(this.cls, c) || (c === 'Instance'); }
    find(name) { return this.kids.find(k => k.name === name) || null; }
    fullName() { const n = []; for (let x = this; x && x.cls !== 'DataModel'; x = x.parent) n.unshift(x.name); return n.join('.'); }
    ancestors() { const a = []; for (let x = this.parent; x; x = x.parent) a.push(x); return a; }
    descendants(out = []) { this.kids.forEach(k => { out.push(k); k.descendants(out); }); return out; }
    isDescendantOf(o) { for (let x = this.parent; x; x = x.parent) if (x === o) return true; return false; }
  }

  class World {
    constructor(opts = {}) {
      this.opts = opts; this.ids = new Map(); this.nextId = 1; this.ev = opts.onEvent || (() => {});
      this.scene = new T.Scene();
      this.root = new Inst(this, 'DataModel'); this.root.name = 'Game';
      this.svc = {};
      SERVICES.concat(['RunService', 'TweenService', 'Debris', 'UserInputService', 'ContextActionService', 'HttpService', 'DataStoreService', 'BadgeService', 'MarketplaceService', 'PhysicsService', 'CollectionService']).forEach(s => {
        const i = new Inst(this, s); i.name = s; this.svc[s] = i; if (!CLS[s].hidden) { i.parent = this.root; this.root.kids.push(i); }
      });
      const sp = this.svc.StarterPlayer;
      ['StarterPlayerScripts', 'StarterCharacterScripts'].forEach(c => { const i = new Inst(this, c); i.name = c; i.parent = sp; sp.kids.push(i); });
      this.parts = new Set(); this.solids = new Set(); this.lightsGroup = new T.Group(); this.scene.add(this.lightsGroup);
      this.setupScene();
    }
    /* ---------- scene, sky and lighting ---------- */
    setupScene() {
      const s = this.scene;
      this.hemi = new T.HemisphereLight(0xdff1ff, 0x6b6a62, 1.3); s.add(this.hemi);
      this.sun = new T.DirectionalLight(0xffffff, 2.3); this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(2048, 2048); Object.assign(this.sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 400 }); this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.04;
      s.add(this.sun, this.sun.target);
      const c = document.createElement('canvas'); c.width = 4; c.height = 256; this.skyCanvas = c;
      this.skyTex = new T.CanvasTexture(c); this.skyTex.colorSpace = T.SRGBColorSpace; s.background = this.skyTex;
      s.fog = new T.Fog('#cfe6ff', 400, 1600);
      this.applyLighting();
    }
    applyLighting() {
      const L = this.svc.Lighting.p, t = ((+L.ClockTime % 24) + 24) % 24;
      const day = Math.max(0, Math.sin((t - 6) / 12 * Math.PI)), dusk = Math.max(0, 1 - Math.abs(t - 6.3) / 1.4) + Math.max(0, 1 - Math.abs(t - 17.7) / 1.4);
      const g = this.skyCanvas.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
      const top = new T.Color('#0b1030').lerp(new T.Color('#3f8ff0'), day), mid = new T.Color('#1b2350').lerp(new T.Color('#9ccbff'), day).lerp(new T.Color('#ff9a5b'), Math.min(1, dusk) * 0.6), bot = new T.Color('#283060').lerp(new T.Color('#eaf4ff'), day);
      gr.addColorStop(0, '#' + top.getHexString()); gr.addColorStop(0.55, '#' + mid.getHexString()); gr.addColorStop(1, '#' + bot.getHexString());
      g.fillStyle = gr; g.fillRect(0, 0, 4, 256); this.skyTex.needsUpdate = true;
      const br = Math.max(0, Math.min(5, +L.Brightness || 0)) / 2;
      this.sun.intensity = (0.35 + 2.1 * day) * br; this.hemi.intensity = (0.45 + 0.95 * day) * Math.max(0.5, br);
      this.sun.color.set(new T.Color('#ffffff').lerp(new T.Color('#ffb070'), Math.min(1, dusk) * 0.7));
      const amb = new T.Color(L.Ambient || '#464646'); this.hemi.groundColor.set(new T.Color('#6b6a62').lerp(amb, 0.5));
      const a = (t - 6) / 12 * Math.PI; this.sunDir = new T.Vector3(Math.cos(a) * 0.6, Math.max(0.15, Math.sin(a)), 0.45).normalize();
      if (+L.FogEnd < 100000) { this.scene.fog.color.set(L.FogColor || '#c0c0c0'); this.scene.fog.near = +L.FogStart || 0; this.scene.fog.far = Math.max(10, +L.FogEnd); }
      else { this.scene.fog.color.set('#' + bot.getHexString()); this.scene.fog.near = 600; this.scene.fog.far = 2200; }
      this.sun.castShadow = L.GlobalShadows !== false;
    }
    followSun(x, y, z) { const d = this.sunDir || new T.Vector3(0.5, 0.8, 0.3); this.sun.position.set(x + d.x * 150, y + d.y * 150, z + d.z * 150); this.sun.target.position.set(x, y, z); }

    /* ---------- tree ---------- */
    make(cls, name) { if (!CLS[cls]) return null; const i = new Inst(this, cls); if (name) i.name = name; return i; }
    get(id) { return this.ids.get(id) || null; }
    inWorkspace(i) { for (let x = i; x; x = x.parent) if (x === this.svc.Workspace) return true; return false; }
    setParent(i, par) {
      if (i.cls === 'DataModel' || (CLS[i.cls] && CLS[i.cls].service)) return 'The Parent property of ' + i.name + ' is locked';
      if (!i.alive) return 'The Parent property of ' + i.name + ' is locked, current parent: NULL, new parent ' + (par ? par.name : 'NULL');
      if (par && (par === i || par.isDescendantOf(i))) return 'Attempt to set parent of ' + i.fullName() + ' to ' + par.fullName() + ' would result in circular reference';
      if (i.parent === par) return null;
      const was = this.inWorkspace(i), old = i.parent;
      if (old) { old.kids.splice(old.kids.indexOf(i), 1); this.emit(old, 'ChildRemoved', i); }
      i.parent = par || null;
      if (par) par.kids.push(i);
      const now = this.inWorkspace(i);
      if (was && !now) this.unrender(i);
      else if (!was && now) this.render(i);
      else if (now && was) this.retransform(i);
      if (par) { this.emit(par, 'ChildAdded', i); for (let a = par; a; a = a.parent) this.emit(a, 'DescendantAdded', i); }
      this.emit(i, 'AncestryChanged', par);
      this.changed(i, 'Parent');
      return null;
    }
    destroy(i) {
      if (!i.alive || i.cls === 'DataModel' || (CLS[i.cls] && CLS[i.cls].service)) return;
      this.emit(i, 'Destroying');
      i.kids.slice().forEach(k => this.destroy(k));
      if (i.parent) this.setParent(i, null);
      i.alive = false;
      this.ev('destroyed', i);
    }
    clone(i, keepIds) {
      const c = new Inst(this, i.cls); c.name = i.name;
      for (const k in i.p) c.p[k] = Array.isArray(i.p[k]) ? i.p[k].slice() : i.p[k];
      c.attrs = JSON.parse(JSON.stringify(i.attrs));
      i.kids.forEach(k => { if (k.p.Archivable === false || k.runtime) return; const kc = this.clone(k); kc.parent = c; c.kids.push(kc); });
      return c;
    }
    emit(i, ev, a) { if (this.ev) this.ev('event', i, ev, a); }
    changed(i, k) { this.ev('changed', i, k); }

    /* ---------- properties ---------- */
    set(i, k, v, quiet) {
      if (k === 'Name') { i.name = String(v); this.changed(i, k); return; }
      if (k === 'CFrame') { i.p.Position = [v[0], v[1], v[2]]; i.p.Orientation = [v[3], v[4], v[5]]; this.retransform(i); this.changed(i, 'CFrame'); this.changed(i, 'Position'); this.changed(i, 'Orientation'); return; }
      if (k === 'Rotation') k = 'Orientation';
      if (k === 'BrickColor') k = 'Color';
      if (k === 'AssemblyLinearVelocity') k = 'Velocity';
      if (k === 'Enabled' && i.isA('BaseScript')) { i.p.Enabled = !!v; i.p.Disabled = !v; this.changed(i, k); return; }
      if (k === 'Disabled' && i.isA('BaseScript')) { i.p.Disabled = !!v; i.p.Enabled = !v; this.changed(i, k); return; }
      const old = i.p[k];
      i.p[k] = v;
      if (i.isA('BasePart')) {
        if (k === 'Position' || k === 'Orientation') this.retransform(i);
        else if (k === 'Size' || k === 'Shape' || k === 'MeshData') this.rebuild(i);
        else if (k === 'Color' || k === 'Material' || k === 'Transparency' || k === 'Reflectance') { this.restyle(i); if (k === 'Material') this.rebuild(i); }
        else if (k === 'CanCollide') { if (i.mesh) { if (v) this.solids.add(i); else this.solids.delete(i); } }
        else if (k === 'SignText' || k === 'SignFace') this.rebuild(i);
        else if (k === 'CastShadow' && i.mesh) i.mesh.traverse(o => { o.castShadow = !!v; });
      }
      if (i.cls === 'Lighting' || i.parent === this.svc.Lighting) this.applyLighting();
      if (i.parent && i.parent.mesh && (i.isA('Decal') || i.isA('Light') || i.cls === 'Fire' || i.cls === 'Sparkles' || i.cls === 'ParticleEmitter' || i.cls === 'Smoke')) this.rebuild(i.parent);
      if (!quiet && old !== v) this.changed(i, k);
    }

    /* ---------- drawing ---------- */
    render(i) {
      if (i.isA('BasePart') && !i.ghost) this.buildMesh(i);
      if (i.isA('Light') || i.isA('Decal') || i.cls === 'Fire' || i.cls === 'Sparkles' || i.cls === 'ParticleEmitter' || i.cls === 'Smoke') { if (i.parent && i.parent.mesh) this.rebuild(i.parent); }
      i.kids.forEach(k => this.render(k));
    }
    unrender(i) {
      if (i.mesh) { this.scene.remove(i.mesh); i.mesh.traverse(o => { if (o.geometry && !o.geometry.shared) o.geometry.dispose(); }); i.mesh = null; this.parts.delete(i); this.solids.delete(i); }
      if (i.isA('Light') || i.isA('Decal') || i.cls === 'Fire' || i.cls === 'Sparkles') { if (i.parent && i.parent.mesh) this.rebuild(i.parent); }
      i.kids.forEach(k => this.unrender(k));
    }
    buildMesh(i) {
      if (i.mesh) this.scene.remove(i.mesh);
      const p = i.p, grp = new T.Group();
      const mat = i.cls === 'TrussPart' ? trussMaterial(p.Color) : partMaterial(p);
      const m = new T.Mesh(partGeometry(i), mat); m.castShadow = p.CastShadow !== false && p.Transparency < 0.9; m.receiveShadow = true; m.userData.inst = i;
      if (i.cls === 'TrussPart') { const tex = mat.map; m.material = mat.clone(); m.material.map = tex.clone(); m.material.map.needsUpdate = true; m.material.map.repeat.set(1, p.Size[1] / 2); }
      grp.add(m); grp.userData.inst = i; i.body = m;
      m.visible = p.Transparency < 1;
      if (p.SignText) grp.add(facePlane(p.Size, p.SignFace || 'Front', signMaterial(p.SignText, p.Size, p.SignFace || 'Front', p.Color)));
      if (i.cls === 'SpawnLocation' && !p.SignText && !i.kids.some(k => k.isA('Decal'))) {
        const tex = imageTexture('gd://logo');
        if (tex) { const pl = facePlane(p.Size, 'Top', new T.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); pl.scale.setScalar(0.62); pl.position.y = p.Size[1] / 2 + 0.02; grp.add(pl); }
      }
      i.kids.forEach(k => {
        if (k.isA('Decal') && k.p.Texture) {
          const tex = imageTexture(k.p.Texture); if (!tex) return;
          const mt = new T.MeshStandardMaterial({ map: tex, transparent: true, opacity: 1 - (+k.p.Transparency || 0), color: k.p.Color3 || '#fff', depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
          if (k.cls === 'Texture') { const t2 = tex.clone(); t2.needsUpdate = true; t2.wrapS = t2.wrapT = T.RepeatWrapping; const [w, h] = faceDims(p.Size, k.p.Face); t2.repeat.set(w / (k.p.StudsPerTileU || 2), h / (k.p.StudsPerTileV || 2)); mt.map = t2; }
          grp.add(facePlane(p.Size, k.p.Face || 'Front', mt));
        }
        if (k.isA('Light') && k.p.Enabled) {
          const l = k.cls === 'SpotLight' ? new T.SpotLight(k.p.Color, k.p.Brightness * 3, k.p.Range * 1.5, (k.p.Angle || 90) * D2R / 2, 0.4) : new T.PointLight(k.p.Color, k.p.Brightness * 3, k.p.Range * 1.5, 1.4);
          if (k.cls !== 'PointLight') { const n = FACES[k.p.Face] || FACES.Front; l.target.position.set(n[0] * 10, n[1] * 10, n[2] * 10); grp.add(l.target); }
          grp.add(l);
        }
        if (k.cls === 'Fire' || k.cls === 'Sparkles' || k.cls === 'ParticleEmitter' || k.cls === 'Smoke') { if (k.p.Enabled) grp.add(particles(k, p.Size)); }
      });
      i.mesh = grp; this.scene.add(grp); this.parts.add(i);
      if (p.CanCollide) this.solids.add(i); else this.solids.delete(i);
      this.retransform(i, true);
    }
    rebuild(i) { if (i.mesh) this.buildMesh(i); }
    restyle(i) {
      if (!i.body) return;
      if (i.cls === 'TrussPart') { this.buildMesh(i); return; }
      i.body.material = partMaterial(i.p); i.body.visible = i.p.Transparency < 1; i.body.castShadow = i.p.CastShadow !== false && i.p.Transparency < 0.9;
    }
    retransform(i, noKids) {
      if (i.mesh) {
        const p = i.p; i.mesh.position.set(p.Position[0], p.Position[1], p.Position[2]);
        i.mesh.rotation.set(p.Orientation[0] * D2R, p.Orientation[1] * D2R, p.Orientation[2] * D2R, 'YXZ'); i.mesh.updateMatrixWorld(true);
        i.obb = null;
      }
      if (!noKids && !i.isA('BasePart')) i.kids.forEach(k => this.retransform(k));
    }

    /* ---------- collision shapes ---------- */
    obb(i) {
      if (i.obb) return i.obb;
      const p = i.p, m = rotMatrix(p.Orientation), e = m.elements;
      const h = [Math.max(0.025, p.Size[0] / 2), Math.max(0.025, p.Size[1] / 2), Math.max(0.025, p.Size[2] / 2)];
      // world AABB half extents
      const ax = Math.abs(e[0]) * h[0] + Math.abs(e[4]) * h[1] + Math.abs(e[8]) * h[2];
      const ay = Math.abs(e[1]) * h[0] + Math.abs(e[5]) * h[1] + Math.abs(e[9]) * h[2];
      const az = Math.abs(e[2]) * h[0] + Math.abs(e[6]) * h[1] + Math.abs(e[10]) * h[2];
      const c = p.Position;
      return (i.obb = { c, e, h, shape: shapeOf(i), min: [c[0] - ax, c[1] - ay, c[2] - az], max: [c[0] + ax, c[1] + ay, c[2] + az] });
    }
    // world -> local (rotation inverse = transpose)
    toLocal(o, x, y, z) { const e = o.e, dx = x - o.c[0], dy = y - o.c[1], dz = z - o.c[2]; return [e[0] * dx + e[1] * dy + e[2] * dz, e[4] * dx + e[5] * dy + e[6] * dz, e[8] * dx + e[9] * dy + e[10] * dz]; }
    toWorldDir(o, x, y, z) { const e = o.e; return [e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z]; }
    toWorld(o, x, y, z) { const d = this.toWorldDir(o, x, y, z); return [d[0] + o.c[0], d[1] + o.c[1], d[2] + o.c[2]]; }
    // closest point on the solid (local space)
    closest(o, p) {
      const h = o.h, cl = (v, a) => Math.max(-a, Math.min(a, v));
      if (o.shape === 'ball') { const r = Math.min(h[0], h[1], h[2]), l = Math.hypot(p[0], p[1], p[2]); return l <= r ? p.slice() : [p[0] * r / l, p[1] * r / l, p[2] * r / l]; }
      if (o.shape === 'cyl') { const r = Math.min(h[1], h[2]), x = cl(p[0], h[0]), l = Math.hypot(p[1], p[2]); return l <= r ? [x, p[1], p[2]] : [x, p[1] * r / l, p[2] * r / l]; }
      let c = [cl(p[0], h[0]), cl(p[1], h[1]), cl(p[2], h[2])];
      if (o.shape === 'wedge') {
        // solid: y*hz - z*hy <= 0 (slope rises toward +z)
        const s = c[1] * h[2] - c[2] * h[1];
        if (s > 0) { const n = [0, h[2], -h[1]], nl = Math.hypot(n[1], n[2]); const d = s / nl; c = [c[0], c[1] - n[1] / nl * d, c[2] - n[2] / nl * d]; c = [cl(c[0], h[0]), cl(c[1], h[1]), cl(c[2], h[2])]; }
      }
      return c;
    }
    inside(o, p) {
      const h = o.h;
      if (o.shape === 'ball') return Math.hypot(p[0], p[1], p[2]) < Math.min(h[0], h[1], h[2]);
      if (o.shape === 'cyl') return Math.abs(p[0]) < h[0] && Math.hypot(p[1], p[2]) < Math.min(h[1], h[2]);
      if (Math.abs(p[0]) >= h[0] || Math.abs(p[1]) >= h[1] || Math.abs(p[2]) >= h[2]) return false;
      return o.shape !== 'wedge' || p[1] * h[2] - p[2] * h[1] <= 0;
    }
    /* ---------- raycast: returns { inst, t, point, normal } ---------- */
    raycast(o, d, max, filter, set) {
      let best = null;
      const dl = Math.hypot(d[0], d[1], d[2]) || 1, dn = [d[0] / dl, d[1] / dl, d[2] / dl];
      (set || this.parts).forEach(i => {
        if (filter && !filter(i)) return;
        const b = this.obb(i);
        // quick AABB slab test
        let t0 = 0, t1 = max;
        for (let a = 0; a < 3; a++) {
          if (Math.abs(dn[a]) < 1e-9) { if (o[a] < b.min[a] || o[a] > b.max[a]) return; continue; }
          let ta = (b.min[a] - o[a]) / dn[a], tb = (b.max[a] - o[a]) / dn[a]; if (ta > tb) [ta, tb] = [tb, ta];
          t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) return;
        }
        const h = this.rayLocal(b, this.toLocal(b, o[0], o[1], o[2]), this.toLocalDir(b, dn), max);
        if (h && (!best || h.t < best.t)) { best = { inst: i, t: h.t, normal: this.toWorldDir(b, ...h.n) }; }
      });
      if (best) best.point = [o[0] + dn[0] * best.t, o[1] + dn[1] * best.t, o[2] + dn[2] * best.t];
      return best;
    }
    toLocalDir(o, d) { const e = o.e; return [e[0] * d[0] + e[1] * d[1] + e[2] * d[2], e[4] * d[0] + e[5] * d[1] + e[6] * d[2], e[8] * d[0] + e[9] * d[1] + e[10] * d[2]]; }
    rayLocal(b, o, d, max) {
      const h = b.h;
      if (b.shape === 'ball') {
        const r = Math.min(h[0], h[1], h[2]), B = o[0] * d[0] + o[1] * d[1] + o[2] * d[2], C = o[0] * o[0] + o[1] * o[1] + o[2] * o[2] - r * r, disc = B * B - C;
        if (disc < 0) return null; const t = -B - Math.sqrt(disc); if (t < 0 || t > max) return null;
        return { t, n: [(o[0] + d[0] * t) / r, (o[1] + d[1] * t) / r, (o[2] + d[2] * t) / r] };
      }
      if (b.shape === 'cyl') {
        const r = Math.min(h[1], h[2]); let best = null;
        const a = d[1] * d[1] + d[2] * d[2];
        if (a > 1e-9) { const B = o[1] * d[1] + o[2] * d[2], C = o[1] * o[1] + o[2] * o[2] - r * r, disc = B * B - a * C; if (disc >= 0) { const t = (-B - Math.sqrt(disc)) / a; const x = o[0] + d[0] * t; if (t >= 0 && t <= max && Math.abs(x) <= h[0]) best = { t, n: [0, (o[1] + d[1] * t) / r, (o[2] + d[2] * t) / r] }; } }
        if (Math.abs(d[0]) > 1e-9) [-1, 1].forEach(s => { const t = (s * h[0] - o[0]) / d[0]; if (t < 0 || t > max) return; const y = o[1] + d[1] * t, z = o[2] + d[2] * t; if (y * y + z * z <= r * r && (!best || t < best.t)) best = { t, n: [s, 0, 0] }; });
        return best;
      }
      // convex planes: box faces (+ slope for wedges)
      const planes = [[1, 0, 0, h[0]], [-1, 0, 0, h[0]], [0, 1, 0, h[1]], [0, -1, 0, h[1]], [0, 0, 1, h[2]], [0, 0, -1, h[2]]];
      if (b.shape === 'wedge') { const l = Math.hypot(h[2], h[1]); planes[2] = [0, h[2] / l, -h[1] / l, 0]; }
      let tin = -Infinity, tout = Infinity, nin = null;
      for (const [nx, ny, nz, dd] of planes) {
        const den = nx * d[0] + ny * d[1] + nz * d[2], dist = dd - (nx * o[0] + ny * o[1] + nz * o[2]);
        if (Math.abs(den) < 1e-9) { if (dist < 0) return null; continue; }
        const t = dist / den;
        if (den < 0) { if (t > tin) { tin = t; nin = [nx, ny, nz]; } } else if (t < tout) tout = t;
        if (tin > tout) return null;
      }
      if (tin < 0 || tin > max || !nin) return null;
      return { t: tin, n: nin };
    }

    /* ---------- place files ---------- */
    serialize(i = this.root) {
      const node = { c: i.cls, n: i.name };
      const def = defaults(i.cls), p = {};
      for (const k in i.p) { const v = i.p[k]; if (v === null || v === undefined) continue; if (JSON.stringify(v) !== JSON.stringify(def[k])) p[k] = (v && v.id) ? '@' + v.id : v; }
      // object references become ids
      const types = propsOf(i.cls);
      for (const k in types) if (types[k] === 'inst' && i.p[k]) p[k] = '@' + i.p[k].id;
      if (Object.keys(p).length) node.p = p;
      if (Object.keys(i.attrs).length) node.a = i.attrs;
      node.id = i.id;
      const kids = i.kids.filter(k => !k.runtime && k.cls !== 'Player' && k.p.Archivable !== false).map(k => this.serialize(k));
      if (kids.length) node.k = kids;
      return node;
    }
    toPlace(meta = {}) { return Object.assign({ format: 'gdplace', v: 1 }, meta, { tree: this.serialize() }); }
    load(place) {
      const tree = place && place.tree; if (!tree) return;
      const refs = [], byOld = new Map();
      const build = (node, parent) => {
        let i;
        if (node.c === 'DataModel') i = this.root;
        else if (CLS[node.c] && CLS[node.c].service) i = this.svc[node.c];
        else if ((node.c === 'StarterPlayerScripts' || node.c === 'StarterCharacterScripts') && parent === this.svc.StarterPlayer) i = parent.find(node.c);
        if (!i) { if (!CLS[node.c]) return; i = new Inst(this, node.c); i.name = node.n; i.parent = parent; parent.kids.push(i); }
        if (node.id) {
          byOld.set(node.id, i);
          // keep saved ids when they're free, so the editor's undo keeps the selection and open scripts
          if (i.id !== node.id && !this.ids.has(node.id) && node.id > 0 && i !== this.root && !(CLS[i.cls] && CLS[i.cls].service)) { this.ids.delete(i.id); i.id = node.id; this.ids.set(i.id, i); this.nextId = Math.max(this.nextId, i.id + 1); }
        }
        if (node.p) for (const k in node.p) { const v = node.p[k]; if (typeof v === 'string' && v[0] === '@' && propsOf(i.cls)[k] === 'inst') refs.push([i, k, +v.slice(1)]); else i.p[k] = v; }
        if (node.a) i.attrs = node.a;
        (node.k || []).forEach(k => build(k, i));
      };
      build(tree, null);
      refs.forEach(([i, k, old]) => { i.p[k] = byOld.get(old) || null; });
      this.applyLighting();
      this.render(this.svc.Workspace);
    }
    dispose() { this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  }

  /* ================================================================ tiny particles (Fire / Sparkles / ParticleEmitter) ================================================================ */
  let dotTex;
  function particles(k, size) {
    if (!dotTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); dotTex = new T.CanvasTexture(c); }
    const n = k.cls === 'Sparkles' ? 30 : k.cls === 'Fire' ? 60 : Math.min(200, Math.max(5, Math.round((k.p.Rate || 20) * (k.p.Lifetime || 1.5))));
    const pos = new Float32Array(n * 3), seed = Array.from({ length: n }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const color = k.cls === 'Sparkles' ? k.p.SparkleColor : k.p.Color;
    const m = new T.PointsMaterial({ map: dotTex, color, size: k.cls === 'Fire' ? Math.max(1, k.p.Size * 0.5) : k.cls === 'Sparkles' ? 0.9 : Math.max(0.2, k.p.Size || 1), transparent: true, depthWrite: false, blending: k.cls === 'Smoke' ? T.NormalBlending : T.AdditiveBlending, opacity: k.cls === 'Smoke' ? 0.35 : 0.9 });
    const pts = new T.Points(g, m); pts.frustumCulled = false;
    const t0 = performance.now() / 1000, life = k.cls === 'Fire' ? 0.9 : k.cls === 'Sparkles' ? 1.2 : k.cls === 'Smoke' ? 3 : (k.p.Lifetime || 1.5), sp = k.cls === 'Fire' ? (k.p.Heat || 9) * 0.6 : k.cls === 'Smoke' ? 2 : k.cls === 'Sparkles' ? 2 : (k.p.Speed || 5);
    pts.onBeforeRender = () => {
      const t = performance.now() / 1000 - t0;
      for (let j = 0; j < n; j++) {
        const s = seed[j], a = ((t / life + s[0]) % 1), ang = s[1] * Math.PI * 2, r = (k.cls === 'Fire' ? (1 - a) * 0.4 : a * 0.6) * Math.max(1, size[0] / 2) * (0.3 + s[2]);
        pos[j * 3] = Math.cos(ang) * r; pos[j * 3 + 1] = size[1] / 2 + a * sp * life * (k.cls === 'Sparkles' ? 0.5 : 1); pos[j * 3 + 2] = Math.sin(ang) * r;
      }
      g.attributes.position.needsUpdate = true;
    };
    return pts;
  }

  /* ================================================================ Luau -> Lua 5.3 ================================================================ */
  function luau(src) {
    const toks = [], s = String(src || '');
    let i = 0;
    while (i < s.length) {
      const c = s[i], rest = s.slice(i);
      let m;
      if (c === '-' && s[i + 1] === '-') {
        const lb = /^--\[(=*)\[/.exec(rest);
        if (lb) { const end = s.indexOf(']' + lb[1] + ']', i + lb[0].length); const j = end < 0 ? s.length : end + lb[1].length + 2; toks.push({ t: 'com', v: s.slice(i, j) }); i = j; continue; }
        const j = s.indexOf('\n', i); const e = j < 0 ? s.length : j; toks.push({ t: 'com', v: s.slice(i, e) }); i = e; continue;
      }
      if ((m = /^\[(=*)\[/.exec(rest))) { const end = s.indexOf(']' + m[1] + ']', i + m[0].length); const j = end < 0 ? s.length : end + m[1].length + 2; toks.push({ t: 'str', v: s.slice(i, j) }); i = j; continue; }
      if (c === '"' || c === "'") { let j = i + 1; while (j < s.length && s[j] !== c && s[j] !== '\n') { if (s[j] === '\\') j++; j++; } toks.push({ t: 'str', v: s.slice(i, j + 1) }); i = j + 1; continue; }
      if (c === '`') { let j = i + 1, depth = 0; while (j < s.length && !(s[j] === '`' && depth === 0)) { if (s[j] === '\\') j++; else if (s[j] === '{') depth++; else if (s[j] === '}') depth--; j++; } toks.push({ t: 'bt', v: s.slice(i + 1, j) }); i = j + 1; continue; }
      if ((m = /^\s+/.exec(rest))) { toks.push({ t: 'ws', v: m[0] }); i += m[0].length; continue; }
      if ((m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest))) { toks.push({ t: 'id', v: m[0] }); i += m[0].length; continue; }
      if ((m = /^(0x[0-9a-fA-F_]+|0b[01_]+|\d[\d_]*\.?\d*(e[+-]?\d+)?|\.\d+(e[+-]?\d+)?)/.exec(rest))) {
        let v = m[0].replace(/_/g, ''); if (/^0b/.test(v)) v = String(parseInt(v.slice(2), 2));
        toks.push({ t: 'num', v }); i += m[0].length; continue;
      }
      if ((m = /^(\.\.\.|\.\.=|\/\/=|\+=|-=|\*=|\/=|%=|\^=|==|~=|!=|<=|>=|::|\.\.|\/\/|->|[-+*/%^#<>=(){}\[\];:,.~&|!?])/.exec(rest))) { toks.push({ t: 'op', v: m[0] }); i += m[0].length; continue; }
      toks.push({ t: 'op', v: c }); i++;
    }
    const sig = (k, dir) => { let j = k + dir; while (j >= 0 && j < toks.length && (toks[j].t === 'ws' || toks[j].t === 'com')) j += dir; return j; };
    // 1) type annotations and type declarations
    for (let k = 0; k < toks.length; k++) {
      const t = toks[k];
      if (t.t === 'id' && (t.v === 'type' || (t.v === 'export' && toks[sig(k, 1)] && toks[sig(k, 1)].v === 'type'))) {
        const n = sig(k, 1), prev = toks[sig(k, -1)];
        const atStart = !prev || prev.t === 'ws' || /^(end|then|do|else|;)$/.test(prev.v) || sig(k, -1) < 0;
        if (toks[n] && toks[n].t === 'id' && atStart && (t.v === 'export' || toks[sig(n, 1)] && (toks[sig(n, 1)].v === '=' || toks[sig(n, 1)].v === '<'))) {
          // comment out to end of the declaration (balanced braces)
          let j = k, depth = 0; for (; j < toks.length; j++) { const v = toks[j].v; if (v === '{' || v === '(') depth++; if (v === '}' || v === ')') depth--; if (toks[j].t === 'ws' && toks[j].v.includes('\n') && depth <= 0 && j > n + 1) break; toks[j] = { t: 'skip', v: '' }; }
          continue;
        }
      }
      if (t.v === ':' && t.t === 'op') {
        const p = toks[sig(k, -1)], pp = toks[sig(sig(k, -1), -1)];
        const n = toks[sig(k, 1)];
        // a:b(...) method calls stay
        if (n && n.t === 'id' && toks[sig(sig(k, 1), 1)] && (toks[sig(sig(k, 1), 1)].v === '(' || toks[sig(sig(k, 1), 1)].t === 'str' || toks[sig(sig(k, 1), 1)].v === '{')) {
          // could still be "local x: Foo(" which is invalid anyway
          if (!(pp && pp.v === 'local')) continue;
        }
        let annot = false;
        if (p && p.t === 'id' && pp && (pp.v === 'local' || pp.v === ',' || pp.v === '(' || pp.v === 'for')) annot = true;
        if (p && p.v === ')') {
          // return type after a function's parameter list: find the matching '(' and check it follows "function" or "function name"
          let depth = 0, j = sig(k, -1); for (; j >= 0; j--) { if (toks[j].v === ')') depth++; if (toks[j].v === '(') { depth--; if (depth === 0) break; } }
          const b = toks[sig(j, -1)], bb = toks[sig(sig(j, -1), -1)];
          if (b && (b.v === 'function' || (bb && bb.v === 'function') || (b.t === 'id' && toks[sig(sig(j, -1), -1)] && /^[.:]$/.test(toks[sig(sig(j, -1), -1)].v)))) annot = true;
        }
        if (!annot) continue;
        // remove ": Type" up to , ) = newline or 'in' at depth 0
        let j = k, depth = 0;
        for (; j < toks.length; j++) {
          const v = toks[j].v;
          if (j > k && depth === 0 && (v === ',' || v === ')' || v === '=' || (toks[j].t === 'id' && (v === 'in' || v === 'do')) || (toks[j].t === 'ws' && v.includes('\n')))) break;
          if (v === '(' || v === '{' || v === '<' || v === '[') depth++;
          if (v === ')' || v === '}' || v === '>' || v === ']') { if (depth === 0) break; depth--; }
          toks[j] = { t: 'skip', v: '' };
        }
        k = j - 1;
      }
      // casts:  expr :: Type
      if (t.v === '::' && t.t === 'op') {
        const n = toks[sig(k, 1)], after = toks[sig(sig(k, 1), 1)];
        if (n && n.t === 'id' && !(after && after.v === '::')) { let j = k; for (; j < toks.length; j++) { if (j > k + 1 && (toks[j].t === 'ws' || /^[,)\]}=]$/.test(toks[j].v))) break; toks[j] = { t: 'skip', v: '' }; } }
      }
      // generic function params  function foo<T>(
      if (t.v === '<' && toks[sig(k, -1)] && toks[sig(k, -1)].t === 'id' && toks[sig(sig(k, -1), -1)] && toks[sig(sig(k, -1), -1)].v === 'function') {
        let j = k; for (; j < toks.length && toks[j].v !== '>'; j++) toks[j] = { t: 'skip', v: '' }; if (j < toks.length) toks[j] = { t: 'skip', v: '' };
      }
    }
    // 2) compound assignments, continue, string interpolation, != (not Luau, but common)
    const stack = []; let label = 0, skipDo = 0;
    const out = [];
    for (let k = 0; k < toks.length; k++) {
      const t = toks[k];
      if (t.t === 'skip') continue;
      if (t.t === 'bt') {
        const parts = []; let last = 0, body = t.v, depth = 0, start = -1;
        for (let j = 0; j < body.length; j++) {
          if (body[j] === '\\') { j++; continue; }
          if (body[j] === '{') { if (depth === 0) { if (j > last) parts.push(JSON.stringify(body.slice(last, j).replace(/\\`/g, '`'))); start = j + 1; } depth++; }
          else if (body[j] === '}') { depth--; if (depth === 0) { parts.push('tostring(' + luau(body.slice(start, j)) + ')'); last = j + 1; } }
        }
        if (last < body.length) parts.push(JSON.stringify(body.slice(last).replace(/\\`/g, '`')));
        out.push({ t: 'str', v: parts.length ? '(' + parts.join(' .. ') + ')' : '""' }); continue;
      }
      if (t.t === 'op' && t.v === '!=' ) { out.push({ t: 'op', v: '~=' }); continue; }
      if (t.t === 'op' && /^(\+|-|\*|\/|%|\^|\.\.|\/\/)=$/.test(t.v)) {
        const op = t.v.slice(0, -1);
        // lvalue = tokens back to the statement start
        let j = out.length - 1; while (j >= 0 && out[j].t === 'ws' && !out[j].v.includes('\n')) j--;
        let depth = 0, st = j;
        for (; st >= 0; st--) {
          const v = out[st].v;
          if (v === ']' || v === ')') depth++;
          else if (v === '[' || v === '(') { if (depth === 0) break; depth--; }
          else if (depth === 0 && !(out[st].t === 'id' || v === '.' || v === ':' || out[st].t === 'str' || out[st].t === 'num')) break;
          if (depth === 0 && out[st].t === 'id' && /^(local|then|do|else|end|return|in|and|or|not|if|while|for|repeat|until|elseif|function)$/.test(v)) break;
        }
        const lv = out.slice(st + 1, j + 1).map(x => x.v).join('');
        out.push({ t: 'op', v: '= ' + lv + ' ' + op + ' (' });
        // rhs to end of line / ; / keyword end
        let e = k + 1, d2 = 0;
        for (; e < toks.length; e++) {
          const x = toks[e];
          if (x.t === 'skip') continue;
          if (x.v === '(' || x.v === '{' || x.v === '[') d2++;
          if (x.v === ')' || x.v === '}' || x.v === ']') { if (d2 === 0) break; d2--; }
          if (d2 === 0 && ((x.t === 'ws' && x.v.includes('\n')) || x.v === ';' || (x.t === 'id' && /^(end|else|elseif|until)$/.test(x.v)) || x.t === 'com')) break;
        }
        const rhs = toks.slice(k + 1, e); let trail = [];
        while (rhs.length && rhs[rhs.length - 1].t === 'ws') trail.unshift(rhs.pop());
        out.push({ t: 'raw', v: luau(rhs.map(x => x.t === 'bt' ? '`' + x.v + '`' : x.v).join('')) + ')' });
        trail.forEach(x => out.push(x));
        k = e - 1; continue;
      }
      if (t.t === 'id') {
        const v = t.v;
        if (v === 'function' || v === 'if') stack.push({ k: v });
        else if (v === 'for' || v === 'while') { stack.push({ k: 'loop' }); skipDo++; }
        else if (v === 'do') { if (skipDo) skipDo--; else stack.push({ k: 'do' }); }
        else if (v === 'repeat') stack.push({ k: 'repeat' });
        else if (v === 'end' || v === 'until') {
          const b = stack.pop();
          if (b && b.label) out.push({ t: 'raw', v: '::' + b.label + ':: ' });
        } else if (v === 'continue') {
          const n = toks[sig(k, 1)];
          if (!n || n.t === 'ws' || /^(end|else|elseif|until|;)$/.test(n.v) || n.t === 'com' || (n.t === 'id' && !/^[=.(:\[]/.test(n.v))) {
            for (let j = stack.length - 1; j >= 0; j--) if (stack[j].k === 'loop' || stack[j].k === 'repeat') { if (!stack[j].label) stack[j].label = '__continue' + (++label); out.push({ t: 'id', v: 'goto ' + stack[j].label }); break; }
            continue;
          }
        }
      }
      out.push(t);
    }
    return out.map(x => x.v).join('');
  }

  function setAssetBase(b) { ASSET_BASE = b || ''; }
  return { CLS, CREATABLE, SERVICES, MATS, FACES, isa, propsOf, eventsOf, defaults, World, Inst, luau, hex2rgb, rgb2hex, rotMatrix, setAssetBase, partMaterial, D2R };
})();

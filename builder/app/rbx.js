'use strict';
// Roblox Studio XML files (.rbxmx models, .rbxlx places) -> Game District place trees.
// Parts, positions/rotations, sizes, colours, materials, shapes, scripts (Source), values, models and folders come across.
// Binary .rbxm/.rbxl files can't be read: in Studio use "Save to File As" and pick the XML type.
const RBX = (() => {
  const MAT = { 256: 'Plastic', 272: 'SmoothPlastic', 288: 'Neon', 512: 'Wood', 528: 'WoodPlanks', 784: 'Marble', 788: 'Marble', 800: 'Slate', 804: 'Slate', 816: 'Concrete', 820: 'Concrete', 832: 'Granite', 836: 'Granite', 848: 'Brick', 852: 'Brick', 864: 'Pebble', 868: 'Pebble', 880: 'Cobblestone', 896: 'Cobblestone',
    1040: 'CorrodedMetal', 1056: 'DiamondPlate', 1072: 'Foil', 1088: 'Metal', 1280: 'Grass', 1284: 'Grass', 1296: 'Sand', 1312: 'Fabric', 1328: 'Grass', 1536: 'Ice', 1552: 'Ice', 1568: 'Glass', 1584: 'ForceField', 2048: 'Sand', 2064: 'Slate', 2080: 'Plastic' };
  const BRICK = { 1: '#f2f3f3', 5: '#d7c59a', 18: '#cc8e69', 21: '#c4281c', 23: '#0d69ac', 24: '#f5cd30', 26: '#1b2a35', 28: '#287f47', 37: '#4b974b', 38: '#a05f35', 45: '#b4d2e4', 102: '#6e99ca', 106: '#da8541', 119: '#a4bd47', 125: '#eac4a0',
    141: '#27462d', 151: '#789082', 153: '#957977', 192: '#694028', 194: '#a3a2a5', 199: '#635f62', 208: '#e5e4df', 217: '#7c5c46', 226: '#fdea8d', 1001: '#f8f8f8', 1002: '#cdcdcd', 1003: '#111111', 1004: '#ff0000', 1005: '#ffaf00', 1009: '#ffff00',
    1010: '#0000ff', 1011: '#002060', 1012: '#2154b9', 1013: '#04afec', 1015: '#aa00aa', 1016: '#ff66cc', 1019: '#00ffff', 1020: '#00ff00', 1021: '#3a7d15', 1022: '#7f8e64', 1023: '#8c5b9f', 1024: '#afddff', 1025: '#ffc9c9', 1026: '#b1a7ff', 1027: '#9fffc1', 1028: '#ccffcc', 1029: '#ffffcc', 1030: '#ffcc99', 1031: '#6225d1', 1032: '#ff00bf' };
  const TOK = {
    Shape: ['Ball', 'Block', 'Cylinder', 'Wedge', 'Block'], Face: ['Right', 'Top', 'Back', 'Left', 'Bottom', 'Front'], SignFace: ['Right', 'Top', 'Back', 'Left', 'Bottom', 'Front'],
    TextXAlignment: ['Left', 'Right', 'Center'], TextYAlignment: ['Top', 'Center', 'Bottom'], FillDirection: ['Horizontal', 'Vertical'], SortOrder: ['Name', 'Custom', 'LayoutOrder'], CameraType: ['Fixed', 'Attach', 'Watch', 'Track', 'Follow', 'Custom', 'Scriptable', 'Orbital']
  };
  // Roblox classes we don't have but can stand in for
  const AS = { UnionOperation: 'Part', NegateOperation: null, IntersectOperation: 'Part', Seat: 'Part', VehicleSeat: 'Part', SkateboardPlatform: 'Part', FlagStand: 'Part', CornerWedgePart: 'WedgePart', PartOperation: 'Part', Platform: 'Part',
    MeshPart: 'MeshPart', Message: null, Hint: null, Terrain: null, Camera: null, SpecialMesh: null, BlockMesh: null, CylinderMesh: null, ClickDetector: null, ProximityPrompt: null, Script: 'Script', LocalScript: 'LocalScript', ModuleScript: 'ModuleScript',
    StarterGear: 'Folder', Accessory: 'Model', Hat: 'Model', Shirt: null, Pants: null, ShirtGraphic: null, BodyColors: null, Animator: null, AnimationController: null, Beam: null, Trail: null, Highlight: null, SelectionBox: null, Motor6D: null, HingeConstraint: null, RopeConstraint: null, SpringConstraint: null, AlignPosition: null, AlignOrientation: null, LinearVelocity: null, BodyVelocity: null, BodyPosition: null, BodyGyro: null, BodyForce: null };
  const NAME = { size: 'Size', shape: 'Shape', formFactorRaw: null, Color3uint8: 'Color', BrickColor: 'BrickColor', MaterialVariantSerialized: null, Velocity: 'Velocity', Disabled: 'Disabled', Enabled: 'Enabled', LinkedSource: null, ScriptGuid: null, SourceAssetId: null, Tags: null, AttributesSerialize: null, UniqueId: null, HistoryId: null, Capabilities: null, DefinesCapabilities: null };
  const txt = (el, tag) => { const c = el.getElementsByTagName(tag)[0]; return c ? c.textContent : ''; };
  const num = (el, tag) => +txt(el, tag) || 0;
  const hex = n => '#' + (n & 0xffffff).toString(16).padStart(6, '0');
  const D = 180 / Math.PI;

  function convert(text) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length || !doc.documentElement || doc.documentElement.nodeName !== 'roblox') {
      if (/^<roblox!/.test(text)) throw new Error('This is a binary Roblox file. In Roblox Studio use File > Save to File As and pick the XML type (.rbxlx or .rbxmx).');
      throw new Error("This doesn't look like a Roblox XML file.");
    }
    const stats = { parts: 0, scripts: 0, skipped: 0, other: 0 };
    const refs = new Map(); let nextId = 1;
    const items = [...doc.documentElement.children].filter(e => e.nodeName === 'Item');
    const nodes = items.map(e => item(e, stats, refs, () => nextId++)).filter(Boolean);
    // object references
    const fix = n => { if (n.p) for (const k in n.p) if (typeof n.p[k] === 'string' && n.p[k].startsWith('@ref:')) { const id = refs.get(n.p[k].slice(5)); if (id) n.p[k] = '@' + id; else delete n.p[k]; } (n.k || []).forEach(fix); };
    nodes.forEach(fix);
    return { nodes, stats };
  }

  function item(el, stats, refs, newId, parentCls) {
    let rc = el.getAttribute('class'), cls = rc;
    if (rc in AS) cls = AS[rc];
    if (cls && !GDE.CLS[cls]) cls = null;
    const propsEl = [...el.children].find(c => c.nodeName === 'Properties');
    const kidsEl = [...el.children].filter(c => c.nodeName === 'Item');
    if (!cls) {
      // unknown container with children -> Model / Folder, otherwise skip
      if (kidsEl.length && rc !== 'Terrain' && rc !== 'Camera') cls = (parentCls === 'Workspace' || parentCls === 'Model') ? 'Model' : 'Folder';
      else { stats.skipped++; return null; }
    }
    const node = { c: cls, n: rc, p: {}, id: newId() };
    const ref = el.getAttribute('referent'); if (ref) refs.set(ref, node.id);
    const types = GDE.propsOf(cls);
    let brick = null, hasColor = false, cf = null;
    if (propsEl) for (const pe of propsEl.children) {
      let name = pe.getAttribute('name'); if (!name) continue;
      if (name in NAME) { name = NAME[name]; if (!name) continue; }
      const tag = pe.nodeName;
      if (name === 'Name') { node.n = pe.textContent; continue; }
      if (tag === 'CoordinateFrame' && name === 'CFrame') { cf = pe; continue; }
      if (name === 'BrickColor' && tag === 'int') { brick = +pe.textContent; continue; }
      if (name === 'Color' && tag === 'Color3uint8') { node.p.Color = hex(+pe.textContent); hasColor = true; continue; }
      if (name === 'Material' && tag === 'token') { node.p.Material = MAT[+pe.textContent] || 'Plastic'; continue; }
      if (name === 'Source' && (tag === 'ProtectedString' || tag === 'string')) { node.p.Source = pe.textContent; continue; }
      const t = types[name]; if (!t) continue;
      let v;
      switch (tag) {
        case 'bool': v = pe.textContent.trim() === 'true'; break;
        case 'float': case 'double': case 'int': case 'int64': v = +pe.textContent || 0; break;
        case 'string': v = pe.textContent; break;
        case 'token': { const list = TOK[name]; v = list ? list[+pe.textContent] : null; break; }
        case 'Vector3': v = [num(pe, 'X'), num(pe, 'Y'), num(pe, 'Z')]; break;
        case 'Vector2': v = [num(pe, 'X'), num(pe, 'Y')]; break;
        case 'Color3': v = GDE.rgb2hex(num(pe, 'R'), num(pe, 'G'), num(pe, 'B')); break;
        case 'Color3uint8': v = hex(+pe.textContent); break;
        case 'UDim2': v = [num(pe, 'XS'), num(pe, 'XO'), num(pe, 'YS'), num(pe, 'YO')]; break;
        case 'UDim': v = [num(pe, 'S'), num(pe, 'O')]; break;
        case 'Ref': v = pe.textContent && pe.textContent !== 'null' ? '@ref:' + pe.textContent : null; break;
        case 'Content': { const u = txt(pe, 'url'); v = /^(data:image|https:)/.test(u) ? u : ''; break; }
        default: v = null;
      }
      if (v === null || v === undefined) continue;
      if (t === 'int' && typeof v === 'number') v = Math.round(v);
      if (t === 'v3' && !Array.isArray(v)) continue;
      if (t === 'c3' && typeof v !== 'string') continue;
      node.p[name] = v;
    }
    if (GDE.isa(cls, 'BasePart')) {
      stats.parts++;
      if (!hasColor && brick != null) node.p.Color = BRICK[brick] || '#a3a2a5';
      if (cf) {
        node.p.Position = [num(cf, 'X'), num(cf, 'Y'), num(cf, 'Z')];
        const R = ['R00', 'R01', 'R02', 'R10', 'R11', 'R12', 'R20', 'R21', 'R22'].map(k => num(cf, k));
        const m = new THREE.Matrix4().set(R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, 0, 0, 0, 1);
        const e = new THREE.Euler().setFromRotationMatrix(m, 'YXZ');
        node.p.Orientation = [e.x * D, e.y * D, e.z * D].map(a => Math.round(a * 1000) / 1000);
      }
      // a SpecialMesh sphere/cylinder child changes the look of a block part
      const sm = kidsEl.find(k => k.getAttribute('class') === 'SpecialMesh');
      if (sm && cls === 'Part') { const mt = [...sm.getElementsByTagName('token')].find(t => t.getAttribute('name') === 'MeshType'); if (mt && +mt.textContent === 3) node.p.Shape = 'Ball'; if (mt && +mt.textContent === 4) node.p.Shape = 'Cylinder'; }
      if (cls === 'MeshPart' && !node.p.MeshData) node.c = 'Part';
      if (rc === 'UnionOperation' || rc === 'IntersectOperation' || rc === 'PartOperation') stats.other++;
    }
    if (cls === 'Script' || cls === 'LocalScript' || cls === 'ModuleScript') { stats.scripts++; if (node.p.Disabled) node.p.Enabled = false; }
    const kids = kidsEl.map(k => item(k, stats, refs, newId, cls)).filter(Boolean);
    if (kids.length) node.k = kids;
    if (!Object.keys(node.p).length) delete node.p;
    return node;
  }
  return { convert };
})();

'use strict';
// Game District avatar catalogue, part 2: 250 extra items (skins, bodies, leg shapes, faces, hair, shirts,
// pants and accessories). avatar3d.js reads GDA_ITEMS when it builds a character.

const GDA_ITEMS = (() => {
  // 30 more skin tones (real tones first, then a few fun ones)
  const SKINS = ['#fff1e6', '#fde7d6', '#f9d9c3', '#f5cdb0', '#efc3a0', '#e8b48c', '#dfa47a', '#d4956b', '#c9875f', '#b97a52',
    '#a86d48', '#985f3e', '#875436', '#77492f', '#663e28', '#573422', '#4a2c1d', '#3d2418', '#311c13', '#fcd5ce',
    '#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#93c5fd', '#c4b5fd', '#86efac', '#f9a8d4', '#d1d5db'];

  // 15 body types. arm/leg/torso = widths, lh = leg length, hs = head size
  const BODIES = [
    ['mini', 'Mini', 0.9, 0.9, 0.85, 0.7, 1.15], ['tall', 'Tall', 1, 1, 1, 1.3, 1], ['giant', 'Giant', 1.25, 1.15, 1.2, 1.15, 1],
    ['lanky', 'Lanky', 0.7, 0.75, 0.82, 1.35, 1], ['bulky', 'Bulky', 1.45, 1.25, 1.3, 1, 1], ['chibi', 'Chibi', 0.85, 0.9, 0.9, 0.6, 1.35],
    ['athletic', 'Athletic', 1.15, 1.05, 1.08, 1.05, 1], ['round', 'Round', 1, 1.05, 1.35, 0.85, 1], ['tiny', 'Tiny', 0.7, 0.75, 0.75, 0.65, 1],
    ['broad', 'Broad', 1.2, 1, 1.25, 1, 1], ['petite', 'Petite', 0.78, 0.85, 0.85, 0.95, 1], ['stocky', 'Stocky', 1.2, 1.2, 1.2, 0.8, 1],
    ['heroic', 'Heroic', 1.3, 1.12, 1.22, 1.1, 1], ['bighead', 'Big Head', 1, 1, 1, 1, 1.3], ['smallhead', 'Small Head', 1, 1, 1, 1.1, 0.85]
  ].map(([id, name, arm, leg, torso, lh, hs]) => ({ id, name, arm, leg, torso, lh, hs }));

  // 15 leg shapes (new "legs" slot). w/d = width/depth, lh = length, low = lower-leg width, foot = shoe size
  const LEGS = [
    ['standard', 'Standard', {}], ['slim', 'Slim Legs', { w: 0.78 }], ['thick', 'Thick Legs', { w: 1.2, d: 1.15 }], ['long', 'Long Legs', { lh: 1.25 }],
    ['short', 'Short Legs', { lh: 0.75 }], ['tapered', 'Tapered', { low: 0.72 }], ['flared', 'Flared', { low: 1.3, foot: 1.1 }], ['chunky', 'Chunky', { w: 1.25, lh: 0.9, foot: 1.2 }],
    ['robot', 'Robot Legs', { style: 'robot' }], ['stilts', 'Stilts', { w: 0.55, lh: 1.5, style: 'stilts' }], ['boots', 'Tall Boots', { style: 'boots' }],
    ['sneakers', 'Big Sneakers', { foot: 1.45, style: 'sneakers' }], ['peg', 'Pirate Peg', { style: 'peg' }], ['tail', 'Mermaid Tail', { style: 'tail' }], ['hover', 'Hover Jet', { style: 'hover' }]
  ].map(([id, name, o]) => Object.assign({ id, name, w: 1, d: 1, lh: 1, low: 1, foot: 1, style: '' }, o));

  // 35 faces: eyes (e), mouth (m) and extras (x)
  const FACES = [
    ['happy', 'Happy', 'arc', 'smile'], ['joy', 'Joy', 'arc', 'open'], ['surprised', 'Surprised', 'wide', 'o'], ['sleepy', 'Sleepy', 'line', 'flat', 'zzz'],
    ['sad', 'Sad', 'oval', 'frown', 'tear'], ['angry', 'Angry', 'oval', 'frown', 'brows'], ['tongue', 'Tongue Out', 'oval', 'tongue'], ['silly', 'Silly', 'wink', 'tongue'],
    ['smirk', 'Smirk', 'oval', 'smirk'], ['starry', 'Starstruck', 'star', 'open'], ['lovestruck', 'Lovestruck', 'heart', 'smile', 'blush'], ['dizzy', 'Dizzy', 'x', 'wave'],
    ['kitty', 'Kitty', 'oval', 'cat', 'whisk'], ['vampire', 'Fangs', 'oval', 'fang'], ['nerd', 'Nerd', 'glasses', 'teeth'], ['robotface', 'Robot', 'square', 'grill'],
    ['freckles', 'Freckles', 'oval', 'smile', 'freck'], ['blushing', 'Blushing', 'arc', 'small', 'blush'], ['determined', 'Determined', 'oval', 'flat', 'brows'], ['worried', 'Worried', 'oval', 'wave', 'sweat'],
    ['laughing', 'Laughing', 'arc', 'open', 'tear'], ['cheeky', 'Cheeky', 'oval', 'smirk', 'blush'], ['sparkle', 'Sparkle Eyes', 'big', 'smile'], ['cute', 'Cute', 'big', 'cat', 'blush'],
    ['zombie', 'Zombie', 'dot', 'wave', 'stitch'], ['pirateface', 'Pirate', 'patch', 'smirk'], ['mustache', 'Mustache', 'oval', 'smile', 'stache'], ['bearded', 'Beard', 'oval', 'smile', 'beard'],
    ['shocked', 'Shocked', 'dot', 'o'], ['bored', 'Bored', 'half', 'flat'], ['grumpy', 'Grumpy', 'half', 'frown', 'brows'], ['kiss', 'Kissy', 'arc', 'kiss', 'blush'],
    ['dotty', 'Dot Eyes', 'dot', 'small'], ['alien', 'Alien', 'alien', 'small'], ['cyber', 'Cyber Visor', 'visor', 'flat']
  ].map(([id, name, e, m, x]) => ({ id, name, e, m, x: x || '' }));

  // 45 hairstyles made from hair parts (see avatar3d.js hairPart)
  const HAIRS = [
    ['afro', 'Afro', ['cap', ['afro', 0.95]]], ['afrosm', 'Afro Puff', ['cap', ['afro', 0.78]]], ['afrobig', 'Big Afro', ['cap', ['afro', 1.15]]],
    ['mohawk', 'Mohawk', ['buzz', ['mohawk', 1]]], ['punkhawk', 'Punk Spikes', ['buzz', ['spikerow', 1]]],
    ['pigtails', 'Pigtails', ['cap', 'fringe', 'pigtails']], ['twinbuns', 'Twin Buns', ['cap', 'fringe', ['twinbuns', 0.5]]], ['spacebuns', 'Space Buns', ['cap', 'bangs', ['twinbuns', 0.72]]],
    ['bob', 'Bob', ['cap', 'bob']], ['bobbangs', 'Bob with Bangs', ['cap', 'bob', 'bangs']],
    ['curly', 'Curly', ['cap', 'curls']], ['curlylong', 'Long Curls', ['cap', 'curls', 'longback']],
    ['braids', 'Braids', ['cap', 'fringe', 'braids']], ['boxbraids', 'Box Braids', ['cap', ['locs', 1.6]]], ['singlebraid', 'Long Braid', ['buzz', 'backbraid']],
    ['mullet', 'Mullet', ['cap', 'fringe', 'mullet']], ['bangs', 'Bangs', ['cap', 'bangs']], ['longbangs', 'Long with Bangs', ['cap', 'longback', 'sides', 'bangs']],
    ['quiff', 'Quiff', ['cap', ['quiff', 1]]], ['pompadour', 'Pompadour', ['cap', ['quiff', 1.35]]], ['messy', 'Messy', ['cap', 'messy']], ['shaggy', 'Shaggy', ['cap', 'bangs', 'messy', 'sides']],
    ['locs', 'Locs', ['cap', ['locs', 1.15]]], ['shortlocs', 'Short Locs', ['cap', ['locs', 0.7]]],
    ['hightail', 'High Ponytail', ['cap', 'fringe', ['tail', 'high']]], ['sidetail', 'Side Ponytail', ['cap', 'fringe', ['tail', 'side']]], ['longtail', 'Long Ponytail', ['cap', 'bangs', ['tail', 'long']]],
    ['topknot', 'Top Knot', ['cap', 'topknot']], ['samurai', 'Warrior Knot', ['buzz', 'topknot', 'sides']],
    ['undercut', 'Undercut', ['buzz', 'undertop']], ['flattop', 'Flat Top', ['cap', 'flattop']], ['sidepart', 'Side Part', ['cap', 'sidesweep']], ['slick', 'Slicked Back', ['slick']],
    ['wavy', 'Wavy', ['cap', 'longback', 'sides', 'waves']], ['beach', 'Beach Waves', ['cap', 'fringe', 'longback', 'waves']],
    ['fauxhawk', 'Faux Hawk', ['cap', ['spikerow', 0.6]]], ['spikylong', 'Wild Spikes', ['cap', ['spikes', 1.4]]],
    ['emo', 'Side Fringe', ['cap', 'emo']], ['scene', 'Long Side Fringe', ['cap', 'emo', 'longback']],
    ['princess', 'Princess', ['cap', 'fringe', 'longback', 'sides', 'bun']], ['halfup', 'Half Up', ['cap', 'bangs', 'longback', ['tail', 'small']]],
    ['odango', 'Buns & Tails', ['cap', 'bangs', ['twinbuns', 0.6], 'pigtails']], ['crew', 'Crew Cut', [['cap', 0.08], 'bangs']], ['fade', 'Fade', ['buzz', 'undertop', 'sidesweep']],
    ['fluffy', 'Fluffy', ['cap', 'messy', 'curls']]
  ].map(([id, name, parts]) => ({ id, name, parts }));

  // 45 shirts: a printed pattern on the front and a sleeve length
  const SHIRTS = [
    ['plaintee', 'Plain Tee', 'plain', 'short'], ['vneck', 'V-Neck', 'vneck', 'short'], ['polkatee', 'Polka Dots', 'polka', 'short'], ['gingham', 'Gingham', 'check', 'short'],
    ['flannel', 'Flannel', 'plaid', 'long'], ['camo', 'Camo', 'camo', 'short'], ['camojacket', 'Camo Jacket', 'camo', 'long'], ['hearttee', 'Heart Tee', 'heart', 'short'],
    ['startee', 'Star Tee', 'star', 'short'], ['flames', 'Flames', 'flame', 'short'], ['bolt', 'Lightning', 'bolt', 'short'], ['shirttie', 'Shirt & Tie', 'tie', 'long'],
    ['suit', 'Suit', 'suit', 'long'], ['tux', 'Tuxedo', 'tux', 'long'], ['zipup', 'Zip-Up', 'zip', 'long'], ['pocket', 'Pocket Tee', 'pocket', 'short'],
    ['raglan', 'Raglan', 'raglan', 'long'], ['split', 'Two-Tone', 'split', 'short'], ['fadeTee', 'Fade', 'gradient', 'short'], ['tiedye', 'Tie-Dye', 'tiedye', 'short'],
    ['galaxy', 'Galaxy', 'galaxy', 'long'], ['paws', 'Paw Prints', 'paws', 'short'], ['argyle', 'Argyle Sweater', 'argyle', 'long'], ['zigzag', 'Zigzag', 'zigzag', 'short'],
    ['sailor', 'Sailor', 'sailor', 'short'], ['overalls', 'Overalls', 'overall', 'short'], ['knit', 'Knit Sweater', 'knit', 'long'], ['smiley', 'Smiley', 'smile', 'short'],
    ['gdlogo', 'Game District Tee', 'gd', 'short'], ['heartbeat', 'Heartbeat', 'pulse', 'short'], ['rainbow', 'Rainbow', 'rainbow', 'short'], ['chevron', 'Chevron', 'chevron', 'long'],
    ['ringer', 'Ringer Tee', 'ringer', 'short'], ['baseball', 'Baseball', 'baseball', 'long'], ['number23', 'Jersey 23', 'num23', 'none'], ['varsity', 'Varsity', 'varsity', 'long'],
    ['sportstripe', 'Sport Stripes', 'vstripes', 'short'], ['racing', 'Racing Check', 'racing', 'long'], ['leaf', 'Leaf', 'leaf', 'short'], ['music', 'Music Notes', 'music', 'short'],
    ['crowntee', 'Royal', 'crown', 'short'], ['cloud', 'Cloudy', 'cloud', 'short'], ['sun', 'Sunshine', 'sun', 'none'], ['moon', 'Night Sky', 'moon', 'long'], ['pixel', 'Pixel Heart', 'pixel', 'short']
  ].map(([id, name, pat, sleeve]) => ({ id, name, pat, sleeve }));

  // 25 pants: how much they cover and a pattern
  const PANTS = [
    ['joggers', 'Joggers', 'full', 'cuff'], ['flares', 'Flares', 'full', 'plain', 1.25], ['ripped', 'Ripped Jeans', 'full', 'ripped'], ['camopants', 'Camo Pants', 'full', 'camo'],
    ['plaidpants', 'Plaid Pants', 'full', 'plaid'], ['racestripe', 'Track Pants', 'full', 'stripe'], ['capri', 'Capri', 'capri', 'plain'], ['longskirt', 'Long Skirt', 'longskirt', 'plain'],
    ['tutu', 'Tutu', 'tutu', 'plain'], ['kilt', 'Kilt', 'skirt', 'plaid'], ['sweats', 'Sweatpants', 'full', 'cuff'], ['cargoshorts', 'Cargo Shorts', 'shorts', 'pocket'],
    ['boardshorts', 'Board Shorts', 'shorts', 'flower'], ['suitpants', 'Suit Pants', 'full', 'crease'], ['pajamas', 'Pajamas', 'full', 'polka'], ['starpants', 'Star Pants', 'full', 'star'],
    ['galaxypants', 'Galaxy Leggings', 'full', 'galaxy'], ['polkaskirt', 'Polka Skirt', 'skirt', 'polka'], ['denimshorts', 'Denim Shorts', 'shorts', 'denim'], ['bikeshorts', 'Bike Shorts', 'shorts', 'stripe'],
    ['pleated', 'Pleated Skirt', 'skirt', 'pleat'], ['checkpants', 'Checkered', 'full', 'check'], ['flamepants', 'Flame Pants', 'full', 'flame'], ['overallpants', 'Dungarees', 'full', 'denim'], ['zigpants', 'Zigzag Leggings', 'full', 'zigzag']
  ].map(([id, name, cover, pat, flare]) => ({ id, name, cover, pat, flare: flare || 1 }));

  // 40 accessories in 6 slots
  const ACC = [
    ['tophat', 'Top Hat', 'hat'], ['cowboy', 'Cowboy Hat', 'hat'], ['beanie', 'Beanie', 'hat'], ['crown', 'Crown', 'hat'], ['party', 'Party Hat', 'hat'],
    ['wizard', 'Wizard Hat', 'hat'], ['headphones', 'Headphones', 'hat'], ['halo', 'Halo', 'hat'], ['bunny', 'Bunny Ears', 'hat'], ['catears', 'Cat Ears', 'hat'],
    ['horns', 'Horns', 'hat'], ['viking', 'Viking Helmet', 'hat'], ['flowers', 'Flower Crown', 'hat'], ['chef', 'Chef Hat', 'hat'], ['propeller', 'Propeller Cap', 'hat'],
    ['roundglasses', 'Round Glasses', 'face'], ['shades', 'Shades', 'face'], ['starglasses', 'Star Glasses', 'face'], ['monocle', 'Monocle', 'face'],
    ['eyepatch', 'Eye Patch', 'face'], ['visor', 'Cyber Visor', 'face'], ['heromask', 'Hero Mask', 'face'], ['fakestache', 'Fancy Mustache', 'face'],
    ['scarf', 'Scarf', 'neck'], ['bowtie', 'Bow Tie', 'neck'], ['goldchain', 'Gold Chain', 'neck'], ['medal', 'Gold Medal', 'neck'], ['bandana', 'Neck Bandana', 'neck'],
    ['angelwings', 'Angel Wings', 'back'], ['batwings', 'Bat Wings', 'back'], ['cape', 'Hero Cape', 'back'], ['backpack', 'Backpack', 'back'], ['jetpack', 'Jetpack', 'back'],
    ['guitar', 'Guitar', 'back'], ['sword', 'Sword', 'back'],
    ['belt', 'Belt', 'waist'], ['fannypack', 'Bum Bag', 'waist'], ['toolbelt', 'Tool Belt', 'waist'],
    ['parrot', 'Parrot', 'shoulder'], ['slime', 'Slime Pet', 'shoulder']
  ].map(([id, name, slot]) => ({ id, name, slot }));
  const SLOTS = [['hat', 'Hats'], ['face', 'Face'], ['neck', 'Neck'], ['back', 'Back'], ['waist', 'Waist'], ['shoulder', 'Shoulder']];

  const count = SKINS.length + BODIES.length + LEGS.length + FACES.length + HAIRS.length + SHIRTS.length + PANTS.length + ACC.length;
  return { SKINS, BODIES, LEGS, FACES, HAIRS, SHIRTS, PANTS, ACC, SLOTS, count };
})();

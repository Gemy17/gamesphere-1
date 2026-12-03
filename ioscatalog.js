'use strict';
// iPhone & iPad games (App Store data from Apple's public search API). scheme = the link the game registers, used to see if it's installed.
const IOS_CATALOG = [
 {
  "id": 431946152,
  "name": "Roblox",
  "scheme": "roblox",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/36/65/16/366516c7-79b5-50bd-0507-c20b4bc20bf2/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/512x512bb.jpg",
  "dev": "Roblox Corporation",
  "genre": "Games",
  "free": true,
  "desc": "ROBLOX – MILLIONS OF GAMES ACROSS EVERY GENRE. PLAY FREE. Games may include optional in-game purchases, including random virtual items. Roblox is home to every kind of game, for every kind of player. Compete in high-octane racing games, battle it out in hardcore tactical shooters, or put your survival skills to the test in unpredictable environments."
 },
 {
  "id": 479516143,
  "name": "Minecraft",
  "scheme": "minecraft",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/fb/a7/be/fba7bef5-248f-e255-da11-dd06a30e3828/AppIcon-0-0-1x_U007emarketing-0-10-0-85-220.png/512x512bb.jpg",
  "dev": "Mojang AB",
  "genre": "Games",
  "free": false,
  "desc": "Dive into an open world of building, crafting and survival. Gather resources, survive the night, and build whatever you can imagine one block at a time. Explore and craft your way through a completely open world where you can play with friends, build a city, start a farm, mine deep into the ground, face mysterious enemies, or just experiment to the limits of your imagination!"
 },
 {
  "id": 1053012308,
  "name": "Clash Royale",
  "scheme": "clashroyale",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/e2/b1/4f/e2b14f55-785e-df86-e3c1-82ddb37e846c/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
  "dev": "Supercell Oy",
  "genre": "Games",
  "free": true,
  "desc": "Enter the Arena! Build your Battle Deck and outsmart the enemy in fast real-time battles. From the creators of CLASH OF CLANS comes a real-time multiplayer battle game starring your favourite Clash characters and more. Start battling against players from around the world!"
 },
 {
  "id": 529479190,
  "name": "Clash of Clans",
  "scheme": "clashofclans",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/01/a1/b9/01a1b9e9-7dd8-8978-8379-0f08843ae829/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
  "dev": "Supercell Oy",
  "genre": "Games",
  "free": true,
  "desc": "Join millions of players worldwide as you build your village, raise a Clan, and compete in epic Clan Wars! Mustachioed Barbarians, fire wielding Wizards, and other unique troops are waiting for you! Enter the world of Clash! Clash of Clans is free to download and play, however, some game items can also be purchased for real money (including random items)."
 },
 {
  "id": 1229016807,
  "name": "Brawl Stars",
  "scheme": "brawlstars",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/a9/d5/b9/a9d5b9d4-4f5f-a5c1-b501-8e33022ceae5/AppIcon-0-0-1x_U007epad-0-1-85-220.png/512x512bb.jpg",
  "dev": "Supercell Oy",
  "genre": "Games",
  "free": true,
  "desc": "Fast paced 3v3 & 5v5 MOBA and Battle Royale made for mobile! Play online with friends or solo across a variety of PvP arena game modes in under three minutes. Unlock and upgrade dozens of Brawlers with powerful super abilities, star powers and gadgets!"
 },
 {
  "id": 1668983788,
  "name": "Squad Busters",
  "scheme": "squadbusters",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/24/23/ce/2423ceae-25c8-5e9a-6523-9fd303247db1/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
  "dev": "Supercell Oy",
  "genre": "Games",
  "free": true,
  "desc": "The battle awaits! Select a Hero & your Squad’s unique powers - your tactics and skill will determine the winner. Good luck, may the best squad be still standing! Squad multiplayer is all about the perfect set up to execute attacks and defend your Hero."
 },
 {
  "id": 1351168404,
  "name": "Among Us",
  "scheme": "amongus",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/2e/48/aa/2e48aacf-c312-dd8a-94f8-b772ed4d5a73/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
  "dev": "InnerSloth LLC",
  "genre": "Games",
  "free": true,
  "desc": "A game of teamwork and betrayal ...in space! Play online with 4-15 players as you attempt to prep your spaceship for departure, but beware as one or more random players among the Crew are Impostors bent on killing everyone. MASTER YOUR SOCIAL DEDUCTION SKILLS."
 },
 {
  "id": 1094591345,
  "name": "Pokémon GO",
  "scheme": "pokemongo",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/c4/3e/70/c43e70cc-d9b3-1f8e-9316-65e52b16534f/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
  "dev": "Scopely Explore, Inc.",
  "genre": "Games",
  "free": true,
  "desc": "\"Catch your favorite Pokémon in AR as you explore the world, complete your Pokédex to become stronger, and battle online with other Trainers in PvP and Raid battles. Pokémon GO is an immersive open-world experience that enables you to live the Pokémon adventure in augmented reality."
 },
 {
  "id": 6479970832,
  "name": "Pokémon TCG Pocket",
  "scheme": "pokemontcgp",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/cc/36/be/cc36be7e-34a8-367e-5ebb-343175027e2a/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
  "dev": "The Pokemon Company",
  "genre": "Games",
  "free": true,
  "desc": "Pokémon Trading Card Game Pocket has players in 150 countries and regions around the world. Use your mobile device to enjoy collecting and battling with Pokémon cards anytime, anywhere! ■ Open packs every day to collect cards! Players can enjoy the experience of collecting with two booster packs available to open every day."
 },
 {
  "id": 512939461,
  "name": "Subway Surfers",
  "scheme": "subwaysurfers",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/21/90/82/21908279-4449-1d8a-1d58-fac03a543bfa/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
  "dev": "Sybo Games ApS",
  "genre": "Games",
  "free": true,
  "desc": "DASH as fast as you can! DODGE the oncoming trains! Help Jake, Tricky & Fresh escape from the grumpy Guard and his dog. - Grind trains with your cool crew! - Colorful and vivid HD graphics! - Hoverboard Surfing! - Paint powered jetpack!"
 },
 {
  "id": 625334537,
  "name": "Geometry Dash",
  "scheme": "geometrydash",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/c2/54/50/c25450dd-65ad-c273-fec0-1ef0469968cb/AppIcon-1x_U007emarketing-0-11-0-85-220-0.png/512x512bb.jpg",
  "dev": "RobTop Games AB",
  "genre": "Games",
  "free": false,
  "desc": "Jump and fly your way through danger in this rhythm-based action platformer! \"Frustratingly wonderful\" - Kotaku \"Geometry Dash provides all of the challenge expected from an “impossible” game while also making it more accessible to newcomers.\" - 148Apps \"Geometry Dash is a fast-paced platformer that will leave you screaming in frustration, but you’ll keep coming back for more.\" - AppAdvice Prepare for a near impossible challenge in the world of Geometry Dash."
 },
 {
  "id": 1330123889,
  "name": "PUBG MOBILE",
  "scheme": "pubgmobile",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/0c/1a/dc/0c1adcc0-b63f-6bdb-3cba-d74161aad06a/AppIcon-0-0-1x_U007emarketing-0-7-0-85-220.png/512x512bb.jpg",
  "dev": "Tencent Mobile International Limited",
  "genre": "Games",
  "free": true,
  "desc": "【Epic battle royale masterpiece】 Lots of events for you to explore.Climb to the top in PUBG MOBILE and fire at will. PUBG MOBILE is the original battle royale game on mobile and one of the best mobile shooting games. 【Extreme battles in 10-minute matches】 Prepare your firearms, respond to the call for battle in PUBG MOBILE, and fire at will."
 },
 {
  "id": 1287282214,
  "name": "Call of Duty: Mobile",
  "scheme": "codm",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/2d/4c/30/2d4c300d-738d-a754-60aa-5e75e22f1e1a/AppIcon-0-0-1x_U007emarketing-0-10-0-85-220.png/512x512bb.jpg",
  "dev": "Activision Publishing, Inc.",
  "genre": "Games",
  "free": true,
  "desc": "Some in-game purchases may include random items Call of Duty®: Mobile FPS is the definitive online multiplayer FPS shooter and battle royale game on mobile. Jump into fast-paced shooting games with iconic Call of Duty maps, modes, operators, and weapons in one free-to-play experience designed for fans of gun games, sniper games, and tactical shooters."
 },
 {
  "id": 1517783697,
  "name": "Genshin Impact",
  "scheme": "yuanshen",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/15/9e/b1/159eb1a7-fc58-2b43-b330-c5e619a77e2d/AppIcon-0-0-1x_U007epad-0-1-85-220.png/512x512bb.jpg",
  "dev": "COGNOSPHERE PTE. LTD.",
  "genre": "Games",
  "free": true,
  "desc": "Step into Teyvat, a vast world teeming with life and flowing with elemental energy. You and your sibling arrived here from another world. Separated by an unknown god, stripped of your powers, and cast into a deep slumber, you now awake to a world very different from when you first arrived."
 },
 {
  "id": 1599719154,
  "name": "Honkai: Star Rail",
  "scheme": "hkrpg",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/b9/19/0a/b9190ac1-9dfc-6d88-5ac4-96dd4e6d6ff4/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
  "dev": "COGNOSPHERE PTE. LTD.",
  "genre": "Games",
  "free": true,
  "desc": "Honkai: Star Rail is a HoYoverse space fantasy RPG. Hop aboard the Astral Express and experience the galaxy's infinite wonders filled with adventure and thrills. Players will meet new companions across various worlds and maybe even run into some familiar faces."
 },
 {
  "id": 1094930513,
  "name": "EA SPORTS FC Mobile",
  "scheme": "fcmobile",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/bf/c1/ae/bfc1ae78-4a0e-13ff-de0e-a3d998e782c4/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
  "dev": "EA Swiss Sarl",
  "genre": "Games",
  "free": true,
  "desc": "This game includes optional in-game purchases of virtual currency that can be used to acquire virtual in-game items, including a random selection of virtual in-game items. Play EA SPORTS FC™ Mobile Football 27, the ultimate online football game on mobile."
 },
 {
  "id": 1541153375,
  "name": "Stumble Guys",
  "scheme": "stumbleguys",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/65/e2/ec/65e2ec5c-239d-2f9e-2bcf-981364d373bc/AppIcon-0-0-1x_U007emarketing-0-5-0-85-220.png/512x512bb.jpg",
  "dev": "Scopely, Inc.",
  "genre": "Games",
  "free": true,
  "desc": "Grab your friends and play Stumble Guys, the fun free-to-play multiplayer party royale game! Compete in fast-paced battles with up to 32 players and race through cool obstacle courses and chaotic elimination full of action. Play now and become the last player standing in Stumble Guys, the online multiplayer party royale game!"
 },
 {
  "id": 553834731,
  "name": "Candy Crush Saga",
  "scheme": "candycrushsaga",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/91/de/d1/91ded101-1453-0201-07b2-41842e83affc/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
  "dev": "King.com Limited",
  "genre": "Games",
  "free": true,
  "desc": "Start playing Candy Crush Saga today – a legendary puzzle game loved by millions of players around the world. With over a trillion levels played, this sweet match 3 puzzle game is one of the most popular mobile games of all time! Switch and match Candies in this tasty puzzle adventure to progress to the next level for that sweet winning feeling!"
 },
 {
  "id": 543186831,
  "name": "8 Ball Pool",
  "scheme": "eightballpool",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/fa/8f/ec/fa8fec19-3556-8f90-eb74-9f02b3b92215/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
  "dev": "Miniclip SA",
  "genre": "Games",
  "free": true,
  "desc": "8 Ball Pool is your online challenge in 3D! Play with your friends the Miniclip's hit game 8 Ball Pool online on your mobile and become the best player around! COMPETE IN PVP OR IN 8 BALL POOL MULTIPLAYER MODE Refine your 8 Ball Pool match competition skills in the practice arena, take on the world in PvP competitions, or enter a 3D multiplayer match in our free online tournaments to win trophies and exclusive pool cues!"
 },
 {
  "id": 1146465836,
  "name": "Hill Climb Racing 2",
  "scheme": "hcr2",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/bf/d5/fd/bfd5fd9e-cf2b-c88b-5372-9becadda1ad8/AppIcon-0-0-1x_U007epad-0-1-85-220.png/512x512bb.jpg",
  "dev": "Fingersoft",
  "genre": "Games",
  "free": true,
  "desc": "Hill Climb Racing 2 is free to download and play and includes optional in-app purchases, including random-item purchases. You can disable in-app purchases in your device settings. Hill Climb Racing is back, bigger, better and it's even funner?!"
 },
 {
  "id": 1621328561,
  "name": "MONOPOLY GO!",
  "scheme": "monopolygo",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/68/49/c4/6849c467-92ce-7ef6-1adf-69bf7498c8e9/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
  "dev": "Scopely, Inc.",
  "genre": "Games",
  "free": true,
  "desc": "Roll the dice & play MONOPOLY GO! with friends. Includes random-item purchases. Marvel Super Heroes and Villains are here! Inspired by Marvel Studios Avengers Doomsday, hit GO and roll the dice in MONOPOLY GO! - the free-to-play game reimagining the world’s most iconic multiplayer board game."
 },
 {
  "id": 805603214,
  "name": "Asphalt Legends",
  "scheme": "asphalt9",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/b0/5d/4c/b05d4cdb-f259-f7cf-6be3-77c4d0d5a9fb/AppIcon-0-0-1x_U007epad-0-1-85-220.png/512x512bb.jpg",
  "dev": "Gameloft",
  "genre": "Games",
  "free": true,
  "desc": "Ignite your competitive spirit with Asphalt Legends and immerse yourself in this heart-pounding car racing world. Collaborate with fellow drivers to blaze through thrilling online multiplayer races, execute jaw-dropping drifts and stunts, and charge towards victory in the most exquisite cars!"
 },
 {
  "id": 1549027048,
  "name": "Rocket League Sideswipe",
  "scheme": "sideswipe",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/36/86/39/36863908-02dd-1790-3849-23128200d6ea/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
  "dev": "Psyonix LLC",
  "genre": "Games",
  "free": true,
  "desc": "Football meets cars in Rocket League Sideswipe! Multiplayer car football has been reimagined for mobile devices by the makers of the hit game Rocket League. Score goals in fast-paced 2-minute games and customise cars in the Garage."
 },
 {
  "id": 329218549,
  "name": "Chess.com",
  "scheme": "chesscom",
  "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/75/e5/96/75e596b3-e8fd-ce9f-4fd9-47319b7cd63c/AppIcon-0-0-1x_U007epad-0-1-0-0-85-220.png/512x512bb.jpg",
  "dev": "Chess.com, LLC",
  "genre": "Games",
  "free": true,
  "desc": "Play chess lessons online with over 290 million players from around the world! Chess is known as the best strategy board game in the world! Enjoy unlimited 3D offline pocket chess games and improve your chess rating with 1,000,000+ puzzles, more than 20 million chess games a day, lessons, and over 100 powerful bot opponents."
 }
];

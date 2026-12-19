/* Static game content: islands (one per times table), heroes, leagues. */

// Learning order: easiest tables first, so early wins build confidence.
const TABLE_ORDER = [1, 10, 2, 5, 3, 4, 9, 6, 7, 8];

const ISLANDS = {
  1:  { name: 'Cocoa Cove',        icon: '☕', color: '#a0673f', tip: 'Anything × 1 stays the same. 7 × 1 = 7!' },
  10: { name: 'Snowball Summit',   icon: '⛄', color: '#5aa9e6', tip: '× 10? Just stick a 0 on the end! 6 × 10 = 60.' },
  2:  { name: 'Mitten Meadow',     icon: '🧤', color: '#ef476f', tip: '× 2 means DOUBLE it. 8 × 2 = 8 + 8 = 16.' },
  5:  { name: 'Jingle Junction',   icon: '🔔', color: '#ffb703', tip: '× 5 answers always end in 0 or 5. It is half of × 10!' },
  3:  { name: 'Candy Cane Cliffs', icon: '🍭', color: '#ff5d8f', tip: 'Count in 3s like a song: 3, 6, 9, 12, 15, 18, 21, 24, 27, 30.' },
  4:  { name: 'Gingerbread Town',  icon: '🏠', color: '#c77d3a', tip: '× 4 = double, then double again. 7 × 4 → 14 → 28.' },
  9:  { name: 'Penguin Port',      icon: '🐧', color: '#2ec4b6', tip: '× 9 = × 10 minus one group. 9 × 6 = 60 − 6 = 54. The digits always add up to 9!' },
  6:  { name: 'Reindeer Ridge',    icon: '🦌', color: '#8e6cff', tip: '× 6 = × 5 plus one more group. 6 × 7 = 35 + 7 = 42.' },
  7:  { name: 'Aurora Arena',      icon: '🌌', color: '#3ddc84', tip: 'Remember 5-6-7-8: 56 = 7 × 8. And 7 × 7 = 49!' },
  8:  { name: 'Firework Fortress', icon: '🎆', color: '#ff7b00', tip: '× 8 = double, double, double. 8 × 6 → 12 → 24 → 48.' },
};

const GRAND = { name: 'North Pole Castle', icon: '🏰', color: '#e63946',
  tip: 'The Grand Exam mixes every table. Beat it to free Mega Santa!' };

const RARITY = {
  common:    { label: 'Common',    color: '#9fb4c7' },
  rare:      { label: 'Rare',      color: '#3da5ff' },
  epic:      { label: 'Epic',      color: '#b65cff' },
  legendary: { label: 'Legendary', color: '#ffc93c' },
};

// Original characters.
const HEROES = [
  { id: 'pup',      name: 'Snowball Pup',     emoji: '🐶', rarity: 'common',    power: 'Fetches answers super fast' },
  { id: 'pengu',    name: 'Pengu Scout',      emoji: '🐧', rarity: 'common',    power: 'Slides through the 9s' },
  { id: 'cookie',   name: 'Cookie Knight',    emoji: '🍪', rarity: 'common',    power: 'Crunchy shield of times' },
  { id: 'frosty',   name: 'Frosty Bro',       emoji: '⛄', rarity: 'common',    power: 'Chill under pressure' },
  { id: 'kitty',    name: 'Mitten Cat',       emoji: '🐱', rarity: 'common',    power: 'Nine lives, nine tables' },
  { id: 'bunny',    name: 'Snow Bunny',       emoji: '🐰', rarity: 'common',    power: 'Hops in 2s, 4s and 8s' },
  { id: 'reindeer', name: 'Rocket Reindeer',  emoji: '🦌', rarity: 'rare',      power: 'Turbo hooves' },
  { id: 'elf',      name: 'Ninja Elf',        emoji: '🧝', rarity: 'rare',      power: 'Silent multiplication strike' },
  { id: 'fox',      name: 'Ice Fox',          emoji: '🦊', rarity: 'rare',      power: 'Outfoxes tricky facts' },
  { id: 'polar',    name: 'Polar DJ',         emoji: '🐻‍❄️', rarity: 'rare',   power: 'Drops beats in 3s' },
  { id: 'seal',     name: 'Surfer Seal',      emoji: '🦭', rarity: 'rare',      power: 'Rides the number wave' },
  { id: 'dragon',   name: 'Candy Dragon',     emoji: '🐉', rarity: 'epic',      power: 'Breathes peppermint fire' },
  { id: 'owl',      name: 'Aurora Owl',       emoji: '🦉', rarity: 'epic',      power: 'Sees every answer at night' },
  { id: 'robot',    name: 'Robo Sleigh',      emoji: '🤖', rarity: 'epic',      power: 'Calculates at light speed' },
  { id: 'unicorn',  name: 'Firework Unicorn', emoji: '🦄', rarity: 'epic',      power: 'Sparkle combo ×10' },
  { id: 'wizard',   name: 'Star Wizard',      emoji: '🧙', rarity: 'legendary', power: 'Casts the Times Spell' },
  { id: 'lion',     name: 'Comet Lion',       emoji: '🦁', rarity: 'legendary', power: 'Roars at the 7s' },
  { id: 'santa',    name: 'Mega Santa',       emoji: '🎅', rarity: 'legendary', power: 'Master of ALL tables', special: true },
];

const LEAGUES = [
  { min: 0,    name: 'Snow Rookie',         icon: '❄️' },
  { min: 100,  name: 'Ice Explorer',        icon: '🧊' },
  { min: 250,  name: 'Frost Knight',        icon: '🛡️' },
  { min: 450,  name: 'Aurora Master',       icon: '🌌' },
  { min: 700,  name: 'Polar Legend',        icon: '🐻‍❄️' },
  { min: 1000, name: 'North Star Champion', icon: '🌟' },
];

const CHEERS = ['Awesome!', 'Brilliant!', 'Snow-tastic!', 'Ice cold!', 'Super!', 'Jingle-licious!', 'On fire!', 'Legend!', 'Unstoppable!'];

const GIFT_ODDS = {
  normal: { common: 60, rare: 27, epic: 10, legendary: 3 },
  mega:   { common: 10, rare: 45, epic: 32, legendary: 13 },
};
const PRICES = { gift: 150, mega: 400 };

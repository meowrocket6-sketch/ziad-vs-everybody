import type { HeadId, Slot, Stat, Stats, Vibe } from '../core/types.ts';

export type Rarity = 'common' | 'rare' | 'legendary';
export interface Item { id: string; slot: Slot; name: string; blurb: string; vibe: Vibe | null; drip: number; rarity: Rarity; starter?: boolean }

export const VIBES: Record<Vibe, { name: string; set: string }> = {
  money: { name: 'Old Money', set: 'Generational Wealth' },
  street: { name: 'Street', set: 'Pavement Royalty' },
  cosmic: { name: 'Cosmic', set: 'Not From Here' },
  royal: { name: 'Royal', set: 'Divine Right' },
  beach: { name: 'Beach', set: 'Permanent Holiday' },
};

const I = (slot: Slot, id: string, name: string, vibe: Vibe | null, drip: number, rarity: Rarity, blurb: string, starter = false): Item => ({ slot, id, name, vibe, drip, rarity, blurb, starter });

export const ITEMS: Item[] = [
  I('outfit', 'tee', 'Cream Tee', 'beach', 3, 'common', 'As worn in the original photo. Honest work.', true),
  I('outfit', 'fleece', 'The Quarter-Zip', 'money', 4, 'common', 'Says “I have a pension” in a friendly way.', true),
  I('outfit', 'tracksuit', 'Full Tracksuit', 'street', 8, 'common', 'Three stripes. Zero sport.'),
  I('outfit', 'aloha', 'Loud Holiday Shirt', 'beach', 8, 'common', 'You can hear it from the pool.'),
  I('outfit', 'tux', 'Midnight Tux', 'money', 10, 'rare', 'Rented. Nobody needs to know.'),
  I('outfit', 'puffer', 'Car-Sized Puffer', 'street', 11, 'rare', 'Has its own postcode.'),
  I('outfit', 'moonsuit', 'Moon Suit', 'cosmic', 11, 'rare', 'Lightly used, one previous owner.'),
  I('outfit', 'robe', 'Champ’s Robe', 'royal', 12, 'legendary', 'Satin. Heavy. Earned (eventually).'),

  I('hat', 'cap', 'Backwards Cap', 'street', 4, 'common', 'Forwards is for people with nothing to prove.', true),
  I('hat', 'straw', 'Straw Hat', 'beach', 5, 'common', 'Shade for the face. Shade for everyone else.'),
  I('hat', 'tophat', 'Top Hat', 'money', 6, 'common', 'Adds a foot. Legally still counts as height.'),
  I('hat', 'bucket', 'Bucket Hat', 'street', 6, 'common', 'Festival-tested.'),
  I('hat', 'saturn', 'Saturn Ring', 'cosmic', 8, 'rare', 'Things orbit him now.'),
  I('hat', 'crown', 'Crown (Real)', 'royal', 9, 'rare', 'It says “real” on the receipt.'),
  I('hat', 'nemes', 'Pharaoh Mode', 'royal', 13, 'legendary', 'Family heirloom, he claims.'),

  I('eyewear', 'blues', 'The Signature Blues', 'beach', 5, 'common', 'His actual shades. Finally on his actual eyes.', true),
  I('eyewear', 'aviators', 'Aviators', 'money', 5, 'common', 'Has never flown anything.'),
  I('eyewear', 'pixel', 'Deal-With-Its', 'street', 7, 'rare', '8 bits of disrespect.'),
  I('eyewear', 'monocle', 'Monocle', 'money', 7, 'rare', 'Only judges with one eye.'),
  I('eyewear', 'goldframes', 'Solid Gold Frames', 'royal', 8, 'rare', 'Blurs everything. Worth it.'),
  I('eyewear', 'visor', 'Laser Visor', 'cosmic', 9, 'legendary', 'Side-eye, now weaponised.'),

  I('neck', 'chain', 'Thin Silver Chain', 'street', 3, 'common', 'Look closely at the palm tree photo. It’s there.', true),
  I('neck', 'shells', 'Shell Necklace', 'beach', 5, 'common', 'Found himself. Also found shells.'),
  I('neck', 'bowtie', 'Bow Tie', 'money', 5, 'common', 'Not a clip-on (clip-on).'),
  I('neck', 'cuban', 'Cuban Link', 'street', 8, 'rare', 'Neck day, every day.'),
  I('neck', 'planets', 'Planet Pendant', 'cosmic', 7, 'rare', 'The whole solar system, on a string.'),
  I('neck', 'medal', 'Gold Medal', 'royal', 8, 'rare', 'For what? Don’t ask.'),

  I('prop', 'phone', 'Front Camera', 'street', 3, 'common', 'Mog and document the mogging.', true),
  I('prop', 'surfboard', 'Surfboard', 'beach', 7, 'common', 'Never been wet.'),
  I('prop', 'cane', 'Gold-Tipped Cane', 'money', 6, 'common', 'For pointing at people.'),
  I('prop', 'boombox', 'Boombox', 'street', 7, 'rare', 'Brings his own entrance music.'),
  I('prop', 'ufo', 'Pet UFO', 'cosmic', 9, 'rare', 'House-trained.'),
  I('prop', 'falcon', 'A Falcon', 'royal', 9, 'rare', 'Its name is Kevin.'),
  I('prop', 'lion', 'Emotional Support Lion', 'royal', 13, 'legendary', 'Has a little vest and everything.'),

  I('backdrop', 'studio', 'Photo Studio', null, 2, 'common', 'Clean paper backdrop. Classic.', true),
  I('backdrop', 'palms', 'Golden Hour', 'beach', 7, 'common', 'Free lighting, twice a day.'),
  I('backdrop', 'rooftop', 'Rooftop, 2 A.M.', 'street', 7, 'common', 'Every light in the city is looking at him.'),
  I('backdrop', 'yacht', 'Somebody’s Yacht', 'money', 9, 'rare', 'Whose? Great question.'),
  I('backdrop', 'moon', 'The Moon', 'cosmic', 10, 'rare', 'Low gravity. High standards.'),
  I('backdrop', 'throne', 'Throne Room', 'royal', 10, 'rare', 'Comes with a chair nobody else may sit in.'),
];
export const ITEM = Object.fromEntries(ITEMS.map((i) => [i.id, i])) as Record<string, Item>;

export interface HeadDef { id: HeadId; name: string; blurb: string; perk: string; start: Partial<Stats> }
export const HEADS: HeadDef[] = [
  { id: 'smile', name: 'The Shop Window', blurb: 'Warm. Approachable. Suspiciously trustworthy.', perk: 'Very trustworthy: edits look 25% less fake', start: { guns: 4 } },
  { id: 'side', name: 'The Side-Eye', blurb: 'Looking at someone taller than you. For now.', perk: 'Already smouldering: a head start in every fight', start: { aura: 8 } },
  { id: 'grin', name: 'The Overlook', blurb: 'Full teeth. Shades pre-loaded. Fearless.', perk: 'Steady hands: timing is 20% easier', start: { height: 4, jaw: 4 } },
];

export interface RivalDef {
  id: string; name: string; nick: string; from: string; stats: Stats; ego: number; base: number;
  /** which vibe this crowd is into */
  crowd: Vibe; gimmick: { name: string; text: string }; lines: { intro: string; win: string; lose: string };
  /** intent weights over stats plus special moves */
  plan: (Stat | 'special')[]; venue: string;
}
export const RIVALS: RivalDef[] = [
  { id: 'chad', name: 'Regular Chad', nick: 'The Baseline', from: 'Accounts, third floor', ego: 116, base: 13, crowd: 'beach', venue: 'studio',
    stats: { height: 14, jaw: 20, guns: 16, drip: 20, aura: 8 }, plan: ['jaw', 'guns', 'jaw', 'height'],
    gimmick: { name: 'Perfectly Fine', text: 'No tricks. He is simply a Chad.' },
    lines: { intro: '“Oh, are we doing a thing?”', win: '“No hard feelings. Gym at six?”', lose: '“I have never felt short before.”' } },
  { id: 'slim', name: 'Big Slim', nick: 'The Ceiling Fan', from: 'above', ego: 126, base: 13, crowd: 'street', venue: 'rooftop',
    stats: { height: 52, jaw: 20, guns: 16, drip: 34, aura: 22 }, plan: ['height', 'height', 'drip', 'special', 'aura'],
    gimmick: { name: 'Can’t Hear You Down There', text: 'Height moves do half damage unless you out-height him.' },
    lines: { intro: '“Who said that?”', win: '“Did something happen?”', lose: '“So this is what a chin looks like.”' } },
  { id: 'catfish', name: 'Catfish Carl', nick: 'Looks Different in Person', from: '“5 miles away”', ego: 170, base: 16, crowd: 'beach', venue: 'palms',
    stats: { height: 36, jaw: 34, guns: 36, drip: 46, aura: 38 }, plan: ['special', 'aura', 'drip', 'height', 'jaw', 'guns'],
    gimmick: { name: 'Stolen Photos', text: 'Copies your best stat. His fakery makes the ref jumpy: you gain 30% more Sus.' },
    lines: { intro: '“That’s definitely me in the pictures.”', win: '“Send pic? I need a new one.”', lose: '“Okay. I’m a fish.”' } },
  { id: 'pete', name: 'Protein Pete', nick: 'Two Scoops', from: 'the squat rack', ego: 186, base: 17, crowd: 'street', venue: 'ring',
    stats: { height: 38, jaw: 48, guns: 72, drip: 34, aura: 36 }, plan: ['guns', 'jaw', 'special', 'guns', 'height'],
    gimmick: { name: 'Shake Break', text: 'Drinks a shake to heal and get swoler. Hit him hard while he chugs.' },
    lines: { intro: '“Quick question. Do you even?”', win: '“That’s what twelve eggs gets you.”', lose: '“I skipped… mog day.”' } },
  { id: 'cologne', name: 'Count Cologne', nick: 'Eau de No', from: 'duty-free, eternally', ego: 204, base: 18, crowd: 'money', venue: 'yacht',
    stats: { height: 48, jaw: 48, guns: 42, drip: 86, aura: 58 }, plan: ['drip', 'special', 'aura', 'drip', 'jaw'],
    gimmick: { name: 'Eight Sprays', text: 'A cloud of cologne hides part of your timing ring.' },
    lines: { intro: '“You may inhale.”', win: '“Notes of cedar. Notes of you losing.”', lose: '“My top notes… fading…”' } },
  { id: 'marmoreo', name: 'Marmoreo', nick: '2,000 Years Undefeated', from: 'a plinth', ego: 216, base: 19, crowd: 'royal', venue: 'throne',
    stats: { height: 62, jaw: 90, guns: 68, drip: 38, aura: 66 }, plan: ['jaw', 'aura', 'guns', 'special', 'jaw'],
    gimmick: { name: 'Literally Marble', text: 'Shrugs off 4 damage from every hit. Small hits bounce.' },
    lines: { intro: '“…”', win: '“…” (smugly)', lose: '“…ow.”' } },
  { id: 'algorithm', name: 'The Algorithm', nick: 'It Decides', from: 'your pocket', ego: 294, base: 24, crowd: 'cosmic', venue: 'moon',
    stats: { height: 76, jaw: 74, guns: 72, drip: 94, aura: 84 }, plan: ['aura', 'special', 'drip', 'height', 'special', 'jaw', 'guns'],
    gimmick: { name: 'Shadowban', text: 'Bans one of your moves at a time. The banned move changes when it acts.' },
    lines: { intro: '“You might like: losing.”', win: '“Showing you less content like this.”', lose: '“R-recommending… Ziad… to everyone.”' } },
];
export const RIVAL = Object.fromEntries(RIVALS.map((r) => [r.id, r])) as Record<string, RivalDef>;

export interface Perk { id: string; name: string; text: string }
export const PERKS: Perk[] = [
  { id: 'steady', name: 'Steady Hands', text: 'Green zones in the booth are 30% bigger.' },
  { id: 'rolls', name: 'Extra Roll of Film', text: '+1 edit before every fight.' },
  { id: 'warmup', name: 'Warm-Up Selfies', text: 'Start fights with +25 Hype.' },
  { id: 'lighting', name: '“It’s Just Good Lighting”', text: 'Moves add 20% less Sus.' },
  { id: 'unbothered', name: 'Unbothered', text: 'Perfect dodges heal 7 Ego.' },
  { id: 'thickskin', name: 'Thick Skin', text: '+25 max Ego.' },
  { id: 'cheese', name: 'Say Cheese', text: 'Your MOG finisher hits 35% harder.' },
  { id: 'encore', name: 'Crowd Work', text: 'Perfect hits give +8 extra Hype.' },
];
export const PERK = Object.fromEntries(PERKS.map((p) => [p.id, p])) as Record<string, Perk>;

/** level -> centimetres. Gentle at first, then the joke takes over. */
export function heightCm(level: number): number {
  const l = Math.max(0, level);
  return 175 + l * 0.9 + Math.pow(l / 10, 3.1) * 1.55;
}
export function feet(cm: number): string {
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)}′${inches % 12}″`;
}

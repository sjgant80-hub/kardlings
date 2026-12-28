// src/link.mjs — SHORT CODES: a signed match, or a guild's statements, small enough to send in a message.
//
// A signed match is a file of about a thousand letters. LIGHT, the estate's lossless codec (vendor/light), makes three or
// four hundred of them: before the first letter it reads SPOKEN, one example of everything the game signs, so what every
// match has in common costs almost nothing. The code goes after the # of an address, the part a browser never sends to
// anyone, so the match travels in the link itself and is kept by nobody.
//
// A code proves nothing. What comes out of it is a stranger's file, and the kernel that signs such a file checks it
// (src/matchproof.mjs, src/guild.mjs, src/raid.mjs).
//
// Pure and total: a code that is damaged, cut short or from a later version is refused in plain words. However long a
// code claims to be, no more than ROOM bytes of it are ever unpacked.
import { encode, decode, prime } from '../vendor/light/codec.mjs';
import { canonical, utf8, fromUtf8 } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/canon.mjs';

export const MARK = 'K1';                 // how every code begins: a new SPOKEN needs a new mark, and the old pair stays readable
export const END = 'K';                   // and how it ends: a letter, because a message app leaves a dash at the end out of the link
export const ROOM = 100000;               // the most bytes of signed text one code may hold
const no = (why) => ({ ok: false, why });

/** One example of all that is signed. Never edited: every code ever sent was made against these very letters. */
export const SPOKEN = [
  'telco:06192f32214eccf4 shop:90a12e555bc999d3 bank:f245ab6f8644ed5f adult:af812aee8c359eea hospital:e5d8191d149a3eea credit:bdbbdc324b969e7c',
  '"set":"shop" "set":"bank" "set":"adult" "set":"credit" "level":"rookie" "level":"sharp" "edge":true "words":"daily/2026-12-28" "words":"ladder/',
  '◊ seed.v1 shop-analytics ◊ seed.v1 shop-browsing ◊ seed.v1 shop-context ◊ seed.v1 bank-profile ◊ seed.v1 bank-campaign ◊ seed.v1 bank-economy ◊ seed.v1 adult-person ◊ seed.v1 adult-work ◊ seed.v1 adult-tax',
  '◊ seed.v1 credit-customer ◊ seed.v1 credit-collections ◊ seed.v1 credit-payments ◊ seed.v1 telco-services ◊ seed.v1 telco-account',
  '[{"act":"join","by":"7e02b9c4f1d86a350b9f4e21c7a8d6533f90e1b27c4da85619fe0d83b4c27a16","guild":"the-guild","holdings":{"cards":[{"dataset":"telco","department":"customer","fresh":false,"generation":0,"id":"3b7ec1905fa2d846","rarity":"common","stage":1},{"dataset":"shop","department":"analytics","fresh":false,"generation":1,"id":"c50d92ae718f36b4","rarity":"uncommon","stage":2}],"districts":["scorer","tools","swarm"],"items":[],"levels":3,"names":{"swarm":"KITTED"},"snapshot":false,"swarms":[{"id":"3b7ec1905fa2d846","members":["3b7ec1905fa2d846","c50d92ae718f36b4"]}],"wires":[]},"kind":"digi.guild.v1","n":1,"sig":"d1f07b3a96c2e8540db7f16e92a38c4b75e00f1d83a6c9b24e5f7081d3bc962a4f18e07c5b9d2a6331fe84c0a97b5d62e80f14b3c7965ad20c8e3b71f649da05"},{"by":"5c81fe20d79b34a6e0c1782d9f65b34a0e7d18c2f3956ab4801ce7d25f9b3a64","data":"credit:bdbbdc324b969e7c","domain":"credit-billing","found":611094,"gate":553210,"k":1,"kind":"strike","recipe":"◊ seed.v1 credit-billing 418230975 f:',
  '{"acts":[{"do":"keep","swap":["94d1c07be2f5a836"]},{"card":"e1a6f0837c2d95b4","do":"play","lane":1},{"do":"end"},{"card":"0f7b39ce5da28146","do":"play","lane":0},{"do":"end"},{"card":"b8250ed97f4c13a6","do":"play","lane":2},{"card":"61fd38a0c79e25b4","do":"play","lane":1},{"do":"end"}],"by":"a39f5e07d1c8264b7e90b53fd62ac81409e7fb5230dc68a1974be5d20f83c61b","kind":"kardlings.match.v1","result":{"lanes":[0,1,0],"margin":84228,"won":0},"setup":{"data":["telco:06192f32214eccf4","shop:90a12e555bc999d3","telco:06192f32214eccf4"],"edge":false,"guests":[{"bar":600000,"id":"27ce8f04b1d95a63","recipes":["◊ seed.v1 shop-analytics 882614612 f:9f56cdd59d963c958920 3620c8a3278c"]},{"bar":600000,"id":"d604fb7192ae38c5","recipes":["◊ seed.v1 telco-customer 812235933 f:7e13b8c0f5da26941b0e 1f8d06c7a25b"]}],"level":"regular","mine":[{"bar":600000,"id":"8a5de1f7340bc926","recipes":["◊ seed.v1 telco-services 240917755 f:376b89ec166d83213a2f c02e7b91fd46"]}],"set":"telco","words":"quick/a39f5e07/12"},"sig":"0b7ed53c81fa9264e7d0c35b18f69a2e4d73b0c9f8521ea67d94c30bf5e81a6270cf9d3b4e18a65f02d7bc9130e8f4a56b2d970ec1f3845a0d6e7b92c48f150a"}',
].join('\n');

/** a value the game signed → { ok, code } | why not */
export function toCode(value) {
  let bytes;
  try { bytes = utf8(canonical(value)); } catch { return no('only what the game signs can be sent as a code'); }
  if (bytes.length > ROOM) return no('this is too long to send as a code: save the file');
  let s = '';
  for (const b of encode(bytes, prime(utf8(SPOKEN))).bytes) s += String.fromCharCode(b);
  return { ok: true, code: MARK + btoa(s).replaceAll('=', '').replaceAll('+', '-').replaceAll('/', '_') + END };
}

/** the code in a message, its address, spaces, line breaks and all → { ok, value } | why not */
export function fromCode(text) {
  const found = typeof text === 'string' ? new RegExp(MARK + '([\\w-]*)').exec(text.replace(/\s/g, '')) : null;
  if (!found) return no('this is not a code this version of the game can read');
  try {
    const packed = Uint8Array.from(atob(found[1].slice(0, found[1].lastIndexOf(END)).replaceAll('-', '+').replaceAll('_', '/')), (x) => x.charCodeAt(0));
    return { ok: true, value: JSON.parse(fromUtf8(decode(packed, prime(utf8(SPOKEN)), { max: ROOM }).bytes)) };
  } catch { return no('this code was cut short or changed on its way here'); }
}

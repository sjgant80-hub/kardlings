// game/words.js — how the game says things: a card's short name, a score in points, a rule on one line, a business's
// question. Words only: every number here was measured by a kernel in src/ and is handed in.
import { sayRule } from '../src/talker.mjs';

const A = ['Al', 'Bram', 'Cor', 'Del', 'El', 'Fen', 'Gal', 'Hal', 'Ivo', 'Jun', 'Kel', 'Lor', 'Mar', 'Nel', 'Ori', 'Pel', 'Quin', 'Ros', 'Sel', 'Tor', 'Una', 'Vel', 'Wil', 'Yar', 'Zan', 'Bel', 'Dor', 'Fal', 'Gor', 'Lin', 'Mir', 'Tam'];
const B = ['bo', 'da', 'dric', 'ia', 'ix', 'kin', 'la', 'mo', 'na', 'nor', 'o', 'ric', 'sa', 'ta', 'tin', 'vi', 'wyn', 'za', 'bert', 'den', 'fa', 'go', 'lis', 'mund', 'ny', 'pa', 'ra', 'ston', 'to', 'va', 'win', 'zo'];
/** the short name a card goes by, read off its id */
export const nameOf = (id) => { const n = parseInt(String(id).slice(0, 8), 16) || 0; return A[n % 32] + B[(n >>> 5) % 32]; };

/** the six businesses as the board asks about them: the question, what a case that happened is called, and one that did not */
export const ASKS = Object.freeze({
  telco: { name: 'Phone company', ask: 'Which customers leave?', yes: 'left', no: 'stayed' },
  shop: { name: 'Online shop', ask: 'Which visitors make a purchase?', yes: 'purchased', no: 'only looked' },
  bank: { name: 'Bank', ask: 'Which calls win a customer?', yes: 'subscribed', no: 'declined' },
  adult: { name: 'Census', ask: 'Who has an income over 50K?', yes: 'over 50K', no: 'under' },
  credit: { name: 'Credit cards', ask: 'Which clients miss a payment?', yes: 'missed it', no: 'paid' },
  hospital: { name: 'Hospital', ask: 'Who is back within 30 days?', yes: 'came back', no: 'did not' },
});
export const askOf = (set) => ASKS[set] || { name: 'Your sheet', ask: 'Your own question', yes: 'yes', no: 'no' };

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** a department in words: telco-customer is Customer, an own table is its own name */
export const deptOf = (domain) => { const s = String(domain), k = s.split('-')[0]; return Object.prototype.hasOwnProperty.call(ASKS, k) && s.includes('-') ? cap(s.slice(k.length + 1)) : cap(s); };
export const setOfDomain = (domain) => { const k = String(domain).split('-')[0]; return Object.prototype.hasOwnProperty.call(ASKS, k) && String(domain).includes('-') ? k : null; };

/** a score in points, one decimal: 813000 millionths is 81.3 */
export const pts = (m) => (m / 10000).toFixed(1);
/** a change in points, signed */
export const diff = (m) => (m < 0 ? '−' : '+') + (Math.abs(m) / 10000).toFixed(1);
export const num = (n) => Number(n).toLocaleString('en-GB');
export const serialOf = (n) => '#' + String(n).padStart(4, '0');

const short = (n) => { const x = Number(n); return Math.abs(x) >= 100 ? num(Math.round(x)) : String(Math.round(x * 100) / 100); };
/** a rule on one line, as the talker says it, cut to what fits a card: "tenure ≤ 12 months" */
export const ruleOf = (rule, voc) => (voc ? sayRule(rule, voc) : 'when ' + rule.feat + (rule.op === '>' ? ' is above ' : ' is at or below ') + rule.v)
  .replace(/^when (?:the |it )?/, '').replace(' is at or below ', ' ≤ ').replace(' is above ', ' > ').replace(/-?\d+(?:\.\d+)?(?= |$)/g, short)
  .replace(/ New Taiwan dollars/, ' TWD').replace(/ dollars a month/, ' a month').replace(/ \(no 0.*\)$/, '').replace(/^has no /, 'no ').replace(/^has /, '').replace(' ≤ 0.5', ' is no').replace(' > 0.5', ' is yes');

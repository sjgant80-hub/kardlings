// game/words.js — how the game says things: a card's short name, a score in points, a rule on one line, a business's
// question. Words only: every number here was measured by a kernel in src/ and is handed in.
import { sayRule } from '../src/talker.mjs';
import { gathered } from '../src/lane.mjs';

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
/** a change in points, signed; one too small to show is +0.0, whichever way it went */
export const diff = (m) => (m <= -500 ? '−' : '+') + (Math.abs(m) / 10000).toFixed(1);
/** from one score to another, as both are shown: what a reader gets by taking the first from the second */
export const step = (from, to) => diff(Math.round((pts(to) - pts(from)) * 10) * 1000);
export const num = (n) => Number(n).toLocaleString('en-GB');
export const serialOf = (n) => '#' + String(n).padStart(4, '0');

const short = (n) => { const x = Number(n); return Math.abs(x) >= 100 ? num(Math.round(x)) : String(Math.round(x * 100) / 100); };
/** what reads oddly once a rule is cut short, said plainly; a unit its own name already gives is dropped */
const PLAIN = [[/^no pays /, 'does not pay '], [/^no (born|on) /, 'not $1 '], [/^no a change/, 'no change'], [/^weekend$/, 'visited at a weekend'], [/^no weekend$/, 'visited on a weekday'], [/ \((?:the middle|999|-1 paid)[^)]*\)/, ''], [/ (?:a share )?from 0 to 1$/, ''], [/ (?:a code|an index|a quarterly rate)$/, ''], [/the last contact of a previous campaign/, 'the last campaign'],
  [/^internet service is none$/, 'no internet'], [/^internet service is none or dsl$/, 'no internet, or DSL'], [/^internet service is dsl or fiber optic$/, 'has internet'], [/^internet service is fiber optic$/, 'fibre-optic internet'], [/^contract is one year or two year$/, 'one- or two-year contract'], [/^contract is two year$/, 'two-year contract'], [/^contract is month-to-month$/, 'month-to-month contract'], [/^contract is month-to-month or one year$/, 'monthly or one-year contract'], [/^(no )?senior citizen$/, (all, no) => (no ? 'not ' : '') + 'a senior citizen'],
  [/^contacted on a mobile is cellular$/, 'called on a mobile'], [/^contacted on a mobile is telephone$/, 'called on a landline'], [/^outcome of the previous campaign is nonexistent$/, 'no campaign before this one'], [/^outcome of the previous campaign is nonexistent or failure$/, 'no campaign before, or it failed'], [/^outcome of the previous campaign is failure or success$/, 'a campaign before this one'], [/^outcome of the previous campaign is success$/, 'the last campaign succeeded'],
  [/euribor rate (.*) percent$/, 'Euribor $1%'], [/^consumer confidence index/, 'consumer confidence'], [/^employment variation rate/, 'employment variation'], [/administrative pages/, 'admin pages'], [/informational pages/, 'info pages'], [/^(time on .*) seconds$/, '$1 s'],
  [/^education is professional course or university degree$/, 'professional course or degree'], [/^education is university degree$/, 'university degree'], [/ or other education$/, ' or other'], [/private household service$/, 'household service'],
  // the scale of this record says one month late, two months late and so on; what stands at nought and below it is a code
  [/^repayment status in (\w+) ([>≤]) (.+) months late$/, (all, month, op, n) => (n === '0' ? (op === '>' ? 'late in ' : 'not late in ') + month : n === '1' ? op + ' 1 month late in ' + month : 'repayment code in ' + month + ' ' + op + ' ' + n)],
  [/^relationship in the household/, 'family role'], [/^marital status is never married$/, 'never married'], [/^marital status is not never married$/, 'is or was married'], [/ is (not )?(not in family|own child|other service|spouse absent|without pay)$/, ' is $1‘$2’'], [/^race is (not )?(.+)$/, (all, no, r) => 'race is ' + (no || '') + r.split(' ').map(cap).join(' ')], [/ or (?=.* or )/g, ', '],
  [/^(admitted from|discharged to) is (not )?(.+)$/, (all, a, no, b) => (no || '') + a + ' ' + b], [/discharged to against/, 'discharged against'], [/^admission type is (not )?(.+)$/, (all, no, b) => (no || '') + (/^[aeiu]/.test(b) ? 'an ' : 'a ') + b], [/^(\w+) is none$/, (all, drug) => 'not on ' + drug], [/^(\w+) is down, steady or up$/, (all, drug) => 'on ' + drug], [/([>≤]) -/, '$1 −']];
const plainly = (s) => PLAIN.reduce((t, [a, b]) => t.replace(a, b), s).replace(/^(.*?)( [≤>] −?[\d,.]+) (.+)$/, (all, what, n, unit) => (unit === 'years' || (unit !== 's' && what.includes(unit.split(' ').pop())) ? what + n : all)).replace(/[>≤] 1 \w+s$/, (one) => one.slice(0, -1));
const three = (s) => cap(s).slice(0, 3);
/** a cut outside every value its column can hold never changes a score: it is armour, and it is called that */
export const SPARE = 'spare rule: ';
function sideOf(rule, voc) {
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o || {}, k), c = voc && own(voc.columns, rule.feat) ? voc.columns[rule.feat] : null, g = voc && !c ? Object.values(voc.groups || {}).find((x) => own(x.members, rule.feat)) : null;
  if (!c && !g) return null; const at = g || c.kind === 'flag' || c.kind === 'tri' ? [0, 1] : c.kind === 'levels' ? Object.values(c.levels) : null; if (!at) return null;
  if (rule.v >= Math.max(...at) || rule.v < Math.min(...at)) return SPARE + (g ? plainly(g.say) + ' ' + (g.say === 'race' ? cap : String)(g.members[rule.feat][0]) : c.say);
  return null;
}
/** a rule its columns' own names say too long or too oddly for a card */
function sideWords(rule, voc) {
  const c = voc && Object.prototype.hasOwnProperty.call(voc.columns || {}, rule.feat) ? voc.columns[rule.feat] : null, up = rule.op === '>'; if (!c) return null;
  if (rule.feat === 'nr.employed') return ('people in work ' + (up ? '> ' : '≤ ') + num(Math.round(rule.v * 1000))).replace(' -', ' −'); if (c.kind === 'tri') return (up ? '' : 'no ') + c.say + (up === rule.v >= 0.5 ? '' : ', or not known');
  if (c.kind !== 'levels') return null; const all = Object.entries(c.levels), on = [...new Set(all.map(([, v]) => v))].sort((a, b) => a - b).filter((v) => (up ? v > rule.v : v <= rule.v)).map((v) => all.find(([, x]) => x === v)[0]), day = c.levels.monday === 1;
  if (day || c.levels.january === 1) return 'last called ' + (on.length > 2 ? three(on[0]) + ' to ' + three(on[on.length - 1]) : (day ? 'on ' : 'in ') + (on.length > 1 ? on.map(three).join(' or ') : (day ? 'a ' : '') + cap(on[0])));
  return on.length > (c.say === 'education' ? 2 : 3) ? c.say + (up ? ' from ' + on[0] + ' on' : ' up to ' + on[on.length - 1]) : null;   // a long list of levels is said by its end
}
/** a rule on one line, as the talker says it, cut to what fits a card: "tenure ≤ 12 months" */
export const ruleOf = (rule, voc) => sideOf(rule, voc) || sideWords(rule, voc) || plainly((voc ? sayRule(rule, voc) : 'when ' + rule.feat + (rule.op === '>' ? ' is above ' : ' is at or below ') + rule.v)
  .replace(/^when (?:the |it )?/, '').replace(' is at or below ', ' ≤ ').replace(' is above ', ' > ').replace(/-?\d+(?:\.\d+)?(?= |$)/g, short)
  .replace(/ New Taiwan dollars/, ' TWD').replace(/ dollars a month/, ' a month').replace(/ \(no 0.*\)$/, '').replace(/^has no /, 'no ').replace(/^has /, ''));

/** a card's rules as the lines it shows: one it holds twice is said once, with how many of its hearts it is */
export const linesOf = (rules) => gathered(rules).map((r) => { const n = r.at.length, one = (n > 1 && r.w === 0 ? SPARE : '') + r.say, times = n > 1 ? ' ×' + n : ''; return { ...r, up: r.w > 0, one, times, say: one + times }; });

const dayOf = (n) => { const d = new Date(Math.round(n) * 86400000); return Number.isNaN(d.getTime()) ? String(n) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); };
/** a rule grown on your own sheet, in your sheet's words: how its measurement was read decides how it is said */
export function ruleOwn(rule, plan) {
  const m = plan && plan.measures.find((x) => x.name === rule.feat); if (!m) return ruleOf(rule, null);
  if (m.read === 'is' && (rule.v >= 1 || rule.v < 0)) return SPARE + m.from;
  if (m.read === 'is') return m.from + (rule.op === '>' ? ' is ' : ' is not ') + m.value;
  return m.from + (m.read === 'date' ? (rule.op === '>' ? ' after ' : ' up to ') + dayOf(rule.v) : (rule.op === '>' ? ' > ' : ' ≤ ') + short(rule.v));
}

/** a column that stands for something the Equality Act 2010 protects, or null: said on every card that reads one */
const KEPT = { SeniorCitizen: 'age', single: 'marriage', Partner: 'marriage', usBorn: 'race' };
/** all nine, each by how a column that stands for it is headed; the narrower ones are looked for first */
const LAW = [
  ['gender reassignment', /\btrans(gender|sexual)?\b|\bgender (reassign|identity)/], ['sexual orientation', /\bsexual(ity| orientation)\b/], ['sex', /\b(gender|sex|female|male)\b/],
  ['pregnancy', /\bpregnan|\bmaternity\b/], ['race', /\b(race|racial|ethnic|ethnicity|nationality|citizenship)\b|\b(country|place) of birth\b|\bbirth ?(place|country)\b|\bskin colou?r\b/],
  ['age', /(?<!\b(account|customer account|device|machine|vehicle|car|policy|lead|stock|order|building|house|property|ticket|invoice|debt|asset|equipment|site|contract) )\bage\b(?! of (the |this )?(account|device|machine|vehicle|car|policy|lead|stock|order|building|house|property|ticket|invoice|debt|asset|equipment|site|contract))|\bdob\b|\bbirth(day)?\b|\bsenior citizen\b/],
  ['marriage', /\b(marital|married|marriage|spouse|husband|wife|civil partner\w*|divorced|widow\w*)\b|^rel /], ['religion', /\breligio|(?<!\bgood )\bfaith\b/], ['disability', /\bdisab|\bwheelchair\b/],
];
export const PROTECTED = Object.freeze(LAW.map(([name]) => name));
/** a column's name as separate words: customer_age, customerAge and Customer age are one */
const apart = (s) => s.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().toLowerCase();
export const protectedOf = (feat) => { const s = String(feat); if (Object.prototype.hasOwnProperty.call(KEPT, s)) return KEPT[s]; const t = apart(s), hit = LAW.find(([, looks]) => looks.test(t)); return hit ? hit[0] : null; };

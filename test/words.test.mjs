// test/words.test.mjs — the words a card is read by: what the law protects is named on every card that reads it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { protectedOf, PROTECTED, nameOf, ruleOf, ruleOwn, SPARE, pts, diff } from '../game/words.js';
import { SETS } from '../src/data.mjs';

test('the nine characteristics of the Equality Act 2010, each known by the headings people give it', () => {
  assert.deepEqual([...PROTECTED].sort(), ['age', 'disability', 'gender reassignment', 'marriage', 'pregnancy', 'race', 'religion', 'sex', 'sexual orientation']);
  const heads = { age: ['Age', 'customer_age', 'customerAge', 'Age is 40', 'DOB', 'Date of birth', 'Birthday', 'Senior Citizen'], disability: ['Disability', 'disabled is Yes', 'Wheelchair user'], 'gender reassignment': ['Gender reassignment', 'transgender', 'Gender identity'], marriage: ['Marital status is Single', 'married', 'Spouse', 'Civil partnership', 'Divorced'], pregnancy: ['Pregnant is Yes', 'On maternity leave'], race: ['Race is Asian', 'Ethnic group', 'Nationality', 'Country of birth', 'birthplace'], religion: ['Religion', 'religious', 'Faith is Sikh'], sex: ['Sex', 'Gender is Female', 'female'], 'sexual orientation': ['Sexual orientation is Gay', 'sexuality'] };
  assert.equal(Object.keys(heads).length, PROTECTED.length); for (const [name, list] of Object.entries(heads)) for (const h of list) assert.equal(protectedOf(h), name, h);
});

test('a column that only sounds like one is left alone', () => { for (const h of ['Account age', 'Age of the account', 'Average spend', 'Percentage', 'Page views', 'Stage', 'Management', 'Mortgage', 'Transaction value', 'Business partner', 'Essex branch', 'Racecourse', 'In good faith', 'Manager', '', null, undefined, 4, {}, []]) assert.equal(protectedOf(h), null, String(h)); });

test('every column of the six businesses that stands for one is named', async () => {
  const { openSet } = await import('../src/data.mjs'), want = { telco: ['gender', 'SeniorCitizen', 'Partner'], shop: [], bank: ['age', 'married', 'single'], credit: ['female', 'married', 'single', 'age'] };
  for (const [set, list] of Object.entries(want)) { const g = await openSet(set, Object.fromEntries(Object.keys(SETS[set].files).map((f) => [f, new Uint8Array(readFileSync(new URL('../data/' + f, import.meta.url)))]))); assert.deepEqual(g.ds.features.filter((f) => protectedOf(f)).sort(), [...list].sort(), set); }
});

test('every cut of every column of the drop’s businesses reads as a person would say it', async () => {
  const { vocabOf } = await import('../src/talker.mjs'), vocab = JSON.parse(readFileSync(new URL('../data/vocab.json', import.meta.url))), all = [];
  for (const set of ['telco', 'shop', 'bank', 'credit', 'adult', 'hospital']) {
    const voc = vocabOf(vocab, set), say = (feat, v) => { for (const op of ['>', '<=']) all.push(ruleOf({ feat, op, v, w: 1 }, voc)); };
    for (const [feat, c] of Object.entries(voc.columns)) for (const v of c.levels ? new Set(Object.values(c.levels)) : c.kind === 'number' ? [-2, -1, 0, 1, 2.5, 12000] : [0, 0.5]) say(feat, v);
    for (const g of Object.values(voc.groups || {})) for (const feat of Object.keys(g.members)) say(feat, 0);
  }
  assert.ok(all.length > 400, String(all.length));
  for (const s of all) {
    assert.doesNotMatch(s, /not not|never married.*never|undefined|null|[“”]|\bis (above|at or below)\b| or .* or |[>≤] -|  /, s);
    assert.doesNotMatch(s, /\b(monday|tuesday|wednesday|thursday|friday|january|february|march|april|june|july|august|september|october|november|december|euribor|dsl)\b/, s); assert.ok(s.length < 52, s.length + ' letters: ' + s);
  }
  const shop = vocabOf(vocab, 'shop'); assert.equal(ruleOf({ feat: 'ProductRelated_Duration', op: '>', v: 86.6, w: 1 }, shop), 'time on product pages > 86.6 s'); assert.deepEqual([12, 1].map((v) => ruleOf({ feat: 'tenure', op: '<=', v, w: 1 }, vocabOf(vocab, 'telco'))), ['tenure ≤ 12 months', 'tenure ≤ 1 month']); assert.equal(ruleOf({ feat: 'ProductRelated_Duration', op: '>', v: 1, w: 1 }, shop), 'time on product pages > 1 s');
  const credit = vocabOf(vocab, 'credit'), bank = vocabOf(vocab, 'bank'), at = (voc, feat, op, v) => ruleOf({ feat, op, v, w: 1 }, voc);
  assert.deepEqual([at(credit, 'PAY_0', '>', 0), at(credit, 'PAY_0', '<=', 0), at(credit, 'PAY_6', '>', 1), at(credit, 'PAY_6', '<=', 1), at(credit, 'PAY_2', '<=', -1)], ['late in September', 'not late in September', '> 1 month late in April', '≤ 1 month late in April', 'repayment code in August ≤ −1']);
  assert.deepEqual([at(bank, 'cellular', '>', 0), at(bank, 'cellular', '<=', 0), at(bank, 'month', '<=', 4), at(bank, 'month', '>', 11), at(bank, 'day', '<=', 2), at(bank, 'poutcome', '<=', 0), at(bank, 'poutcome', '>', 0), at(bank, 'default', '>', 0), at(bank, 'default', '>', 0.5), at(bank, 'default', '<=', 0), at(bank, 'default', '<=', 0.5)], ['called on a mobile', 'called on a landline', 'last called Jan to Apr', 'last called in December', 'last called on Mon or Tue', 'no campaign before this one', 'a campaign before this one', 'credit in default, or not known', 'credit in default', 'no credit in default', 'no credit in default, or not known']);
});

test('a rule is said the same way wherever it is read, and a rule that never moves a score says so', () => {
  const plan = { measures: [{ name: 'Won is Yes', from: 'Won', read: 'is', value: 'Yes' }, { name: 'Days', from: 'Days', read: 'number' }, { name: 'Start', from: 'Start', read: 'date' }] };
  assert.equal(ruleOwn({ feat: 'Won is Yes', op: '>', v: 0, w: 1 }, plan), 'Won is Yes'); assert.equal(ruleOwn({ feat: 'Won is Yes', op: '<=', v: 0, w: 1 }, plan), 'Won is not Yes'); assert.equal(ruleOwn({ feat: 'Won is Yes', op: '>', v: 1, w: 1 }, plan), SPARE + 'Won'); assert.equal(ruleOwn({ feat: 'Days', op: '<=', v: 12.504, w: 1 }, plan), 'Days ≤ 12.5'); assert.equal(ruleOwn({ feat: 'Start', op: '>', v: 20815, w: 1 }, plan), 'Start after 28 Dec 2026');
  assert.equal(ruleOwn({ feat: 'other', op: '>', v: 2, w: 1 }, plan), ruleOf({ feat: 'other', op: '>', v: 2, w: 1 }, null)); assert.equal(nameOf('0002b1c4'), nameOf('0002b1c4ffff')); assert.equal(pts(813000), '81.3'); assert.equal(diff(-4000), '−0.4'); assert.equal(diff(4000), '+0.4');
});

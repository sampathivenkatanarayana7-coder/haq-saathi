// Run with: node tests/logic.test.js   (no install needed)
const assert = require('assert');
const L = require('../public/logic.js');
const D = require('../public/data.js');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok  - ' + name); }
const step = (id) => D.STEPS.find((s) => s.id === id);

test('digits: English words', () => {
  const r = L.parseSeq('nine eight four eight zero one two three four five');
  assert.strictEqual(r.value, '9848012345'); assert.ok(r.ok);
});
test('digits: Telugu words and Telugu numerals', () => {
  assert.strictEqual(L.parseSeq('తొమ్మిది ఎనిమిది నాలుగు').value, '984');
  assert.strictEqual(L.parseSeq('౯౮౪౮').value, '9848');
});
test('digits: Hindi words and grouped digits', () => {
  assert.strictEqual(L.parseSeq('नौ आठ चार').value, '984');
  assert.strictEqual(L.parseSeq('98480 12345').value, '9848012345');
});
test('digits: "double nine" works, unknown word is refused (never guessed)', () => {
  assert.strictEqual(L.parseSeq('double nine eight').value, '998');
  const r = L.parseSeq('9 8 4 banana');
  assert.strictEqual(r.ok, false);
});
test('id: spoken letters need letters option', () => {
  assert.strictEqual(L.parseSeq('a b 1 2 3 4 5 6', { letters: true }).value, 'AB123456');
  assert.strictEqual(L.parseSeq('ab123456', { typed: true }).value, 'AB123456');
  assert.strictEqual(L.parseSeq('ab123456').ok, false);
});
test('amount: lakh, Telugu, plain, commas', () => {
  assert.strictEqual(L.parseAmount('2 lakh').value, 200000);
  assert.strictEqual(L.parseAmount('రెండు లక్షలు').value, 200000);
  assert.strictEqual(L.parseAmount('2.5 lakh').value, 250000);
  assert.strictEqual(L.parseAmount('2,50,000').value, 250000);
  assert.strictEqual(L.parseAmount('250000').value, 250000);
});
test('amount: vague or ambiguous input is refused', () => {
  assert.strictEqual(L.parseAmount('two').ok, false);
  assert.strictEqual(L.parseAmount('two fifty thousand').ok, false);
  assert.strictEqual(L.parseAmount('half lakh').ok, false);
});
test('read back digit by digit', () => {
  assert.strictEqual(L.spokenDigits('9048', 'en'), 'nine, zero, four, eight');
  assert.strictEqual(L.group('984801234512', 4), '9848 0123 4512');
});
test('choices: English, Telugu, spoken letters', () => {
  assert.deepStrictEqual(L.matchOptions('I finished inter', step('level').options), ['inter']);
  assert.deepStrictEqual(L.matchOptions('పదో తరగతి', step('level').options), ['tenth']);
  assert.deepStrictEqual(L.matchOptions('B C', step('category').options), ['bc']);
  assert.deepStrictEqual(L.matchOptions('andhra pradesh', step('state').options), ['ap']);
});
test('choices: a typo gives suggestions instead of a guess', () => {
  assert.deepStrictEqual(L.matchOptions('enginering', step('interest').options), []);
  assert.deepStrictEqual(L.fuzzy('enginering', step('interest').options), ['engineering']);
});
test('yes / no / galat hai', () => {
  assert.ok(L.isYes('haan sahi hai')); assert.ok(L.isYes('అవును'));
  assert.ok(L.isNo('galat hai')); assert.ok(L.isNo('తప్పు')); assert.ok(L.isNo('गलत है'));
  assert.ok(L.isBackCommand('galat hai'));
  assert.ok(!L.isBackCommand('mobile no 9848012345'));
});
test('danger words stop the flow', () => {
  assert.ok(L.isDanger('I want to die')); assert.ok(L.isDanger('ఆత్మహత్య')); assert.ok(L.isDanger('bachao'));
  assert.ok(!L.isDanger('help me find a course'));
});
test('out of scope: jobs and legal', () => {
  assert.ok(L.isOutOfScope('I need a job')); assert.ok(L.isOutOfScope('నాకు ఉద్యోగం కావాలి'));
  assert.ok(L.isOutOfScope('court case lawyer')); assert.ok(!L.isOutOfScope('scholarship form'));
});
test('language detection ignores loanwords and digits', () => {
  assert.strictEqual(L.detectLang('నాకు scholarship కావాలి'), 'te');
  assert.strictEqual(L.detectLang('mujhe form chahiye'), 'hi');
  assert.strictEqual(L.detectLang('scholarship form'), null);
  assert.strictEqual(L.detectLang('9848012345'), null);
  assert.strictEqual(L.detectLang('I want to study'), 'en');
});
test('scholarship matching uses level, category, interest, income', () => {
  const a = { level: 'inter', interest: 'engineering', state: 'ap', category: 'bc', income: 200000 };
  assert.deepStrictEqual(D.matchScholarships(a).map((s) => s.id), ['s1', 's2', 's3']);
  assert.deepStrictEqual(D.matchScholarships(Object.assign({}, a, { income: 900000 })), []);
  assert.ok(D.matchCourses(a).length >= 1);
  assert.ok(D.linkFor(D.SCHOLARSHIPS[0], 'ts').includes('telanganaepass'));
});
test('every step has text in te, hi and en', () => {
  D.STEPS.forEach((s) => ['te', 'hi', 'en'].forEach((l) => {
    assert.ok(s.q[l] && s.ex[l] && s.label[l], s.id + ' missing ' + l);
  }));
});
test('start: normal words and small slips start the flow, \"galat\" does not', () => {
  assert.ok(L.isStart('start')); assert.ok(L.isStart('start cheyyi')); assert.ok(L.isStart('lets go'));
  assert.ok(L.isStart('strat please')); assert.ok(L.isStart('స్టార్ట్')); assert.ok(L.isStart('शुरू करो'));
  assert.ok(L.isStart('ok')); assert.ok(L.isStart('సరే'));
  assert.ok(!L.isStart('galat hai')); assert.ok(!L.isStart('no')); assert.ok(!L.isStart('9848012345'));
});
test('language words: exact, near spelling, script', () => {
  assert.strictEqual(L.langFromWord('telugu'), 'te'); assert.strictEqual(L.langFromWord('teluguu'), 'te');
  assert.strictEqual(L.langFromWord('తెలుగు లో చెప్పు'), 'te'); assert.strictEqual(L.langFromWord('हिन्दी'), 'hi');
  assert.strictEqual(L.langFromWord('english please'), 'en'); assert.strictEqual(L.langFromWord('start'), null);
});
test('yes: a near spelling of a longer yes works, short words stay exact', () => {
  assert.ok(L.isYes('okey')); assert.ok(L.isYes('correct')); assert.ok(L.isYes('corect'));
  assert.ok(!L.isYes('year')); assert.ok(!L.isYes('now'));
});
test('splitChunks: long text is read in pieces, sentence ends kept', () => {
  assert.deepStrictEqual(L.splitChunks('First line. Second one? Third!'), ['First line.', 'Second one?', 'Third!']);
  assert.deepStrictEqual(L.splitChunks('1. Name one.\n2. Name two.'), ['1.', 'Name one.', '2.', 'Name two.']);
  assert.deepStrictEqual(L.splitChunks(''), []);
  const long = Array.from({ length: 40 }, () => 'word').join(', ') + '.';
  assert.ok(L.splitChunks(long).every((c) => c.length <= 220));
});
test('everyday words: different ways people say their class, state and category', () => {
  assert.deepStrictEqual(L.matchOptions('I passed sslc', step('level').options), ['tenth']);
  assert.deepStrictEqual(L.matchOptions('dasvi pass', step('level').options), ['tenth']);
  assert.deepStrictEqual(L.matchOptions('plus two', step('level').options), ['inter']);
  assert.deepStrictEqual(L.matchOptions('I am in polytechnic', step('level').options), ['diploma']);
  assert.deepStrictEqual(L.matchOptions('cse', step('interest').options), ['engineering']);
  assert.deepStrictEqual(L.matchOptions('telangana state', step('state').options), ['ts']);
  assert.deepStrictEqual(L.matchOptions('open category', step('category').options), ['oc']);
  assert.deepStrictEqual(L.matchOptions('adivasi', step('category').options), ['st']);
});
test('scholarship pick: \"first one\" and a keyword work', () => {
  const a = { level: 'inter', interest: 'engineering', state: 'ap', category: 'bc', income: 200000 };
  const opts = step('pick').options(a);
  assert.deepStrictEqual(L.matchOptions('first one', opts), [opts[0].id]);
  assert.deepStrictEqual(L.matchOptions('merit', opts).length, 1);
});
console.log('\nAll ' + passed + ' tests passed.');

test('state names: exact names, short forms and spelling slips', () => {
  const D = require('../public/data.js');
  const opts = D.STEPS.find((x) => x.id === 'state').options.filter((o) => o.id !== 'other');
  assert.strictEqual(opts.length, 36, 'all 28 states and 8 union territories');
  const ex = (t) => { const r = L.matchState(t, opts); return r.exact && r.ids.length === 1 ? r.ids[0] : null; };
  assert.strictEqual(ex('Telangana'), 'ts'); assert.strictEqual(ex('I live in Andhra'), 'ap');
  assert.strictEqual(ex('Uttar Pradesh'), 'up'); assert.strictEqual(ex('Arunachal'), 'ar');
  assert.strictEqual(ex('Telangna'), 'ts'); assert.strictEqual(ex('Andra Pradesh'), 'ap');
  assert.strictEqual(ex('Tamil nadu'), 'tn'); assert.strictEqual(ex('Orissa'), 'od');
  assert.strictEqual(ex('Pondicherry'), 'py');
  // a near spelling is offered, not decided: exact is false, the closest is first
  const f = L.matchState('Uttar Pardesh', opts); assert.strictEqual(f.exact, false); assert.strictEqual(f.ids[0], 'up');
  assert.strictEqual(L.matchState('Ladhak', opts).ids[0], 'la');
  // unclear words give no state at all
  assert.strictEqual(L.matchState('Pradesh', opts).ids.length, 0);
});
test('state: "other" asks for a name', () => {
  assert.ok(L.isOtherState('other')); assert.ok(L.isOtherState('doosra')); assert.ok(L.isOtherState('अन्य'));
  assert.ok(!L.isOtherState('Telangana'));
});
test('confirmation: "not correct" is a no, not a yes', () => {
  for (const t of ['not correct', 'not right', 'not ok', "isn't correct"]) {
    assert.strictEqual(L.isYes(t), false, t + ' must not be yes');
    assert.strictEqual(L.isNegation(t), true, t + ' must be a negation');
  }
  for (const t of ['yes', 'correct', 'haan', 'sahi hai', 'ok']) assert.strictEqual(L.isYes(t), true, t);
  for (const t of ['no', 'go back', 'galat hai']) assert.strictEqual(L.isNo(t), true, t);
});
test('category: Hindi words match with or without a space (SC, ST, BC, OC)', () => {
  const D = require('../public/data.js');
  const opts = D.STEPS.find((x) => x.id === 'category').options;
  const cases = { 'एससी': 'sc', 'एस सी': 'sc', 'SC': 'sc', 'एसटी': 'st', 'एस टी': 'st', 'बीसी': 'bc', 'बी सी': 'bc',
    'ओसी': 'oc', 'सामान्य': 'oc', 'अनुसूचित जाति': 'sc', 'अनुसूचित जनजाति': 'st', 'पिछड़ा वर्ग': 'bc' };
  Object.keys(cases).forEach((t) => {
    assert.deepStrictEqual(L.matchOptions(t, opts), [cases[t]], '"' + t + '" should be ' + cases[t]);
  });
});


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

// ---------- Q-1: "not correct" must not be taken as yes ----------
test('confirmation: negations are not yes', () => {
  ['not correct', 'that is not right', "isn't correct", 'not ok', 'not okay',
    'galat hai', 'sahi nahi', 'सही नहीं', 'తప్పు', 'సరికాదు'].forEach((t) => {
    assert.ok(L.isNegation(t), '"' + t + '" should be a negation');
  });
  ['yes', 'correct', 'ok', 'haan', 'అవును', 'सही'].forEach((t) => {
    assert.ok(!L.isNegation(t), '"' + t + '" should not be a negation');
  });
  // isNo stays narrow, because isBackCommand reuses it.
  assert.ok(!L.isNo('not ok'));
  assert.ok(!L.isBackCommand('not ok'));
});

// ---------- Q-2: monthly income, dedh/dhai, human read-back ----------
test('amount: a monthly amount is refused, not stored as yearly', () => {
  ['15000 per month', '15,000 monthly', '15000 pm', '15000 p.m.', '15000 mahina',
    '15000 प्रति माह', '15000 నెలకు', '15000 nelaki'].forEach((t) => {
    const r = L.parseAmount(t);
    assert.strictEqual(r.ok, false, '"' + t + '" must not be accepted as yearly');
    assert.strictEqual(r.monthly, true, '"' + t + '" must be marked monthly');
  });
  assert.strictEqual(L.parseAmount('15000').monthly, undefined);
});
test('amount: "dedh lakh" and "dhai lakh"', () => {
  assert.strictEqual(L.parseAmount('dedh lakh').value, 150000);
  assert.strictEqual(L.parseAmount('dhai lakh').value, 250000);
  assert.strictEqual(L.parseAmount('डेढ़ लाख').value, 150000);
  assert.strictEqual(L.parseAmount('ढाई लाख').value, 250000);
  assert.strictEqual(L.parseAmount('dedh').ok, false, 'a half without a unit is refused');
  assert.strictEqual(L.parseAmount('dedh lakh 50 thousand').ok, false, 'a mixed half amount is refused');
});
test('income is read back as lakh and thousand, not digit by digit', () => {
  assert.strictEqual(L.spokenAmount(150000, 'en'), '1 lakh 50 thousand');
  assert.strictEqual(L.spokenAmount(250000, 'en'), '2 lakh 50 thousand');
  assert.strictEqual(L.spokenAmount(200000, 'en'), '2 lakh');
  assert.strictEqual(L.spokenAmount(150000, 'hi'), '1 लाख 50 हज़ार');
  assert.strictEqual(L.spokenAmount(150000, 'te'), '1 లక్ష 50 వేలు');
});

// ---------- Q-3: a course request is not a jobs request ----------
test('out of scope: a course request is not refused as a job', () => {
  assert.strictEqual(L.isScopeRefusal('job oriented course'), false);
  assert.strictEqual(L.isScopeRefusal('I want to study engineering'), false);
  assert.strictEqual(L.isScopeRefusal('I need a job'), true);
  assert.strictEqual(L.isScopeRefusal('court case lawyer'), true);
  assert.strictEqual(L.isScopeRefusal('scholarship form'), false);
});

// ---------- Q-4: course links never go to the scholarship portal ----------
test('course links are state-independent and never the scholarship portal', () => {
  const states = D.STEPS.find((s) => s.id === 'state').options.filter((o) => o.id !== 'other');
  D.COURSES.forEach((c) => {
    states.forEach((st) => {
      const href = D.linkFor(c, st.id);
      assert.ok(/^https:\/\//.test(href), c.id + ' / ' + st.id + ' has a link');
      assert.ok(!href.includes('scholarships.gov.in'), c.id + ' / ' + st.id + ' must not use the scholarship portal');
    });
  });
  const fakeCourse = { link: { ap: 'https://example.test' }, interest: ['engineering'] };
  assert.ok(!D.linkFor(fakeCourse, 'up').includes('scholarships.gov.in'));
});

// ---------- Q-5: no scholarship match still shows courses and a way back ----------
test('no scholarship match still has courses to show', () => {
  const a = { level: 'tenth', interest: 'engineering', state: 'ap', category: 'oc', income: 900000 };
  assert.deepStrictEqual(D.matchScholarships(a), []);
  const plan = D.noMatchPlan(a);
  assert.ok(plan.courses.length > 0, 'matched courses are available for the no-match screen');
  assert.ok(plan.courses.every((c) => c.name && c.info));
});

// ---------- Q-6: certificate copy, validator, Telugu state names ----------
test('income certificate: no "for testing" copy, easy-to-change validator', () => {
  const cert = D.STEPS.find((s) => s.id === 'cert');
  // The testing note stays on purpose: the user asked for "for testing, any 6 to 10 digits".
  assert.ok(/for testing/i.test(cert.q.en), 'en copy keeps the testing note');
  assert.ok(/परीक्षण के लिए/.test(cert.q.hi), 'hi copy keeps the testing note');
  assert.ok(/[\u0C00-\u0C7F]/.test(cert.q.te), 'the Telugu certificate question is in Telugu script');
  assert.ok(D.INCOME_CERT, 'the certificate format is a named, changeable value');
  // Derived from INCOME_CERT.min / max, so changing the verified format in data.js needs no edit here.
  // (If you switch to a letters+digits `pattern`, replace these two sample checks with samples of that format.)
  const C = D.INCOME_CERT;
  assert.ok(Number.isInteger(C.min) && Number.isInteger(C.max) && C.min <= C.max, 'min and max are whole numbers');
  assert.ok(C.valid.test('7'.repeat(C.min)), 'a number of the shortest allowed length is accepted');
  assert.ok(C.valid.test('7'.repeat(C.max)), 'a number of the longest allowed length is accepted');
  assert.ok(!C.valid.test('7'.repeat(C.min - 1)), 'one digit too short is refused');
  assert.ok(!C.valid.test('7'.repeat(C.max + 1)), 'one digit too long is refused');
});
test('state names are translated in Telugu', () => {
  const states = D.STEPS.find((s) => s.id === 'state').options.filter((o) => o.id !== 'other');
  states.forEach((s) => {
    assert.ok(/[\u0C00-\u0C7F]/.test(s.label.te), s.id + ' has a Telugu label');
    assert.notStrictEqual(s.label.te, s.label.en, s.id + ' is not left in English');
  });
});

console.log('\nAll ' + passed + ' tests passed.');

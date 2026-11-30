/* Haq Saathi - pure logic (no DOM). Works in the browser and in Node tests. */
(function (root) {
  'use strict';

  // ---------- text normalising ----------
  function normalize(text, opts) {
    let s = String(text == null ? '' : text).toLowerCase();
    // Devanagari and Telugu numerals -> ASCII digits
    s = s.replace(/[\u0966-\u096F]/g, (c) => String(c.charCodeAt(0) - 0x0966));
    s = s.replace(/[\u0C66-\u0C6F]/g, (c) => String(c.charCodeAt(0) - 0x0C66));
    s = s.replace(/[^\p{L}\p{N}\p{M}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
    // "s c" -> "sc", "b c" -> "bc" (spoken letters)
    if (opts && opts.collapse) s = s.replace(/\b([a-z])\s(?=[a-z]\b)/g, '$1');
    return s;
  }
  const isAscii = (s) => /^[\x00-\x7F]*$/.test(s);

  // ---------- digit words in English, Hindi, Telugu ----------
  const DIGIT_WORDS = {
    0: ['zero', 'shunya', 'shoonya', 'sunna', 'sunnaa', 'జీరో', 'సున్న', 'సున్నా', 'शून्य', 'जीरो'],
    1: ['one', 'ek', 'okati', 'okkati', 'ఒకటి', 'ఒక్కటి', 'एक'],
    2: ['two', 'do', 'rendu', 'రెండు', 'दो'],
    3: ['three', 'teen', 'tin', 'moodu', 'మూడు', 'तीन'],
    4: ['four', 'char', 'chaar', 'naalugu', 'nalugu', 'నాలుగు', 'चार'],
    5: ['five', 'panch', 'paanch', 'aidu', 'ఐదు', 'అయిదు', 'पांच', 'पाँच'],
    6: ['six', 'chhe', 'chah', 'chhah', 'aaru', 'ఆరు', 'छह', 'छः', 'छे'],
    7: ['seven', 'saat', 'edu', 'ఏడు', 'सात'],
    8: ['eight', 'aath', 'enimidi', 'ఎనిమిది', 'आठ'],
    9: ['nine', 'nau', 'tommidi', 'తొమ్మిది', 'नौ']
  };
  const SPOKEN = {
    en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'],
    hi: ['शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ'],
    te: ['సున్న', 'ఒకటి', 'రెండు', 'మూడు', 'నాలుగు', 'ఐదు', 'ఆరు', 'ఏడు', 'ఎనిమిది', 'తొమ్మిది']
  };
  const WORD2DIGIT = {};
  Object.keys(DIGIT_WORDS).forEach((d) =>
    DIGIT_WORDS[d].forEach((w) => { WORD2DIGIT[normalize(w)] = Number(d); }));

  const toSet = (arr) => new Set(arr.map((w) => normalize(w)));
  const DOUBLE = { double: 2, dabal: 2, 'డబుల్': 2, 'डबल': 2, triple: 3, 'ట్రిపుల్': 3, 'ट्रिपल': 3 };
  const FILLER = toSet(['is', 'my', 'number', 'nambar', 'aadhaar', 'aadhar', 'mobile', 'phone', 'account',
    'bank', 'the', 'it', 'and', 'mera', 'meri', 'hai', 'naa', 'ka', 'ki', 'నా', 'నంబర్', 'నెంబర్', 'మొబైల్',
    'ఆధార్', 'ఉంది', 'ఇది', 'ఖాతా', 'मेरा', 'नंबर', 'नम्बर', 'है', 'आधार', 'मोबाइल', 'खाता', 'यह', 'ये']);
  const LAKH = toSet(['lakh', 'lakhs', 'lac', 'lacs', 'లక్ష', 'లక్షలు', 'लाख']);
  const THOUSAND = toSet(['thousand', 'hazar', 'hazaar', 'వేలు', 'వెయ్యి', 'हजार', 'हज़ार']);
  const TEN = toSet(['ten', 'das', 'padi', 'పది', 'दस']);
  // Anything that makes an amount ambiguous: we refuse to guess.
  const AMBIGUOUS_NUM = toSet(['half', 'aadha', 'adha', 'సగం', 'आधा', 'hundred', 'sau', 'వంద', 'सौ',
    'crore', 'కోటి', 'करोड़', 'eleven', 'twelve', 'fifteen', 'twenty', 'thirty', 'forty', 'fifty', 'sixty',
    'seventy', 'eighty', 'ninety', 'bees', 'pachas', 'ఇరవై', 'యాభై', 'बीस', 'पचास']);

  // ---------- reading numbers back ----------
  function spokenDigits(value, lang) {
    const words = SPOKEN[lang] || SPOKEN.en;
    return String(value).split('').map((ch) => (/\d/.test(ch) ? words[Number(ch)] : ch)).join(', ');
  }
  function group(value, n) {
    return String(value).replace(new RegExp('(.{' + n + '})(?=.)', 'g'), '$1 ');
  }
  function fmtINR(n) { return Number(n).toLocaleString('en-IN'); }

  // ---------- parsing digit / id sequences ----------
  // Never guesses: any unknown word makes the result not ok.
  function parseSeq(text, opts) {
    opts = opts || {};
    const toks = normalize(text).split(' ').filter(Boolean);
    let out = '';
    let mult = 1;
    const bad = [];
    for (const tok of toks) {
      if (DOUBLE[tok]) { mult = DOUBLE[tok]; continue; }
      if (/^\d+$/.test(tok)) { out += tok.length === 1 ? tok.repeat(mult) : tok; mult = 1; continue; }
      if (WORD2DIGIT[tok] !== undefined) { out += String(WORD2DIGIT[tok]).repeat(mult); mult = 1; continue; }
      if (FILLER.has(tok)) continue;
      if (opts.letters && /^[a-z]$/.test(tok)) { out += tok.toUpperCase(); mult = 1; continue; }
      if (opts.typed && /^[a-z0-9]+$/.test(tok)) { out += tok.toUpperCase(); mult = 1; continue; }
      bad.push(tok);
    }
    return { value: out, bad: bad, ok: bad.length === 0 && out.length > 0 };
  }

  // "2 lakh", "రెండు లక్షలు", "250000". Returns {ok, value}. Refuses vague input.
  // A monthly figure is not a yearly income. Never store it as one.
  const MONTHLY = toSet(['month', 'monthly', 'mth', 'per month', 'mah', 'mahina', 'mahine', 'maheena',
    'maheen', 'nela', 'nelaki', 'nelaku', 'nelalo', 'p m', 'pm']);
  const MONTHLY_INDIC = ['माह', 'महीना', 'महीने', 'प्रति माह', 'నెల', 'నెలకు', 'ప్రతి నెల'];
  function isMonthly(text) {
    const n = normalize(text);
    const padded = ' ' + n + ' ';
    for (const w of MONTHLY) { if (padded.includes(' ' + w + ' ')) return true; }
    return MONTHLY_INDIC.some((w) => n.includes(normalize(w)));
  }
  // "dedh lakh" (1.5) and "dhai lakh" (2.5) are common spoken forms.
  const FRACTION = {};
  [['dedh', 1.5], ['dedha', 1.5], ['dhedh', 1.5], ['डेढ़', 1.5], ['डेढ', 1.5], ['ఒకటిన్నర', 1.5],
    ['dhai', 2.5], ['dhaai', 2.5], ['ढाई', 2.5], ['రెండున్నర', 2.5]].forEach((pair) => {
    FRACTION[normalize(pair[0])] = pair[1];
  });

  // ---------- reading numbers back ----------
  // Money is read as "1 lakh 50 thousand", not as a string of digits.
  const AMOUNT_UNITS = {
    en: ['lakh', 'thousand'],
    hi: ['लाख', 'हज़ार'],
    te: ['లక్ష', 'వేలు']
  };
  function spokenAmount(value, lang) {
    const n = Math.round(Number(value));
    if (!(n > 0)) return String(value);
    const units = AMOUNT_UNITS[lang] || AMOUNT_UNITS.en;
    const lakh = Math.floor(n / 100000);
    const thousand = Math.floor((n % 100000) / 1000);
    const rest = n % 1000;
    const parts = [];
    if (lakh) parts.push(lakh + ' ' + units[0]);
    if (thousand) parts.push(thousand + ' ' + units[1]);
    if (rest) parts.push(String(rest));
    return parts.join(' ');
  }

  // ---------- parsing digit / id sequences ----------
  // Never guesses: any unknown word makes the result not ok.
  function parseAmount(text) {
    let s = String(text).toLowerCase();
    s = s.replace(/[\u0966-\u096F]/g, (c) => String(c.charCodeAt(0) - 0x0966));
    s = s.replace(/[\u0C66-\u0C6F]/g, (c) => String(c.charCodeAt(0) - 0x0C66));
    s = s.replace(/(\d),(?=\d)/g, '$1');
    if (isMonthly(text)) return { ok: false, monthly: true };
    const toks = normalize(s).split(' ').filter(Boolean);
    if (toks.some((t) => AMBIGUOUS_NUM.has(t))) return { ok: false };
    // "dedh lakh" / "dhai lakh": a half needs a clear unit, otherwise refuse.
    const frac = toks.map((t) => FRACTION[t]).find((v) => v !== undefined);
    if (frac !== undefined) {
      const units = toks.filter((t) => LAKH.has(t) || THOUSAND.has(t));
      const extraNums = toks.filter((t) => /^\d+(?:\.\d+)?$/.test(t) || WORD2DIGIT[t] !== undefined || TEN.has(t));
      // One unit and no extra number: "dedh lakh". "dedh lakh 50 thousand" is ambiguous, so refuse.
      if (units.length !== 1 || extraNums.length) return { ok: false };
      const halfValue = Math.round(frac * (LAKH.has(units[0]) ? 100000 : 1000));
      return { ok: true, value: halfValue };
    }
    let mult = 1;
    toks.forEach((t) => { if (LAKH.has(t)) mult = 100000; else if (THOUSAND.has(t)) mult = 1000; });
    const nums = (s.match(/\d+(?:\.\d+)?/g) || []).map(Number);
    const words = toks.filter((t) => WORD2DIGIT[t] !== undefined || TEN.has(t))
      .map((t) => (TEN.has(t) ? 10 : WORD2DIGIT[t]));
    const all = nums.length ? nums : words;
    if (all.length !== 1) return { ok: false };
    const value = Math.round(all[0] * mult);
    if (mult === 1 && value < 1000) return { ok: false };
    if (!(value > 0) || value > 100000000) return { ok: false };
    return { ok: true, value: value };
  }

  // ---------- choices ----------
  function lev(a, b) {
    const m = a.length, n = b.length;
    const d = Array.from({ length: m + 1 }, (_, i) => [i].concat(new Array(n).fill(0)));
    for (let j = 0; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
    }
    return d[m][n];
  }
  // options: [{id, syn:[...]}] -> ids that clearly match
  function matchOptions(text, options) {
    const n = normalize(text, { collapse: true });
    const padded = ' ' + n + ' ';
    return options.filter((o) => o.syn.some((s) => {
      const ns = normalize(s, { collapse: true });
      if (!ns) return false;
      if (isAscii(ns)) return padded.includes(' ' + ns + ' ');
      // Hindi and Telugu words: the recogniser may or may not put a space inside them ("एस सी" / "एससी")
      return n.includes(ns) || n.replace(/ /g, '').includes(ns.replace(/ /g, ''));
    })).map((o) => o.id);
  }
  // near misses (one typo away) -> up to 3 ids, best first
  function fuzzy(text, options) {
    const toks = normalize(text, { collapse: true }).split(' ').filter((t) => t.length >= 4);
    const scored = [];
    options.forEach((o) => {
      let best = 99;
      o.syn.forEach((s) => {
        const ns = normalize(s, { collapse: true });
        if (ns.length < 4 || ns.includes(' ')) return;
        const allowed = ns.length >= 7 ? 2 : 1;
        toks.forEach((t) => { const d = lev(t, ns); if (d <= allowed && d < best) best = d; });
      });
      if (best < 99) scored.push({ id: o.id, d: best });
    });
    return scored.sort((a, b) => a.d - b.d).slice(0, 3).map((x) => x.id);
  }

  // ---------- yes / no ----------
  const YES = toSet(['yes', 'yeah', 'yep', 'correct', 'right', 'sahi', 'haan', 'han', 'ha', 'ji', 'ok', 'okay',
    'avunu', 'avnu', 'sare', 'అవును', 'సరే', 'సరైనది', 'సరి', 'హాన్', 'हाँ', 'हां', 'हा', 'सही', 'ठीक', 'जी', 'येस', 'ओके']);
  const NO = toSet(['no', 'nope', 'wrong', 'back', 'galat', 'nahi', 'nahin', 'kadu', 'kaadu', 'tappu', 'తప్పు', 'కాదు',
    'గలత్', 'గలత', 'गलत', 'नहीं', 'नही', 'नो']);
  const tokensOf = (t) => normalize(t).split(' ').filter(Boolean);
  // near-misses of a few longer yes words (e.g. "okey", "correct" with a typo). Short words stay exact.
  const FUZZY_YES = ['okay', 'correct', 'avunu', 'haan'];
  // a negation next to a yes word means no: "not correct", "isn't right", "galat hai", "nahi sahi"
  const NEGATE = toSet(['not', 'no', 'never', 'nahi', 'nahin', 'galat', 'wrong', 'incorrect', 'isnt', 'isn', 'dont', 'nope']);
  const isYes = (t) => {
    const toks = tokensOf(t);
    if (toks.some((x) => NEGATE.has(x))) return false;
    return toks.some((x) => YES.has(x) || (x.length >= 4 && FUZZY_YES.some((w) => lev(x, w) <= 1)));
  };
  // ---------- saying "no" to a confirmation ----------
  // "not correct" contains "correct", so isYes alone would accept it. This check is used only by the
  // yes/no confirmation. It is deliberately not part of isNo, because isBackCommand reuses isNo.
  // Hindi: नहीं (not), गलत (wrong), सही नहीं / ठीक नहीं (not correct / not okay).
  // Telugu: కాదు (is not), తప్పు (wrong), సరికాదు (not correct).
  const NEGATION_ASCII = ['not', 'no', 'nope', 'never', 'incorrect', 'wrong', 'nahi', 'nahin',
    'galat', 'kadu', 'kaadu', 'tappu', 'sahi nahi', 'theek nahi', 'sari kadu'];
  const NEGATION_INDIC = ['नहीं', 'नही', 'गलत', 'सही नहीं', 'ठीक नहीं', 'కాదు', 'తప్పు', 'సరికాదు', 'సరి కాదు'];
  // "isn't" becomes "isn t" after normalising, so the two words are matched together.
  const APOSTROPHE_NO = /(?:^|\s)(?:isn|aren|doesn|don|wasn|weren|won|couldn|shouldn|wouldn|didn)\s+t(?:\s|$)/;
  function isNegation(text) {
    const n = normalize(text, { collapse: true });
    if (!n) return false;
    return hasAny(n, NEGATION_ASCII, NEGATION_INDIC) || APOSTROPHE_NO.test(' ' + n + ' ');
  }
  // isNo stays narrow, because isBackCommand reuses it. The confirmation uses isNegation (see below).
  const isNo = (t) => tokensOf(t).some((x) => NO.has(x));
  // "galat hai" as a command: short, no digits (so "mobile no 98..." is not a command)
  const isBackCommand = (t) => isNo(t) && tokensOf(t).length <= 3 && !/\d/.test(normalize(t));

  // ---------- asking to hear the last thing again ----------
  // English, Hindi (script and romanised) and Telugu. Matched as whole words or phrases.
  const REPEAT_ASCII = ['repeat', 'repeat again', 'again', 'once again', 'once more', 'say again', 'say it again',
    'read again', 'read it again', 'pardon', 'come again', 'phir', 'phir se', 'phir bolo', 'phir boliye', 'fir se',
    'dobara', 'dubara', 'dohrao', 'dohraiye', 'sunao', 'sunaiye', 'suna do', 'phir sunao'];
  const REPEAT_INDIC = ['फिर से', 'फिर', 'दोबारा', 'दुबारा', 'दोहराइए', 'दोहराओ', 'दोहराइये', 'सुनाइए', 'सुनाओ',
    'फिर बोलो', 'फिर बोलिए', 'మళ్ళీ', 'మళ్లీ', 'మరోసారి'];
  function isRepeatCommand(text) {
    const n = normalize(text, { collapse: true });
    const padded = ' ' + n + ' ';
    return REPEAT_ASCII.some((w) => padded.includes(' ' + normalize(w, { collapse: true }) + ' ')) ||
      REPEAT_INDIC.some((w) => n.includes(normalize(w)));
  }

  // ---------- state names: exact names, short forms, spelling slips ----------
  // Exact: a name is said in the text (\"I live in Telangana\"). Otherwise close spellings (one or two letters off).
  // Returns {ids, exact}; ids are the best matches, best first (at most 3).
  function matchState(text, options) {
    const n = normalize(text, { collapse: true });
    const padded = ' ' + n + ' ';
    const exact = options.filter((o) => o.syn.some((x) => {
      const ns = normalize(x, { collapse: true });
      return ns && padded.includes(' ' + ns + ' ');
    })).map((o) => o.id);
    if (exact.length) return { ids: exact, exact: true };
    const words = n.split(' ').filter(Boolean);
    const scored = [];
    options.forEach((o) => {
      let best = 99;
      o.syn.forEach((x) => {
        const ns = normalize(x, { collapse: true });
        if (ns.length < 3) return;                       // very short names only match exactly
        const k = ns.split(' ').length;
        const allowed = ns.length >= 6 ? 2 : 1;
        for (let size = Math.max(1, k - 1); size <= k + 1; size++) {
          for (let i = 0; i + size <= words.length; i++) {
            const d = lev(words.slice(i, i + size).join(' '), ns);
            if (d <= allowed && d < best) best = d;
          }
        }
      });
      if (best < 99) scored.push({ id: o.id, d: best });
    });
    scored.sort((a, b) => a.d - b.d);
    return { ids: scored.slice(0, 3).map((x) => x.id), exact: false };
  }
  // \"other\", \"not in the list\", \"doosra\", \"अन्य\" ...: the person wants to say or type a name
  const OTHER_ASCII = ['other', 'others', 'another', 'not listed', 'not in list', 'not in the list', 'doosra', 'dusra', 'anya'];
  const OTHER_INDIC = ['अन्य', 'दूसरा', 'दूसरे', 'सूची में नहीं', 'लिस्ट में नहीं'];
  function isOtherState(text) { return hasAny(text, OTHER_ASCII, OTHER_INDIC); }

  // ---------- switching the language by voice: "change to Hindi", "English ko change karo" ----------
  const CHANGE_ASCII = ['change', 'switch', 'karo', 'kar do', 'karo na', 'badlo', 'badal do', 'chenge'];
  const CHANGE_INDIC = ['बदलो', 'बदल दो', 'बदलिए', 'बदलें', 'बदल', 'चेंज', 'स्विच', 'करो', 'कर दो'];
  // The language named in a request to change it (\"hi\", \"en\", \"te\"), or null when the text is not such a request.
  function langSwitch(text) {
    const lg = langFromWord(text);
    if (!lg) return null;
    return hasAny(text, CHANGE_ASCII, CHANGE_INDIC) ? lg : null;
  }

  // ---------- changing the voice by voice: "change voice", "awaaz badlo", "आवाज़ बदलो" ----------
  const VOICE_WORDS_ASCII = ['voice', 'awaz', 'awaaz', 'vaani', 'swar'];
  const VOICE_WORDS_INDIC = ['आवाज़', 'आवाज', 'स्वर'];
  function isVoiceChange(text) {
    return hasAny(text, VOICE_WORDS_ASCII, VOICE_WORDS_INDIC) && hasAny(text, CHANGE_ASCII, CHANGE_INDIC);
  }

  // ---------- starting the conversation ----------
  const START = toSet(['start', 'starts', 'started', 'begin', 'go', 'lets', 'chalo', 'shuru', 'cheyyi',
    'cheyandi', 'ok', 'okay', 'sare', 'yes', 'haan', 'ji', 'modalupettu', 'prarambhinchu', 'prarambhinchandi']);
  const START_INDIC = ['ప్రారంభ', 'మొదలు', 'స్టార్ట్', 'సరే', 'ఓకే', 'शुरू', 'चलो', 'प्रारंभ', 'ठीक'];
  // "start" and similar, also with a small spelling slip ("strat", "begin" ...)
  function isStart(text) {
    const toks = tokensOf(text);
    if (toks.some((x) => START.has(x) || (x.length >= 5 && (lev(x, 'start') <= 2 || lev(x, 'begin') <= 2)))) return true;
    const n = normalize(text);
    return START_INDIC.some((w) => n.includes(normalize(w)));
  }

  // "telugu", "హిందీ", "english" ... -> 'te' | 'hi' | 'en' | null
  const LANG_ASCII = { te: ['telugu', 'telugoo'], hi: ['hindi', 'hindee'], en: ['english', 'angrezi', 'angreji', 'inglish'] };
  const LANG_INDIC = { te: ['తెలుగు'], hi: ['హిందీ', 'हिन्दी', 'हिंदी'], en: ['ఇంగ్లీష్', 'ఇంగ్లిష్', 'इंग्लिश', 'अंग्रेज़ी'] };
  function langFromWord(text) {
    const n = normalize(text);
    const toks = tokensOf(text);
    for (const l of ['te', 'hi', 'en']) {
      if (LANG_INDIC[l].some((w) => n.includes(normalize(w)))) return l;
      if (toks.some((x) => x.length >= 5 && LANG_ASCII[l].some((w) => lev(x, w) <= 1))) return l;
    }
    return null;
  }

  // ---------- speaking long text in pieces (so reading never stops halfway) ----------
  // Splits at sentence ends (. ! ? ; and the Hindi danda) and, for very long pieces, at commas.
  function splitChunks(text) {
    const parts = String(text == null ? '' : text).split(/(?<=[.!?;।॥])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
    const out = [];
    parts.forEach((p) => {
      if (p.length <= 160) out.push(p);
      else p.split(/(?<=,)\s+/).map((x) => x.trim()).filter(Boolean).forEach((x) => out.push(x));
    });
    return out;
  }

  // ---------- safety ----------
  const DANGER_ASCII = ['suicide', 'kill myself', 'kill me', 'want to die', 'i will die', 'rape', 'kidnap',
    'beating me', 'threatening me', 'bachao', 'aatmahatya', 'atmahatya', 'marna chahta', 'marna chahti',
    'mar jaunga', 'mar jaungi', 'jaan se maar', 'dhamki', 'chachipovali', 'chanipovali', 'champestanu',
    'champestaru', 'kapadandi', 'kaapadandi'];
  const DANGER_INDIC = ['ఆత్మహత్య', 'చచ్చిపోవాలి', 'చనిపోవాలి', 'చంపేస్తా', 'చంపేస్తారు', 'కాపాడండి',
    'కొడుతున్నారు', 'వేధిస్తున్నారు', 'బెదిరిస్తున్నారు', 'అత్యాచారం', 'आत्महत्या', 'मरना चाहता', 'मरना चाहती',
    'मर जाना चाहता', 'बचाओ', 'मार रहे', 'धमकी', 'बलात्कार', 'जान से मार'];
  const SCOPE_ASCII = ['job', 'jobs', 'naukri', 'naukari', 'vacancy', 'recruitment', 'court', 'lawyer', 'advocate',
    'fir', 'legal', 'bail', 'divorce', 'vakil', 'police case', 'land dispute', 'property dispute'];
  const SCOPE_INDIC = ['ఉద్యోగ', 'జాబ్', 'నౌకరి', 'కోర్టు', 'వకీలు', 'లాయర్', 'కేసు', 'బెయిల్',
    'नौकरी', 'जॉब', 'अदालत', 'कोर्ट', 'वकील', 'मुकदमा', 'तलाक'];
  function hasAny(text, ascii, indic) {
    const n = normalize(text);
    const padded = ' ' + n + ' ';
    return ascii.some((w) => padded.includes(' ' + w + ' ')) || indic.some((w) => n.includes(normalize(w)));
  }
  const isDanger = (t) => hasAny(t, DANGER_ASCII, DANGER_INDIC);
  const isOutOfScope = (t) => hasAny(t, SCOPE_ASCII, SCOPE_INDIC);

  // ---------- which language did the user use? ----------
  const HI_M = new Set(['haan', 'han', 'nahi', 'nahin', 'galat', 'hai', 'mera', 'meri', 'naam', 'kya', 'sahi',
    'chahiye', 'mujhe', 'aap', 'hoon', 'main', 'mein', 'se', 'ko']);
  const TE_M = new Set(['avunu', 'avnu', 'kaadu', 'kadu', 'sare', 'nenu', 'naa', 'naaku', 'meeru', 'enti',
    'cheppandi', 'ledu', 'kavali', 'tappu', 'ela', 'undi', 'unnanu']);
  const LOAN = new Set(['scholarship', 'form', 'certificate', 'course', 'courses', 'aadhaar', 'aadhar', 'inter',
    'diploma', 'btech', 'engineering', 'nursing', 'degree', 'iti', 'oc', 'bc', 'sc', 'st', 'ap', 'ts', 'lakh',
    'income', 'mobile', 'number', 'bank', 'account', 'ok', 'okay', 'start', 'andhra', 'pradesh', 'telangana']);
  function detectLang(text) {
    if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
    if (/[\u0900-\u097F]/.test(text)) return 'hi';
    const real = normalize(text).split(' ')
      .filter((t) => /^[a-z]{2,}$/.test(t) && !LOAN.has(t) && WORD2DIGIT[t] === undefined);
    if (!real.length) return null;
    let hi = 0, te = 0;
    real.forEach((t) => { if (HI_M.has(t)) hi++; if (TE_M.has(t)) te++; });
    if (hi > te) return 'hi';
    if (te > hi) return 'te';
    return hi === 0 ? 'en' : null;
  }

  const titleCase = (s) => s.replace(/\b[a-z]/g, (c) => c.toUpperCase());

  // A jobs/legal word inside a course sentence ("job oriented course") is still an education answer.
  const EDUCATION_ASCII = ['course', 'courses', 'study', 'studies', 'studying', 'college', 'school',
    'scholarship', 'scholarships', 'exam', 'exams', 'entrance', 'admission', 'admissions', 'degree',
    'diploma', 'inter', 'iti', 'btech', 'polytechnic', 'padhai', 'padhna', 'chaduvu'];
  const EDUCATION_INDIC = ['కోర్సు', 'కోర్స్', 'చదువు', 'చదవాలి', 'పరీక్ష', 'కళాశాల', 'స్కాలర్షిప్',
    'कोर्स', 'पढ़ाई', 'पढ़ना', 'परीक्षा', 'कॉलेज', 'स्कॉलरशिप'];
  function isEducationText(text) { return hasAny(text, EDUCATION_ASCII, EDUCATION_INDIC); }
  // True only when the sentence asks for jobs/legal help and is not about a course.
  function isScopeRefusal(text) { return isOutOfScope(text) && !isEducationText(text); }

  // ---------- which language did the user use? ----------
  const api = {
    normalize, DIGIT_WORDS, SPOKEN, WORD2DIGIT, spokenDigits, spokenAmount, group, fmtINR, parseSeq, parseAmount,
    isMonthly, isNegation, isEducationText, isScopeRefusal,
    matchOptions, fuzzy, lev, isYes, isNo, isBackCommand, isDanger, isOutOfScope, detectLang, titleCase,
    isStart, langFromWord, splitChunks, isRepeatCommand, matchState, isOtherState, langSwitch, isVoiceChange
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HaqLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);

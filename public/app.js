/* Haq Saathi - app controller. Continuous voice agent: greets, asks, listens, reads back, and keeps going.
   All answers live in memory for this session only. */
(function () {
  'use strict';
  const L = window.HaqLogic, D = window.HaqData, T = window.HaqI18n;
  // Telugu is not available in this prototype (the browser on the device cannot hear or speak it,
  // and it needs an API key). English and Hindi are the offered languages.
  const LANGS = ['hi', 'en'];
  const BCP = { te: 'te-IN', hi: 'hi-IN', en: 'en-IN' };
  const LANG_NAME = { te: 'తెలుగు', hi: 'हिन्दी', en: 'English' };
  // Greeting: Namaste / Namaskar / Welcome, in each language.
  const GREETING = [
    { lang: 'hi', text: 'नमस्ते। नमस्कार। स्वागत है।' },
    { lang: 'en', text: 'Namaste. Namaskar. Welcome.' }
  ];
  const LISTEN_PHASES = ['welcome', 'teoff', 'name', 'ask', 'options', 'confirm'];
  // The language question, said once in each language.
  const langAskItems = () => [
    { lang: 'en', text: T.get('en', 'langAsk') },
    { lang: 'hi', text: T.get('hi', 'langAsk') }
  ];
  // Words people put in front of their name ("my name is Ravi").
  const NAME_PREFIX = /^(my name is|name is|i am|i m|this is|naa name is|naa peru|na peru|నా పేరు|నేను|mera naam|mera nam|मेरा नाम है|मेरा नाम|मैं)\s+/i;
  const NO_SPEECH_LIMIT = 3;
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const SYN = ('speechSynthesis' in window) ? window.speechSynthesis : null;

  const state = {
    phase: 'welcome',         // welcome | name | ask | options | confirm | summary | nomatch | stopped
    stage: 'intro',           // intro (before Start) | lang (asking the language) | name (asking first name)
    firstName: '',
    lang: 'en', counts: { te: 0, hi: 0, en: 0 },
    i: 0, answers: {}, pending: null, candidates: [], note: null, heard: '',
    listening: false, speaking: false, auto: false, noSpeech: 0,
    copied: false, lastSpeech: null, partial: '',   // partial: digits said so far (a number said in parts)
    micClosedAt: 0, needsTap: false, pendingSpeech: null, numberSince: 0,
    nameConfirm: false, voiceIdx: { en: 0, hi: 0 }, speakWaits: 0
  };
  let rec = null;
  let speakGen = 0;             // bumps on every new speech or interrupt; old queues stop
  let listenTimer = null;
  const NUMBER_WAIT = 15000;    // a number answer: 15 seconds of silence before the app gives up on it
  const NUMBER_DONE = 1000;     // a complete number: 1 second for any extra digits, then it is taken

  const t = (key, vars) => T.get(state.lang, key, vars);
  const step = () => D.STEPS[state.i];
  const stepOptions = (s) => (typeof s.options === 'function' ? s.options(state.answers) : s.options || []);

  // ---------- language: reply in the language used most ----------
  function setLang(l) {
    state.lang = l;
    state.counts = { te: 0, hi: 0, en: 0 };
    state.counts[l] = 1;
    render();
  }

  // ---------- speaking (queued, in short pieces, so long lists are read to the end) ----------
  function voicesFor(prefix) {
    if (!SYN) return [];
    return SYN.getVoices().filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(prefix));
  }
  function pickVoice(code) {
    const want = code.slice(0, 2).toLowerCase();
    const list = voicesFor(want);
    if (!list.length) return null;
    return list[(state.voiceIdx[want] || 0) % list.length];
  }
  // Speaks a list of {text, lang} items in order. Same path as the greeting.
  // If a line does not start by itself, the screen shows a "Tap to hear" button. Tapping it speaks
  // the same items from the tap, which is exactly how the greeting starts.
  function speakItems(items, onDone) {
    if (!SYN) { if (onDone) onDone(); return; }
    stopMic();
    const gen = ++speakGen;
    state.lastSpeech = items;                              // for the Repeat button
    state.needsTap = false;
    try { SYN.cancel(); SYN.resume(); } catch (e) { /* not supported: speaking just stays off */ }
    const chunks = [];
    items.forEach((it) => L.splitChunks(it.text).forEach((c) => chunks.push({ text: c, lang: it.lang || state.lang })));
    if (!chunks.length) { if (onDone) onDone(); return; }
    state.speaking = true; setMic();
    let i = 0;
    const next = () => {
      if (gen !== speakGen) return;                        // interrupted or replaced
      if (i >= chunks.length) {
        state.speaking = false; setMic();
        if (onDone) onDone();
        return;
      }
      speakChunk(chunks[i++], (ok) => {
        if (gen !== speakGen) return;
        if (ok) return setTimeout(next, 60);          // a short gap: Chrome can drop a line that starts at once
        // the line did not start: stop, keep the mic closed, and offer a tap to hear it
        state.speaking = false; state.needsTap = true;
        state.pendingSpeech = { items: items, onDone: onDone };
        setMic(); render();
      });
    };
    // Chrome can drop a line that starts in the same instant as the last cancel: a short pause avoids that.
    const wait = Math.max(150, 800 - (Date.now() - state.micClosedAt));
    setTimeout(next, wait);
  }
  // Chrome can drop an utterance that nothing refers to any more, so the ones in progress are held here.
  const inFlight = new Set();
  // Speaks one short piece. A piece that does not start is spoken once more; only then does the screen offer "Tap to hear".
  function speakChunk(c, done) {
    const code = BCP[c.lang] || BCP.en;
    const len = c.text.length;
    const attempt = (n) => {
      const u = new SpeechSynthesisUtterance(c.text);
      u.lang = code; u.rate = 0.9;
      const v = pickVoice(code);
      if (v) u.voice = v;
      inFlight.add(u);
      let settled = false, started = false, timer = null;
      const finish = (ok) => {
        if (settled) return;
        settled = true; clearTimeout(timer); inFlight.delete(u);
        done(ok);
      };
      const endGuard = () => { clearTimeout(timer); timer = setTimeout(() => finish(true), 20000 + len * 120); };
      // did it start within 5 seconds? Phones can be slow to start speaking, so a line that is still starting is not cancelled.
      timer = setTimeout(() => {
        if (settled) return;
        if (!started && SYN.speaking) { started = true; return endGuard(); }   // it is speaking; the start event came late
        if (!started) {
          settled = true; inFlight.delete(u);
          if (n < 2) return setTimeout(() => attempt(n + 1), 200);
          try { SYN.cancel(); } catch (e) { /* ignore */ }
          return done(false);
        }
        endGuard();
      }, 5000);
      u.onstart = () => { started = true; endGuard(); };
      u.onend = () => finish(true);
      u.onerror = (e) => {
        const kind = e && e.error;
        if (kind === 'interrupted' || kind === 'canceled') return finish(true);   // our own stop
        if (started) return finish(true);                                          // it was speaking: go on
        finish(false);
      };
      try { SYN.resume(); } catch (e) { /* ignore */ }
      SYN.speak(u);
    };
    attempt(1);
  }
  function hearPending() {
    const p = state.pendingSpeech;
    state.needsTap = false; state.pendingSpeech = null;
    if (p) speakItems(p.items, p.onDone || afterSpeech);
  }
  function repeatSpeech() {
    if (state.lastSpeech && state.lastSpeech.length) speakItems(state.lastSpeech, afterSpeech);
  }
  function say(text, l) {
    speakItems([{ text: text, lang: l || state.lang }], afterSpeech);
  }
  function stopSpeaking() {
    speakGen += 1;
    if (SYN) SYN.cancel();
    state.speaking = false;
    setMic();
  }
  // a warning: shown on screen and read aloud, then the mic opens again
  function warn(text) {
    state.note = { kind: 'warn', text: text };
    render();
    say(text);
  }

  // Close the microphone before the app speaks or handles an answer (typed, tapped or spoken).
  function stopMic() {
    if (rec && state.listening) {
      try { rec.abort(); } catch (e) { /* already closed */ }
      state.listening = false;
    }
    state.micClosedAt = Date.now();
  }

  // ---------- continuous listening ----------
  function afterSpeech() { scheduleListen(500); }
  function scheduleListen(delay) {
    if (!SR) return;                                 // no voice here: typing only, no loop
    clearTimeout(listenTimer);
    listenTimer = setTimeout(() => {
      if (!state.auto || state.speaking || state.listening) return;
      if (!LISTEN_PHASES.includes(state.phase)) return;
      startListening();
    }, delay == null ? 500 : delay);
  }
  function startListening() {
    if (!SR) { state.auto = false; return; }
    const session = state.session;                 // a session that ends after Start over is ignored
    if (state.listening || state.speaking) return;
    // the voice is still speaking: the microphone waits, but only for a few seconds (some phones keep the flag on)
    if (SYN && SYN.speaking && state.speakWaits < 10) { state.speakWaits += 1; return scheduleListen(300); }
    state.speakWaits = 0;
    rec = new SR();
    rec.lang = BCP[state.lang];
    rec.interimResults = true;
    rec.maxAlternatives = 3;
    rec.continuous = true;                 // keep listening through short pauses
    // a number answer (phone, Aadhaar, certificate, bank) is not cut off by pauses: it waits for the full number
    const st = state.phase === 'ask' ? step() : null;
    const numStep = !!st && (st.type === 'digits' || st.type === 'id');
    let text = '', conf = 0, alts = [], final = null, error = null, silence = null, cap = null;
    const submit = (opts) => {
      clearTimeout(silence); clearTimeout(cap);
      if (!text.trim()) return;
      final = { alts: alts.length ? alts : [{ t: text.trim(), c: conf }], conf: conf, giveUp: !!(opts && opts.giveUp) };
      try { rec.stop(); } catch (e) { /* already closed */ }
    };
    rec.onstart = () => { state.listening = true; setMic(); cap = setTimeout(submit, numStep ? 60000 : 20000); };
    rec.onresult = (e) => {
      const all = Array.from(e.results);
      text = all.map((r) => r[0].transcript).join(' ');
      const last = all[all.length - 1];
      conf = last[0].confidence || conf;
      // alternatives: the same phrase with each other guess for the newest part of it
      const head = all.slice(0, -1).map((r) => r[0].transcript).join(' ');
      alts = Array.from(last).map((a) => ({ t: (head + ' ' + a.transcript).replace(/\s+/g, ' ').trim(), c: a.confidence || 0 }));
      state.heard = text.trim();
      renderHeard();
      if (numStep) {
        state.numberSince = Date.now();
        clearTimeout(silence);
        const r = parseStep(st, text.trim(), { source: 'voice', alts: alts, conf: conf });
        if (r.ok) silence = setTimeout(submit, NUMBER_DONE);                       // complete: 1 s for extra digits
        else if (r.partial) {                                                       // part: show it, wait for the rest
          state.note = { kind: 'info', text: t('partialDigits', { got: r.partial.length, need: st.min === st.max ? st.min : st.min + '-' + st.max }) };
          render();
          silence = setTimeout(() => submit({ giveUp: true }), NUMBER_WAIT);
        }
        else if (last.isFinal) submit();                                            // wrong: say so now
        else silence = setTimeout(() => submit({ giveUp: true }), NUMBER_WAIT);
        return;
      }
      // every other answer: the answer is sent after 1 full second of silence
      clearTimeout(silence);
      silence = setTimeout(submit, 1000);
    };
    rec.onerror = (e) => { error = e.error; };
    rec.onend = () => {
      if (session !== state.session) return;       // this session belongs to before Start over
      clearTimeout(silence); clearTimeout(cap);
      state.listening = false; state.micClosedAt = Date.now(); setMic();
      if (final) {
        state.noSpeech = 0;
        return handleInput(final.alts[0].t, { source: 'voice', alts: final.alts, conf: final.conf, giveUp: final.giveUp });
      }
      if (error === 'not-allowed' || error === 'service-not-allowed') { state.auto = false; return warn(t('micDenied')); }
      if (error === 'aborted') return;               // we stopped it on purpose
      if (error === 'network') { state.auto = false; return warn(t('netErr')); }
      if (error === 'language-not-supported' || error === 'bad-grammar') {
        state.auto = false;
        return warn(t('langNoMic'));
      }
      if (numStep) {
        // the browser stops listening by itself after a while: keep what was heard, and listen again
        if (text.trim()) return handleInput(text.trim(), { source: 'voice', alts: alts, conf: conf });
        if (Date.now() - state.numberSince >= NUMBER_WAIT) {
          return numberAgain(state.partial ? t('shortRedo', { got: state.partial.length, digits: L.spokenDigits(state.partial, state.lang) }) : t('nothingHeard'));
        }
        return scheduleListen(200);
      }
      state.noSpeech += 1;
      if (state.noSpeech >= NO_SPEECH_LIMIT) {
        state.noSpeech = 0; state.auto = false;
        return warn(t('noSpeechTap'));
      }
      scheduleListen(400);                           // quiet retry: just listen again
    };
    try { rec.start(); } catch (e) { state.auto = false; warn(t('noVoice')); }
  }
  // the big round button: tap to start, tap while listening to stop, tap while speaking to interrupt
  function onMic() {
    if (state.phase === 'welcome' && state.stage === 'intro') return startIntro();
    if (!SR) return;
    if (state.listening) { state.auto = false; try { rec.stop(); } catch (e) { /* already stopped */ } return; }
    if (state.speaking) stopSpeaking();
    state.auto = true; state.noSpeech = 0;
    startListening();
  }

  // ---------- describing a stored value ----------
  function describe(s, val) {
    switch (s.type) {
      case 'choice': {
        const o = stepOptions(s).find((x) => x.id === val);
        const d = o ? o.label[state.lang] : String(val);
        return { display: d, spoken: d };
      }
      case 'amount': return { display: '₹' + L.fmtINR(val), spoken: L.spokenAmount(val, state.lang) };
      case 'digits': return { display: L.group(val, s.group || 4), spoken: L.spokenDigits(val, state.lang) };
      case 'id': return { display: val.split('').join(' '), spoken: L.spokenDigits(val, state.lang) };
      default: return { display: val, spoken: val };
    }
  }

  // ---------- parsing what the person said ----------
  // The recogniser may offer several guesses. A guess is used only if it passes the checks; a guess is never invented.
  function alternatives(text, meta) {
    const out = [text];
    (meta.alts || []).forEach((a) => { const v = (a.t || '').trim(); if (v && !out.includes(v)) out.push(v); });
    return out;
  }
  // One digit or id answer. Length and format are checked; a short digit answer is kept as partial (said in parts).
  function parseNumber(s, text, prefix, typed) {
    const r = L.parseSeq(text, { letters: s.type === 'id', typed: typed });
    if (!r.ok) return { unclear: true };
    const full = (prefix || '') + r.value;
    if (full.length < s.min) return { partial: full };
    if (s.type === 'digits' && full.length > s.max) return { unclear: true, lenOff: { got: full.length, need: s.min === s.max ? s.min : s.min + '-' + s.max } };
    if (s.valid && !s.valid.test(full)) return { unclear: true, invalid: true };
    return { ok: true, value: full };
  }
  function uniq(arr) { return arr.filter((v, i) => arr.indexOf(v) === i); }
  function parseStep(s, text, meta) {
    const typed = meta.source === 'typed';
    if (s.type === 'choice') {
      const opts = stepOptions(s);
      const m = L.matchOptions(text, opts);
      if (m.length === 1) return { ok: true, value: m[0] };
      if (m.length > 1) return { candidates: m.slice(0, 3).map((id) => ({ value: id })) };
      const f = L.fuzzy(text, opts);
      if (f.length) return { candidates: f.map((id) => ({ value: id })) };
      return { unclear: true };
    }
    if (s.type === 'amount') {
      const parsed = alternatives(text, meta).map((x) => L.parseAmount(x));
      const vals = uniq(parsed.filter((r) => r.ok).map((r) => r.value));
      if (parsed.some((r) => r.monthly)) return { monthly: true };
      if (vals.length === 1) return { ok: true, value: vals[0] };
      if (vals.length > 1) return { candidates: vals.slice(0, 3).map((v) => ({ value: v })) };
      return { unclear: true };
    }
    if (s.type === 'text') {
      const clean = text.replace(/\s+/g, ' ').trim();
      if (clean.length < 2 || /\d/.test(clean)) return { unclear: true };
      const seen = [];
      (meta.alts || []).forEach((a) => {
        const v = L.titleCase(a.t.replace(/\s+/g, ' ').trim());
        if (v && !seen.includes(v)) seen.push(v);
      });
      if (meta.source === 'voice' && seen.length > 1 && meta.conf > 0 && meta.conf < 0.75) {
        return { candidates: seen.slice(0, 3).map((v) => ({ value: v })) };
      }
      return { ok: true, value: L.titleCase(clean) };
    }
    // digits and ids: no confidence gate; each guess must pass the checks, and one clear result is used
    const prefix = state.partial;
    const values = [];
    let partial = null, fail = null;
    alternatives(text, meta).forEach((tx, idx) => {
      let r = parseNumber(s, tx, prefix, typed);
      if (!r.ok && prefix && !r.partial) {        // the whole number said again, not the rest of it
        const again = parseNumber(s, tx, '', typed);
        if (again.ok) r = again;
      }
      if (r.ok) { if (!values.includes(r.value)) values.push(r.value); return; }
      if (r.partial && idx === 0) partial = r.partial;
      if (!fail) fail = r;
    });
    if (values.length === 1) return { ok: true, value: values[0] };
    if (values.length > 1) return { candidates: values.slice(0, 3).map((v) => ({ value: v })) };
    if (partial) return { partial: partial };
    return fail || { unclear: true };
  }

  // ---------- flow ----------
  // Opening: greeting in three languages, then the language question. Starts the voice agent.
  function startIntro() {
    state.stage = 'lang'; state.phase = 'welcome'; state.auto = true; state.noSpeech = 0;
    state.note = { kind: 'info', text: GREETING.map((g) => g.text).join('  ·  ') };
    render();
    speakItems(GREETING.concat(langAskItems()), afterSpeech);
  }
  // After a language is chosen: ask the first name, in that language.
  function askName() {
    state.phase = 'name'; state.stage = 'name'; state.note = null; state.nameConfirm = false;
    render();
    say(t('nameQ'));
  }
  // The first name is saved and greeted, then the questions begin.
  function handleName(text) {
    const clean = text.replace(/\s+/g, ' ').replace(NAME_PREFIX, '').replace(/[.!?,]+$/, '').trim();
    if (clean.length < 2 || clean.length > 30 || /\d/.test(clean)) return warn(t('nameAgain'));
    state.firstName = L.titleCase(clean);
    nameConfirmAsk();
  }
  function beginQuestions() {
    state.i = 0; state.answers = {}; state.heard = ''; state.auto = true;
    ask({ kind: 'info', text: t('hiName', { name: state.firstName }) });
  }
  function ask(note) {
    const s = step();
    if (s.id === 'pick' && !D.matchScholarships(state.answers).length) return noMatch();
    state.phase = 'ask'; state.pending = null; state.candidates = []; state.note = note || null; state.partial = ''; state.numberSince = Date.now();
    const items = [];
    if (note) items.push({ text: note.text, lang: state.lang });
    if (s.id === 'pick') {
      const sch = D.matchScholarships(state.answers);
      const cou = D.matchCourses(state.answers);
      items.push({ text: t('found', { c: cou.length, s: sch.length }), lang: state.lang });
      items.push({ text: t('schTitle') + '.', lang: state.lang });
      sch.forEach((x, i) => items.push({ text: (i + 1) + '. ' + x.name[state.lang] + '. ' + x.info[state.lang] + '.', lang: state.lang }));
      items.push({ text: t('coursesTitle') + '.', lang: state.lang });
      cou.forEach((c, i) => items.push({ text: (i + 1) + '. ' + c.name[state.lang] + '. ' + c.info[state.lang] + '.', lang: state.lang }));
    }
    items.push({ text: s.q[state.lang], lang: state.lang });
    if (s.type === 'choice' && s.id !== 'state' && s.id !== 'pick') {
      items.push({ text: stepOptions(s).map((o) => o.label[state.lang]).join(', ') + '.', lang: state.lang });
    }
    items.push({ text: t('example', { ex: s.ex[state.lang] }), lang: state.lang });   // only the chosen language
    render();
    speakItems(items, afterSpeech);
  }
  function noMatch() {
    state.phase = 'nomatch'; state.note = null;
    render();
    say(t('noMatch'));
  }
  function toConfirm(value) {
    state.pending = { value: value }; state.phase = 'confirm'; state.note = null;
    const d = describe(step(), value);
    render();
    say(t('confirmQ', { v: step().label[state.lang] + ': ' + d.spoken }));
  }
  function toOptions(cands) {
    state.candidates = cands; state.phase = 'options'; state.note = null;
    const names = cands.map((c) => describe(step(), c.value).spoken);
    const list = names.length > 1 ? names.slice(0, -1).join(', ') + t('or') + names[names.length - 1] : names[0];
    render();
    say(t('didYouMean', { list: list }));
  }
  function commit() {
    if (state.nameConfirm) return nameYes();
    const s = step();
    state.answers[s.id] = state.pending.value;
    state.pending = null; state.heard = '';
    state.i += 1;
    if (state.i >= D.STEPS.length) return finish();
    let note = null;
    if (step().id === 'name') {
      const sch = D.SCHOLARSHIPS.find((x) => x.id === state.answers.pick);
      note = { kind: 'info', text: t('formIntro', { name: sch.name[state.lang] }) };
    }
    ask(note);
  }
  // A number answer that is wrong, too short, or not heard: say so, and ask the same question again from the start.
  function numberAgain(text) {
    state.partial = ''; state.heard = '';
    ask({ kind: 'info', text: text });
  }

  // The state question: the person says or types a state name, or taps one of the buttons.
  function enterStateFree() {
    state.note = null; state.heard = '';
    render();
    say(t('stateTypeQ'));
  }
  function stateInput(text) {
    if (L.isOtherState(text)) return enterStateFree();
    const opts = stepOptions(step()).filter((o) => o.id !== 'other');
    const r = L.matchState(text, opts);
    if (!r.ids.length) return warn(t('stateAgain'));
    if (r.exact && r.ids.length === 1) return toConfirm(r.ids[0]);
    return toOptions(r.ids.map((id) => ({ value: id })));     // a close spelling: ask, do not decide
  }
  function reject() {            // "galat hai" while confirming: ask the same question again
    if (state.nameConfirm) return nameNo();
    state.heard = '';
    ask({ kind: 'info', text: t('retryNote') });
  }
  function goBack() {            // "galat hai" while a question is open: one step back
    state.heard = '';
    if (state.i === 0) return ask({ kind: 'info', text: t('retryNote') });
    state.i -= 1;
    delete state.answers[step().id];
    ask({ kind: 'info', text: t('backNote') });
  }
  function finish() {
    state.phase = 'summary'; state.note = null;
    render();
    const sch = D.SCHOLARSHIPS.find((x) => x.id === state.answers.pick);
    const items = [{ text: t('doneSpoken'), lang: state.lang }, { text: sch.name[state.lang] + '.', lang: state.lang }];
    summaryRows().forEach((r) => items.push({ text: r.label + ': ' + r.spoken + '.', lang: state.lang }));
    items.push({ text: t('summaryHelp'), lang: state.lang });
    speakItems(items, afterSpeech);
  }
  function restart() {
    stopSpeaking();
    if (rec) { try { rec.abort(); } catch (e) { /* ignore */ } }
    state.phase = 'welcome'; state.stage = 'intro'; state.firstName = '';
    state.i = 0; state.answers = {}; state.pending = null; state.candidates = [];
    state.note = null; state.heard = ''; state.copied = false; state.auto = false;
    state.nameConfirm = false; state.partial = ''; state.needsTap = false; state.pendingSpeech = null;
    state.noSpeech = 0; state.lastSpeech = null; state.numberSince = 0; state.speakWaits = 0;
    state.listening = false; state.speaking = false; state.heard = '';
    clearTimeout(listenTimer);
    state.session = (state.session || 0) + 1;      // microphone sessions from before this point are ignored
    const pa = document.getElementById('printArea'); if (pa) pa.innerHTML = '';   // the previous person's answers are removed
    const farewell = state.lang;                                  // the thank-you is said in the language in use
    state.lang = 'en';                                            // the start page is shown in English
    render();
    speakItems([{ text: T.get(farewell, 'thanksBye'), lang: farewell }]);
  }

  // ---------- safety ----------
  function danger() {
    stopSpeaking();
    if (rec) { try { rec.abort(); } catch (e) { /* ignore */ } }
    state.phase = 'stopped'; state.note = null; state.listening = false; state.auto = false;
    render();
    say(t('dangerText'));
  }
  function unclear(s, r) {
    const ex = s.ex[state.lang];
    let text;
    if (r && r.lenOff) text = t('lenOff', r.lenOff) + ' ' + t('example', { ex: ex });
    else if (r && r.invalid) text = t('notValid') + ' ' + t('example', { ex: ex });
    else text = t('unclear', { ex: ex });
    warn(text);
  }

  // ---------- input from voice or keyboard ----------
  function handleInput(raw, meta) {
    meta = meta || { source: 'typed', alts: [], conf: 0 };
    const text = String(raw).trim();
    if (!text || state.phase === 'stopped') return;
    stopMic();
    state.heard = text;
    if (L.isDanger(text)) return danger();
    // "repeat", "again", "phir se" ...: say the last thing again
    if (L.isRepeatCommand(text) && state.lastSpeech && state.phase !== 'stopped') return repeatSpeech();
    // "change voice" (English or Hindi): the voice of the current language changes
    if (L.isVoiceChange(text) && state.phase !== 'welcome') return changeVoice();
    // "change to Hindi", "English ko change karo": the language changes and the screen is said again in it.
    // The microphone has only just closed, so the screen is said again after a short pause (Chrome can drop
    // speech that starts while the microphone is still closing).
    const sw = L.langSwitch(text);
    if (sw && !['welcome', 'teoff'].includes(state.phase)) {
      if (sw === 'te') return render();                // Telugu is not available: nothing is said mid-form
      setLang(sw);
      stopSpeaking(); stopMic(); clearTimeout(listenTimer);
      return setTimeout(replayCurrent, 900);
    }

    if (state.phase === 'welcome') return handleWelcome(text);
    if (state.phase === 'name') return handleName(text);
    if (state.phase === 'teoff') {
      const lg2 = L.langFromWord(text);
      if (lg2 === 'en' || lg2 === 'hi') { setLang(lg2); return askName(); }
      return warn(t('langAgain'));
    }
    // Telugu said in the middle of the form: ignored, nothing is said
    if (L.langFromWord(text) === 'te' && !['welcome', 'teoff'].includes(state.phase)) return render();
    if (state.phase === 'summary' || state.phase === 'nomatch') return render();
    if (state.phase === 'confirm') return handleConfirm(text);

    // A name is free text, so the jobs/legal guard runs before it is accepted as a name.
    if (step().type === 'text' && L.isScopeRefusal(text)) return warn(t('outScope'));
    if (L.isBackCommand(text)) return state.phase === 'options' ? reject() : goBack();

    const s = step();
    if (s.id === 'state') {
      if (L.isScopeRefusal(text)) return warn(t('outScope'));
      return stateInput(text);
    }
    const r = parseStep(s, text, meta);
    if (r.ok) { state.partial = ''; return toConfirm(r.value); }
    if (r.candidates) return toOptions(r.candidates);
    // Only after the answer failed to parse: a jobs/legal sentence is refused.
    if (L.isScopeRefusal(text)) return warn(t('outScope'));
    if (r.monthly) return warn(t('monthlyIncome'));
    const isNum = s.type === 'digits' || s.type === 'id';
    if (r.partial) {
      // part of a number, and the person has stopped: say how many were heard and ask again from the start
      if (meta.giveUp) return numberAgain(t('shortRedo', { got: r.partial.length, digits: L.spokenDigits(r.partial, state.lang) }));
      // otherwise keep it and keep listening; no speech here, a prompt would close the microphone
      state.partial = r.partial;
      state.note = { kind: 'info', text: t('partialDigits', { got: r.partial.length, need: s.min === s.max ? s.min : s.min + '-' + s.max }) };
      render();
      if (meta.source === 'voice') scheduleListen(200);
      return;
    }
    if (isNum) {
      // wrong number: say so and ask again from the start
      const why = r.lenOff ? t('lenOff', r.lenOff) : (r.invalid ? t('notValid') : t('wrongNum'));
      return numberAgain(why + ' ' + t('wrongAgain'));
    }
    return unclear(s, r);
  }
  // Telugu was chosen at the start: a full screen says it is not available (API key needed).
  // The message is on screen in Telugu, Hindi and English; it is spoken in English and Hindi, then asks to choose.
  function teOffScreen() {
    state.phase = 'teoff'; state.stage = 'teoff'; state.lang = 'en'; state.note = null;
    render();
    speakItems([
      { text: T.get('en', 'teOff'), lang: 'en' },
      { text: T.get('en', 'selectLang'), lang: 'en' },
      { text: T.get('hi', 'teOff'), lang: 'hi' },
      { text: T.get('hi', 'selectLang'), lang: 'hi' }
    ], afterSpeech);
  }
  function teOffHtml() {
    return '<section><p class="eyebrow">' + esc(T.get('en', 'teOffTitle')) + '</p>' +
      '<h1>' + esc(T.get('en', 'teOffTitle')) + '</h1>' +
      '<p class="lead"><strong>' + esc(T.get('hi', 'teOffTitle')) + '</strong></p>' +
      '<p class="lead"><strong>' + esc(T.get('te', 'teOffTitle')) + '</strong></p>' +
      '<p class="lead">' + esc(T.get('en', 'teOff')) + '</p>' +
      '<p class="lead">' + esc(T.get('hi', 'teOff')) + '</p>' +
      '<p class="lead">' + esc(T.get('te', 'teOff')) + '</p>' +
      '<p class="hint">' + esc(T.get('en', 'selectLang')) + '</p>' +
      '<p class="hint">' + esc(T.get('hi', 'selectLang')) + '</p>' +
      '<div class="row">' +
      '<button class="btn primary" type="button" data-act="lang" data-l="en">English</button>' +
      '<button class="btn primary" type="button" data-act="lang" data-l="hi">हिन्दी</button></div></section>';
  }
  function handleWelcome(text) {
    if (state.stage !== 'lang') return startIntro();   // typed before Start: begin
    const lg = L.langFromWord(text);
    if (lg === 'te') return teOffScreen();
    if (!lg) return warn(t('langAgain'));
    setLang(lg);
    askName();
  }
  function handleConfirm(text) {
    if (L.isNegation(text) || L.isNo(text)) return reject();
    if (L.isYes(text)) return commit();
    warn(t('confirmHint'));
  }

  // ---------- first name: read back and confirmed ----------
  function nameConfirmAsk() {
    state.phase = 'confirm'; state.nameConfirm = true; state.pending = null; state.note = null;
    render();
    say(t('confirmQ', { v: t('nameLbl') + ': ' + state.firstName }));
  }
  function nameYes() { state.nameConfirm = false; beginQuestions(); }
  function nameNo() { state.nameConfirm = false; state.firstName = ''; askName(); }
  function nameConfirmHtml() {
    return '<section><p class="eyebrow">' + esc(t('nameLbl')) + '</p><h1>' + esc(t('confirmTitle')) + '</h1>' +
      '<p class="bigvalue">' + esc(state.firstName) + '</p>' +
      '<div class="row"><button class="btn primary" type="button" data-act="yes">' + esc(t('yes')) + '</button>' +
      '<button class="btn" type="button" data-act="no">' + esc(t('no')) + '</button></div></section>';
  }

  // ---------- language changed (button or voice): the voice mode stops, and the screen is said again from its start ----------
  function replayCurrent() {
    stopSpeaking(); stopMic(); clearTimeout(listenTimer);
    state.needsTap = false; state.pendingSpeech = null; state.noSpeech = 0;
    switch (state.phase) {
      case 'name': return askName();
      case 'ask': return ask();
      case 'confirm': return state.nameConfirm ? nameConfirmAsk() : toConfirm(state.pending.value);
      case 'options': return toOptions(state.candidates);
      case 'summary': return finish();
      case 'nomatch': return noMatch();
      default: return render();          // welcome, teoff, stopped: the text changes at once
    }
  }
  // The voice button: the next voice of the current language, with a short sample; then the screen is said again.
  function changeVoice() {
    const want = BCP[state.lang].slice(0, 2);
    const count = voicesFor(want).length;
    stopSpeaking(); stopMic();
    if (count > 1) state.voiceIdx[want] = ((state.voiceIdx[want] || 0) + 1) % count;
    speakItems([{ text: t(count > 1 ? 'voiceChanged' : 'voiceOne'), lang: state.lang }], () => replayCurrent());
  }

  // ---------- rendering ----------
  function pct() {
    if (state.phase === 'summary') return 100;
    if (state.phase === 'welcome') return 0;
    return Math.round((state.i / D.STEPS.length) * 100);
  }
  function verifyHtml(item) {
    const href = D.linkFor(item, state.answers.state);
    return '<p class="verify">' + esc(t('verify')) + ' <a href="' + esc(href) + '" target="_blank" rel="noopener">' +
      esc(t('open')) + ' ↗</a></p>';
  }
  function welcomeHtml() {
    const start = state.stage === 'intro'
      ? '<button class="btn primary" type="button" data-act="start">' + esc(t('start')) + '</button>' : '';
    // the language question is shown as text too, so the choices can be seen as well as heard
    const ask = state.stage === 'lang'
      ? '<h2 class="lang-ask">' + esc(t('langAsk')) + '</h2><p class="hint">' + esc(t('langOptions')) + '</p>' : '';
    return '<section class="hero"><h1 class="brand-big">' + esc(t('brandTitle')) + '</h1>' +
      '<p class="lead">' + esc(t('headline')).replace(/\n/g, '<br>') + '</p>' + start + ask +
      '<p class="fine">' + esc(t('sample')) + '</p>' +
      (state.stage === 'intro' ? '<p class="fine">' + esc(t('browserNote')) + '</p>' : '') + '</section>';
  }
  function nameHtml() {
    return '<section><p class="eyebrow">' + esc(t('chooseLang')) + '</p><h1>' + esc(t('nameQ')) + '</h1>' +
      '<p class="hint">' + esc(t('nameHint')) + '</p></section>';
  }
  function resultsHtml() {
    const sch = D.matchScholarships(state.answers);
    const courses = D.matchCourses(state.answers);
    const l = state.lang;
    const schCards = sch.map((s, i) =>
      '<article class="card"><span class="num">' + (i + 1) + '</span><h3>' + esc(s.name[l]) + '</h3>' +
      '<p>' + esc(s.info[l]) + '</p><p>' + esc(t('incomeUpTo', { v: L.fmtINR(s.maxIncome) })) + '</p>' +
      verifyHtml(s) + '<button class="btn primary" type="button" data-act="choose" data-v="' + s.id + '">' +
      esc(t('choose')) + '</button></article>').join('');
    const courseCards = courses.map((c) =>
      '<article class="card"><h3>' + esc(c.name[l]) + '</h3><p>' + esc(c.info[l]) + '</p>' + verifyHtml(c) + '</article>').join('');
    return '<div>' + schCards + '</div>' +
      '<section><h2>' + esc(t('coursesTitle')) + '</h2>' + courseCards + '</section>';
  }
  function askHtml() {
    const s = step(), l = state.lang;
    let h = '<section><p class="eyebrow">' + esc(t('stepOf', { n: state.i + 1, total: D.STEPS.length })) + '</p>' +
      '<h1>' + esc(s.q[l]) + '</h1><p class="example">' + esc(t('example', { ex: s.ex[l] })) + '</p>';
    if (s.id === 'pick') h += '<h2>' + esc(t('schTitle')) + '</h2>' + resultsHtml();
    else if (s.type === 'choice') {
      h += '<div class="stack">' + stepOptions(s).map((o) =>
        '<button class="btn" type="button" data-act="choose" data-v="' + o.id + '">' + esc(o.label[l]) + '</button>').join('') + '</div>';
    }
    if (state.i > 0) h += '<p><button class="btn link" type="button" data-act="back">← ' + esc(t('back')) + '</button></p>';
    return h + '</section>';
  }
  function confirmHtml() {
    if (state.nameConfirm) return nameConfirmHtml();
    const d = describe(step(), state.pending.value);
    return '<section><p class="eyebrow">' + esc(t('stepOf', { n: state.i + 1, total: D.STEPS.length })) + '</p>' +
      '<h1>' + esc(t('confirmTitle')) + '</h1><p class="bigvalue">' + esc(d.display) + '</p>' +
      '<div class="row"><button class="btn primary" type="button" data-act="yes">' + esc(t('yes')) + '</button>' +
      '<button class="btn" type="button" data-act="no">' + esc(t('no')) + '</button></div></section>';
  }
  function optionsHtml() {
    return '<section><h1>' + esc(t('optionsTitle')) + '</h1><div class="stack">' +
      state.candidates.map((c, i) => '<button class="btn" type="button" data-act="cand" data-i="' + i + '">' +
        esc(describe(step(), c.value).display) + '</button>').join('') +
      '<button class="btn link" type="button" data-act="no">' + esc(t('no')) + '</button></div></section>';
  }
  function summaryRows() {
    return D.STEPS.filter((s) => s.id !== 'pick').map((s) => {
      const d = describe(s, state.answers[s.id]);
      return { label: s.label[state.lang], value: d.display, spoken: d.spoken, raw: state.answers[s.id] };
    });
  }
  function docsHtml() {
    return '<h3 style="margin-top:18px">' + esc(t('docsTitle')) + '</h3><ul class="checklist">' +
      T.list(state.lang, 'docs').map((d) => '<li>' + esc(d) + '</li>').join('') + '</ul>';
  }
  function summaryHtml() {
    const sch = D.SCHOLARSHIPS.find((x) => x.id === state.answers.pick);
    const rows = summaryRows().map((r) => '<div><dt>' + esc(r.label) + '</dt><dd>' + esc(r.value) + '</dd></div>').join('');
    return '<section><h1>' + esc(t('summaryTitle')) + '</h1><p class="hint">' + esc(t('summarySub')) + '</p>' +
      '<article class="card"><h3>' + esc(sch.name[state.lang]) + '</h3>' + verifyHtml(sch) + '</article>' +
      '<dl class="summary">' + rows + '</dl>' + docsHtml() + '<div class="stack" style="margin-top:20px">' +
      '<button class="btn primary" type="button" data-act="pdf">' + esc(t('printPdf')) + '</button>' +
      '<p class="hint" style="margin:0">' + esc(t('printHint')) + '</p>' +
      '<a class="btn" target="_blank" rel="noopener" href="' + esc(D.linkFor(sch, state.answers.state)) + '">' + esc(t('open')) + ' ↗</a>' +
      '<button class="btn" type="button" data-act="copy">' + esc(state.copied ? t('copied') : t('copy')) + '</button>' +
      '<button class="btn link" type="button" data-act="restart">' + esc(t('startOver')) + '</button></div></section>';
  }
  function noMatchHtml() {
    const courses = D.noMatchPlan(state.answers).courses;
    const l = state.lang;
    const cards = courses.map((c) =>
      '<article class="card"><h3>' + esc(c.name[l]) + '</h3><p>' + esc(c.info[l]) + '</p>' + verifyHtml(c) + '</article>').join('');
    return '<section><h1>' + esc(t('noMatch')) + '</h1>' +
      '<h2>' + esc(t('coursesTitle')) + '</h2>' + cards +
      '<div class="stack" style="margin-top:20px">' +
      '<button class="btn primary" type="button" data-act="back">← ' + esc(t('back')) + '</button>' +
      '<button class="btn link" type="button" data-act="restart">' + esc(t('startOver')) + '</button></div></section>';
  }
  function dangerHtml() {
    return '<section class="danger-box"><h1>' + esc(t('dangerTitle')) + '</h1><p class="lead">' + esc(t('dangerText')) + '</p>' +
      '<div class="stack"><a class="btn danger" href="tel:112">' + esc(t('call112')) + '</a>' +
      '<a class="btn danger" href="tel:100">' + esc(t('call100')) + '</a>' +
      '<button class="btn link" type="button" data-act="restart">' + esc(t('startOver')) + '</button></div></section>';
  }
  function renderHeard() {
    const el = $('#heard');
    el.hidden = !state.heard;
    el.innerHTML = '<span>' + esc(t('heard')) + '</span>' + esc(state.heard);
  }
  function setMic() {
    const btn = $('#mic');
    btn.classList.toggle('listening', state.listening);
    btn.classList.toggle('speaking', state.speaking);
    btn.setAttribute('aria-pressed', String(state.listening));
    let msg;
    if (!SR) msg = t('typeOnly');
    else if (state.listening) msg = t('listeningTap');
    else if (state.speaking) msg = t('speakingTap');
    else msg = t('tapToSpeak');
    $('#status').textContent = msg;
  }
  function buildPrintArea() {
    const sch = D.SCHOLARSHIPS.find((x) => x.id === state.answers.pick);
    const rows = summaryRows().map((r) => '<tr><th>' + esc(r.label) + '</th><td>' + esc(r.value) + '</td></tr>').join('');
    const docs = T.list(state.lang, 'docs').map((d) => '<li>' + esc(d) + '</li>').join('');
    $('#printArea').innerHTML =
      '<h1>' + esc(t('printTitle')) + '</h1>' +
      '<h2>' + esc(sch.name[state.lang]) + '</h2>' +
      '<p><strong>' + esc(t('open')) + ':</strong> ' + esc(D.linkFor(sch, state.answers.state)) + '</p>' +
      '<h3>' + esc(t('answersTitle')) + '</h3><table class="print-table">' + rows + '</table>' +
      '<h3>' + esc(t('docsTitle')) + '</h3><ul>' + docs + '</ul>' +
      '<p class="print-note">' + esc(t('verify')) + ' ' + esc(t('printNote')) + '</p>';
  }
  function printSummary() {
    buildPrintArea();
    const sch = D.SCHOLARSHIPS.find((x) => x.id === state.answers.pick);
    const oldTitle = document.title;
    document.title = 'Haq Saathi - ' + sch.name.en;     // the suggested file name in the PDF
    const restore = () => { document.title = oldTitle; window.removeEventListener('afterprint', restore); };
    window.addEventListener('afterprint', restore);
    window.print();
  }
  function render() {
    document.documentElement.lang = state.lang;
    const bar = $('#bar');
    bar.style.width = pct() + '%';
    bar.parentElement.setAttribute('aria-valuenow', String(pct()));
    $('#langs').innerHTML = LANGS.map((l) => '<button class="chip" type="button" data-act="lang" data-l="' + l +
      '" aria-pressed="' + (state.lang === l) + '">' + LANG_NAME[l] + '</button>').join('');
    const noteBox = (n) => '<div class="note ' + n.kind + '" role="status">' + esc(n.text) + '</div>';
    const hear = state.needsTap
      ? '<button class="btn primary" type="button" data-act="hear">🔊 ' + esc(t('hearBtn')) + '</button>' : '';
    const note = hear + (state.note ? noteBox(state.note) : '');
    const views = {
      welcome: welcomeHtml, teoff: teOffHtml, name: nameHtml, ask: askHtml, options: optionsHtml, confirm: confirmHtml,
      summary: summaryHtml, nomatch: noMatchHtml, stopped: dangerHtml
    };
    $('#screen').innerHTML = note + views[state.phase]();
    const showDock = !['summary', 'nomatch', 'stopped'].includes(state.phase);
    $('#langs').hidden = state.phase === 'welcome';
    $('#dock').hidden = !showDock;
    const input = $('#textIn');
    input.placeholder = t('typePlaceholder');
    $('#sendBtn').textContent = t('send');
    $('#repeatBtn').textContent = t('repeat');
    const s = state.phase === 'ask' || state.phase === 'options' ? step() : null;
    input.inputMode = s && (s.type === 'digits' || s.type === 'amount') ? 'numeric' : 'text';
    setMic();
    renderHeard();
  }
  // Language chips switch the interface and the reply language at once.
  function setLangFromChip(l) { setLang(l); replayCurrent(); }

  // ---------- events ----------
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act !== 'repeat' && act !== 'lang') stopMic();
    if (act === 'lang') { if (state.phase === 'teoff') { setLang(b.dataset.l); askName(); } else setLangFromChip(b.dataset.l); }
    else if (act === 'start') startIntro();
    else if (act === 'choose') { if (b.dataset.v === 'other') enterStateFree(); else toConfirm(b.dataset.v); }
    else if (act === 'cand') toConfirm(state.candidates[Number(b.dataset.i)].value);
    else if (act === 'yes') commit();
    else if (act === 'no') reject();
    else if (act === 'back') goBack();
    else if (act === 'restart') restart();
    else if (act === 'copy') copySummary();
    else if (act === 'pdf') printSummary();
    else if (act === 'repeat') repeatSpeech();
    else if (act === 'hear') hearPending();
  });
  $('#mic').addEventListener('click', onMic);
  $('#textForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#textIn');
    const v = input.value;
    input.value = '';
    handleInput(v, { source: 'typed', alts: [], conf: 0 });
  });
  function copySummary() {
    const sch = D.SCHOLARSHIPS.find((x) => x.id === state.answers.pick);
    const lines = [sch.name[state.lang]].concat(summaryRows().map((r) => r.label + ': ' + r.value));
    copyText(lines.join('\n'), (ok) => {
      if (ok) { state.copied = true; render(); say(t('copiedSpoken')); }
      else say(t('copyFail'));
    });
  }
  function copyText(text, done) {
    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      done(ok);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => done(true), fallback);
    } else fallback();
  }

  // small hook so tests and demos can inspect state
  window.__haq = { state: state, handleInput: handleInput };
  render();
})();

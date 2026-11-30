# Haq Saathi

A voice-first helper in Telugu, Hindi and English for students in Andhra Pradesh and Telangana.
After 10th, Inter or diploma, the student speaks, sees matching courses and scholarships, and is
guided through **one** scholarship form, field by field. Education only: no jobs, no legal features.

> Prototype. All scheme data is **sample data**. Every item links to the official site; always verify there.

## Run (one command)

```
docker compose up --build
```

Open http://localhost:3000. No login, no secret keys, no `.env` file (no environment variables are used).

### Without Docker (quick local check)

```
python -m http.server 3000 --directory public
```

## Test

```
npm test                                 # all logic checks (no install)
node tests/logic.test.js          # parsing, digits, start/language words, safety (no install)
npm i playwright && node tests/e2e.js   # full flow in headless Chrome (optional)
node tests/fixes.e2e.js                 # voice fixes: language of prompts, "repeat", numbers said in parts (needs playwright)
node tests/telugu-off.e2e.js            # Telugu chosen at start: not-available screen in Te/Hi/En, then English or Hindi (needs playwright)
node tests/numbers.e2e.js               # number answers by voice (fake microphone): waits for the full number, 15 s rule, wrong number asked again (needs playwright)
node tests/language.e2e.js             # no Telugu at start, first name confirmed, language changed by button or voice, voice button (needs playwright)
node tests/finish.e2e.js               # result: how to download, visit the site, copy; start over says thank you (needs playwright)
node tests/restart.e2e.js
node tests/q1-q6.e2e.js               # Q-1 to Q-6: negations, monthly income, dedh lakh, job course, no-match courses, certificate note (needs playwright)              # start over: start screen in the language in use, language buttons shown (needs playwright)
node tests/state.e2e.js                 # state question: all states, "other" asks for the name, "Did you mean", partial numbers (needs playwright)
```

## Using the voice on a phone

Chrome only allows the microphone on HTTPS or `localhost`. To try it on an Android phone:
plug it in by USB, open `chrome://inspect/#devices` on the laptop, add port forwarding `3000 -> localhost:3000`,
then open http://localhost:3000 on the phone. Voice needs Chrome and an internet connection (speech
recognition runs on Google's servers). The text box works everywhere.

## How it behaves

- Opening: the screen shows **Haq Saathi**. Tap **Start** (or the round button). The app greets with
  **Namaste / Namaskar / Welcome** in Telugu, Hindi and English, then asks which language you prefer
  (Telugu, Hindi or English). Say it or type it. It then asks your first name, greets you ("Hi <name>"),
  and asks what you have studied, for example 10th, Inter or Diploma.
- Continuous voice: after each question the mic opens by itself. The app reads long lists (scholarships,
  courses) to the end in short pieces. The round button beside the words "Tap to speak" stops or interrupts
  speech and starts listening again. Three silent turns in a row stop the auto-listening until you tap.
- Everyday words are accepted, not only exact labels: for example "dasvi", "plus two", "cse", "adivasi",
  "first one", "merit", "telengana", and small spelling slips such as "strat" or "okey".
- At the end, **Download PDF** opens the print window with all answers, the documents checklist and the
  official link. Choose "Save as PDF" as the destination.

- One question per screen, progress bar, the words heard are shown, large mic button, text fallback.
- Every saved value is read back for confirmation. "galat hai" (or *tappu*, *गलत है*) re-asks while confirming,
  and goes back one step while a question is open.
- Numbers and IDs are read digit by digit and are never guessed: wrong length or unknown words are refused with an example.
- Unsure choice or name: 2-3 options are shown on screen and read aloud.
- Replies follow the language the student used most (Telugu script, Devanagari or Latin Hinglish/Teluglish).
- Out of scope (jobs, legal): says so and suggests a Mee Seva or CSC centre.
- Danger words: shows 112 and 100 and stops.
- Answers live only in memory for the session; nothing is stored or sent by this app.

## Files

| File | Purpose |
|---|---|
| `public/index.html`, `styles.css` | Page shell and calm, warm, mobile-first design |
| `public/app.js` | Continuous voice agent, confirmation, rendering, PDF, safety |
| `public/logic.js` | Pure parsing logic (digits, amounts, choices, yes/no, danger, language) |
| `public/data.js` | Questions and SAMPLE courses and scholarships |
| `public/i18n.js` | Interface text in te / hi / en |
| `tests/` | Node logic tests and browser end-to-end tests |

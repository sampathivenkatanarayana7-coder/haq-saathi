# Haq Saathi: Voice Helper for Scholarship Forms

Haq Saathi is a voice-first web app that helps students after 10th, Inter or a degree find scholarships they qualify for, and fills the application form field by field. Users speak in Telugu, Hindi or English, or type with the text fallback.

## Run it (one command)

Requirements: Docker Desktop (or Docker Engine with the Compose plugin).

1. Download or clone this repository.
2. Open a terminal in the project folder and run:

   docker compose up --build

3. Open http://localhost:3000 in your browser.

To stop the app, press Ctrl+C, then run `docker compose down`.

No API keys or `.env` file are needed. The app starts and shows its main screen without them.

## Using the voice features

- Chrome on Android or desktop works best for speech.
- The microphone works on localhost or over HTTPS. Allow microphone access when asked.
- If speech is not supported or the microphone is blocked, use the text box and the buttons. The flow works the same way.
- Say "galat hai" or "wrong" at any time to correct the last answer.

## What the prototype does

1. Asks the user's highest class and state.
2. Lists scholarships the user may qualify for (seeded sample data).
3. Fills the chosen application form one field at a time, explains each field in plain words, suggests an answer from earlier answers, and asks for confirmation.
4. Shows a final review and a document checklist.

## Sample data and accuracy

The scholarship names and eligibility notes are sample data for this prototype. Every item is marked "verify on the official site". Always check current rules on the official portal before applying. This app explains and prepares. It does not submit applications to any government portal.

## Project layout

- docker-compose.yml: starts the app with one command, on port 3000.
- Dockerfile: builds a small nginx container that serves the app.
- nginx.conf: makes nginx listen on port 3000.
- public/index.html: the whole app (HTML, CSS and JavaScript).
- .env.example: placeholder file. Not required to run.

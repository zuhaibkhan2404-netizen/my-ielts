# My IELTS

A web app for practising IELTS Listening, Reading, Writing and Speaking, with feedback from Claude.

All test content is original. It is not affiliated with IELTS, Cambridge, the British Council or IDP, and contains no material from Cambridge IELTS books. Only add content that you wrote or have permission to publish.

## Features
- Books of four tests each, with module filters, search, "Continue" and a band report per test
- Reading: 3 passages, 40 questions, 60 minute timer, question palette, instant score and estimated band
- Listening: 4 parts, 40 questions, play-once audio (browser voices), transcript after submitting
- Writing: Task 1 with chart and Task 2, word count, autosaved drafts, Claude marking with corrections and model answers
- Speaking: Parts 1-3, 1 minute preparation, recording, live transcript, Claude marking (pronunciation is not scored)
- Drills by question type, and progress history (stored in the browser)

## Run
    npm install
    cp .env.example .env.local   # add ANTHROPIC_API_KEY
    npm run dev

Open http://localhost:3000. Speaking needs Chrome or Edge and a microphone.

## Deploy (Vercel)
Import the repository and add `ANTHROPIC_API_KEY`. Also set `ACCESS_CODE`, otherwise anyone who finds the site can use your API credit.

## Add more tests
    npm run generate -- reading 3
    npm run check

Files with the same name across `content/*/` (for example `test-3.json`) form one practice set. Listening audio uses browser speech, so quality depends on the device.

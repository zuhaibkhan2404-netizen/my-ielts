# My IELTS

IELTS practice and mock tests: Listening, Reading, Academic Writing and Speaking, with saved results and Claude feedback. No sign-in is needed to practise: results belong to the browser (clearing cookies or changing device starts fresh). Only the administrator signs in, at `/admin`.

The included tests are original. The site is not affiliated with IELTS, Cambridge, the British Council or IDP. "Cambridge IELTS 1-10" exist only as empty, hidden slots: add content to them only if you have a licence to publish it.

## Run locally
    npm install
    cp .env.example .env.local    # set ANTHROPIC_API_KEY, ADMIN_EMAIL, ADMIN_PASSWORD
    npm run dev
Without DATABASE_URL the app uses a built-in Postgres stored in `.data/`.

## Deploy on Vercel
1. Add a Postgres database (Storage tab, for example Neon). Check that `DATABASE_URL` is set.
2. Add `ANTHROPIC_API_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
3. Deploy. Tables and the original tests are created on the first visit.

## What is stored
users, sessions, books, tests, modules (questions, options, answer keys as JSON), files (audio, images, PDFs, recordings), attempts (answers, scores, bands, AI reports), settings, usage limits.

## Limits to know
- Claude cannot hear audio. Speaking is marked from the browser transcript on three criteria; pronunciation is scored only if Azure Speech is configured (first 30 seconds of up to four answers, out of 100, not a band).
- Included listening tests use browser voices. Upload real recordings in Admin for exam-quality audio.
- Files are stored in the database (up to 120 MB each). For large libraries, move them to object storage.
- Anyone with the link can use Claude marking; the daily limits in Admin cap the cost (10 per visitor, 50 for the site).
- PDFs can be uploaded as files but are not converted into questions automatically.

## Add tests
Use Admin (form editor, JSON import, uploads), or generate original ones: `npm run generate -- reading 1`, then import the file in Admin.

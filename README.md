# Recharge 🔋

A mobile-first health tracker built for a teenager to log **sleep, energy levels
(including before/after exercise), physical symptoms (bruising, nosebleeds,
bone/joint pain), and food** — and turn it into a clean, printable report for a
hematologist appointment.

Designed to be ADHD-friendly: every log is 2–3 big taps, no required typing,
emoji scales, and a streak counter.

## Stack

- **Frontend:** React + TypeScript + Vite, installable PWA (add to home screen)
- **Backend:** AWS Amplify Gen 2 — AppSync (GraphQL) + DynamoDB + Cognito auth
- **Charts:** Recharts
- Data syncs live between devices (`observeQuery` subscriptions), so a parent
  signed in on their own phone sees entries as they're logged.

## Local development

```bash
npm install
npx ampx sandbox --once   # deploys/updates the backend, writes amplify_outputs.json
npm run dev
```

`amplify_outputs.json` is git-ignored (it contains backend endpoints/IDs);
regenerate it any time with the sandbox command above.

## Accounts

Sign-up is email + verification code. Create one account for your son and one
for each parent — everyone signed in shares the same data set. Sessions last
up to a year before needing to sign in again.

## The report

The **Report** tab shows averages, an energy-by-day chart with before/after
exercise markers, sleep hours, and a symptom timeline for the last 7/14/30
days. **Print / PDF** produces a doctor-ready summary including full data
tables; **Export CSV** dumps every raw entry.

## Deploying for real (phone access anywhere)

The simplest path is AWS Amplify Hosting connected to this GitHub repo:

1. Push this repo to GitHub.
2. AWS Console → Amplify → "Create new app" → connect the GitHub repo.
3. Amplify detects the Gen 2 backend automatically, builds, and gives you an
   `https://….amplifyapp.com` URL.
4. Open that URL on the phone → Share → **Add to Home Screen**.

Until then, the sandbox backend + `npm run dev` works on the home network.

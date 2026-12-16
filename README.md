# Little Champ Junior app

React Native (Expo SDK 58) app for students: timetable, live classes, study room, practice tests,
doubts, leaderboard, notices, parent-teacher meetings, demo booking and course purchase.

## Run it on this computer

Use a separate terminal for each step.

1. Live video server: `livekit-server --dev --bind 0.0.0.0` (install with `brew install livekit`)
2. API with demo data: `cd ../littlechampclasses_Backend && npm install && npm run dev:local`
3. Website and teacher studio: `cd ../littlechampclasses_marketing_website && npm install && npm run dev`
4. App: `npm install`, start an Android emulator, then `npm run tunnel` and `npx expo run:android`

The app uses native video code, so it does not run in Expo Go.

Login codes are sent by SMS, using the SMS settings in the backend's `.env`, so sign in with your own
mobile number. To work without SMS, set `SMS_PROVIDER=mock` there: codes are then printed in the API's terminal.

| Who | How to sign in |
| --- | --- |
| Student | Your own number, in the app or at http://localhost:3000/login |
| Teacher | Add a number to a teacher in the admin panel (Teachers), then http://localhost:3000/teach |
| Admin | admin@local.test / localadmin at http://localhost:3001 (admin panel, `npm run dev`) |

A new number has no classes. Give it a program in the admin panel: Students, open the student, Give access.
Demo data stays in the backend's `.local-db` folder; delete that folder to start over.

## Before a store build

- Set `EXPO_PUBLIC_API_URL` in `.env.production` to an API that has the `/api/live` routes.
- That API needs `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` and the Razorpay keys.
- Run `npx expo lint`, `npm run typecheck` and `npx expo-doctor`.

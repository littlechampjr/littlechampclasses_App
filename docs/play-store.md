# Google Play: listing and forms

Copy these into Play Console → **Grow → Store presence → Main store listing** and **Policy → App content**.

## Main store listing

**App name** (30 max)
Little Champ Junior

**Short description** (80 max)
Live classes for Class 1–8 with fun quizzes, report cards and daily challenges.

**Full description**
Little Champ Junior brings small-group live classes to your child, with India's school curriculum for Class 1 to 8.

LIVE CLASSES THAT FEEL LIKE A CLASSROOM
• Join live classes with expert teachers from your phone
• Raise your hand and speak when the teacher invites you
• Answer quick quizzes during the class and see the class leaderboard
• Chat with the class in a safe, moderated chat
• Missed a class? Watch the recording and download the class notes

STUDY ROOM
• Chapter-wise videos, class notes, chapter PDFs and solutions
• Homework with due dates
• Practice tests with answers and explanations

FUN ZONE
• Daily Challenge: five quick questions every day
• Quick Bites: short videos that explain one idea in under 3 minutes
• Wonder of the Day: a new curious fact every day
• Learning streak to build a daily habit

FOR PARENTS
• Weekly report card: attendance, quiz accuracy, learning time and class participation, compared with the class average
• Class reminders before every live class
• Ask a doubt and get an answer from the teacher
• Book a parent-teacher meeting
• Notices from the school team

Start with a ₹9 demo class, then choose the full programme that suits your child.

**Category:** Education · **Tags:** Education, Kids learning, Online classes
**Contact:** email, phone and website from the website footer · **Privacy policy:** https://www.littlechampjunior.com/policies/privacy

**Graphics** (needed before review)
- App icon 512×512 PNG (from `assets/icon.png`)
- Feature graphic 1024×500
- At least 4 phone screenshots (1080×1920 or similar): Home, Live class, Fun Zone, Report card, Study room

## App content (Policy section)

| Form | Answer |
|---|---|
| Privacy policy | https://www.littlechampjunior.com/policies/privacy |
| Ads | No, the app has no ads |
| App access | Login needed. Give the reviewer a test phone number and fixed login code in **App access → instructions** (set up a reviewer account on the server first; real accounts get codes by SMS) |
| Content rating | Education; no violence, sex, drugs, gambling. User interaction: **yes** (moderated class chat, teacher can remove students; links and phone numbers are blocked) |
| Target audience | Ages 6–8, 9–12 and 13+ (Class 1–8). The app is in **Families**: no ads, no third-party analytics SDKs |
| News app | No |
| COVID-19 | No |
| Data safety | See below |
| Government app | No |
| Financial features | No |
| Health | No |

### Data safety

| Data | Collected | Shared | Why | Optional |
|---|---|---|---|---|
| Phone number | Yes | No | Account, sign-in by SMS code | Required |
| Name (child's first name) | Yes | No | Account, shown to the teacher | Required |
| Other info: class (grade) | Yes | No | Show the right classes | Required |
| Purchase history | Yes | Shared with payment processor (Razorpay) | Payments | Required to buy |
| App activity: in-app actions (class attendance, quiz answers, tests, videos watched) | Yes | No | App functionality, report card | Required |
| Messages: in-class chat, doubts | Yes | No | App functionality | Optional |
| Audio | Only while the child speaks in a live class after the teacher allows it; streamed live, not stored by the app | No | App functionality | Optional |

- Data is encrypted in transit: **Yes** (HTTPS / WSS).
- Users can ask for deletion: **Yes**, in the app (Profile → Delete account) and at https://www.littlechampjunior.com/delete-account
- No location, contacts, photos, camera or advertising ID.

### Permissions to explain

- **Microphone** (`RECORD_AUDIO`): the child can speak to the teacher in a live class, only after raising a hand and the teacher allowing it.
- **Notifications** (`POST_NOTIFICATIONS`): reminders before live classes and a daily learning reminder. Can be turned off in Profile.
- **Foreground service / wake lock**: keeps a live class's audio running while the screen is on.
- Camera is blocked in the app manifest.

## Payments: decide before the first review

The app sells courses and demo classes with **Razorpay** inside the app. Google Play normally requires **Play Billing** for digital content bought in an app. In India, a developer can enrol in **alternative billing** (Play Console → Monetise → Alternative billing), which lets Razorpay stay, with a reduced Google service fee. The other way is to open the purchase on the website instead of paying in the app.
Pick one before submitting, or the review can be rejected.

## Releases

1. **Testing → Closed testing**: create a track, add at least **12 testers** (Google accounts), and keep them opted in for **14 days**. Personal developer accounts must do this before production.
2. Upload `app-release.aab`. Each new upload needs a higher `android.versionCode` in `app.json`.
3. Turn on **Play App Signing** (default). The upload key is in `~/.lcj/upload-keystore.jks` with its passwords in `~/.lcj/keystore.properties`. **Back up both somewhere safe**: without them, new versions can't be uploaded until Google resets the upload key.
4. After 14 days: **Production → Create release** from the same build.

Build a release bundle:

```bash
npx expo prebuild -p android        # after any app.json or plugin change
cd android && ./gradlew bundleRelease   # → android/app/build/outputs/bundle/release/app-release.aab
```
The API address comes from `.env.production` (`EXPO_PUBLIC_API_URL`).

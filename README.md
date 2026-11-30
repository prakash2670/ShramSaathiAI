# ShramSaathi — rule-based hackathon demo

A self-contained Expo SDK 58 web demo retaining Home, Today, Assistant, Work, Earnings, and Profile. No LLM, backend, API keys, or `.env` file is required. Use fictional names and synthetic records only. This is a local demo, not an authenticated payroll system.

**This is just a demo.** Prompts, command rules, and example values are fixed; there is no AI agent or reasoning engine. Values you enter are collected using these rules and saved locally only after approval. The permanent in-app demo notice remains visible.

**Use Google Chrome for the best experience with this voice demo.** Browser and operating-system speech support varies.

## Run

With Docker Desktop running:

```sh
docker compose up --build
```

Open http://localhost:3000. Nginx serves the Expo web export, including SPA deep links. Stop with `docker compose down`. Records belong to the browser origin, not the container, and survive container rebuilds.

For development (Node 24 LTS recommended):

```sh
npm ci
npm run web
```

## Demo walkthrough

1. Choose English, Hindi, or Telugu. Register a fictional profile such as **Demo Tara**. No phone number is collected.
2. Open Assistant and type **add job**. Answer **Lotus**, **5000**, **Eight in the morning**, **Cleaning**, **Monday to Friday**, **Third of every month**, and **today** when prompted. **Two in the afternoon** and **First December** also work; a date without a year uses the current India calendar year. Weekdays or individual weekday names are also supported.
3. Review the card and click or say **approve**. Before approval, no job exists. Choose **reject** to discard it.
4. Try **attendance at Lotus**, then approve. Today shows attendance. Try **completed work at Lotus**, then approve; Today and Home update completion.
5. Try **advance 500 from Lotus** and approve, then **extra 200 at Lotus** and approve. Earnings shows monthly salary 5000 + extras 200 − advances 500 = estimated balance 4700. This is an estimate, not salary settlement or money transferred.
6. Ask **today schedule**, **financial summary**, or **date and time**. Dates use Asia/Kolkata.
7. Reject another advance and verify the totals stay unchanged. Refresh the page to check persistence.
8. Profile provides language selection, new fictional profiles, profile switching, and logout. The welcome page restores saved profiles. Each profile has separate records.

| Action | Hindi example | Telugu example |
| --- | --- | --- |
| Register job | नया काम | కొత్త పని |
| Attendance | Lotus हाजिरी | Lotus హాజరు |
| Completion | Lotus काम पूरा | Lotus పని పూర్తి |
| Advance | Lotus अग्रिम ५०० | Lotus అడ్వాన్స్ ౫౦౦ |
| Extra earning | Lotus अतिरिक्त 200 | Lotus అదనపు 200 |
| Schedule | आज का काम | ఈరోజు పని |
| Summary | हिसाब | లెక్క |
| Date/time | तारीख समय | తేదీ సమయం |
| Approve | मंजूर / हाँ | ఆమోదించు / అవును |
| Reject | रद्द / नहीं | రద్దు / వద్దు |

Commands are deterministic keyword rules, not general conversation. Use the registered household's spelling; Unicode names are supported. Amounts must be positive numeric digits, up to 1,000,000 rupees, with at most two decimal places. Hindi and Telugu numerals are accepted. Missing fields trigger questions. Unsupported commands show examples. One request is handled at a time. Use **cancel** or **Reset / Cancel request** to discard an unfinished request. Refresh discards pending requests; approved records remain. Attendance and completion apply to today's scheduled jobs. Recording attendance again does not undo completion.

## Browser speech

The microphone uses `SpeechRecognition` or `webkitSpeechRecognition`; speech playback uses `speechSynthesis`. Each microphone session closes before another session or speech playback starts. Speech playback is cancelled before microphone capture. No-speech errors retry at most twice; after that press the microphone to try again without losing collected answers. Development logs show lifecycle events only, never transcripts or personal details. Use a supported browser (typically Chrome or Edge), grant microphone permission, and use localhost or HTTPS. Stop the microphone or pause speaking to submit recognized text. Approval/rejection use the same command path as the buttons. Typed input is always available, including when recognition is unavailable or permission is denied.

Browser recognition may use the browser vendor's network service. This app has no transcription endpoint or speech API key. Recognition availability, language support, and installed synthesis voices depend on the browser/OS; offline voice is not guaranteed. The app's data and assistant work without external services after loading. Native devices use the web demo in a browser; native voice/storage adapters are outside this submission.

## Persistence and scope

Profiles, jobs, attendance, advances, and extras are stored in browser `localStorage` under `shramsaathi.demo.v1`. Language preference is also local. Clearing site data resets the demo. Storage permission/quota errors are shown instead of reporting a successful save. There is no cross-device sync or production authentication. Use a single active tab when editing records; concurrent tabs are not transactionally coordinated. Contract closure and salary settlement are deliberately excluded.

## Checks

```sh
npm run typecheck
npm run lint
npm test
npx expo export --platform web
```

The voice tests simulate browser APIs and cover 25 consecutive sessions, bounded retries, manual recovery, stale callbacks, result/error/end races, speech cancellation, and unmount cleanup. These are automated simulations, not real browser microphone tests.

The focused tests cover multi-turn collection, multilingual numeric input, rejection with no record mutation, approval replay prevention, profile isolation, attendance/completion idempotence, financial totals, unsupported commands, and failed storage writes. Real microphone recognition and voice quality need a manual browser check.

## Vercel

Import this project using the Other framework preset. [vercel.json](./vercel.json) sets `npx expo export --platform web`, output `dist`, and SPA routing. No environment variables are needed. Vercel's HTTPS origin has separate local storage from localhost.

[Dockerfile](./Dockerfile) builds the same export using Node and copies it into Nginx. [docker-compose.yml](./docker-compose.yml) exposes port 3000. [.env.example](./.env.example) documents the zero-key setup. Environment files, dependencies, generated builds, and local caches are excluded from Git and Docker contexts. Nothing is pushed or deployed automatically.

### Manual Chrome voice checks

On localhost or HTTPS, allow the microphone and complete at least 20 consecutive spoken turns. Register a fictional household hands-free using the walkthrough, then approve by voice. Stay silent to trigger no-speech recovery; verify two retries only, then manually restart and continue the same draft. Confirm speech playback never overlaps the microphone, and navigate away during capture and during a pending retry to check cleanup. Repeat with Hindi and Telugu voices available on your device. Real microphone accuracy and these hands-free checks must be verified on a device; automated mocks do not establish them.

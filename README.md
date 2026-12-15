# LingoSphere Mobile

LingoSphere Mobile is the Expo/React Native learner application. It provides course discovery and learning, course assessments, TOEIC practice, skill exercises, vocabulary/SRS, AI chat and translation, community chat, notifications, subscriptions and learner account tools. It uses the same gateway and learner data as the web application, with native recording, playback, image selection and push-notification integration.

Android and iOS identifiers and build profiles are configured, and a web preview is available. Configuration is not proof that every feature has passed device testing or store review on both platforms. In particular, the general `/progress` screen deliberately directs learners to the web version for detailed progress analysis.

## Table of contents

- [Technology and platform configuration](#technology-and-platform-configuration)
- [Architecture and project structure](#architecture-and-project-structure)
- [Screens and navigation](#screens-and-navigation)
- [Authentication, storage and lifecycle](#authentication-storage-and-lifecycle)
- [API, state and synchronization](#api-state-and-synchronization)
- [Learning and assessment workflows](#learning-and-assessment-workflows)
- [Native capabilities and permissions](#native-capabilities-and-permissions)
- [Localization and interface](#localization-and-interface)
- [Development setup](#development-setup)
- [Environment variables](#environment-variables)
- [Commands](#commands)
- [Builds, updates and distribution](#builds-updates-and-distribution)
- [Troubleshooting](#troubleshooting)
- [Integration and development guidelines](#integration-and-development-guidelines)
- [License and verification limits](#license-and-verification-limits)

## Technology and platform configuration

Versions are declared in [package.json](package.json) and resolved in [package-lock.json](package-lock.json). The package version and Expo app version are `1.0.1` at this revision.

| Area | Technology | Declared version | Role |
| --- | --- | --- | --- |
| Platform | Expo | 58.0.0 | Native application tooling and modules |
| UI runtime | React Native / React | 0.88.0 / 19.3.0 | Native screens and component state |
| Navigation | Expo Router | 58.0.26 | File-based stack/tab routes and linking |
| Language | TypeScript | 6.0.3 | Application/API types |
| Styling | NativeWind / Tailwind CSS | 4.2.7 / 3.4.19 | Utility styles and theme variables |
| Server state | TanStack React Query | 5.103.2 | Query/mutation state and caching |
| HTTP / validation | Axios / Zod | 1.20.0 / 4.6.5 | Gateway calls and selected response validation |
| Persistence | AsyncStorage / Expo SecureStore | 2.2.0 / 58.0.2 | Preferences/drafts and native credentials |
| Motion/input | Reanimated / Gesture Handler | 4.7.1 / 3.3.0 | Animations, gestures and navigation interactions |
| Media | expo-audio / expo-video | 58.0.10 / 58.0.12 | Recording and audio/video playback |
| Notifications | expo-notifications | 58.1.6 | Permission/token registration and notification responses |
| Realtime | socket.io-client | 4.8.3 | Community chat |
| Localization | i18next / react-i18next | 26.4.2 / 17.0.15 | Vietnamese and English |
| Analytics | posthog-react-native | 4.85.0 | Conditional lifecycle/screen/product tracking |

[app.json](app.json) sets portrait orientation, automatic interface style, the `frontendmobile` URL scheme, Android package and iOS bundle identifier `vn.lingosphere.app`, static web output and typed routes. It registers Router, splash screen, notifications, SecureStore, audio and video plugins. NativeWind is wired through [metro.config.js](metro.config.js), [babel.config.js](babel.config.js), [tailwind.config.js](tailwind.config.js) and [global.css](global.css).

## Architecture and project structure

```mermaid
flowchart TD
  Entry[expo-router/entry] --> Root[Root layout and hydration]
  Root --> Auth[Authentication stack]
  Root --> Tabs[Home, Courses, Vocabulary, Practice, Profile tabs]
  Tabs --> Features[Detail, exercise, exam and utility screens]
  Features --> Query[Feature hooks, services and QueryClient]
  Query --> HTTP[Axios gateway client]
  HTTP --> Gateway[Backend gateway]
  Root --> Native[Theme, safe areas, feedback, notification and session watchers]
  Gateway --> Realtime[Socket.IO chat and session SSE]
```

[src/app/_layout.tsx](src/app/_layout.tsx) initializes language, playback mode and authentication hydration. It composes theme, gesture root, safe-area, i18next, QueryClient and feedback providers. PostHog is enabled only when a publishable project key is configured. Navigation waits for root navigation and hydration before applying redirects, preventing unauthenticated screens from becoming the normal learner navigation state.

```text
src/
  app/          Expo Router groups and screen routes
  components/   Shared native UI, exam controls, recording and feedback
  config/       API endpoint map and QueryClient configuration
  contexts/     Theme and appearance providers
  features/     Auth, courses, practice, TOEIC, vocabulary, community and account domains
  hooks/        Shared interactions and lifecycle hooks
  i18n/         Language initialization and Vietnamese/English resources
  lib/          AsyncStorage/SecureStore, playback, analytics and helpers
  services/     Shared HTTP client and session-stream transport
  types/        Shared API and estimate types
assets/         App icons, splash and other bundled media
scripts/        Localization verification and installation utilities
app.json        Native identity/plugins and update configuration
eas.json        Development, preview and production profiles
```

## Screens and navigation

File-based routes live under [src/app](src/app). `(auth)` and `(tabs)` are route groups; their names are organizational and are not ordinary URL path segments. The root stack contains the authentication group, bottom tabs and feature routes. The tabs are Home, Courses, Vocabulary, Practice and Profile. Detail screens push onto the stack; dialogs, pickers, feedback and AI chat sheets are also implemented inside feature components, not only as Router screens.

Except for the authentication routes, the root navigation watcher requires a learner session. It explicitly signs out `ADMIN` accounts. Additional server eligibility, enrollment, plan and ownership checks apply to particular operations.

| Screen / route family | Implemented behavior | Session |
| --- | --- | --- |
| `(auth)/login`, `register` | Password/Google login and registration | Unauthenticated entry |
| `(auth)/verify-email`, `verify-otp`, `forgot-password` | Verification and recovery flows | Authentication workflow |
| `(tabs)/index`, `courses`, `vocabulary`, `practice`, `profile` | Learner home, catalog/enrollment entry points, skill/vocabulary navigation and profile | Learner |
| `/course/:courseId` | Course information, curriculum and enrollment-related actions | Learner; content access varies by enrollment |
| `/course/:courseId/learn`, `/course/:courseId/progress` | Course lessons, playback/learning progress and course-specific reporting | Learner plus course rules |
| `/course/:courseId/exam` | Timed chapter/final course assessment and skill submission | Learner plus session/enrollment rules |
| `/placement-test` | Placement assessment entry | Learner |
| `/toeic`, `/toeic/:examId`, `/toeic/attempt/:attemptId` | Exam selection, timed attempt and result/review | Learner plus attempt ownership |
| `/toeic/history`, `/exam-history`, `/exam-history/:attemptId` | TOEIC and course attempt history/detail | Learner plus ownership |
| `/practice/listening`, `reading`, `grammar`, `grammar-theory` | Skill exercises, answer/draft/session controls and theory | Learner |
| `/practice/speaking`, `/practice/speaking-result` | Speaking tasks, recording, submission, grading feedback and related practice | Learner |
| `/practice/writing`, `writing-result`, `writing-review` | Writing workspace, submission, feedback/comparison and review | Learner |
| `/practice/mistakes` | Mistake notebook and targeted review | Learner |
| `/vocabulary/decks`, `public-decks`, `:deckId` | Deck discovery/detail and enrollment/learning | Learner; deck visibility/ownership applies |
| `/vocabulary/topics`, `/vocabulary/topic/:topicId` | Topic-based vocabulary exploration | Learner |
| `/vocabulary/lookup`, `notebook`, `wrong-words`, `srs-review`, `ipa` | Lookup/history, saved vocabulary, wrong words, spaced review and IPA resources | Learner |
| `/ai/chat`, `/ai/translate` | AI conversation and translation with backend quota handling | Learner; plan/quota restrictions apply |
| `/community` | Chat history, messages, images, pins/reactions and member interactions | Learner plus community eligibility |
| `/notifications` | In-app inbox and notification navigation | Learner |
| `/progress` | Notice and link to the learner web `/progress` page | Learner; requires a configured web base URL to open the link |
| `/roadmap` | Learning-goal/roadmap presentation | Learner |
| `/cart`, `/wishlist`, `/upgrade` | Course selections, saved courses, plan comparison and payment-order flow | Learner plus backend purchase/plan rules |
| `/notes`, `/settings`, `/support` | Personal notes, account/preferences and support interactions | Learner |

Notification routing maps backend action metadata into supported mobile routes and falls back to the notification inbox when necessary. The configured custom scheme enables application linking, but this repository does not establish universal/app-link domain verification or successful Google redirect configuration for every platform.

## Authentication, storage and lifecycle

[auth.store.ts](src/features/auth/store/auth.store.ts) is a custom external store using `useSyncExternalStore`, not Zustand. It tracks account/hydration/loading/error and kickout state, performs password/social login, restores credentials, and clears sessions on logout/termination. The Google hook uses Expo AuthSession's ID-token request and sends the resulting identity token to the backend; platform OAuth IDs must match native application identity and provider redirect configuration.

[storage.ts](src/lib/storage.ts) separates AsyncStorage from SecureStore. Native access/refresh tokens use SecureStore with in-memory caches; preferences, user/cache data, selected local drafts and pending order state use AsyncStorage. The wrapper catches storage errors; it is not a universal browser secure-storage implementation and does not enable biometric login merely because SecureStore is present. Web-preview token persistence must be verified separately.

The Axios client attaches bearer tokens and correlation IDs. Eligible authentication failures trigger coordinated refresh and request retry; blocked-account/other-device termination events clear session state and show feedback rather than endlessly retrying. Refresh uses `POST /auth/refresh-token` with the SecureStore value in `x-refresh-token`; browser-only refresh cookies are not the native persistence mechanism.

[session.stream.ts](src/services/session.stream.ts) supports EventSource or incremental XMLHttpRequest streaming, reconnect behavior, session checks and AppState handling. Authentication state controls watcher start/stop; foreground transitions recheck relevant state. Community connections and push registrations have their own lifecycle cleanup. Assessment exit/background hooks can synchronize or finalize session state according to server rules; backgrounding is not a promise of an indefinitely paused test.

## API, state and synchronization

[api.config.ts](src/config/api.config.ts) requires `EXPO_PUBLIC_API_BASE_URL` and throws at import when it is absent. Endpoint paths are gateway-rooted (`/auth`, `/courses`, `/practice`, `/progress`, etc.), not universally `/api/...`. [api.client.ts](src/services/api.client.ts) has a 120-second default timeout, gateway envelope/error parsing, selected Zod response validation, and auth/session listeners. Domain services/hooks build on that client.

Query defaults are a 60-second stale time, 10-minute garbage collection, one retry and no refetch on window focus. Features use query invalidation/refetching, refresh controls and pagination according to their endpoints. Native local state and stores hold UI/session/settings state; the backend remains authoritative for enrolled content, grades, mastery, subscriptions and eligibility.

Socket.IO is used for community chat; SSE/session polling is used for session validity. Push receipt invalidates notification queries and taps resolve an appropriate screen. Do not describe all XP/rank/progress changes as socket-synchronized.

AsyncStorage drafts and query caches improve continuity, but there is no general offline-first mutation queue or verified fully offline deck/exam workflow. Network access is required for authentication, server sessions, submissions, grade retrieval, payments and most content requests.

## Learning and assessment workflows

- **Courses:** browse/enroll, open curriculum, consume lessons and record completion, then start eligible chapter/final assessments. Answer/session synchronization and submitted skill recordings belong to backend-owned timed sessions.
- **TOEIC and placement:** create/resume an attempt, navigate questions with timer/audio controls, submit and inspect the returned result/history. The server determines expiration, answer correctness and access. A client countdown is not the source of truth.
- **Speaking/writing:** native input/recording feeds the submission API; results may be pending or teacher-reviewed. Status polling, retries and review must preserve that state. [toeic.estimate.tsx](src/components/exam/toeic.estimate.tsx) presents estimates separately from internal scores.
- **Vocabulary:** explore/save/enroll, enter a learning/review session and send answers to update backend SRS/mastery. Local saved drafts do not replace server scheduling.
- **Subscriptions:** plan selection creates a backend payment order. The UI follows payment status and pending order state; actual entitlement depends on backend webhook reconciliation, not a local success animation.

TOEIC conversions are application estimates: L&R /990 and Speaking/Writing /200 are separate scales. Internal course scores out of 100 and assessment passing thresholds remain distinct. No official-equivalence or guaranteed score claim is made.

## Native capabilities and permissions

| Capability | Current implementation and limitation |
| --- | --- |
| Microphone | `expo-audio` recording is requested by speaking/course/exam controls. Handle denial and interrupted/failed recording before uploading. Android declares recording/audio permissions. |
| Audio/video | Expo audio/video components and playback coordination support listening tasks, pronunciation and lessons. The shared playback mode sets `playsInSilentMode: true` and `shouldPlayInBackground: false`; background playback and lock-screen controls must not be assumed from manifest permissions alone. |
| Images/camera | Community image selection uses ImagePicker and media-library access, including permission requests and a custom picker modal. Native camera/library behavior requires device validation. |
| Push notifications | Device registration requests an Expo push token using the EAS project configuration, registers it with backend preferences, and filters notifications by account/settings. The code disables registration on non-device targets, non-native platforms and Expo Go/store-client execution. Use a native build on a physical device for this workflow. |
| Linking | Expo scheme, Google AuthSession redirects, web progress links, notification destinations and external payment/support links use platform navigation/linking. |
| Analytics | PostHog is conditional on the public key, captures lifecycle/screens and identifies the authenticated learner. Session replay is explicitly disabled in the current setup. |

Android also declares foreground-service/media-playback, notification, vibration and boot permissions in `app.json`. These declarations alone do not demonstrate a background task scheduler. No location feature is established by the current capability inventory. iOS permission descriptions and native plugin output should be checked in a generated build before distribution; there is no checked-in native iOS/Android project to certify from source alone.

## Localization and interface

[i18n.config.ts](src/i18n/i18n.config.ts) loads Vietnamese/English resources, defaults/falls back to Vietnamese, and restores/persists `i18nextLng` through AsyncStorage. The `ui` text helper complements the main translation namespace. Preserve resource parity and placeholders, then run `npm run i18n:check` after translation edits.

[ThemeProvider](src/contexts/theme.context.tsx) and NativeWind RGB variables coordinate appearance and light/dark colors. Screens use safe-area handling, native keyboard-aware layouts, loading indicators, skeletons/feedback dialogs, empty/error states and refresh/list controls where implemented. Reanimated and shared motion primitives animate tabs and interactions. This is a native UI implementation; web-only behavior and accessibility conformance are not implied by styling or animation libraries.

## Development setup

1. Use npm and a Node version compatible with the current dependencies. The installed Expo package requires Node `^22.13.0 || ^24.3.0 || ^26.0.0 || >=27.0.0`; React Native also requires at least the corresponding modern Node line. Node 22.13 or a later compatible Node 22 release is a concrete common option. The OTA workflow selects Node 22 without a minor pin.
2. Install from the lock file:

   ```bash
   npm ci --legacy-peer-deps
   ```

3. Copy `.env.example` using `Copy-Item .env.example .env` on PowerShell or `cp .env.example .env` on macOS/Linux. Configure the public variables below before starting Metro.
4. Start the backend with accessible infrastructure, gateway, media and enabled AI/notification services. Obtain a learner account through the normal verification flow.
5. For Android emulation use an Android Studio AVD/SDK; physical-device testing requires an accessible Metro bundle and API address. iOS Simulator requires macOS/Xcode. Native push and platform OAuth should be tested with a correctly configured native build, not inferred from Expo Go or web preview.
6. Start `npm run dev` (tunnel) or `npm run dev:lan` (local network), then open a compatible development client/runtime. A Metro tunnel does **not** expose your local backend automatically.

### Backend network addresses

| Target | Example API URL when your gateway is configured on port 8080 | Requirements |
| --- | --- | --- |
| Physical device | `http://<development-computer-LAN-IP>:8080` | Both devices must have network access; gateway must listen on a reachable interface and firewall must allow it. Use a reachable HTTPS gateway for remote testing. |
| Android Emulator | `http://10.0.2.2:8080` | Standard Android Emulator host alias; other emulator products can use different host mappings. |
| iOS Simulator | `http://localhost:8080` | Works when gateway runs on the same Mac; not the address of a separate Windows development machine. |
| Web preview | `http://localhost:8080` | Browser must reach the gateway; browser CORS/cookie constraints apply. |

These are development examples, not built-in defaults. Physical-device `localhost` refers to the device itself. Native network security may restrict plain HTTP; verify generated platform settings or use HTTPS rather than assuming every build permits cleartext traffic.

## Environment variables

| Variable | Required / default | Purpose |
| --- | --- | --- |
| `EXPO_PUBLIC_API_BASE_URL` | Required; no default, import-time validation | Gateway origin without an invented global `/api` prefix. |
| `EXPO_PUBLIC_WEB_BASE_URL` | Needed for web links; no default | Learner web origin; `/progress` is resolved against it and must use HTTP/HTTPS. |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | Required for configured iOS Google login; defaults to empty | Platform Google OAuth client ID; the hook derives its iOS redirect URI from this ID. |
| `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` | Required for configured Android Google login; defaults to empty | Android Google OAuth client ID matching the application/signing configuration. |
| `EXPO_PUBLIC_POSTHOG_KEY` | Optional; no key disables the SDK client | Publishable product-analytics project key, not a personal API key. |
| `EXPO_PUBLIC_POSTHOG_HOST` | Optional setting passed to SDK; no app-level host fallback | PostHog ingestion endpoint. |

All `EXPO_PUBLIC_*` values are bundled client-visible configuration. Keep backend/internal secrets, private provider keys, service-account credentials and signing keys out of these values. Metro/EAS build/update environments must each supply the appropriate settings; a local `.env` is not proof that cloud builds have the same configuration.

## Commands

| Command | Actual script behavior |
| --- | --- |
| `npm run dev` | `expo start --tunnel`; does not clear cache. |
| `npm run dev:tunnel` | Same tunnel start. |
| `npm run dev:lan` | `expo start` using the normal local development connection. |
| `npm run dev:clean` | Tunnel start with Metro cache clearing (`-c`). |
| `npm run android` | `expo start --android`; opens a development runtime, does not build an APK. |
| `npm run ios` | `expo start --ios`; simulator launching requires macOS and suitable tooling/runtime. |
| `npm run web` | `expo start --web`; this is the Expo web preview, not the separate Next.js learner app. |
| `npm run lint` | `expo lint`. |
| `npm run i18n:check` | Translation consistency verification. |
| `npm run postinstall` | Runs the optional `scripts/fix-ws.js` only when that file exists. |

No `build`, `test` or EAS npm alias is declared. Use configured EAS commands below rather than invented npm build scripts.

## Builds, updates and distribution

[eas.json](eas.json) requires EAS CLI `>=15.0.0` and uses remote app-version management. EAS project identity/update URL are already configured in `app.json`; use the project's authorized Expo account and do not replace those identifiers during ordinary setup.

| Profile | Checked-in configuration | Intended output |
| --- | --- | --- |
| `development` | `developmentClient: true`, internal distribution | Development-client build request. `expo-dev-client` is not declared in the current package manifest, so verify this profile's native requirements before relying on it. |
| `preview` | Internal distribution, `preview` channel, Android `apk` | Internal Android APK. |
| `production` | `production` channel, Android `app-bundle` | Android AAB; iOS uses EAS platform configuration/credentials. |

With an authorized EAS CLI/account and configured build credentials/environment:

```bash
eas login
eas build --platform android --profile preview
eas build --platform android --profile production
eas build --platform ios --profile production
```

The repository configures `googleServicesFile` for Android and a production submit profile; Firebase/push signing, Apple provisioning, store accounts and successful builds are external requirements. Do not publish service-account private keys or signing credentials in documentation or source.

Expo Updates uses app-version runtime compatibility, checks on load and a four-second cache fallback timeout. [.github/workflows/eas-update.yml](.github/workflows/eas-update.yml) runs on `main`/`develop`, authenticates with `EXPO_TOKEN` and publishes **Android preview-channel** updates with the preview environment. It is not a production-channel rollout or native app-store build pipeline. Native dependency/config changes require a compatible new binary rather than assuming an OTA JavaScript update is sufficient. README-only changes are excluded by that workflow's path filters.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| App immediately reports missing API URL | Set `EXPO_PUBLIC_API_BASE_URL`, restart Metro and supply the same setting to the build/update environment. |
| Bundle loads but API requests fail | Metro tunnel and backend exposure are different. Verify reachable device-specific URL, gateway bind address/firewall, HTTPS and backend services. |
| Native module/runtime incompatibility | Compare the lockfile Expo/RN versions with the installed native client. The current project is SDK 58 / RN 0.88, not the older SDK/RN versions stated in previous documentation. |
| Metro shows old styles or stale modules | Restart with `npm run dev:clean`; confirm NativeWind Metro/Babel configuration and locked dependencies before changing packages. |
| Push registration is disabled | A physical iOS/Android device and non-Expo-Go native build are required by the code. Check permissions, EAS project token, account preferences and backend device registration. |
| Recording or playback fails | Check microphone permissions, native runtime/module versions, audio mode/interruptions, submitted upload and server ffmpeg/provider status. |
| Google login does not return | Verify platform OAuth IDs, redirect scheme, package/bundle identity and signing setup. Empty IDs do not enable social login. |
| Login expires or another device signs in | Review active-session scope, token refresh and the kickout flow. The mobile and learner web app share the backend learner session scope. |
| Progress link does not open | Configure a valid HTTP/HTTPS `EXPO_PUBLIC_WEB_BASE_URL`; the general progress route intentionally links to web. |
| EAS build/update fails | Check account access, CLI/profile, build environment, native plugin credentials and runtime compatibility. Repository configuration is not proof of a successful build. |

These are diagnostics tied to implementation, not a claim that every listed failure currently occurs.

## Integration and development guidelines

The [backend](../backend/README.md) provides authenticated HTTP APIs, community Socket.IO, session SSE, queued grading, media and payment reconciliation. The [administration portal](../frontend-admin/README.md) authors content and reviews learner work; the [web learner app](../frontend-web/README.md) shares account/content data and provides detailed progress pages. Native tokens/preferences and web browser stores are independent; server state synchronizes through APIs and explicit realtime/delivery mechanisms.

Start backend dependencies/services first, then Metro. The parent Windows workspace command can open a mobile terminal automatically; do not start another bundler unnecessarily. Preserve authentication hydration, AppState cleanup, query invalidation, permission-denial handling and server-authoritative exam/session state when adding screens. Reuse gateway services instead of embedding private cloud keys or reimplementing scoring on the device.

## License and verification limits

This application includes an [MIT license](LICENSE). Sibling projects and third-party components have their own licensing terms.

Native signing, store publication, push delivery, OAuth provider configuration, live backend data, device compatibility, performance and fully offline behavior cannot be certified from source inspection. This README documents configured support and implemented flows without claiming end-to-end release validation or inventing missing build profiles.

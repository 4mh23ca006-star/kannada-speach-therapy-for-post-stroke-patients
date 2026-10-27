# Kannada Speech Aid: Technical Review Brief

**Prepared:** 28 September 2026  
**Audience:** AIISH speech-language pathology / clinical reviewers  
**Purpose:** Describe the current application for a technical and clinical review. This document contains no credentials or patient records.

## 1. Project Summary

Kannada Speech Aid is a browser-based, bilingual (English/Kannada) speech-practice and therapy-workflow application. It has patient and therapist roles. Patients can practice Kannada vowels, consonants, words, sentences, picture naming, breathing, matching, and oral-motor movements. Therapists can review patient activity and maintain clinical workflow records such as plans, assessments, SOAP notes, appointments, and messages. [S1, S9, S14]

The project is a prototype/application codebase, not a validated medical device. Scores and feedback are practice aids; they should not be treated as diagnosis, a substitute for clinician judgement, or evidence of treatment efficacy. The code's AIISH branding does not itself establish institutional approval, sponsorship, or clinical validation.

## 2. Current Speech-Practice Evaluation

- **Vowels:** The patient exercise route records a short audio sample. Its trained-model path sends a WAV recording to the Python FastAPI vowel service, which loads `vowel_model.joblib` and predicts one of the configured Kannada vowel classes. The model is a scikit-learn classifier bundle (selected by the training script from SVM, MLP, and Random Forest candidates) using pooled MFCC, delta, and delta-delta features. The extraction script creates a 78-value vector per sample. A silence/noise gate runs before classification. [S2, S6-S8]
- **Vowel fallback:** If the trained service is unavailable, the browser uses Web Audio API signal processing to estimate pitch and formant-like features, then compares them with hand-entered vowel reference values. This is a heuristic fallback, not the trained model and not a clinically validated pronunciation measure. [S6]
- **Words, consonants, sentences:** The exercise route invokes the browser's Web Speech API configured for Kannada (`kn-IN`) to obtain a transcript. Local code normalizes text and compares it with the prompt using character edit distance / Levenshtein similarity; it produces a text score, word differences, and fixed feedback. This evaluates transcript similarity, not phonetic articulation directly. [S2, S3]
- **Picture naming:** The picture-naming page uses the browser speech-recognition API and a separate local string-similarity score. Captured playback audio is represented as a temporary browser object URL; the reviewed flow logs the transcript and score, not that URL as an audio upload. [S4]
- **Other activities:** Breathing, matching, and the current oral-motor page are guided exercises. Oral-motor uses timed repetitions and browser speech-synthesis voice cues; camera-based expression evaluation has been removed. [S5]

The Web Speech API is supplied by the user's browser. Depending on browser/vendor/settings, speech recognition may process audio remotely. The application cannot guarantee on-device transcription. The vowel audio is also sent to whichever Python/custom inference URL is configured; it is local only when that service is genuinely running on the user's own computer. [S3, S4, S6]

## 3. Patient and Therapist Workflows

**Patient workflow:** Sign up/log in, complete onboarding/profile details, select practice items, record attempts, view scores and progress, use guided tools, review appointments, message a therapist, and join a video session when configured. The patient routes are registered in the application router. [S1, S14]

**Therapist workflow:** Review the roster and patient detail view, inspect practice history and trends, create/edit practice plans manually, maintain patient/EHR and SOAP information, complete therapist assessments, schedule appointments, manage notification templates, message patients, and initiate video sessions. [S1, S14, S15]

The application includes fixed educational content and workflow screens. It does not currently have a Gemini chatbot, AI agent insights, Gemini plan generation, Gemini speech evaluation, or Gemini oral-motor image evaluation in the current source tree. The manual plan builder remains available. This reflects the local source inspected for this brief; it does not verify or remove functions previously deployed to a remote service. [S1, S15-S18]

## 4. Frontend File Inventory

### Routes / Pages (`src/pages`)

- `Appointments.tsx` — therapist appointment scheduling and management.
- `Assessments.tsx` — patient assessment flow.
- `Breathing.tsx` — guided breathing practice.
- `ExerciseDetail.tsx` — individual vowel/word/consonant/sentence practice, recording, evaluation, and attempt logging.
- `ExerciseList.tsx` — browse practice exercises by category.
- `Home.tsx` — public home/entry page.
- `Login.tsx` — registration and sign-in.
- `MatchingGame.tsx` — visual matching activity.
- `Messages.tsx` — patient/therapist messaging interface.
- `MyAppointments.tsx` — patient appointment list.
- `NotFound.tsx` — fallback route.
- `NotificationTemplates.tsx` — therapist notification-template management.
- `Onboarding.tsx` — patient onboarding/profile completion.
- `OralMotor.tsx` — timed, voice-cued oral-motor exercise set; no camera evaluation.
- `PatientDashboard.tsx` — patient summary and practice entry points.
- `PatientDetailView.tsx` — therapist's patient record, progress, notes, and assessments.
- `PatientProfile.tsx` — patient profile management.
- `PictureNaming.tsx` — picture selection/naming and browser speech recognition.
- `PlanBuilder.tsx` — manual seven-day plan editor and save flow.
- `Progress.tsx` — patient practice history and progress visualizations.
- `ResetPassword.tsx` — password update UI for an authenticated user.
- `Roadmap.tsx` — staged practice roadmap.
- `TherapistDashboard.tsx` — therapist roster and monitoring dashboard.
- `VideoSession.tsx` — Daily.co video-session iframe workflow.

### Components (`src/components`)

- `AccuracyTrendChart.tsx` — accuracy trend visualization.
- `AiishMysoreMap.tsx` — map/directions link/embed for AIISH Mysuru.
- `CustomPracticeWords.tsx` — therapist/patient custom-word practice support.
- `DashboardShell.tsx` — role-based dashboard shell and navigation.
- `EhrPanel.tsx` — patient-record panel.
- `LetterWordPractice.tsx` — focused practice for letter-associated words with browser recognition.
- `NavHeader.tsx`, `NavLink.tsx`, `ProfileMenu.tsx`, `ThemeSwitcher.tsx` — navigation, account, and appearance controls.
- `NotificationBell.tsx`, `NotificationSettings.tsx`, `ReminderBell.tsx` — notification and reminder UI.
- `ResumePracticeCard.tsx`, `SessionTimer.tsx` — resume-practice and session timing widgets.
- `SentenceBuilder.tsx`, `SentenceFormationBoard.tsx` — sentence construction activities.
- `SoapNoteEditor.tsx` — therapist SOAP-note editor.
- `TherapistAssessmentPanel.tsx`, `TherapistContact.tsx` — therapist assessment/contact UI.
- `VowelPracticePanel.tsx` — contains vowel selection, recording, score display, and model-status UI, but it is not mounted by any current page/route in this workspace.
- `VowelModelUploadModal.tsx` — model mode/custom inference endpoint settings. It is only imported by the currently unmounted `VowelPracticePanel`; its file-upload UI stores the selected filename/configuration and does not itself implement ONNX/TensorFlow inference.
- `components/ui/*` — reusable shadcn/Radix-style controls (buttons, dialogs, forms, charts, menus, navigation, etc.), not separate therapy workflows.
- `components/vowel-service/*` — Python model service, training/inference code, feature archive, and trained model artifact.

## 5. Data, Context, and Utility Modules

- `src/data/exercises.ts` — fixed exercise bank: 15 vowels, 32 consonants, 35 words, and 20 sentences; loaded by the exercise list/detail screens. [S1, S2, S9]
- `src/data/letterWords.ts`, `pictureCards.ts`, `assessmentBank.ts` — letter-word associations, picture-naming content, and assessment questions/content.
- `src/contexts/AuthContext.tsx` — client session, sign-up/sign-in, role, and logout state; shared through the app provider. [S1, S10]
- `LanguageContext.tsx`, `ThemeContext.tsx`, `NotificationsContext.tsx` — language, theme, and notification state.
- `src/hooks/use-mobile.tsx`, `use-toast.ts` — responsive detection and toast notifications.
- `src/lib/kannadaSpeechRecognition.ts` — Web Speech API wrapper plus local transcript normalization/similarity scoring; called by `ExerciseDetail.tsx` and `LetterWordPractice.tsx`. [S2, S3]
- `src/lib/vowelPredictor.ts` — audio feature extraction, service detection, trained/custom API call, and acoustic fallback; called by `ExerciseDetail.tsx`. It is also imported by the currently unmounted `VowelPracticePanel.tsx`. [S2, S6]
- `src/lib/speak.ts` — browser speech synthesis for prompts/cues.
- `src/lib/logAttempt.ts` — persists practice attempt summaries; called from exercise and guided-activity screens. [S2-S5, S13]
- `assessmentPdf.ts`, `assessmentTemplates.ts` — assessment PDF/template helpers.
- `notificationPrefs.ts`, `notify.ts`, `utils.ts` — notification preferences, notification utilities, and shared helpers.
- `src/integrations/supabase/client.ts`, `types.ts` — Supabase JS/PostgREST-compatible client wrapper and database TypeScript types. The client is imported by auth and data-access code. Despite the package/client names, local configuration points this client at the custom Express server; it is not proof that a Supabase-hosted backend is active. [S10, S11]

## 6. Backend and Storage

- `server/index.ts` — Express API, normally port `3001`. It implements health, sign-up, login/token refresh, user/password update, logout/recovery stubs, profile RPC, therapist directory, and a generic authenticated `/rest/v1/:table` interface. The frontend's Supabase client is used as a PostgREST-style client against these routes. [S10, S11]
- Authentication hashes passwords with bcrypt and issues JWTs. Therapist self-registration is disabled unless explicitly enabled by environment configuration. JWTs are stored client-side in local storage.
- `server/migrate.ts` — repeatable MySQL schema migration; destructive database reset requires an explicit environment flag. [S12]
- MySQL tables cover users/roles, patient and therapist profiles, therapy sessions, speech attempts, appointments, SOAP notes, intake assessments, secure messages, custom practice words/plans, reminders, assessments, notifications/preferences/templates, auth events, and a legacy `agent_insights` table.
- If MySQL is unavailable, the Express backend falls back to `server/local_users.json` for local persistence. That is a plain local JSON file, not an encrypted or production-grade clinical datastore. [S11]
- `server/view-db.ts` — diagnostic script that prints database rows; treat its output as sensitive.
- `server/reset-mysql-password.ps1` and `server/testPass.ts` — local administrative/testing utilities that should not be distributed as-is; review/remove before sharing.

## 7. Python Vowel Service

- `src/components/vowel-service/app.py` — FastAPI endpoints: `GET /health` and `POST /predict-vowel` (multipart audio file plus target vowel); called by `src/lib/vowelPredictor.ts` when the service is detected/configured.
- `infer.py` — loads the serialized joblib bundle and predicts a class/confidence; called by the FastAPI route.
- `extract_features.py` — silence check and MFCC/delta feature extraction at 16 kHz; used by both training and inference.
- `train.py` — compares SVM, MLP, and Random Forest candidates, evaluates a held-out split and cross-validation, and saves the selected bundle. [S6-S8]
- `requirements.txt` — Python inference/training dependencies.
- `features.npz` and `vowel_model.joblib` — generated feature archive and serialized trained classifier; `KanDataSet/` contains the data used by the training pipeline.

The training script has evaluation code, but the repository overview alone does not establish a validated accuracy result. The data source, consent, speaker demographics, recording conditions, class balance, and speaker-independent evaluation should be reviewed with the clinician/research team. A random sample split can overestimate generalization if recordings from the same speaker occur in both train and test splits.

## 8. External Services and Data Flow

- **Application records:** Browser UI sends account/profile/practice/clinical-workflow data to the configured Express API. The API stores it in MySQL or, in local fallback mode, the local JSON store. [S10-S13]
- **Word/sentence transcription:** Audio is passed to the browser's Web Speech API; implementation/privacy behavior is browser-vendor-dependent. Recognized text and scores are sent to the app backend as practice-attempt data. [S2-S4, S13]
- **Vowel inference:** Recording is analyzed in the browser for basic audio gates/features, then is posted to the configured Python/custom model API when online. In production, that inference host must be deliberately deployed and secured; Vite's `/vowel-api` proxy only applies during Vite development. [S6-S8]
- **Video appointments:** `daily-create-room` and `VideoSession.tsx` use Daily.co. Video/audio traffic is handled by Daily.co, not the local Express process. [S16, S17]
- **Optional database mirror:** `mirror-external-db` can copy selected application tables to a separately configured PostgreSQL database when invoked by a therapist. This is a high-sensitivity export path. [S18]
- **Other network resources:** Google Fonts and the AIISH map/directions components load Google-hosted resources. No Gemini/API-key model call remains in the current local `src/` or `supabase/functions/` source after the recent removal.

The repo retains Supabase migration history and two non-Gemini Edge Functions (`daily-create-room`, `mirror-external-db`). The local Express API does not itself serve Supabase Edge Function routes. These integrations require a separately configured/deployed Supabase project and secrets. Existing remote functions, if previously deployed, are not removed by deleting local source files. The legacy `agent_insights` schema/data may also remain in existing databases.

## 9. Security and Sharing Warnings

**Do not send the whole workspace or upload it publicly as-is.** The current ignore file does not exclude all sensitive/local files. Before sharing source or a ZIP:

1. Exclude `.env` and all local environment files; rotate any real database credentials or signing secrets contained in local files.
2. Exclude `server/local_users.json` and database exports. The JSON store contains speech-attempt records and must be treated as sensitive health-related data.
3. Review/remove `server/reset-mysql-password.ps1` (contains a hard-coded credential) and `server/testPass.ts` before distribution.
4. Do not share real patient recordings, transcripts, names, contact details, medical notes, or unredacted screenshots without the correct authorization/consent.
5. Review `server/view-db.ts` output and any `KanDataSet` audio for personal data, data-use rights, and participant consent.
6. Use a dedicated least-privilege database account and strong production JWT secret; host behind HTTPS. The Express code parses `CORS_ORIGIN`, but the current CORS middleware uses `origin: true`, so production origin restriction needs a code/configuration review.
7. Confirm whether any Gemini functions remain deployed remotely and remove them in the hosting project if the goal is to stop those services completely.

This brief is safe to share by itself, but it is not a privacy/security audit or a declaration of regulatory compliance.

## 10. Build, Tests, and Deployment Status

- Frontend: React 18, TypeScript, Vite, React Router, Tailwind CSS, and Radix/shadcn-style components.
- `npm run build` succeeds in the current workspace.
- `npm test` passes one example test; current automated test coverage is minimal and does not validate clinical scoring.
- `npx tsc --noEmit -p tsconfig.app.json` currently reports three errors in untouched files: missing `Tag` references in `SentenceFormationBoard.tsx` and an `init.headers` typing issue in `src/integrations/supabase/client.ts`.
- `npm run dev` calls Windows PowerShell startup scripts and expects Express on `3001`, Python vowel API on `8000`, and Vite on `8080`. This is a local Windows development setup, not a production deployment recipe.
- For a hosted deployment, the frontend, Express API, MySQL database, and optional Python vowel API need coordinated configuration. The trained API requires microphone/audio permissions, HTTPS in browsers, a deployed model artifact, CORS restricted to the frontend origin, and persistent storage. The built-in acoustic fallback can work without the Python service but is not the trained classifier.

## 11. Questions for Clinical Review

- Does the current exercise content and difficulty progression fit the intended patient groups and therapy goals?
- Which evaluation output is clinically meaningful: transcript similarity, vowel class/confidence, acoustic fallback score, or some combination?
- What dataset provenance, consent, speaker demographics, and recording protocols apply to the vowel model?
- What validation protocol is needed (speaker-independent split, confusion matrix per vowel, sensitivity/specificity, confidence calibration, repeated-session reliability, device/noise testing, and clinician reference ratings)?
- Should the app display these scores to patients, clinicians, or only for research until validated?
- What consent, retention, access control, hosting location, and audit requirements apply to recordings, transcripts, and health-related data?

## 12. Root and Supporting Files

- `index.html` — Vite entry HTML; `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/App.css`, and `src/vite-env.d.ts` bootstrap the app, routing, styles, and Vite types. `src/assets/*` contains frontend visual assets.
- `package.json` — scripts and JavaScript dependencies; `package-lock.json`, `bun.lock`, and `bun.lockb` are dependency lockfiles from npm/Bun workflows.
- `vite.config.ts`, `vitest.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `eslint.config.js`, `tailwind.config.ts`, and `postcss.config.js` — build, test, type-check, lint, and CSS tooling configuration.
- `components.json` — shadcn/ui component-generator configuration.
- `README.md` — local setup and deployment notes. `.env.example` — placeholder environment-variable template. `.env` — machine-local settings; do not share.
- `start-all.bat`, `start-all.ps1`, and `start-vowel-service.ps1` — Windows local development launchers for the frontend, API, and Python model service.
- `public/favicon.svg`, `public/placeholder.svg`, and `public/robots.txt` — static public assets and crawler instruction.
- `supabase/config.toml` and `supabase/migrations/*.sql` — Supabase project configuration and historical SQL migrations. The migrations overlap the custom MySQL schema and should be treated as migration history, not proof the local app is backed by Supabase Auth/Postgres.
- `KannadaLettersRecognition_MachineLearning.zip` and the vowel-service model/data artifacts — binary research/model assets; check dataset ownership, consent, and redistribution permissions before sharing.

This inventory covers the authored application source, current configuration, and runtime artifacts relevant to review. It does not describe each third-party file under `node_modules`, Python virtual environments (`.venv` / `venv`), Python caches, or generated `dist` output. Those folders should generally be excluded from a review package unless the reviewer specifically requests them.

## 13. Source Citations and Where Used

The `[S#]` citations in this brief point to the repository files that implement or wire the described feature. The “Where used” column names the app route, screen, caller, or service relationship. These are source-code citations, not external research publications.

| Citation | Source file(s) | Where used / what it supports |
| --- | --- | --- |
| [S1] | `src/App.tsx` | Root provider setup, route registration, and patient/therapist route protection. This is the router entry point for the page inventory. |
| [S2] | `src/pages/ExerciseDetail.tsx` | Patient route `/exercise/:id`; invokes the vowel predictor for vowel items and browser transcript evaluation for non-vowel items. |
| [S3] | `src/lib/kannadaSpeechRecognition.ts` | Browser Web Speech API wrapper, Kannada locale, transcript filters, normalization, and local similarity scoring. Called by [S2] and [S19]. |
| [S4] | `src/pages/PictureNaming.tsx` | Patient route `/picture-naming`; directly creates a browser speech recognizer and computes a local string-similarity score. |
| [S5] | `src/pages/OralMotor.tsx` | Patient route `/oral-motor`; current timed repetitions and speech-synthesis cues, without camera capture/evaluation. |
| [S6] | `src/lib/vowelPredictor.ts` | Vowel feature extraction, local acoustic fallback, service health checks, and audio POST to a configured inference endpoint. Called by [S2]. |
| [S7] | `src/components/vowel-service/app.py` | Python service `GET /health` and `POST /predict-vowel`; called by [S6] when the service is available/configured. |
| [S8] | `src/components/vowel-service/infer.py`, `extract_features.py`, `train.py` | Serialized model inference, MFCC feature pipeline, and offline model-training/evaluation implementation used by [S7]. |
| [S9] | `src/data/exercises.ts`, `letterWords.ts`, `pictureCards.ts`, `assessmentBank.ts` | Fixed practice and assessment content consumed by the corresponding patient practice/assessment screens. |
| [S10] | `src/contexts/AuthContext.tsx`, `src/integrations/supabase/client.ts`, `types.ts` | Shared auth/session state and PostgREST-compatible data client imported across pages and contexts. |
| [S11] | `server/index.ts` | Custom Express health/auth/profile/directory/generic REST API used by the frontend client in local configuration. |
| [S12] | `server/migrate.ts` | MySQL schema initialization and additive migrations used by the Express backend. |
| [S13] | `src/lib/logAttempt.ts` | Creates/uses a therapy session and writes practice-attempt summaries; called by practice and guided-activity screens. |
| [S14] | `src/pages/PatientDashboard.tsx`, `TherapistDashboard.tsx`, `PatientDetailView.tsx`, `src/components/DashboardShell.tsx` | Patient overview, therapist roster/patient review, clinical workspace panels, and role-based navigation. |
| [S15] | `src/pages/PlanBuilder.tsx` | Therapist route `/therapist/plan/:patientId`; the current plan creation flow is manual and saves the selected seven-day plan. |
| [S16] | `src/pages/VideoSession.tsx` | Shared route `/video/:roomId`; embeds a Daily.co session and requests room setup when an appointment ID is supplied. |
| [S17] | `supabase/functions/daily-create-room/index.ts` | Supabase Edge Function that authenticates therapist access, creates/reuses a Daily.co room, and updates the appointment. Called by [S16]. |
| [S18] | `src/pages/TherapistDashboard.tsx`, `supabase/functions/mirror-external-db/index.ts` | Therapist dashboard action that invokes the external PostgreSQL mirror Edge Function. |
| [S19] | `src/components/LetterWordPractice.tsx` | Focused letter-word exercise mounted within [S2]; uses [S3] for browser recognition and local text scoring. |
| [S20] | `src/components/VowelPracticePanel.tsx`, `VowelModelUploadModal.tsx` | Contains a second vowel-practice/settings UI implementation, but current route/page searches found no mount/import from the routed app. These screens are therefore not currently reachable through normal navigation; the active vowel route is [S2]. |

No external dataset paper, model-performance publication, or clinical validation study was identified as a citation in the reviewed project files. The AIISH clinical/research team should supply the appropriate dataset provenance, publication, consent documentation, and validation references before those claims are made in a formal submission.

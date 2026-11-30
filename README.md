# SiteWalk — construction site walks

Standalone solo site-walk application for desktop browsers, phones and tablets, with Capacitor iOS and Android projects. CAS-TX demo target: **https://cas-tx.com/Sitewalk/**. Bidlark integration is a later phase; this project does not use Bidlark services or customer data.

**Release status: deployed release candidate; physical-device and store-signing gates remain open.** See [production acceptance](docs/RELEASE-ACCEPTANCE.md) and [operations](docs/OPERATIONS.md). A working demo, passing automated tests or a generated app package alone does not mean every release gate has passed.

Test packages and checksums: [SiteWalk 0.2.0-rc7](https://github.com/ExJtac/fieldwalk-sitewalk/releases/tag/v0.2.0-rc7). The Android APK is debug signed; the Android release bundle and iOS device archive are unsigned.

## Run

```sh
npm ci
npm start
```

Open http://localhost:4175. Node 22.16+ is required. For optional private remote backups, set REGISTRATION_TOKEN to an operator-generated random invitation before starting. There is no default account or password; create an account with that invitation through Remote backup. Registration is disabled when no invitation is configured. Device-local field work needs no account.

## Features

- Project dashboard with name/location search, sorting and unfinished-visit shortcuts; separate project details and searchable walk lists with newest/oldest/name sorting and filter-preserving search clearing; independent project/walk creation, editing, status filters, paged large-workspace lists and recoverable project/walk/item archives.
- Optional drawing reuse between visits with independent markups, exact activity links, and a finish-review screen that keeps unresolved findings and checklist items visible. Phone navigation includes wrapping section controls and a dismissible keyboard-accessible menu. Recent visits keep the current walk within reach, with a shortcut to the complete project list.
- Live web photo/video capture; native photo capture and mobile video camera picker; existing-media import, captions, playback and original downloads.
- Audio recording, pause/resume, incremental durable recording chunks, interruption recovery and a 250 MB automatic segment limit. Foreground recording stops and saves on backgrounding. Pending permission requests can be cancelled; late camera/microphone streams are released. Failed recording-save recovery does not duplicate an already saved clip. Continuous background recording is not supported.
- Multi-page PDF and image drawings, zoom, per-sheet ink, highlighting, rectangles, arrows, text, undo, drawing-linked observation pins and marked-up PNG exports.
- Typed and handwritten notebook pages.
- Punch lists with status, priority, location, trade, due date and attached-media references.
- General, MEP and punch-walk checklist templates plus custom checklists.
- Printable and downloadable PDF reports with notebook sketches, marked-up sheets, photo previews, findings/checklists and media registers.
- Local IndexedDB persistence, stale-tab conflict protection, a PWA offline cache, portable complete JSON backup and validated additive restore.
- In-app web updates reload only the chosen tab, preserve its selected project/visit/section, and wait for recordings, imports and saves. Other open tabs keep their own cached app version; an update page also supports older cached releases.
- Native filesystem recovery copies and native export/share sheets.
- Optional authenticated remote backups with private per-user originals, CSRF checks, session expiration, password changes, account deletion, upload signatures, quota enforcement and optimistic concurrency.
- Encrypted operator backup/restore and isolated deployment paths.

The sample drawing is labeled and not for construction. The public demo and local app start with synthetic sample content. Field data is not committed to source control.

## Verification commands

```sh
npm run prepare                 # Bundle native/report/validation modules, fonts, PDF.js and offline cache
npm run check
npm test                        # Workflow, storage conflicts, authentication/isolation, encrypted recovery
npx playwright install chromium webkit
npx playwright test             # Desktop, phone/tablet Chromium and WebKit; outputs in the system temp folder
npm run native:sync
```

Chromium capture tests use synthetic camera/microphone devices. The Android instrumentation test checks the actual Capacitor bridge, native file persistence, audio recording/playback and activity recreation. Unsigned simulator and device Release archives are available through CI. The iOS CI acceptance harness runs only in Debug when launched with `--fieldwalk-acceptance`; it verifies native notebook/filesystem persistence, drawing rendering and PDF generation in a fresh simulator. It is excluded from Release compilation. Physical device tests and store signing remain separate gates.

## Native builds

`npx cap open ios` or `npx cap open android`. Capacitor 8 requires Xcode 26 for iOS. The app targets iOS/iPadOS 16 or later. Android uses SDK 36 and Java 21; keep Android System WebView updated. PDF.js uses its compatibility build for older browsers. Application ID is currently `com.castx.sitewalk`; confirm final ownership and store identity before signing. No App Store or Play Store publication is implied by a simulator/debug build.

Web exports use browser downloads. Native exports use private cache files and the share sheet. Native camera results and original files are stored privately. Generated web assets are copied with `npm run native:sync` before each native build; native assets are bundled rather than relying on a web service worker.

## Architecture

- `dist/app.js`: shell and workflow orchestration.
- `dist/projects.js`: project dashboard, project details and walk lists.
- `dist/walk-workflow.js`: visit summaries, finish review and drawing reuse.
- `dist/field-features.js`: observations, checklists and search.
- `dist/storage.js`: device persistence, atomic restore and stale-tab conflict control.
- `dist/capture.js`: durable recording lifecycle and recovery.
- `dist/ink.js`, `dist/strokes.js`: normalized per-page/per-note annotation rendering.
- `dist/cloud.js`: optional backup session, queue, remote revision and additive restore.
- `src/native.js`: Capacitor camera, app lifecycle, filesystem and share adapters.
- `src/report.js`: portable PDF generation.
- `server/`: authenticated backup API, SQLite metadata and immutable original files.
- `scripts/`: preparation, tests, native artwork and encrypted operational recovery.

Keep future Bidlark authentication/billing outside the field-capture core. Stable IDs, original attachments and a versioned workspace format support an eventual project mapping/API adapter. Team collaboration, AI transcription, quantity takeoff and payments are outside this solo release.

## Storage and operating limits

Keep independent backups. Browser data may be cleared or evicted, and uninstalling a native app removes its private local files. Remote backups are optional and must be configured and verified. Default limits: 150 MB/drawing, 300 MB/media file, 2 GiB/remote account. Portable JSON backup/restore uses memory proportional to the workspace and is unsuitable for very large media collections. Retained originals can be exported individually, and the operator backup streams encryption from disk.

Fonts are locally bundled (SIL Open Font License); PDF.js licenses are under `dist/vendor`. No third-party analytics, advertising or AI service is used. See [data handling](dist/privacy.html).

## License and repository policy

SiteWalk application code is open source under the [MIT License](docs/LICENSE), copyright 2026 CAS Solutions. Bundled third-party dependencies, PDF.js, fonts and other vendor assets retain their own licenses and notices. The CAS Solutions name and branding are not a grant of trademark rights. The npm `private` flag prevents accidental registry publishing; it does not restrict the source license.

James’s standing instruction (2026-11-28): keep the latest intended SiteWalk source committed and pushed to the public `ExJtac/fieldwalk-sitewalk` repository. Keep Bidlark private and separate; never include its proprietary code, credentials or customer data here. Keep operational backups, account data, uploads, signing material, logs and generated native packages out of source control. The `dist` directory contains the authored web application and reproducible bundled web dependencies needed by the deployed app; it is not a native build-output folder.

Use this single checkout and its branches. Do not create extra checkouts, per-task reports or root-level files. Put new source/tests in their feature folders and documentation under `docs/`; use a temporary folder outside the repository for task outputs and remove only outputs created by that task. Obtain James’s permission before deleting existing files. Verify `git status --porcelain` before finishing. Preserve honest release and test status; the physical-device and signing gates above remain open.

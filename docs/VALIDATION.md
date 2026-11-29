# SiteWalk validation record

Date: November 27–29, 2026 (America/Denver / UTC). Status: release candidate; physical-device and store-signing acceptance remains open. The live demo is https://cas-tx.com/Sitewalk/.

## Capture, recovery and large-workspace hardening — November 29, 2026

Application source: `87ab4a701c7648e2c58fd59c2251a1cade91174e`. Three reproduced failures allowed cancelled permission requests to continue into camera/microphone capture. Capture now has a cancellable starting state, releases late streams, stops on backgrounding during permission requests, scopes cleanup to its own session and disables duplicate start clicks. Photo/video dialog cancellation cannot change a subsequently opened dialog. Recorder duration stops accumulating when capture stops. A separate reproduced slow-photo-save race is fixed: a photo already being written finishes in its original walk without closing a newer dialog or changing the current screen. Offline session checks do not attempt remote requests.

Failed note saves now offer Retry save, preserve in-memory edits across section navigation and request a leave-page warning until saved. Recording recovery identifies its original capture so retrying a failed final metadata save cannot duplicate an already saved clip. The optional capture identifier is preserved in portable/server backup validation; older backups remain accepted.

Projects and visit lists now render 24 projects or 20 walks per page while search, sorting and filters continue to cover every record. Page changes and filters retain useful keyboard focus. Secondary text has stronger contrast and larger labels. The suite exercises a synthetic workspace with 125 projects, 313 visits and 6,260 typed notes; this is metadata/navigation coverage, not certification of multi-gigabyte media performance.

- Core/API tests: 22 passed on final source. The preceding local desktop, phone and tablet Chromium suite passed 60/60; nine targeted final checks passed across those three profiles for slow photo-save completion, offline session checks and the complete record/export/restore workflow. Automated axe checks cover project/dialog/visit/notebook/report screens. Desktop and narrow-phone screenshots were inspected, including long names and wrapping navigation.
- Android API 36 phone (1080×2400, density 420): four instrumentation tests passed (41.983 seconds), including pending-permission cancellation, project/visit workflow, native original/state persistence, real emulator audio/playback, background saving and activity recreation. Tablet at 1600×2560/density 320: four tests passed (36.524 seconds). Debug APK and unsigned AAB match all eight checked final web assets; the AAB is confirmed unsigned. Emulator display overrides were reset and the task emulator stopped afterward.
- Final CI browser acceptance [46238431773](https://github.com/ExJtac/fieldwalk-sitewalk/actions/runs/46238431773): 102 passed, zero failures/flaky tests and eight intentional synthetic-media WebKit skips across desktop Chromium, phone Chromium/WebKit and tablet Chromium/WebKit (288.970 seconds). Final-source iPhone and iPad native acceptance also passed in the same run. Earlier runs exposed WebKit fixture setup, a startup-helper race and an offline session request during the intentional offline transition. The fixture now supplies a complete simulated media surface, the helper waits for workspace readiness, and the offline test waits for the preceding online session response before changing connectivity. No error assertions or accessibility rules were disabled.
- iPhone and iPad each passed all seven native checks: bridge, notebook filesystem persistence, original-file persistence, drawing canvas, PDF generation, HTTPS account/session/original backup/restore, and project creation/cancel/resume/finish/reopen. The final iPad simulator screenshot and browser tablet layouts were inspected. The iPhone result file confirms all checks passed; its optional simulator screenshot was not produced.
- Final unsigned iOS device archive [46238454248](https://github.com/ExJtac/fieldwalk-sitewalk/actions/runs/46238454248) passed. The downloaded archive checksum, full source stamp, iphoneos platform, app identifier, absent code signature and eight bundled assets were verified against final source.
- An actual five-page final-source PDF export was rendered with Poppler and inspected page by page: typed notes, notebook ink, findings, checklist status, both marked drawing sheets, numbered observation, photo/caption and page numbering are readable without clipping. Synthetic media and plans were used.
- Production dependency audit reported zero vulnerabilities at verification time; this is not a comprehensive security certification.
- Installed Safari could not be exercised because the native app-control service failed to start before any UI interaction. Local Playwright WebKit on macOS 14 remains unavailable as recorded below; CI WebKit and iOS simulator results do not certify the installed Safari browser.
- CAS-TX now serves `87ab4a7` after an encrypted pre-update backup. HTTPS health and all eight checked app/capture/cloud/project/workflow/CSS/service-worker/validation files match source. Data, Caddy and sibling services were not modified. All five sibling route hashes remained unchanged across this final deployment. Earlier in this task Tracking’s content changed outside these SiteWalk-scoped deployment commands; no sibling content was rolled back. Final deployed desktop/phone browser acceptance: 44/44 passed, including X/Cancel/Escape, delayed/denied capture permissions, failed-save retry, duplicate-free recording recovery, slow photo saves, PDF/markup export, offline reload and authenticated remote backup/restore/conflict. Successful tests deleted their synthetic remote accounts.

Packages and SHA-256 checksums are published as [GitHub prerelease v0.2.0-rc5](https://github.com/ExJtac/fieldwalk-sitewalk/releases/tag/v0.2.0-rc5); exact package metadata is in `docs/release-record.json`. Close all SiteWalk tabs and reopen to activate the updated offline cache; do not clear site data.

The owner confirmed that no physical devices are available. Physical capture/stylus/accessibility/interruptions, signed upgrades and store signing remain pending. The existing private backup-vault billing restriction also remains unresolved. These limitations are not waived by passing automated checks.

## Workflow polish — November 28, 2026

Application source: `9839dcfd7a8c88b81997903314fabf2ed44b86ee`. Projects now resume the selected active visit directly. New visits can reuse drawing originals with independent markup; finishing a walk reviews outstanding findings/checklists and opens the report without silently resolving unfinished work. Activity links select the exact record. Mobile navigation has complete visible tabs, accessible drawer dismissal/focus handling, larger touch controls, long-name handling and clearer recording-save feedback. X/Cancel/Escape and failed-save recovery are regression-tested.

- Core/API tests: 22 passed.
- Final CI browser suite: 51 passed, zero failures/flaky tests, four intentional synthetic-media WebKit skips in [run 46232898047](https://github.com/ExJtac/fieldwalk-sitewalk/actions/runs/46232898047). Profiles: desktop Chromium, phone Chromium/WebKit and tablet Chromium/WebKit. Responsive checks cover 320px phones, landscape phones and portrait/landscape tablets.
- Local Chromium suite: 33 passed. Local macOS 14 WebKit crashed at browser startup (bus error), before tests; current CI WebKit supplied the passing phone/tablet evidence. A final targeted recording/layout pass also passed three checks.
- Android API 36 native instrumentation: phone 3/3 passed (34.627 seconds); tablet 3/3 passed (33.567 seconds, 1600×2560 at density 320). Coverage includes project creation, cancel, resume, completion/reopen, native original persistence, audio/playback, background stop/save and activity recreation. Native tests now await durable save and capture readiness, avoiding fixed-delay races. Debug APK and unsigned AAB built successfully; final bundled app assets match the application source. Display overrides were reset afterward.
- Final iPhone and iPad simulator acceptance passed native notes/original storage, drawing canvas, PDF generation, HTTPS account/backup/restore and project/visit workflows in run 46232898047. The iPhone job passed on rerun after the first hosted simulator timed out at launch before application checks; no application change was needed.
- Unsigned iOS device Release archive: [run 46232898549](https://github.com/ExJtac/fieldwalk-sitewalk/actions/runs/46232898549) passed. Archive checksum, source stamp, bundle identifier, absent app code signature and final web assets were verified.
- CAS-TX now serves `9839dcf`, after an encrypted pre-update backup. HTTPS health and deployed app/projects/workflow/CSS/service-worker bytes match source. All five sibling route hashes remain unchanged. Data and service configuration were preserved. Final deployed desktop and Pixel 7 browser profiles: 22/22 passed, including capture/playback, PDF/markup, typed/ink notes, portable backup/additive restore, offline recovery and authenticated remote backup/conflict. Synthetic test accounts were deleted by the successful tests.

Packages are published as [GitHub prerelease v0.2.0-rc4](https://github.com/ExJtac/fieldwalk-sitewalk/releases/tag/v0.2.0-rc4), with checksums in the release assets and `docs/release-record.json`. Physical-device and signing/store gates below remain open. The private backup-vault billing restriction is documented in OPERATIONS.md; server-local encrypted backups are active.

Close all SiteWalk tabs and reopen to activate the updated offline cache. Do not clear site data. Existing backups remain compatible.

## Project-management update — November 27, 2026

Application source: `b72b87aa237317fa85f523f4d001cd7e9a8dd31c`. Projects is now the home screen, with project search/sorting, separate project details, independent walk creation, walk status filters and reversible project/walk archives. Dialog close controls no longer submit required forms. Empty projects and archived records survive backup/restore. Save failures preserve a retryable dialog and do not create duplicate walks.

- Core/API tests: 22 passed, including remote backup of empty/archived projects and rejection of dangling selected-walk IDs.
- Final deployed desktop Chromium and Pixel 7 browser profiles: 14 passed, including X/Cancel/Escape without validation, storage-failure retry, independent walks, search/edit/status/archive/restore, original capture/export/offline and remote backup.
- Android API 36 instrumentation: 2 passed (21.63 seconds); final APK/AAB built and bundled files matched the deployed source. The native mirror test now polls for saved content instead of assuming a fixed half-second write time.
- Unsigned iOS device Release archive: run [46112891978](https://github.com/ExJtac/fieldwalk-sitewalk/actions/runs/46112891978) passed. Source stamp, checksum, bundle identity and bundled project UI matched the release.
- Desktop/phone/tablet CI browser suite: 19 passed and two synthetic WebKit media tests intentionally skipped in run 46113069845. This includes all new project-management and cancellation cases on WebKit. The iPhone test also passed in that run. A hosted iPad console-launch stall was resolved by selecting the current installed iOS runtime and using a bounded launch without console attachment. Final iPhone and iPad native acceptance both passed in [run 46113693115](https://github.com/ExJtac/fieldwalk-sitewalk/actions/runs/46113693115), including notebook/original persistence, drawings, PDF and HTTPS account/backup/restore.
- Live assets matched the tested source; five sibling CAS-TX/Bidlark routes retained identical content hashes. The data directory and service configuration were preserved.

Updated packages are in `releases/0.2.0-rc3-projects/`. Close existing SiteWalk tabs and reopen the app to activate the updated offline cache; do not clear browser/site data. New backups containing projects with no walks require this updated build. Existing backups continue to work.

## Original release verification

The following records describe the preceding 89b8feb release; they remain historical evidence for unchanged capture and recovery features.

## Verified results

| Area | Evidence and result |
|---|---|
| Domain, storage and API | `npm test`: 21 passing tests covering walk isolation, typed/ink notes, binary backup/restore, invalid imports, atomicity, stale-tab protection, authentication, CSRF, user isolation, expiry, quotas, upload validation, remote revisions, password changes, account deletion and authenticated encrypted restore/tamper rejection. |
| Browser workflows | Desktop Chromium and Pixel 7 browser profile: eight passing deployed tests on final SiteWalk source 89b8feb (47.8 seconds), including PDF upload/markup, findings, checklist, photo, audio/video capture/playback, export, additive restore, offline reload, interrupted-recording recovery and remote backup/conflict. Capture devices are synthetic. |
| Tablet browser | Linux WebKit with iPad Pro 11 profile: full walk and remote backup/conflict passed. Two synthetic media tests are explicitly skipped for WebKit; no physical Safari capture claim. |
| Android bridge/storage | Android API 36 ARM64 emulator, Java 21 and SDK 36: two instrumentation tests passed for `com.castx.sitewalk` (19.359 seconds). Final packages include the subsequent SW avatar text update; native HTTPS backup and PDF sharing were rerun on the final packages. Native filesystem originals/recovery metadata, audio recording/playback, background stop/save, and activity recreation were exercised. |
| Android native camera/video | System camera flow captured a synthetic JPEG (39,020 bytes); system video flow saved a playable MP4 (986,466 bytes, readyState 4). These are emulator camera feeds, not physical sensors. |
| Android native remote backup | Actual HTTPS service: invitation registration, cookie session, image upload, snapshot, sign-out/sign-in, original download and additive restore passed. Test accounts deleted afterward. Repeated at a tablet viewport (1600×2560, density 240). |
| Android export | Generated PDF opened the Android system share sheet. Destination-specific file applications still require physical-device verification. |
| Android package | Debug APK and unsigned release AAB built successfully. `jarsigner -verify` confirms the release bundle is unsigned. |
| PDF output | Actual five-page app export rendered using Poppler and inspected page by page. Typed notes, sketches, numbered drawing observations, per-sheet ink, checklists, photo caption/preview and pagination were verified. |
| Deployment isolation | Caddy validates; `/Sitewalk/` and API health return success over HTTPS; camera/microphone are allowed for self. CAS-TX home, Tracking, CrewClock, Bidlark and Oh That's Cheap returned HTTP 200 with identical body hashes before/after the scoped deployment. |
| Rollback rehearsal | Switched live service from 89b8feb to 5b7b075, verified health, returned to 89b8feb and verified public HTTPS health. Data directory preserved. Existing five sibling routes retained identical content hashes afterward. |
| Server recovery | Encrypted live-service archive restored into a separate empty directory; SQLite integrity_check returned `ok`. This live baseline contained zero accounts/files. The separate automated populated-archive test verifies originals and account/snapshot restoration. |
| Independent backup | Private GitHub workflow run 46108149447 successfully fetched ciphertext using a forced-command SSH key. Artifact checksum, AES-GCM authentication and clean restore passed locally. Encryption key is not stored in GitHub. Daily schedule and six-day artifact retention configured. |
| Dependency review | Production `npm audit --omit=dev --audit-level=high`: zero reported vulnerabilities at verification time. This is not a comprehensive security certification. |

## iOS verification

Unsigned device Release archive: run [46109957097](https://github.com/ExJtac/fieldwalk-sitewalk/actions/runs/46109957097) passed for tested application source `89b8feb05dafe1ced26939058c1e762bc414974a`. Downloaded archive checksum, source stamp, `iphoneos` platform, `SiteWalk` display name and `com.castx.sitewalk` identifier were verified. No app code-signature directory is present. This is a build result, not physical-device acceptance.

Unsigned Xcode 26.3 simulator compilation and native workflow acceptance passed on separate iPhone and iPad jobs in final SiteWalk run [46109743757](https://github.com/ExJtac/fieldwalk-sitewalk/actions/runs/46109743757). Both exercised native notes/original persistence, drawing rendering, PDF generation and actual HTTPS account/backup/restore. The hosted iOS 18.5 runtime initially exited because it could not locate `libswiftWebKit.dylib`; this matches [Apple's documented simulator issue](https://developer.apple.com/forums/thread/785964). The CI-only runtime library fallback follows Apple's workaround and does not alter the app's iOS 16 deployment target. Final application source is `89b8feb05dafe1ced26939058c1e762bc414974a`; the corresponding acceptance run is 46109743757.

## Evidence locations

The source repository is public and MIT licensed: https://github.com/ExJtac/fieldwalk-sitewalk. Operational backups and operator credentials remain private; see OPERATIONS.md for the current off-host backup limitation. Browser and simulator workflows retain reports/screenshots as Actions artifacts. On the build Mac, `.data/evidence/` contains route hashes, native capture/backup/share results, screenshots and off-host restore evidence. Operator keys are stored separately under `.data/operator/` with owner-only permissions; neither directory is committed. Android Gradle XML/results are under `android/app/build/outputs/androidTest-results/` and build logs are preserved in `/tmp/fieldwalk-*.log`.

## Remaining release gates

- Physical iPhone, iPad/Apple Pencil, Android phone/tablet testing, including permission denial/recovery, lock/call interruptions, actual sensor quality, realistic large projects, low storage, accessibility and installed-app upgrades.
- Store identifier registration, Apple and Google developer accounts, distribution signing, signed device testing, store metadata/privacy forms and submission.
- Owner review of operational notification settings and independent recovery-key custody.

See DEVICE-ACCEPTANCE.md for the concrete physical checks and STORE-PACKAGE.md for owner-controlled release items. None of these pending gates should be inferred as passed from a browser profile or emulator run.

## Owner direction

On November 27, the owner confirmed **SiteWalk, By CAS Solutions**, and requested unsigned builds and testing first. Store signing/publication remains a later phase. The earlier Fieldwalk evidence records the same functional implementation before this naming and application-identifier update. Internal storage/backup identifiers and service/repository names remain stable to preserve existing web data and backups.

# SiteWalk validation record

Date: November 27–28, 2026 (America/Denver / UTC). Status: release candidate; physical-device and store-signing acceptance remains open. The live demo is https://cas-tx.com/Sitewalk/.

## Verified results

| Area | Evidence and result |
|---|---|
| Domain, storage and API | `npm test`: 21 passing tests covering walk isolation, typed/ink notes, binary backup/restore, invalid imports, atomicity, stale-tab protection, authentication, CSRF, user isolation, expiry, quotas, upload validation, remote revisions, password changes, account deletion and authenticated encrypted restore/tamper rejection. |
| Browser workflows | Desktop Chromium and Pixel 7 browser profile: eight passing deployed tests on final source 1587095 (49.5 seconds), including PDF upload/markup, findings, checklist, photo, audio/video capture/playback, export, additive restore, offline reload, interrupted-recording recovery and remote backup/conflict. Capture devices are synthetic. |
| Tablet browser | Linux WebKit with iPad Pro 11 profile: full walk and remote backup/conflict passed. Two synthetic media tests are explicitly skipped for WebKit; no physical Safari capture claim. |
| Android bridge/storage | Android API 36 ARM64 emulator, Java 21 and SDK 36: two instrumentation tests passed on functional source 979f77f (21.539 seconds); final 1587095 changes only the preview notice CSS. Final debug/release packages were rebuilt, and native HTTPS backup and PDF sharing were rerun on those packages. Native filesystem originals/recovery metadata, audio recording/playback, background stop/save, and activity recreation were exercised. |
| Android native camera/video | System camera flow captured a synthetic JPEG (39,914 bytes); system video flow saved a playable MP4 (2,457,015 bytes, readyState 4). These are emulator camera feeds, not physical sensors. |
| Android native remote backup | Actual HTTPS service: invitation registration, cookie session, image upload, snapshot, sign-out/sign-in, original download and additive restore passed. Test accounts deleted afterward. Repeated at a tablet viewport (1600×2560, density 240). |
| Android export | Generated PDF opened the Android system share sheet. Destination-specific file applications still require physical-device verification. |
| Android package | Debug APK and unsigned release AAB built successfully. `jarsigner -verify` confirms the release bundle is unsigned. |
| PDF output | Actual five-page app export rendered using Poppler and inspected page by page. Typed notes, sketches, numbered drawing observations, per-sheet ink, checklists, photo caption/preview and pagination were verified. |
| Deployment isolation | Caddy validates; `/Sitewalk/` and API health return success over HTTPS; camera/microphone are allowed for self. CAS-TX home, Tracking, CrewClock, Bidlark and Oh That's Cheap returned HTTP 200 with identical body hashes before/after the scoped deployment. |
| Server recovery | Encrypted live-service archive restored into a separate empty directory; SQLite integrity_check returned `ok`. This live baseline contained zero accounts/files. The separate automated populated-archive test verifies originals and account/snapshot restoration. |
| Independent backup | Private GitHub workflow run 46108149447 successfully fetched ciphertext using a forced-command SSH key. Artifact checksum, AES-GCM authentication and clean restore passed locally. Encryption key is not stored in GitHub. Daily schedule and six-day artifact retention configured. |
| Dependency review | Production `npm audit --omit=dev --audit-level=high`: zero reported vulnerabilities at verification time. This is not a comprehensive security certification. |

## iOS verification

Unsigned Xcode 26.3 simulator compilation and native workflow acceptance passed on separate iPhone and iPad jobs in run 46108438923. Both exercised native notes/original persistence, drawing rendering, PDF generation and actual HTTPS account/backup/restore. The hosted iOS 18.5 runtime initially exited because it could not locate `libswiftWebKit.dylib`; this matches [Apple's documented simulator issue](https://developer.apple.com/forums/thread/785964). The CI-only runtime library fallback follows Apple's workaround and does not alter the app's iOS 16 deployment target. Final application source is `1587095d4e4fc88d9101793dff0a733d8c02ea94`; the corresponding acceptance run is 46109216190.

## Evidence locations

The private repository is https://github.com/ExJtac/fieldwalk-sitewalk. Browser and simulator workflows retain reports/screenshots as Actions artifacts. On the build Mac, `.data/evidence/` contains route hashes, native capture/backup/share results, screenshots and off-host restore evidence. Operator keys are stored separately under `.data/operator/` with owner-only permissions; neither directory is committed. Android Gradle XML/results are under `android/app/build/outputs/androidTest-results/` and build logs are preserved in `/tmp/fieldwalk-*.log`.

## Remaining release gates

- Successful final iPhone/iPad simulator acceptance and unsigned artifact capture.
- Physical iPhone, iPad/Apple Pencil, Android phone/tablet testing, including permission denial/recovery, lock/call interruptions, actual sensor quality, realistic large projects, low storage, accessibility and installed-app upgrades.
- Store identifier registration, Apple and Google developer accounts, distribution signing, signed device testing, store metadata/privacy forms and submission.
- Owner review of operational notification settings and independent recovery-key custody.

See DEVICE-ACCEPTANCE.md for the concrete physical checks and STORE-PACKAGE.md for owner-controlled release items. None of these pending gates should be inferred as passed from a browser profile or emulator run.

## Owner direction

On November 27, the owner confirmed **SiteWalk, By CAS Solutions**, and requested unsigned builds and testing first. Store signing/publication remains a later phase. The earlier Fieldwalk evidence records the same functional implementation before this naming and application-identifier update. Internal storage/backup identifiers and service/repository names remain stable to preserve existing web data and backups.

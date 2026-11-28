# Production acceptance — SiteWalk / CAS-TX Sitewalk

Status: deployed release candidate. Automated browser/Android and backup checks have passed; iPhone and iPad simulator acceptance has passed and physical/store gates remain open. See VALIDATION.md.

## Release scope

Solo construction walks on desktop browsers, mobile browsers/PWA, native iPhone/iPad and Android phones/tablets. Independent hosting and data model; Bidlark is a later adapter.

Required: project/walk management; original drawing upload and multi-page PDF rendering; persistent freehand/shape/text markup; drawing-linked observations; typed and handwritten notes; photo/video/audio capture and playback; interrupted-recording recovery; punch lists with status/priority/location/due dates; reusable inspection checklists; search; downloadable report and portable backup/restore; recoverable archive; offline persistence; optional authenticated remote backup and conflict detection; native file sharing; accessible responsive controls; CAS-TX demo route.

Excluded from this release: team collaboration, billing, AI transcription, measurements presented as accurate takeoff, continuous background recording and live Bidlark integration. None should be implied by the UI.

## Acceptance gates

- [x] Core domain and storage tests, including invalid imports, atomicity, backup integrity and cross-project isolation.
- [x] Server authentication, CSRF, session expiry, user isolation, upload validation, quotas and concurrency tests.
- [x] Desktop workflow through real PDF upload, markup, note, photo/video/audio, export, restore, reload and offline restart.
- [x] Phone and tablet browser/emulator layout, native iPhone/iPad safe areas and navigation reviewed.
- [x] iOS simulator build and native storage/drawing/PDF/remote-backup workflow on iPhone and iPad.
- [x] Android debug/release build, emulator workflow, native camera/video and PDF sharing.
- [x] Unsigned iOS device Release archive build, source/checksum and bundle identity verification.
- [x] Browser interrupted-recording recovery and Android background stop/save.
- [x] Native original persistence and Android activity recreation.
- [ ] Physical iPhone/iPad and Android phone/tablet capture, permissions, stylus and destination-specific sharing.
- [ ] Physical lock/call/permission-revocation interruption checks and signed upgrade/data-retention checks.
- [x] CAS-TX HTTPS deployment, exact deployed asset verification, backup, rollback rehearsal and unchanged sibling routes.
- [x] Restore from a server backup on a clean installation.
- [x] Owner confirmed SiteWalk, By CAS Solutions; unsigned builds requested first.
- [ ] Store identifier registration, signing, final privacy/support review and owner accounts.

No check may be marked passed merely because its code exists. Record commands, versions, actual devices/browsers and observed outcomes in VALIDATION.md.

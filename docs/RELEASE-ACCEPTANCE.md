# Production acceptance — Fieldwalk / CAS-TX Sitewalk

Status: work in progress. A deployed demo is not a production acceptance result.

## Release scope

Solo construction walks on desktop browsers, mobile browsers/PWA, native iPhone/iPad and Android phones/tablets. Independent hosting and data model; Bidlark is a later adapter.

Required: project/walk management; original drawing upload and multi-page PDF rendering; persistent freehand/shape/text markup; drawing-linked observations; typed and handwritten notes; photo/video/audio capture and playback; interrupted-recording recovery; punch lists with status/priority/location/due dates; reusable inspection checklists; search; downloadable report and portable backup/restore; recoverable archive; offline persistence; optional authenticated remote backup and conflict detection; native file sharing; accessible responsive controls; CAS-TX demo route.

Excluded from this release: team collaboration, billing, AI transcription, measurements presented as accurate takeoff, continuous background recording and live Bidlark integration. None should be implied by the UI.

## Acceptance gates

- [ ] Core domain and storage tests, including invalid imports, atomicity, backup integrity and cross-project isolation.
- [ ] Server authentication, CSRF, session expiry, user isolation, upload validation, quotas and concurrency tests.
- [ ] Desktop workflow through real PDF upload, markup, note, photo/video/audio, export, restore, reload and offline restart.
- [ ] Phone and tablet responsive layout with no blocked controls or unintended horizontal overflow.
- [ ] iOS simulator build and workflow; physical iPhone/iPad capture, permissions, playback, stylus and share tests.
- [ ] Android debug/release build and emulator workflow; physical Android phone/tablet capture, permissions and shares.
- [ ] Recording interrupted by backgrounding/lock/permission revocation; recovery behavior verified and clearly communicated.
- [ ] Native durable storage and updates retain prior data; no regression from browser/native path differences.
- [ ] CAS-TX /Sitewalk HTTPS deployment, route isolation, backup/rollback, production headers and existing-route smoke tests.
- [ ] Restore from a server backup on a clean installation.
- [ ] Store identity, signing, artwork, privacy/support details and owner accounts confirmed.

No check may be marked passed merely because its code exists. Record commands, versions, actual devices/browsers and observed outcomes in VALIDATION.md.

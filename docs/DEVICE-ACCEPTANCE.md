# Physical-device release acceptance

Automated browsers, Android emulators and iOS simulators cannot certify real cameras, microphones, styluses, low-memory behavior or OS interruptions. Record actual device model, OS, app build, tester, date and observed result for each target. Do not mark a row passed from an emulator result.

On November 29, 2026, the owner confirmed that no physical devices are available yet. Those rows remain pending; simulator and automated-browser results are recorded separately in VALIDATION.md.

Targets: iPhone, iPad with Apple Pencil, Android phone, Android tablet with stylus when supported; desktop Chrome/Edge/Safari and installed PWA where supported. Include portrait, landscape, largest text setting and keyboard open.

| Workflow | Evidence required | Result |
|---|---|---|
| Fresh install/update | Install signed build; update over earlier build; existing originals, notes and markup remain | Pending |
| Permissions | Accept, deny, then restore camera/mic/photo permissions; errors give a usable recovery path | Pending |
| Photo | Rear/front photo capture, cancellation, OS camera return, upload and original export | Pending |
| Video | Record, stop, cancel, playback sound, upload existing clip, original export | Pending |
| Audio | Record meaningful speech, pause/resume, playback, external microphone if used in field | Pending |
| Interruption | Home button/background, lock, incoming call, app termination; verify saved/recoverable chunks and notices | Pending |
| Drawings | Actual large multi-page plans, per-page marks, stylus, scrolling/zoom and exported annotations | Pending |
| Notebook | Type, use pen/palm rejection behavior, undo, keyboard resize and orientation change | Pending |
| Offline | Airplane mode after cache install; capture, annotate, restart, reconnect and back up | Pending |
| Native shares | PDF, full backup and original media to Files/Drive/email destinations chosen by tester | Pending |
| Restore | Restore on second device, compare original bytes and drawings/notes/findings/checklists; simulate conflict | Pending |
| Storage pressure | Low disk, realistic project sizes, interrupted uploads; no false saved message or silent loss | Pending |
| Accessibility | VoiceOver/TalkBack navigation, focus, large text, contrast outdoors, reachable controls | Pending |

Camera/audio data used during acceptance must be synthetic or consented test material. Keep it outside customer projects. Failure evidence should identify the exact build and steps to reproduce.

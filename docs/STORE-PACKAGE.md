# Native release package — owner review pending

Owner-confirmed name: **SiteWalk**. Publisher: **CAS Solutions**. This phase builds and tests unsigned packages first, as requested. Application identifier: `com.castx.sitewalk`, using the existing CAS-TX domain; it has not yet been reserved in either store. Confirm store registration and support contact before signing.

The repository contains native iOS/iPadOS and Android projects, app icons, camera/microphone/photo purpose strings, an iOS privacy manifest, offline web assets, a public privacy page and automated build/acceptance workflows. Android produces a debug APK for emulator testing and an unsigned release AAB. iOS CI builds an unsigned simulator app and an unsigned device Release archive. The device archive still requires signing/provisioning; neither artifact is an installable App Store/TestFlight IPA.

## Owner-controlled steps

- Apple Developer/App Store Connect membership, team and bundle registration; distribution signing/provisioning; signed device build, TestFlight testing and store submission.
- Google Play Console developer identity, application registration and app signing/upload key; internal/closed testing as applicable and store submission.
- Name and publisher are confirmed. Review support contact, app category, age/content ratings, store screenshots and description.
- Privacy disclosures based on the actual final hosting/account setup. Current functionality can upload account name/email, notes, drawings, photos, audio and video to the private backup server when enabled. No advertising, analytics or AI service is integrated.
- Complete the physical-device acceptance record and independent backup/restore checks before removing the preview label.

Never commit signing certificates, private keys, provisioning secrets or passwords. Keep release signing in the owner's secure build environment. Signed builds must use the same tested source and generated assets.

Draft description: Document construction site visits with photographs, video, voice notes, typed and handwritten notes, marked-up drawings, observations and inspection checklists. Review offline, export a PDF report and keep a portable backup. Optional private remote backup supports recovery across devices. Designed for solo site walks.

Explicit limits: no team collaboration, continuous background recording, AI transcription, validated measurement/takeoff or Bidlark integration in this release. These are not promised by store copy.

## Unsigned testing handoff

The local release folder is `releases/0.2.0-rc3-projects/`. `SiteWalk-android-debug.apk` uses Android development signing and can be installed for testing. `SiteWalk-android-unsigned.aab` is the unsigned release bundle, not a directly installable APK. `SiteWalk-ios-simulator.tar.gz` contains a simulator app; extract it, then install `SiteWalk.app` into a booted simulator using `xcrun simctl install booted SiteWalk.app`. The simulator build requires a compatible Xcode runtime. `SiteWalk-ios-unsigned-device-archive.tar.gz` contains the Release `.xcarchive` for later owner signing. Device testing is a separate acceptance gate.

The native package identifier changed from the initial Fieldwalk prototype to `com.castx.sitewalk`. It installs separately from that prototype. Use portable backup/restore to carry any prototype test records over. Existing web IndexedDB names and backup formats were retained for compatibility.

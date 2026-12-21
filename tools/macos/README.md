# BizBize: macOS Apple Silicon QA track

**Status:** compatibility probe; no Mac version is registered, signed or released by this tooling. The approved iPhone/iPad build 12 is unaffected. This is Mac Catalyst (an independently built Mac executable), not the iPad IPA's Apple Silicon compatibility setting. A successful build is not enough to claim feature parity.

## Run the probe

Run `tools/macos/archive-catalyst-preview.sh` on Apple Silicon with full Xcode, CocoaPods and Node 22 in a fresh copy of this branch. It uses Expo SDK 58 Continuous Native Generation, enables React Native's Catalyst Podfile switch in generated output, builds an unsigned Release archive for the explicit Catalyst destination and checks its bundle ID, ARM64 architecture and Mach-O platform. The first unsupported pod/compiler error is the first porting blocker, not a reason to disable that module. Prerequisites and official references: [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/), [Mac Catalyst](https://developer.apple.com/documentation/uikit/mac-catalyst), [Xcode destination syntax](https://developer.apple.com/documentation/xcode/creating-a-multiplatform-binary-framework-bundle).

The script never overwrites an existing iOS generation, signs with a distribution identity, accesses production services, or deploys rules. Use the probe for compatibility only. After the archive passes, create a **separate** sandboxed local Mac QA signing and test setup. Run an actual Mac app, not a simulator screenshot or a converted iPad IPA. A Mac test followed by a production Mac signing/export is separate from the iOS distribution signing path. Only the production profile should enable the final Mac bundle identifier and supported service capabilities.

## Mac release gates

| Area | Required evidence on Apple Silicon |
| --- | --- |
| First launch | Real executable launches and relaunches offline; menus, resize, minimum window size, keyboard navigation, scroll/drag, fullscreen and close work; no repeated permission prompts. |
| Private account and pairing | Two synthetic QA accounts, pairing/reopen/offline, logout and account deletion, visibility isolation and report/block paths; native Keychain works without sharing unrelated app data. |
| Chat | Send/receive, ordered update state, 15-minute edit/delete, receipts, typing, online/last seen, quick and expanded emoji reactions, search, message options and keyboard-only interaction. |
| Photos and camera | Chosen file or camera capture, confirmation, full-window viewer, zoom with trackpad, close, explicit local save and cancelled/denied permission. Neither camera nor incoming photos are silently enabled as defaults. Do not claim view-once in this build. |
| Voice | Mic prompt only when requested, play/stop/send, duration/size parity and fallback after denial, for both chat and Anılar. |
| Stickers | Rex/Teddy, custom creation, categories and search, recents at top, immediate send, resize without obscuring all chat. |
| Tasks and Anılar | Personal/shared tasks, completion and conversion, photo/audio memories, calendar; navigation on narrow and wide Mac windows. |
| Presence and location | Controls stop sharing when disabled; Map works with unavailable/denied Location Services, optional current location and no unintended background access. |
| Notifications | Native Mac alerts tested independently, correct app identity and registration, opted-in message snippets and media type labels, preview-off generic, no message/media contents in logs. |
| Privacy and sandbox | Inspect final entitlements, effective privacy manifest, permissions, signing and Apple App Privacy categories against observed behavior. macOS App Sandbox enabled; only narrowly required outbound network, camera/mic, location and user-selected saves; no full disk access. Compare App Store privacy wording and local policy to the measured desktop behavior. |

## Store evidence

Capture the Mac app's own windows with disposable synthetic figures/accounts only; never capture a real user desktop, notification or credential. Suggested seven distinct scenes: chat, photos and zoom, voice and stickers, tasks, memories and calendar, optional location, profiles and privacy settings. Capture in the validated locale rather than scaling unrelated device images. Align Turkish, English, German, French, Russian, Arabic, Italian and Spanish store copy with what the Mac build demonstrably supports; do not claim localized captures if only Turkish was captured. Apple’s [screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications) and [platform setup](https://developer.apple.com/help/app-store-connect/create-an-app-record/add-platforms) should be rechecked in the submission UI.

Do not add/publicly enable the macOS platform based on the compile probe alone. No change to Firebase plan, production security rules, or mobile notifications is necessary to run this probe.

# Five-minute iPhone voice notes

- Shared composer for Chat and Memories: 5 minutes in the extended test build,
  mono AAC/M4A at 20 kbps with an 820,000-byte payload ceiling. A 300-second
  synthetic AAC recording at the same target settings was 784,239 bytes.
- The default sending limit remains compatible with older installed clients;
  enable with EXPO_PUBLIC_FIREBASE_EXTENDED_VOICE_NOTES=1 in an explicitly
  staged candidate. Upgraded clients can play both lengths; clients with
  the existing 15-second playback validation cannot play long clips.
- Before enabling: verify candidate Firestore rules on the target project,
  confirm both test phones can decode/start/stop/seek actual iOS recordings,
  and keep general sending off until recipient compatibility and eager
  download impact are addressed. Do not override unrelated live rules.
- Storage is still in Firestore message/memory documents: the change does
  not introduce lazy audio or alter ordinary photo fetching.

# View-once photo lifecycle staging

This is a tested D1 maintenance module, not a deployment or a client feature
toggle. It changes no pilot or live settings and does not install on an iPhone.

- Apply the migration to a fresh, separate staging database before adapting the production Worker.
- Consume trusted pair revocation/account deletion events; commit the revocation before acknowledging the upstream event. Never expose the enqueue helper as a public route.
- Pair, sender and recipient revocation barriers must be checked atomically in D1 before future payload writes, then checked again before serving bytes; keep deny-safe Firebase membership checks. Do not enable uploads until these barriers, durable event delivery, scheduled cleanup and retries have been exercised in the isolated environment.
- Maintenance only nulls payloads in targeted, bounded batches and retries an incomplete job on the next invocation. A failed write is not considered complete.
- Expired data is no longer served; set separate wording for backup retention. D1 Free Time Travel keeps recovery history for seven days.
- Normal chat, notification and App Store settings are untouched.

To run locally, install Miniflare in the test project and use `node --test maintenance.test.mjs`.

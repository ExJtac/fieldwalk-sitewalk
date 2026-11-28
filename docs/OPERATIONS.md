# Fieldwalk operations

Run one Node 22.16+ process per DATA_DIR. The service binds to loopback only. Use an HTTPS reverse proxy and configure APP_ORIGIN to the exact public origin, BASE_PATH to the cookie scope (for CAS-TX: `/Sitewalk`), and TRUST_PROXY=1 only behind the configured local proxy. The proxy strips `/Sitewalk` before forwarding to the service. Static relative URLs and the service worker remain scoped to `/Sitewalk/` in the browser.

Environment: PORT, DATA_DIR, APP_ORIGIN, BASE_PATH, TRUST_PROXY, REGISTRATION_TOKEN. Registration is disabled if REGISTRATION_TOKEN is absent. Do not publish that token. Account creation requires an invitation and a password with at least 12 characters. There is no default account or password. Cookie sessions expire after seven days. Changing a password revokes older sessions.

Database: `fieldwalk.sqlite`, WAL and SHM files. Attachments: `files/`; staging: `incoming/`. Metadata references immutable attachment IDs. Keep the full data directory between upgrades. Never deploy build artifacts over this directory. App releases should be separate directories with an atomic current symlink.

## Backups and restoration

Generate a 32-byte random BACKUP_KEY once and save it in an operator-owned secret store. Pass it through the environment, never through command arguments or logs. `node scripts/backup.mjs create /path/backup.fwbackup` snapshots SQLite, copies referenced original files, then encrypts the package with AES-256-GCM. Failed/missing attachments make backup creation fail. Do not count a failed backup as usable. Keep encrypted backups outside the service data directory; run nightly and retain seven days. Store an independent off-host copy for disaster recovery.

Restore with BACKUP_KEY and RESTORE_DIR set to a new empty directory: `node scripts/backup.mjs restore /path/backup.fwbackup`. Wrong keys or modified archives fail authentication. Verify restored counts and download original files in a separate instance before production recovery. Operator backup keys are not account passwords. Backups contain account password hashes and must remain protected.

Encryption and authenticated decryption stream from disk; reserve temporary disk space for the uncompressed files and compressed archive. Account deletion removes live service records/files. Any operator disaster-recovery copy expires according to the seven-day retention policy and must not be retained indefinitely.

## Release and rollback

1. Run `npm ci`, `npm run prepare`, `npm run check`, `npm test`, browser tests and native checks applicable to the release.
2. Package tracked source plus `dist` without `.data`, `.env`, logs, test output or signing keys.
3. Stage the new release, install production dependencies without lifecycle scripts (`dist` is already prepared), and validate configuration.
4. Back up data; update the release symlink and restart only the Fieldwalk service. Caddy changes must be validated before reload.
5. Verify `/Sitewalk/`, `/Sitewalk/api/health`, original file authorization and existing CAS-TX/Bidlark routes.
6. Roll back by restoring the prior release symlink and restarting Fieldwalk. Do not roll back the data directory unless recovery is explicitly intended and tested.

## Monitoring

Watch process health, HTTP error rate, free disk, staging files and backup failures. Default per-account remote storage quota is 2 GiB. Uploads are capped at 300 MiB. Media signature checks reject obvious MIME mismatches; they do not constitute malware scanning. The public demo should be used with sample data until the release acceptance matrix is complete.

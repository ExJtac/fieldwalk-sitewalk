# SiteWalk operations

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
4. Back up data; update the release symlink and restart only the SiteWalk service. Caddy changes must be validated before reload.
5. Verify `/Sitewalk/`, `/Sitewalk/api/health`, original file authorization and existing CAS-TX/Bidlark routes.
6. Roll back by restoring the prior release symlink and restarting SiteWalk. Do not roll back the data directory unless recovery is explicitly intended and tested.

## Monitoring

Watch process health, HTTP error rate, free disk, staging files and backup failures. Default per-account remote storage quota is 2 GiB. Uploads are capped at 300 MiB. Media signature checks reject obvious MIME mismatches; they do not constitute malware scanning. The public demo should be used with sample data until the release acceptance matrix is complete.

## Current CAS-TX installation

The isolated service is `fieldwalk` on loopback port 4338. Releases are under `/opt/fieldwalk/releases`, `current` is the active symlink, live data is `/var/lib/fieldwalk`, and root-only configuration is in `/etc/fieldwalk`. The scoped Caddy import is `/etc/caddy/cas-sitewalk.caddy`. Do not change sibling services.

`fieldwalk-backup.timer` creates encrypted archives daily around 08:15 UTC. A restricted SSH key can read only the latest encrypted archive, never an interactive shell or arbitrary files. The private operational-data vault `ExJtac/sitewalk-backup-vault` is configured with the **Fieldwalk off-host backup** workflow to copy that ciphertext at 09:00 UTC and retain it as an Actions artifact for six days. It rejects a source archive more than 12 hours old. The encryption key is absent from GitHub; keep the owner-only key copy separate from the archives. Local retention is pruned conservatively so operator copies remain within the published seven-day maximum.

On this Mac, `.data/operator/app.env` contains the private registration invitation (`REGISTRATION_TOKEN`), and `.data/operator/backup.env` contains the recovery key. Both are ignored by Git and readable only by the owner. Do not share these files publicly. The backup export SSH key in that directory is restricted to ciphertext export on the server. To revoke CI export, remove only its `fieldwalk-ci-encrypted-backup` line from root's authorized_keys and delete the corresponding repository secret.

For recovery, download the encrypted artifact from the private backup vault, verify its SHA256SUMS, and run the restore command with the separately held BACKUP_KEY. GitHub Actions reports failed backup jobs through the repository's normal workflow status/notification settings; configure the owner's desired notifications in GitHub before relying on unattended operations.

## Public source and private operational data

The SiteWalk source repository is public and MIT licensed; operational data is not covered by that publication instruction. The backup vault must remain private. The public source includes a backup-workflow template guarded by `github.event.repository.private`, and its scheduled workflow is disabled on the source repository. Run that workflow only in a private operational-data repository with its own restricted export credentials. Never upload production backups, even encrypted ones, as public Actions artifacts. Keep the recovery key outside GitHub.

Before changing source visibility, audit Git history, workflow logs and artifacts. Preserve any existing operational artifacts in private storage and verify their hashes before removing public-repository copies with the owner’s required deletion approval. Keep release-candidate limitations visible; public source availability is not product certification.

Publication preparation on 2026-11-28: Git history (17 commits, 456 unique blobs), CI logs and artifacts were scanned without finding operational credentials or committed account/upload data. The single generic-key scanner finding was an Apple simulator crash-report identifier, not an authentication key. After James approved continuing, the two encrypted backup artifacts (`15273671969` and `15248760104`) were removed from GitHub. Their matching original archive hashes were reverified on the server, and the local nightly backup timer was confirmed active. With no operational backup artifacts remaining, `ExJtac/fieldwalk-sitewalk` was made public. Bidlark was not changed.

The private vault is configured, but its initial hosted runs and publication-time retry (run `46231117192`) were rejected before any steps ran because GitHub reported failed account payments or a spending-limit restriction. Scheduled off-host copies are therefore not currently verified in the vault. Server-local encrypted backups remain available; fix GitHub billing and verify a successful private-vault copy before relying on unattended off-host recovery. The temporary transfer workflow and transfer secret were removed after the billing rejection; no backup data was committed to either repository.

## Web update ownership

The generated service worker caches application assets separately from workspace IndexedDB data. Each controlled page is pinned to its loaded cache version; navigation uses the current version. A separate CacheStorage metadata record persists page ownership across worker suspension. Activation is requested by the user and never broadcasts a page reload. Existing legacy pages are assigned the first prior application cache, matching the legacy worker's cache lookup order.

Keep prior app caches while older tabs may use their lazy-loaded modules. This implementation conservatively retains prior caches rather than deleting an older tab's code. Browser cache eviction is still possible under storage pressure; downloaded workspace backups remain necessary. Do not instruct users to clear site data to install an update. `/Sitewalk/update.html` can bootstrap the new worker from an older cached release while existing tabs remain open. Worker source is `src/service-worker.js`; run `npm run prepare` to regenerate `dist/sw.js`, including the worker source in its version hash.

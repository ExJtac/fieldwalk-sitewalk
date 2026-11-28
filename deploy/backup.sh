#!/bin/sh
set -eu
archive="/var/backups/fieldwalk/fieldwalk-$(date -u +%Y%m%dT%H%M%SZ).fwbackup"
/usr/bin/node scripts/backup.mjs create "$archive.partial"
mv "$archive.partial" "$archive"
find /var/backups/fieldwalk -type f -name '*.fwbackup' -mmin +10080 -delete

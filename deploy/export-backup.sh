#!/bin/sh
# Forced-command SSH endpoint: emits only the latest encrypted Fieldwalk archive.
set -eu
archive=$(find /var/backups/fieldwalk -maxdepth 1 -type f -name 'fieldwalk-*.fwbackup' | sort | tail -1)
test -n "$archive"
now=$(date +%s)
created=$(stat -c %Y "$archive")
test $((now-created)) -lt 43200
exec cat "$archive"

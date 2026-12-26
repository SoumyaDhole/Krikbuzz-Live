#!/bin/bash
set -eu
for attempt in 1 2 3; do
 if curl --fail --silent --max-time 5 http://127.0.0.1:8311/api/health >/dev/null; then exit 0; fi
 sleep 5
done
systemctl restart krik.service

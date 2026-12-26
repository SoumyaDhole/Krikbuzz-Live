# Krikbuzz Live delivery

[Live match](https://krikbuzz.13-233-154-255.sslip.io/) · [Public GitHub](https://github.com/SoumyaDhole/Krikbuzz-Live) · [Evidence](TEST_MATRIX.md) · [Rehearsal](WALKTHROUGH.md)

Deployed application commit [ee041192](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/ee041192f28e87825844b72ea217248ee04baaf4). The public links point to the same deployment used for the network checks. The participant owns review, the personal walkthrough and competition submission.

## Through 31 January 2027

The existing Ubuntu instance runs PostgreSQL, Redis, nginx, two app workers and a systemd freshness timer. The timer checks locally every minute and requests a restart after three failed probes. Public read-only monitoring is scheduled daily through January 31. TLS renewal is enabled. The current certificate extends past January. Domain resolution depends on the public IPv4 address continuing to point here. Stopping the instance could change the address. The two workers share one failure domain.

At 2.75 seconds per ball the upper estimate is about 31,419 rows/day or 1.13 million over 36 days. At 451 rows, the delivery relation with indexes used 425,984 bytes and the usage ledger 163,840 bytes. Linear projection for those two relations is about 1.38 GiB. The root volume had 26 GiB free. Chat growth, WAL, index bloat, logs and other applications are additional. The host had roughly 1.2 GiB available RAM at a spot check.

Last supplied AWS credit balance was $101.37. The AWS CLI session expired. Instance metadata confirmed the existing t3.small in ap-south-1. Credit applicability, expiry, plan, taxes, competing charges, overage controls and available balance could not be independently established. Illustratively at $0.0224 per hour in Mumbai for a t3.small plus $0.005 per hour for one public IPv4, 864 hours cost about $23.67 before disk, tax, data, CPU surcharges or other usage. See [instance price reference](https://cloud-credits.org/prices/ec2/t3-small/ap-south-1) and [AWS VPC pricing](https://aws.amazon.com/vpc/pricing/). Existing resources remain running. No new paid services were ordered.

See [Cloudflare Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) for daily allowance and token conversion. Current rates are used as fallback meter estimates. The ledger gates attempts and reserves budget before inference. Measured usage is a sample. Frequent failures, other applications sharing quota or traffic beyond the local limits can delay commentary and temporarily reject AI features. No paid overage was enabled.

## Later usage snapshot

After the batting-card and push deployment PostgreSQL held commentary for all first 985 deliveries. Independent validation checked the 357 persisted batting cards and 17 settled predictions. The provider returned 89.6721 neurons across 691 metered commentary calls, about 4,077 per day at 2.75 s. Metered chat, Ask and summary calls used another 7.9823 neurons in that sample. The rate projection assumes similar token lengths and excludes retries and user traffic. The full-day allowance and AWS billing session still require verification. No background push was sent to an evaluation device.

## Quota audit

After Alembic revision ai_daily the server checks one calendar-day row per attempt. The source usage log remains intact. Live reconciliation found zero difference to seven decimals for both total and interactive estimates. One independent check through seq 1,075 found 1,075 commentary lines committed and verified 447 batting cards. All 14 Python checks passed against isolated PostgreSQL schemas, including concurrent reservations and timeout recovery.

## Additional verification

An independent Windows client used public WSS and HTTPS clock bounds for 50 simultaneous clients. The highest observed upper delay across live samples was 613.26 ms. Every sequence matched through reconnects. A release restart caused a 3.507 second interval. Voice routing and the wicket notification handler passed with simulated browser inputs. A real push-provider round trip to a physical device and microphone capture remain unverified. See TEST_MATRIX.md for the revised test runs.

## Operations

Check the API health and score timestamp, systemctl status krik, journalctl -u krik, PostgreSQL free space and commentary coverage via measure.py. If an application update is needed, copy reviewed Python files and built dist to the dedicated live directory. Activate the project virtual environment, apply alembic upgrade head, install dist to the nginx root and restart krik. Compare /balls?since= with the previous sequence. Keep environment files, database access and SSH material on the host or authorized administrator machine. The private JWT signing key stays outside the repo.

## Three-line entry draft

Krikbuzz Live simulates nonstop five-over cricket with replay, next-over predictions and moderated chat.<br>
Granite generates checked commentary and ranks highlights. Ask the match reads stored statistics.<br>
The public WSS test measured 50 simultaneous clients and verified reconnects across two workers.

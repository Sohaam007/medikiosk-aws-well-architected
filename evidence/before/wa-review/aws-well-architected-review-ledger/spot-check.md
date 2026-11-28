# Spot-Check Audit — run 20261127T220122Z-w4r9 — CONFIDENTIAL

Scope: 10 sampled BPs (every 3rd shard from `S01` through `S29`, covering both `security` and `reliability` pillars). Each sampled BP was re-read from its live `aws___read_documentation` corpus JSON and checked for `total_length == end_index`, `truncated == false`, verbatim `outcome_quote`, verbatim `tail_quote`, and consistency between code/IaC evidence and status/risk rating.

| Shard | BP ID | total_length | end_index | outcome_quote match | tail_quote match | evidence & rating check | Result |
|---|---|---:|---:|:---:|:---:|:---:|---|
| S01 | SEC02-BP01 | 8083 | 8083 | Exact | Exact | Verified | Pass |
| S06 | SEC04-BP01 | 8573 | 8573 | Exact | Exact | Verified | Pass |
| S09 | SEC06-BP01 | 8018 | 8018 | Exact | Exact | Verified | Pass |
| S12 | SEC11-BP01 | 7217 | 7217 | Exact | Exact | Verified | Pass |
| S15 | REL06-BP01 | 6580 | 6580 | Exact | Exact | Verified | Pass |
| S18 | REL11-BP05 | 6228 | 6228 | Exact | Exact | Verified | Pass |
| S21 | REL05-BP05 | 6190 | 6190 | Exact | Exact | Verified | Pass |
| S24 | REL02-BP01 | 8547 | 8547 | Exact | Exact | Verified | Pass |
| S27 | REL08-BP01 | 6937 | 6937 | Exact | Exact | Verified | Pass |
| S29 | REL13-BP01 | 6340 | 6340 | Exact | Exact | Verified | Pass |

Spot-check: 10 sampled, 10 passed, 0 shards redone

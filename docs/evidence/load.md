# Local load test

Run: 2026-12-29T15:51:44.599Z. Machine: 4 CPU cores (Intel(R) Xeon(R) Processor @ 2.10GHz), 16 GB memory, Node.js v22.24.0.
The server and the load tool ran on the same machine, 30 seconds per step, with the site's own pages and a resized photo in turn.
These are numbers for this test machine, not for any host.

| Visitors at once | Requests a second | Half answered within | 99% answered within | Slowest | Failed | Server memory peak |
| --- | --- | --- | --- | --- | --- | --- |
| 25 | 872 | 26 ms | 114 ms | 369 ms | 0 of 26146 | 303 MB |
| 50 | 964 | 50 ms | 166 ms | 434 ms | 0 of 28921 | 305 MB |
| 100 | 966 | 61 ms | 400 ms | 3512 ms | 0 of 28965 | 309 MB |

---
title: 'Lianjia-crawler · What Three Faster Runs Could Actually Tell Me'
excerpt: 'The parallel crawler finished faster in all three runs. When I checked how I had run the tests, I withdrew the claim of a reliable three- to fourfold speedup.'
publishDate: '2025-11-20'
type: article
lang: en
translationKey: lianjia-crawler-performance-experiment-review
publicSlug: lianjia-crawler-performance-experiment-review
tags: ['Lianjia-crawler', 'Python', 'Performance Testing', 'Experimental Design']
draft: false
---

My first report on Lianjia-crawler claimed a reliable 3–4× speedup. I even gave the result a confidence score of 8.5 out of 10 and reported `p < 0.01`.

When I went back through the experiment, I found three pairs of timings. I had changed the settings between pairs.

## The measurements

In November 2025, I added a thread pool, global and regional rate limits, a dedicated writer thread, and per-request metrics. I compared the serial and parallel versions in three small runs of roughly ten requests each. Times are in seconds.

| Setting | Serial | Parallel | Speedup |
| --- | ---: | ---: | ---: |
| Baseline | 83.95 | 21.82 | 3.85× |
| Delay removed | 102.36 | 23.46 | 4.36× |
| Delay adjusted | 89.37 | 29.78 | 3.00× |

The mean of the three ratios was about 3.74×. The median was about 3.85×. The parallel version finished first every time.

The most useful column in that table is the first one. Each row describes a different experiment.

## Why I withdrew the p-value

On the serial side, the first run used `PAGE_DELAY`, the second removed the delay altogether, and the third kept `REQUEST_DELAY`. I hadn’t randomized request order or timing. Server load, network conditions and the number of requests already sent from the same IP could all have changed between runs.

I had treated the three rows as independent repetitions under the same conditions. The test I ran couldn’t tell me how much faster the crawler would be if I held those conditions fixed. With only three pairs, I also had little information about how much the timings varied.

## What I can still say

> The parallel version finished faster in all three small comparisons. Observed speedups ranged from 3.00× to 4.36×. The configurations varied, and I didn’t repeat any one configuration enough times to establish a reliable speedup.

There are good reasons to investigate further. One worker can make progress while another waits for the network. A token bucket can limit bursts, and a dedicated writer can keep disk operations out of the scheduling loop. The timings don’t isolate the contribution of any one of those changes.

## How I’d rerun the comparison

1. Fix the request delays, page range, regions and parsing logic for both versions.
2. Pair one serial run with one parallel run. Randomize or alternate which goes first.
3. Warm up first, then record at least 20 pairs.
4. Log each request’s start time, latency, status code and retry count.
5. Report the median, 95th percentile, success rate and an interval for the paired differences.
6. Keep the request rate low and within the site’s limits so the benchmark itself has as little effect as possible on the service.

I’d keep the original table. I’d take the confidence score off it.

"""Latency benchmark metric module for MediKiosk offline evaluation."""

from __future__ import annotations

import math
from dataclasses import dataclass


@dataclass(frozen=True)
class LatencyProfile:
    """Latency distribution summary in milliseconds."""

    sample_count: int
    mean_ms: float
    min_ms: float
    max_ms: float
    p50_ms: float
    p90_ms: float
    p95_ms: float
    p99_ms: float

    def meets_budget(self, max_p95_ms: float) -> bool:
        """Check whether the p95 latency satisfies the given SLA budget."""
        return self.p95_ms <= max_p95_ms


def compute_latency_profile(durations_ms: list[float]) -> LatencyProfile:
    """Compute parametric and percentile latency profiles from milliseconds sample durations."""
    if not durations_ms:
        return LatencyProfile(
            sample_count=0,
            mean_ms=0.0,
            min_ms=0.0,
            max_ms=0.0,
            p50_ms=0.0,
            p90_ms=0.0,
            p95_ms=0.0,
            p99_ms=0.0,
        )

    sorted_vals = sorted(durations_ms)
    n = len(sorted_vals)

    def _percentile(p: float) -> float:
        if n == 1:
            return sorted_vals[0]
        k = (n - 1) * (p / 100.0)
        f = math.floor(k)
        c = math.ceil(k)
        if f == c:
            return sorted_vals[int(k)]
        d0 = sorted_vals[int(f)] * (c - k)
        d1 = sorted_vals[int(c)] * (k - f)
        return d0 + d1

    mean_val = sum(sorted_vals) / n
    return LatencyProfile(
        sample_count=n,
        mean_ms=round(mean_val, 3),
        min_ms=round(sorted_vals[0], 3),
        max_ms=round(sorted_vals[-1], 3),
        p50_ms=round(_percentile(50.0), 3),
        p90_ms=round(_percentile(90.0), 3),
        p95_ms=round(_percentile(95.0), 3),
        p99_ms=round(_percentile(99.0), 3),
    )

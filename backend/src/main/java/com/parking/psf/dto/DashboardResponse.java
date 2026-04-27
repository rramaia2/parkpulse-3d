package com.parking.psf.dto;

import java.util.List;

public record DashboardResponse(
        LotStatsResponse overallStats,
        List<LotSummaryResponse> lots
) {
}

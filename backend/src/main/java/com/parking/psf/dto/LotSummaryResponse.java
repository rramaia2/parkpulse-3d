package com.parking.psf.dto;

public record LotSummaryResponse(
        Long id,
        String name,
        String code,
        String storeType,
        String address,
        Double latitude,
        Double longitude,
        LotStatsResponse stats,
        String recommendedSpotCode
) {
}

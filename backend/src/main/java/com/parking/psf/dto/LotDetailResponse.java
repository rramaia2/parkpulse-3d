package com.parking.psf.dto;

import java.util.List;

public record LotDetailResponse(
        Long id,
        String name,
        String code,
        String storeType,
        String address,
        Double latitude,
        Double longitude,
        LotStatsResponse stats,
        String recommendedSpotCode,
        List<SpotResponse> spots
) {
}

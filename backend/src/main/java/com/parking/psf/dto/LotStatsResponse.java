package com.parking.psf.dto;

public record LotStatsResponse(
        int total,
        int available,
        int occupied,
        int blocked,
        int reserved,
        int utilizationPercent
) {
}

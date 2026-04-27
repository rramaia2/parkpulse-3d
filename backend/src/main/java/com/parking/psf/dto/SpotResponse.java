package com.parking.psf.dto;

import com.parking.psf.model.Spot;
import com.parking.psf.model.SpotStatus;

public record SpotResponse(
        Long id,
        String code,
        SpotStatus status
) {

    public static SpotResponse from(Spot spot) {
        return new SpotResponse(spot.getId(), spot.getCode(), spot.getStatus());
    }
}

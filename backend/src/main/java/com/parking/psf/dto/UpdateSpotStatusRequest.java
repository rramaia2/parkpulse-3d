package com.parking.psf.dto;

import com.parking.psf.model.SpotStatus;
import jakarta.validation.constraints.NotNull;

public class UpdateSpotStatusRequest {

    @NotNull
    private SpotStatus status;

    public SpotStatus getStatus() {
        return status;
    }

    public void setStatus(SpotStatus status) {
        this.status = status;
    }
}


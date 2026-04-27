package com.parking.psf.web;

import com.parking.psf.dto.CreateLotRequest;
import com.parking.psf.dto.LotDetailResponse;
import com.parking.psf.dto.SpotResponse;
import com.parking.psf.dto.UpdateSpotStatusRequest;
import com.parking.psf.service.ParkingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final ParkingService parkingService;

    public AdminController(ParkingService parkingService) {
        this.parkingService = parkingService;
    }

    @PostMapping("/lots")
    @ResponseStatus(HttpStatus.CREATED)
    public LotDetailResponse createLot(@Valid @RequestBody CreateLotRequest request) {
        return parkingService.createLot(request);
    }

    @PatchMapping("/spots/{id}/status")
    public SpotResponse updateSpotStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateSpotStatusRequest request
    ) {
        return parkingService.updateSpotStatus(id, request.getStatus());
    }
}

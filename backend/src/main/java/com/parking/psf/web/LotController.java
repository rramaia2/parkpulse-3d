package com.parking.psf.web;

import com.parking.psf.dto.DashboardResponse;
import com.parking.psf.dto.LotDetailResponse;
import com.parking.psf.dto.LotSummaryResponse;
import com.parking.psf.model.SpotStatus;
import com.parking.psf.service.ParkingService;
import java.util.Arrays;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class LotController {

    private final ParkingService parkingService;

    public LotController(ParkingService parkingService) {
        this.parkingService = parkingService;
    }

    @GetMapping("/dashboard")
    public DashboardResponse dashboard() {
        return parkingService.getDashboard();
    }

    @GetMapping("/lots")
    public List<LotSummaryResponse> allLots() {
        return parkingService.getLots();
    }

    @GetMapping("/lots/{id}")
    public ResponseEntity<LotDetailResponse> lotById(@PathVariable Long id) {
        return ResponseEntity.ok(parkingService.getLot(id));
    }

    @GetMapping("/spot-statuses")
    public List<SpotStatus> spotStatuses() {
        return Arrays.asList(SpotStatus.values());
    }
}

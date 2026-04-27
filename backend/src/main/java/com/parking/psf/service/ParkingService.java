package com.parking.psf.service;

import com.parking.psf.dto.CreateLotRequest;
import com.parking.psf.dto.DashboardResponse;
import com.parking.psf.dto.LotDetailResponse;
import com.parking.psf.dto.LotStatsResponse;
import com.parking.psf.dto.LotSummaryResponse;
import com.parking.psf.dto.SpotResponse;
import com.parking.psf.model.Lot;
import com.parking.psf.model.Spot;
import com.parking.psf.model.SpotStatus;
import com.parking.psf.repo.LotRepository;
import com.parking.psf.repo.SpotRepository;
import jakarta.persistence.EntityNotFoundException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ParkingService {

    private final LotRepository lotRepository;
    private final SpotRepository spotRepository;

    public ParkingService(LotRepository lotRepository, SpotRepository spotRepository) {
        this.lotRepository = lotRepository;
        this.spotRepository = spotRepository;
    }

    public DashboardResponse getDashboard() {
        List<LotSummaryResponse> summaries = lotRepository.findAll().stream()
                .sorted(Comparator.comparing(Lot::getName))
                .map(this::toSummary)
                .toList();

        List<Spot> allSpots = spotRepository.findAll();
        return new DashboardResponse(buildStats(allSpots), summaries);
    }

    public List<LotSummaryResponse> getLots() {
        return lotRepository.findAll().stream()
                .sorted(Comparator.comparing(Lot::getName))
                .map(this::toSummary)
                .toList();
    }

    public LotDetailResponse getLot(Long lotId) {
        Lot lot = lotRepository.findById(lotId)
                .orElseThrow(() -> new EntityNotFoundException("Lot not found"));
        List<Spot> spots = sortSpots(spotRepository.findByLotIdOrderByCodeAsc(lotId));
        return new LotDetailResponse(
                lot.getId(),
                lot.getName(),
                lot.getCode(),
                lot.getStoreType(),
                lot.getAddress(),
                lot.getLatitude(),
                lot.getLongitude(),
                buildStats(spots),
                firstAvailableCode(spots),
                spots.stream().map(SpotResponse::from).toList()
        );
    }

    @Transactional
    public LotDetailResponse createLot(CreateLotRequest request) {
        Lot lot = new Lot();
        lot.setName(request.getName().trim());
        lot.setCode(request.getCode().trim().toUpperCase(Locale.ROOT));
        lot.setStoreType(trimToNull(request.getStoreType()));
        lot.setAddress(trimToNull(request.getAddress()));
        lot.setLatitude(request.getLatitude());
        lot.setLongitude(request.getLongitude());
        Lot savedLot = lotRepository.save(lot);

        List<Spot> spots = new ArrayList<>();
        for (int row = 0; row < request.getRows(); row++) {
            String rowLabel = String.valueOf((char) ('A' + row));
            for (int column = 1; column <= request.getColumns(); column++) {
                Spot spot = new Spot();
                spot.setLot(savedLot);
                spot.setCode(rowLabel + column);
                spot.setStatus(SpotStatus.AVAILABLE);
                spots.add(spot);
            }
        }

        spotRepository.saveAll(spots);
        return getLot(savedLot.getId());
    }

    @Transactional
    public SpotResponse updateSpotStatus(Long spotId, SpotStatus status) {
        Spot spot = spotRepository.findById(spotId)
                .orElseThrow(() -> new EntityNotFoundException("Spot not found"));
        spot.setStatus(status);
        return SpotResponse.from(spotRepository.save(spot));
    }

    private LotSummaryResponse toSummary(Lot lot) {
        List<Spot> spots = sortSpots(spotRepository.findByLotIdOrderByCodeAsc(lot.getId()));
        return new LotSummaryResponse(
                lot.getId(),
                lot.getName(),
                lot.getCode(),
                lot.getStoreType(),
                lot.getAddress(),
                lot.getLatitude(),
                lot.getLongitude(),
                buildStats(spots),
                firstAvailableCode(spots)
        );
    }

    private List<Spot> sortSpots(List<Spot> spots) {
        return spots.stream()
                .sorted(Comparator.comparing(Spot::getCode, this::compareSpotCodes))
                .toList();
    }

    private int compareSpotCodes(String left, String right) {
        String leftLetters = left.replaceAll("\\d", "");
        String rightLetters = right.replaceAll("\\d", "");
        int letterComparison = leftLetters.compareTo(rightLetters);
        if (letterComparison != 0) {
            return letterComparison;
        }

        int leftNumber = Integer.parseInt(left.replaceAll("\\D", ""));
        int rightNumber = Integer.parseInt(right.replaceAll("\\D", ""));
        return Integer.compare(leftNumber, rightNumber);
    }

    private String firstAvailableCode(List<Spot> spots) {
        return spots.stream()
                .filter(spot -> spot.getStatus() == SpotStatus.AVAILABLE)
                .map(Spot::getCode)
                .findFirst()
                .orElse(null);
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private LotStatsResponse buildStats(List<Spot> spots) {
        int total = spots.size();
        int available = 0;
        int occupied = 0;
        int blocked = 0;
        int reserved = 0;

        for (Spot spot : spots) {
            if (spot.getStatus() == SpotStatus.AVAILABLE) {
                available++;
            } else if (spot.getStatus() == SpotStatus.OCCUPIED) {
                occupied++;
            } else if (spot.getStatus() == SpotStatus.BLOCKED) {
                blocked++;
            } else if (spot.getStatus() == SpotStatus.RESERVED) {
                reserved++;
            }
        }

        int utilization = total == 0 ? 0 : Math.round((occupied * 100.0f) / total);
        return new LotStatsResponse(total, available, occupied, blocked, reserved, utilization);
    }
}

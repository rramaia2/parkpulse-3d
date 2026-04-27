package com.parking.psf.config;

import com.parking.psf.model.Lot;
import com.parking.psf.model.Spot;
import com.parking.psf.model.SpotStatus;
import com.parking.psf.repo.LotRepository;
import com.parking.psf.repo.SpotRepository;
import java.util.List;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements CommandLineRunner {

    private final LotRepository lotRepository;
    private final SpotRepository spotRepository;

    public DataSeeder(LotRepository lotRepository, SpotRepository spotRepository) {
        this.lotRepository = lotRepository;
        this.spotRepository = spotRepository;
    }

    @Override
    public void run(String... args) {
        if (lotRepository.count() > 0 || spotRepository.count() > 0) {
            return;
        }

        seedLot(
                "Walmart - University City",
                "WM-UC",
                "Walmart",
                "University City Blvd, Charlotte, NC",
                35.3097,
                -80.7446,
                4,
                8,
                List.of(
                        status("A2", SpotStatus.OCCUPIED),
                        status("A5", SpotStatus.RESERVED),
                        status("B4", SpotStatus.BLOCKED),
                        status("B7", SpotStatus.OCCUPIED),
                        status("C3", SpotStatus.OCCUPIED),
                        status("D6", SpotStatus.RESERVED)
                )
        );

        seedLot(
                "Target - Midtown",
                "TG-MT",
                "Target",
                "Metropolitan Ave, Charlotte, NC",
                35.2154,
                -80.8308,
                3,
                10,
                List.of(
                        status("A1", SpotStatus.OCCUPIED),
                        status("A3", SpotStatus.OCCUPIED),
                        status("A8", SpotStatus.RESERVED),
                        status("B5", SpotStatus.BLOCKED),
                        status("B6", SpotStatus.OCCUPIED),
                        status("C9", SpotStatus.OCCUPIED)
                )
        );

        seedLot(
                "Aldi - North Plaza",
                "AL-NP",
                "Aldi",
                "North Tryon St, Charlotte, NC",
                35.2588,
                -80.7845,
                3,
                9,
                List.of(
                        status("A2", SpotStatus.OCCUPIED),
                        status("A6", SpotStatus.RESERVED),
                        status("B2", SpotStatus.OCCUPIED),
                        status("B8", SpotStatus.BLOCKED),
                        status("C5", SpotStatus.OCCUPIED)
                )
        );

        seedLot(
                "Food Lion - Eastway",
                "FL-EW",
                "Food Lion",
                "Eastway Dr, Charlotte, NC",
                35.2142,
                -80.7735,
                4,
                7,
                List.of(
                        status("A1", SpotStatus.OCCUPIED),
                        status("A4", SpotStatus.OCCUPIED),
                        status("B3", SpotStatus.BLOCKED),
                        status("C6", SpotStatus.RESERVED),
                        status("D2", SpotStatus.OCCUPIED)
                )
        );

        seedLot(
                "AMC - Town Center",
                "AMC-TC",
                "AMC",
                "Pineville-Matthews Rd, Charlotte, NC",
                35.0865,
                -80.8761,
                5,
                8,
                List.of(
                        status("A3", SpotStatus.OCCUPIED),
                        status("A4", SpotStatus.OCCUPIED),
                        status("B1", SpotStatus.RESERVED),
                        status("C2", SpotStatus.OCCUPIED),
                        status("D6", SpotStatus.BLOCKED),
                        status("E5", SpotStatus.OCCUPIED)
                )
        );
    }

    private void seedLot(
            String name,
            String code,
            String storeType,
            String address,
            double latitude,
            double longitude,
            int rows,
            int columns,
            List<SpotSeed> seeds
    ) {
        Lot lot = new Lot();
        lot.setName(name);
        lot.setCode(code);
        lot.setStoreType(storeType);
        lot.setAddress(address);
        lot.setLatitude(latitude);
        lot.setLongitude(longitude);
        Lot savedLot = lotRepository.save(lot);

        for (int row = 0; row < rows; row++) {
            String rowLabel = String.valueOf((char) ('A' + row));
            for (int column = 1; column <= columns; column++) {
                String spotCode = rowLabel + column;
                Spot spot = new Spot();
                spot.setLot(savedLot);
                spot.setCode(spotCode);
                spot.setStatus(findStatus(spotCode, seeds));
                spotRepository.save(spot);
            }
        }
    }

    private SpotStatus findStatus(String code, List<SpotSeed> seeds) {
        return seeds.stream()
                .filter(seed -> seed.code().equals(code))
                .map(SpotSeed::status)
                .findFirst()
                .orElse(SpotStatus.AVAILABLE);
    }

    private static SpotSeed status(String code, SpotStatus status) {
        return new SpotSeed(code, status);
    }

    private record SpotSeed(String code, SpotStatus status) {
    }
}

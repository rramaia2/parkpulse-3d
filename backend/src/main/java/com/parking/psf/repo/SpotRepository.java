package com.parking.psf.repo;

import com.parking.psf.model.Spot;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SpotRepository extends JpaRepository<Spot, Long> {

    List<Spot> findByLotIdOrderByCodeAsc(Long lotId);
}

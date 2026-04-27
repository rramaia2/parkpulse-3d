package com.parking.psf;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:testdb;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@AutoConfigureMockMvc
class ParkingSpotFinderApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void dashboardLoadsSeededLots() throws Exception {
        mockMvc.perform(get("/api/dashboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lots[0].id").exists())
                .andExpect(jsonPath("$.overallStats.total").value(62));
    }

    @Test
    void canCreateLotAndInspectIt() throws Exception {
        String body = """
                {
                  "name": "Mall Annex",
                  "code": "MA-1",
                  "storeType": "Mall",
                  "address": "123 Demo Blvd",
                  "rows": 2,
                  "columns": 3,
                  "latitude": 35.2001,
                  "longitude": -80.8001
                }
                """;

        mockMvc.perform(post("/api/admin/lots")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Mall Annex"))
                .andExpect(jsonPath("$.storeType").value("Mall"))
                .andExpect(jsonPath("$.stats.total").value(6))
                .andExpect(jsonPath("$.spots[0].code").value("A1"));
    }

    @Test
    void canUpdateSpotStatus() throws Exception {
        mockMvc.perform(patch("/api/admin/spots/1/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "status": "BLOCKED"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("BLOCKED"));
    }
}

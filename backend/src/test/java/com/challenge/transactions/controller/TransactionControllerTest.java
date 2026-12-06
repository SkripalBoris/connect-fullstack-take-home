package com.challenge.transactions.controller;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDate;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.challenge.transactions.dto.WebhookEventDto;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Controller contract tests on current behaviour: GET list (JSON shape, filters,
 * inclusive dates, ordering) and POST webhook (201). Invalid date / enum values
 * currently resolve to a 400 (default Spring MVC handling, no {@code @ControllerAdvice});
 * asserted as observed, not as a frozen contract.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@AutoConfigureMockMvc
@TestPropertySource(
        locations = "/application-test.properties",
        properties = "spring.datasource.url=jdbc:h2:mem:controller-test-db;DB_CLOSE_DELAY=-1")
@Transactional
class TransactionControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private static final LocalDate TODAY = LocalDate.now();

    @Test
    void getTransactions_returnsAllOrdered() throws Exception {
        mockMvc.perform(get("/api/suppliers/1001/transactions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions", hasSize(32)))
                .andExpect(jsonPath("$.transactions[0].id")
                        .value("a1b2c3d4-0001-4000-8000-000000000032"))
                .andExpect(jsonPath("$.transactions[0].type").value("ORDER"))
                .andExpect(jsonPath("$.transactions[0].fulfilmentDate")
                        .value(TODAY.minusDays(1).toString()));
    }

    @Test
    void getTransactions_filters() throws Exception {
        mockMvc.perform(get("/api/suppliers/1001/transactions").param("type", "ORDER"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions", hasSize(26)));

        mockMvc.perform(get("/api/suppliers/1001/transactions").param("status", "COMPLETED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions", hasSize(26)));

        mockMvc.perform(get("/api/suppliers/1001/transactions")
                .param("fromDate", TODAY.minusDays(16).toString())
                .param("toDate", TODAY.minusDays(16).toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions", hasSize(2)));
    }

    @Test
    void getTransactions_invalidDateReturns400() throws Exception {
        mockMvc.perform(get("/api/suppliers/1001/transactions").param("fromDate", "not-a-date"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void getTransactions_invalidEnumReturns400() throws Exception {
        mockMvc.perform(get("/api/suppliers/1001/transactions").param("type", "BOGUS"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void postWebhook_returns201() throws Exception {
        WebhookEventDto event = new WebhookEventDto(
                "ORDER", 1001L, "300", "REF-300", "ORD-300", "Webhook booking", "COMPLETED", "EUR",
                new BigDecimal("42.00"), new BigDecimal("35.70"), new BigDecimal("6.30"), BigDecimal.ZERO,
                "CARD", "2024-03-20", false, true);

        mockMvc.perform(post("/api/webhooks/transactions")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"));
    }
}

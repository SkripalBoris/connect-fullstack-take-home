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
 * Controller contract tests: GET list (JSON shape, filters, inclusive dates, ordering,
 * pagination metadata, {@code page >= 0} validation) and POST webhook (201).
 * Invalid date / enum values currently resolve to a 400 (default Spring MVC handling, no
 * {@code @ControllerAdvice}); asserted as observed, not as a frozen contract.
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
    void getTransactions_page0ReturnsFirstTenOf32WithMetadata() throws Exception {
        mockMvc.perform(get("/api/suppliers/1001/transactions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions", hasSize(10)))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(10))
                .andExpect(jsonPath("$.totalElements").value(32))
                .andExpect(jsonPath("$.totalPages").value(4))
                .andExpect(jsonPath("$.transactions[0].id")
                        .value("a1b2c3d4-0001-4000-8000-000000000032"))
                .andExpect(jsonPath("$.transactions[0].type").value("ORDER"))
                .andExpect(jsonPath("$.transactions[0].fulfilmentDate")
                        .value(TODAY.minusDays(1).toString()));
    }

    @Test
    void getTransactions_pageBoundaryAndLastPage() throws Exception {
        mockMvc.perform(get("/api/suppliers/1001/transactions").param("page", "0"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions", hasSize(10)))
                .andExpect(jsonPath("$.totalElements").value(32))
                .andExpect(jsonPath("$.totalPages").value(4));

        mockMvc.perform(get("/api/suppliers/1001/transactions").param("page", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions", hasSize(10)))
                .andExpect(jsonPath("$.totalElements").value(32));

        mockMvc.perform(get("/api/suppliers/1001/transactions").param("page", "3"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions", hasSize(2)))
                .andExpect(jsonPath("$.transactions[0].id")
                        .value("a1b2c3d4-0001-4000-8000-000000000002"))
                .andExpect(jsonPath("$.transactions[1].id")
                        .value("a1b2c3d4-0001-4000-8000-000000000001"));

        // Beyond the last page: empty, totals still reported.
        mockMvc.perform(get("/api/suppliers/1001/transactions").param("page", "4"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions", hasSize(0)))
                .andExpect(jsonPath("$.totalElements").value(32))
                .andExpect(jsonPath("$.totalPages").value(4));
    }

    @Test
    void getTransactions_pageBelowZeroReturns400() throws Exception {
        mockMvc.perform(get("/api/suppliers/1001/transactions").param("page", "-1"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void getTransactions_filtersComposeWithPagination() throws Exception {
        mockMvc.perform(get("/api/suppliers/1001/transactions").param("type", "ORDER"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions", hasSize(10)))
                .andExpect(jsonPath("$.totalElements").value(26))
                .andExpect(jsonPath("$.totalPages").value(3));

        mockMvc.perform(get("/api/suppliers/1001/transactions").param("status", "COMPLETED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(26));

        mockMvc.perform(get("/api/suppliers/1001/transactions")
                .param("fromDate", TODAY.minusDays(16).toString())
                .param("toDate", TODAY.minusDays(16).toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions", hasSize(2)))
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.totalPages").value(1));
    }

    @Test
    void getTransactions_acceptsMultipleStatusesAndCustomerTypesAndKeepsNonOrdersVisible() throws Exception {
        mockMvc.perform(get("/api/suppliers/1001/transactions")
                .param("status", "CANCELLED", "FAILED")
                .param("customerType", "NEW")
                .param("size", "all"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.transactions", hasSize(2)))
                .andExpect(jsonPath("$.transactions[0].status").value("FAILED"))
                .andExpect(jsonPath("$.transactions[0].type").value("PAYOUT"))
                .andExpect(jsonPath("$.transactions[0].closingBalance").value("-72.25"))
                .andExpect(jsonPath("$.transactions[1].status").value("CANCELLED"))
                .andExpect(jsonPath("$.transactions[1].type").value("ORDER"))
                .andExpect(jsonPath("$.transactions[1].closingBalance").value("-72.25"));

        mockMvc.perform(get("/api/suppliers/1001/transactions")
                .param("type", "ORDER")
                .param("customerType", "CURRENT")
                .param("size", "all"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(13))
                .andExpect(jsonPath("$.transactions[0].newCustomer").value(false));
    }

    @Test
    void getTransactions_acceptsPartialDateRanges() throws Exception {
        mockMvc.perform(get("/api/suppliers/1001/transactions")
                .param("fromDate", TODAY.minusDays(16).toString())
                .param("size", "all"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(20))
                .andExpect(jsonPath("$.transactions[0].fulfilmentDate")
                        .value(TODAY.minusDays(1).toString()))
                .andExpect(jsonPath("$.transactions[19].fulfilmentDate")
                        .value(TODAY.minusDays(16).toString()));

        mockMvc.perform(get("/api/suppliers/1001/transactions")
                .param("toDate", TODAY.minusDays(16).toString())
                .param("size", "all"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(14))
                .andExpect(jsonPath("$.transactions[0].fulfilmentDate")
                        .value(TODAY.minusDays(16).toString()))
                .andExpect(jsonPath("$.transactions[13].fulfilmentDate")
                        .value(TODAY.minusDays(28).toString()));
    }

    @Test
    void getTransactions_filtersResetContract() throws Exception {
        // A filter narrows totalElements; removing it returns the full set.
        mockMvc.perform(get("/api/suppliers/1001/transactions").param("type", "PAYIN"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        mockMvc.perform(get("/api/suppliers/1001/transactions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(32));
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
    void getTransactions_closingBalancePresent() throws Exception {
        mockMvc.perform(get("/api/suppliers/1001/transactions"))
                .andExpect(status().isOk())
                // Newest transaction carries the server-side period closing balance.
                .andExpect(jsonPath("$.transactions[0].closingBalance").value("395.75"))
                .andExpect(jsonPath("$.transactions[0].id")
                        .value("a1b2c3d4-0001-4000-8000-000000000032"));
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

    @Test
    void getTransactions_size10_default() throws Exception {
        mockMvc.perform(get("/api/suppliers/1001/transactions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions", hasSize(10)))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(10))
                .andExpect(jsonPath("$.totalElements").value(32))
                .andExpect(jsonPath("$.totalPages").value(4));
    }

    @Test
    void getTransactions_size20_page0First20_page1Remaining12() throws Exception {
        mockMvc.perform(get("/api/suppliers/1001/transactions").param("size", "20"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions", hasSize(20)))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(20))
                .andExpect(jsonPath("$.totalElements").value(32))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.transactions[0].id")
                        .value("a1b2c3d4-0001-4000-8000-000000000032"));

        mockMvc.perform(get("/api/suppliers/1001/transactions")
                .param("page", "1").param("size", "20"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions", hasSize(12)))
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.size").value(20))
                .andExpect(jsonPath("$.totalElements").value(32))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.transactions[0].id")
                        .value("a1b2c3d4-0001-4000-8000-000000000012"));
    }

    @Test
    void getTransactions_sizeAll_returnsAll32OnPage0() throws Exception {
        mockMvc.perform(get("/api/suppliers/1001/transactions").param("size", "all"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions", hasSize(32)))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(32))
                .andExpect(jsonPath("$.totalElements").value(32))
                .andExpect(jsonPath("$.totalPages").value(1))
                .andExpect(jsonPath("$.transactions[0].id")
                        .value("a1b2c3d4-0001-4000-8000-000000000032"))
                .andExpect(jsonPath("$.transactions[0].closingBalance").value("395.75"))
                .andExpect(jsonPath("$.transactions[31].id")
                        .value("a1b2c3d4-0001-4000-8000-000000000001"));
    }

    @Test
    void getTransactions_sizeAll_pageValidatedThenIgnored() throws Exception {
        mockMvc.perform(get("/api/suppliers/1001/transactions")
                .param("page", "1").param("size", "all"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions", hasSize(32)))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(32))
                .andExpect(jsonPath("$.totalElements").value(32))
                .andExpect(jsonPath("$.totalPages").value(1));
    }

    @Test
    void getTransactions_sizeAll_withFilters() throws Exception {
        mockMvc.perform(get("/api/suppliers/1001/transactions")
                .param("type", "ORDER").param("size", "all"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions", hasSize(26)))
                .andExpect(jsonPath("$.size").value(26))
                .andExpect(jsonPath("$.totalElements").value(26))
                .andExpect(jsonPath("$.totalPages").value(1));

        mockMvc.perform(get("/api/suppliers/1001/transactions")
                .param("fromDate", TODAY.minusDays(16).toString())
                .param("toDate", TODAY.minusDays(16).toString())
                .param("size", "all"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions", hasSize(2)))
                .andExpect(jsonPath("$.size").value(2))
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.totalPages").value(1));
    }

    @Test
    void getTransactions_invalidSizeReturns400() throws Exception {
        mockMvc.perform(get("/api/suppliers/1001/transactions").param("size", "All"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/suppliers/1001/transactions").param("size", "1"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/suppliers/1001/transactions").param("size", "11"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/suppliers/1001/transactions").param("size", "100"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/suppliers/1001/transactions").param("size", ""))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/suppliers/1001/transactions").param("size", "abc"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void getTransactions_pageBelowZeroReturns400WithSizeAll() throws Exception {
        mockMvc.perform(get("/api/suppliers/1001/transactions")
                .param("page", "-1").param("size", "all"))
                .andExpect(status().isBadRequest());
    }
}

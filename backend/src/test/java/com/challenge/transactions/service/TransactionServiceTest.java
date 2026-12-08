package com.challenge.transactions.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.annotation.Transactional;

import com.challenge.transactions.domain.Transaction;
import com.challenge.transactions.domain.TransactionStatus;
import com.challenge.transactions.domain.TransactionType;
import com.challenge.transactions.dto.TransactionEntryDto;
import com.challenge.transactions.dto.TransactionListResponse;
import com.challenge.transactions.dto.WebhookEventDto;
import com.challenge.transactions.repository.TransactionRepository;

/**
 * Service layer tests: paginated list mapping/filters/ordering, the server-fixed page size,
 * {@code countQuery} totals, the server-side running/closing balance, and the webhook upsert
 * contract (create + update preserving id/created, bumping updated).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.NONE)
@TestPropertySource(
        locations = "/application-test.properties",
        properties = "spring.datasource.url=jdbc:h2:mem:service-test-db;DB_CLOSE_DELAY=-1")
@Transactional
class TransactionServiceTest {

    @Autowired
    private TransactionService service;

    @Autowired
    private TransactionRepository repository;

    private static final LocalDate TODAY = LocalDate.now();

    @Test
    void listTransactions_page0IsFirstTenOf32Ordered() {
        TransactionListResponse response = service.listTransactions(1001L, null, null, null, null, 0);
        List<TransactionEntryDto> transactions = response.transactions();

        assertThat(transactions).hasSize(10);
        assertThat(response.page()).isZero();
        assertThat(response.size()).isEqualTo(10);
        assertThat(response.totalElements()).isEqualTo(32);
        assertThat(response.totalPages()).isEqualTo(4);

        assertThat(transactions.get(0).id()).isEqualTo("a1b2c3d4-0001-4000-8000-000000000032");
        assertThat(transactions.get(0).type()).isEqualTo("ORDER");
        assertThat(transactions.get(0).status()).isEqualTo("COMPLETED");
        assertThat(transactions.get(0).fulfilmentDate()).isEqualTo(TODAY.minusDays(1).toString());
        assertThat(transactions.get(9).id()).isEqualTo("a1b2c3d4-0001-4000-8000-000000000023");
    }

    @Test
    void listTransactions_pageBoundaryAndLastPage() {
        TransactionListResponse page0 = service.listTransactions(1001L, null, null, null, null, 0);
        TransactionListResponse page1 = service.listTransactions(1001L, null, null, null, null, 1);
        TransactionListResponse page2 = service.listTransactions(1001L, null, null, null, null, 2);
        TransactionListResponse page3 = service.listTransactions(1001L, null, null, null, null, 3);
        TransactionListResponse page4 = service.listTransactions(1001L, null, null, null, null, 4);

        assertThat(page0.transactions()).hasSize(10);
        assertThat(page1.transactions()).hasSize(10);
        assertThat(page2.transactions()).hasSize(10);
        assertThat(page3.transactions()).hasSize(2);
        assertThat(page4.transactions()).isEmpty();

        // All pages agree on totals from the countQuery.
        assertThat(page0.totalElements()).isEqualTo(32);
        assertThat(page1.totalElements()).isEqualTo(32);
        assertThat(page2.totalElements()).isEqualTo(32);
        assertThat(page3.totalElements()).isEqualTo(32);
        assertThat(page4.totalElements()).isEqualTo(32);
        assertThat(page0.totalPages()).isEqualTo(4);

        // Stable global order across pages: last of page N == first of page N+1 predecessor.
        assertThat(page0.transactions().get(9).id()).isEqualTo("a1b2c3d4-0001-4000-8000-000000000023");
        assertThat(page1.transactions().get(0).id()).isEqualTo("a1b2c3d4-0001-4000-8000-000000000022");
    }

    @Test
    void listTransactions_pageBelowZeroIsRejected() {
        assertThatThrownBy(() -> service.listTransactions(1001L, null, null, null, null, -1))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("page must be >= 0");
    }

    @Test
    void listTransactions_appliesTypeAndStatusFiltersWithTotals() {
        TransactionListResponse orders = service.listTransactions(1001L, TransactionType.ORDER, null, null, null, 0);
        assertThat(orders.transactions()).hasSize(10);
        assertThat(orders.totalElements()).isEqualTo(26);
        assertThat(orders.totalPages()).isEqualTo(3);

        TransactionListResponse completed = service.listTransactions(1001L, null, TransactionStatus.COMPLETED, null, null, 0);
        assertThat(completed.totalElements()).isEqualTo(26);

        TransactionListResponse failed = service.listTransactions(1001L, null, TransactionStatus.FAILED, null, null, 0);
        assertThat(failed.totalElements()).isEqualTo(1);

        TransactionListResponse payin = service.listTransactions(1001L, TransactionType.PAYIN, null, null, null, 0);
        assertThat(payin.transactions()).isEmpty();
        assertThat(payin.totalElements()).isZero();
    }

    @Test
    void listTransactions_appliesInclusiveDateFiltersWithTotals() {
        List<TransactionEntryDto> day16 = service.listTransactions(1001L, null, null,
                TODAY.minusDays(16), TODAY.minusDays(16), 0).transactions();
        assertThat(day16).hasSize(2);
        // Both rows are on page 0; totals reflect the inclusive filter.
        TransactionListResponse response = service.listTransactions(1001L, null, null,
                TODAY.minusDays(16), TODAY.minusDays(16), 0);
        assertThat(response.totalElements()).isEqualTo(2);
        assertThat(response.totalPages()).isEqualTo(1);
    }

    @Test
    void listTransactions_computesClosingBalanceWithinTheSelectedDateRange() {
        TransactionListResponse response = service.listTransactions(
                1001L, null, null, TODAY.minusDays(16), TODAY.minusDays(16), 0);

        assertThat(response.totalElements()).isEqualTo(2);
        assertThat(response.transactions())
                .extracting(TransactionEntryDto::closingBalance)
                .containsExactly(new BigDecimal("60.00"), new BigDecimal("110.00"));
    }

    @Test
    void listTransactions_closingBalanceIsServerSideNotPageLocal() {
        TransactionListResponse page0 = service.listTransactions(1001L, null, null, null, null, 0);
        TransactionListResponse page1 = service.listTransactions(1001L, null, null, null, null, 1);

        // Page 0 holds the newest 10. The newest transaction (sourceId "32") carries the
        // period closing balance (total net over the full filtered set, PAYOUT/PAYIN
        // reducing, FAILED payout no impact) = 395.75.
        assertThat(page0.transactions().get(0).id())
                .endsWith("000000000032");
        assertThat(page0.transactions().get(0).closingBalance()).isEqualByComparingTo("395.75");

        // The same closing balance value is computed server-side over the full set, so a
        // transaction on page 1 keeps its correct running balance (not recomputed from page 1).
        TransactionEntryDto src22Page1 = page1.transactions().stream()
                .filter(t -> t.id().endsWith("000000000022"))
                .findFirst().orElseThrow();
        assertThat(src22Page1.closingBalance()).isEqualByComparingTo("307.25");

        // Every row on page 0 carries its server-side running balance.
        assertThat(page0.transactions().get(9).closingBalance()).isEqualByComparingTo("307.25");
    }

    @Test
    void upsertFromWebhook_createsTransaction() {
        WebhookEventDto event = new WebhookEventDto(
                "ORDER", 1001L, "100", "REF-100", "ORD-100", "Test booking", "COMPLETED", "EUR",
                new BigDecimal("42.00"), new BigDecimal("35.70"), new BigDecimal("6.30"), BigDecimal.ZERO,
                "CARD", "2024-03-20", false, true);

        Transaction tx = service.upsertFromWebhook(event);

        assertThat(tx.getId()).isNotNull();
        assertThat(tx.getSourceId()).isEqualTo("100");
        assertThat(tx.getTransactionType()).isEqualTo(TransactionType.ORDER);
        assertThat(tx.getSupplierId()).isEqualTo(1001L);
        assertThat(tx.getStatus()).isEqualTo(TransactionStatus.COMPLETED);
        assertThat(tx.getAmount()).isEqualTo(new BigDecimal("42.00"));
        assertThat(tx.getFulfilmentDate()).isEqualTo(LocalDate.parse("2024-03-20"));
        assertThat(tx.isPayAtVenue()).isFalse();
        assertThat(tx.isNewCustomer()).isTrue();
        assertThat(tx.getCreated()).isNotNull();
        assertThat(tx.getUpdated()).isNotNull();

        assertThat(repository.findByTransactionTypeAndSourceId(TransactionType.ORDER, "100"))
                .hasValueSatisfying(saved -> assertThat(saved.getId()).isEqualTo(tx.getId()));
    }

    @Test
    void upsertFromWebhook_updatesPreservingIdAndCreated() throws Exception {
        WebhookEventDto createEvent = new WebhookEventDto(
                "ORDER", 1001L, "200", "REF-200", "ORD-200", "Original", "COMPLETED", "EUR",
                new BigDecimal("10.00"), new BigDecimal("8.50"), new BigDecimal("1.50"), BigDecimal.ZERO,
                "CARD", "2024-01-01", false, false);
        Transaction created = service.upsertFromWebhook(createEvent);
        Instant createdBefore = created.getCreated();
        Instant updatedBefore = created.getUpdated();

        Thread.sleep(10);

        WebhookEventDto updateEvent = new WebhookEventDto(
                "ORDER", 1001L, "200", "REF-200-UPD", "ORD-200-UPD", "Updated", "CANCELLED", "EUR",
                new BigDecimal("99.99"), new BigDecimal("84.99"), new BigDecimal("15.00"), BigDecimal.ZERO,
                "BANK_TRANSFER", "2024-04-01", true, true);
        Transaction updated = service.upsertFromWebhook(updateEvent);
        repository.flush();

        assertThat(updated.getId()).isEqualTo(created.getId());
        assertThat(updated.getCreated()).isEqualTo(createdBefore);
        assertThat(updated.getUpdated()).isAfter(updatedBefore);
        assertThat(updated.getAmount()).isEqualTo(new BigDecimal("99.99"));
        assertThat(updated.getStatus()).isEqualTo(TransactionStatus.CANCELLED);
        assertThat(updated.getFulfilmentDate()).isEqualTo(LocalDate.parse("2024-04-01"));
        assertThat(updated.isNewCustomer()).isTrue();

        assertThat(repository.findByTransactionTypeAndSourceId(TransactionType.ORDER, "200"))
                .hasValueSatisfying(t -> assertThat(t.getId()).isEqualTo(created.getId()));
    }

    @Test
    void upsertFromWebhook_crossTypeSameSourceId_createsDistinctRows() throws Exception {
        WebhookEventDto orderEvent = new WebhookEventDto(
                "ORDER", 1001L, "WEB-X", "REF-ORDER-X", "ORD-X", "Order booking", "COMPLETED", "EUR",
                new BigDecimal("42.00"), new BigDecimal("35.70"), new BigDecimal("6.30"), BigDecimal.ZERO,
                "CARD", "2024-03-20", false, true);
        Transaction order = service.upsertFromWebhook(orderEvent);

        WebhookEventDto payoutEvent = new WebhookEventDto(
                "PAYOUT", 1001L, "WEB-X", "REF-PAYOUT-X", "PAY-X", "Weekly payout", "PAID", "EUR",
                new BigDecimal("100.00"), new BigDecimal("100.00"), BigDecimal.ZERO, BigDecimal.ZERO,
                "BANK_TRANSFER", "2024-03-21", false, false);
        Transaction payout = service.upsertFromWebhook(payoutEvent);

        assertThat(payout.getId()).isNotEqualTo(order.getId());
        assertThat(payout.getTransactionType()).isEqualTo(TransactionType.PAYOUT);
        assertThat(payout.getSourceId()).isEqualTo("WEB-X");
        assertThat(payout.getAmount()).isEqualTo(new BigDecimal("100.00"));

        assertThat(repository.findByTransactionTypeAndSourceId(TransactionType.ORDER, "WEB-X"))
                .hasValueSatisfying(t -> {
                    assertThat(t.getId()).isEqualTo(order.getId());
                    assertThat(t.getAmount()).isEqualTo(new BigDecimal("42.00"));
                    assertThat(t.getStatus()).isEqualTo(TransactionStatus.COMPLETED);
                });
        assertThat(repository.findByTransactionTypeAndSourceId(TransactionType.PAYOUT, "WEB-X"))
                .hasValueSatisfying(t -> assertThat(t.getId()).isEqualTo(payout.getId()));
    }

    @Test
    void upsertFromWebhook_sameTypeAndSourceId_updatesNotInserts() throws Exception {
        WebhookEventDto createEvent = new WebhookEventDto(
                "ORDER", 1001L, "WEB-UPDATE-1", "REF-1", "ORD-1", "Original", "COMPLETED", "EUR",
                new BigDecimal("10.00"), new BigDecimal("8.50"), new BigDecimal("1.50"), BigDecimal.ZERO,
                "CARD", "2024-01-01", false, false);
        Transaction created = service.upsertFromWebhook(createEvent);
        Instant createdBefore = created.getCreated();
        Instant updatedBefore = created.getUpdated();

        Thread.sleep(10);

        WebhookEventDto updateEvent = new WebhookEventDto(
                "ORDER", 1001L, "WEB-UPDATE-1", "REF-1-UPD", "ORD-1-UPD", "Updated", "CANCELLED", "EUR",
                new BigDecimal("99.99"), new BigDecimal("84.99"), new BigDecimal("15.00"), BigDecimal.ZERO,
                "BANK_TRANSFER", "2024-04-01", true, true);
        Transaction updated = service.upsertFromWebhook(updateEvent);
        repository.flush();

        assertThat(updated.getId()).isEqualTo(created.getId());
        assertThat(updated.getCreated()).isEqualTo(createdBefore);
        assertThat(updated.getUpdated()).isAfter(updatedBefore);
        assertThat(updated.getAmount()).isEqualTo(new BigDecimal("99.99"));
        assertThat(updated.getStatus()).isEqualTo(TransactionStatus.CANCELLED);
        assertThat(updated.isNewCustomer()).isTrue();

        assertThat(repository.findByTransactionTypeAndSourceId(TransactionType.ORDER, "WEB-UPDATE-1"))
                .hasValueSatisfying(t -> assertThat(t.getId()).isEqualTo(created.getId()));
    }

    @Test
    void upsertFromWebhook_sameEventTwice_isIdempotent() {
        WebhookEventDto event = new WebhookEventDto(
                "PAYOUT", 1001L, "WEB-IDEMPOTENT-1", "REF-IDEM", "PAY-IDEM", "Payout", "PAID", "EUR",
                new BigDecimal("50.00"), new BigDecimal("50.00"), BigDecimal.ZERO, BigDecimal.ZERO,
                "BANK_TRANSFER", "2024-02-01", false, false);
        Transaction first = service.upsertFromWebhook(event);
        repository.flush();
        Transaction second = service.upsertFromWebhook(event);
        repository.flush();

        assertThat(second.getId()).isEqualTo(first.getId());
        assertThat(repository.findByTransactionTypeAndSourceId(TransactionType.PAYOUT, "WEB-IDEMPOTENT-1"))
                .hasValueSatisfying(t -> assertThat(t.getId()).isEqualTo(first.getId()));
    }

    @Test
    void upsertFromWebhook_nullSourceId_persistsHonestCurrentPolicy() {
        WebhookEventDto event = new WebhookEventDto(
                "ORDER", 1001L, null, "REF-NULL", "ORD-NULL", "No source", "COMPLETED", "EUR",
                new BigDecimal("5.00"), new BigDecimal("4.25"), BigDecimal.ZERO, BigDecimal.ZERO,
                "CARD", "2024-01-01", false, false);

        Transaction tx = service.upsertFromWebhook(event);

        assertThat(tx.getId()).isNotNull();
        assertThat(tx.getSourceId()).isNull();
        assertThat(repository.findByTransactionTypeAndSourceId(TransactionType.ORDER, null))
                .hasValueSatisfying(t -> assertThat(t.getId()).isEqualTo(tx.getId()));
    }

    @Test
    void listTransactions_size10_returnsFirstTenOf32() {
        TransactionListResponse response = service.listTransactions(1001L, null, null, null, null, 0, "10");

        assertThat(response.transactions()).hasSize(10);
        assertThat(response.page()).isZero();
        assertThat(response.size()).isEqualTo(10);
        assertThat(response.totalElements()).isEqualTo(32);
        assertThat(response.totalPages()).isEqualTo(4);
        assertThat(response.transactions().get(0).id())
                .isEqualTo("a1b2c3d4-0001-4000-8000-000000000032");
    }

    @Test
    void listTransactions_size20_page0First20_page1Remaining12() {
        TransactionListResponse page0 = service.listTransactions(1001L, null, null, null, null, 0, "20");
        assertThat(page0.transactions()).hasSize(20);
        assertThat(page0.page()).isZero();
        assertThat(page0.size()).isEqualTo(20);
        assertThat(page0.totalElements()).isEqualTo(32);
        assertThat(page0.totalPages()).isEqualTo(2);
        assertThat(page0.transactions().get(0).id())
                .isEqualTo("a1b2c3d4-0001-4000-8000-000000000032");
        assertThat(page0.transactions().get(19).id())
                .isEqualTo("a1b2c3d4-0001-4000-8000-000000000013");

        TransactionListResponse page1 = service.listTransactions(1001L, null, null, null, null, 1, "20");
        assertThat(page1.transactions()).hasSize(12);
        assertThat(page1.page()).isEqualTo(1);
        assertThat(page1.size()).isEqualTo(20);
        assertThat(page1.totalElements()).isEqualTo(32);
        assertThat(page1.totalPages()).isEqualTo(2);
        assertThat(page1.transactions().get(0).id())
                .isEqualTo("a1b2c3d4-0001-4000-8000-000000000012");
        assertThat(page1.transactions().get(11).id())
                .isEqualTo("a1b2c3d4-0001-4000-8000-000000000001");

        // Stable global order across the size boundary: last of page 0 (13) precedes first of page 1 (12).
        assertThat(page0.transactions().get(19).id())
                .isEqualTo("a1b2c3d4-0001-4000-8000-000000000013");
        assertThat(page1.transactions().get(0).id())
                .isEqualTo("a1b2c3d4-0001-4000-8000-000000000012");
    }

    @Test
    void listTransactions_sizeAll_returnsEntireFilteredSetOnPage0() {
        TransactionListResponse response = service.listTransactions(1001L, null, null, null, null, 0, "all");

        assertThat(response.transactions()).hasSize(32);
        assertThat(response.page()).isZero();
        assertThat(response.size()).isEqualTo(32);
        assertThat(response.totalElements()).isEqualTo(32);
        assertThat(response.totalPages()).isEqualTo(1);
        assertThat(response.transactions().get(0).id())
                .isEqualTo("a1b2c3d4-0001-4000-8000-000000000032");
        assertThat(response.transactions().get(31).id())
                .isEqualTo("a1b2c3d4-0001-4000-8000-000000000001");
    }

    @Test
    void listTransactions_sizeAll_emptyFilteredSet() {
        TransactionListResponse response = service.listTransactions(
                1001L, TransactionType.PAYIN, null, null, null, 0, "all");

        assertThat(response.transactions()).isEmpty();
        assertThat(response.page()).isZero();
        assertThat(response.size()).isZero();
        assertThat(response.totalElements()).isZero();
        assertThat(response.totalPages()).isZero();
    }

    @Test
    void listTransactions_sizeAll_pageValidatedThenIgnored() {
        TransactionListResponse page0 = service.listTransactions(1001L, null, null, null, null, 0, "all");
        TransactionListResponse page1 = service.listTransactions(1001L, null, null, null, null, 1, "all");

        assertThat(page1.transactions()).hasSize(32);
        assertThat(page1.page()).isZero();
        assertThat(page1.size()).isEqualTo(32);
        assertThat(page1.totalElements()).isEqualTo(32);
        assertThat(page1.totalPages()).isEqualTo(1);
        assertThat(page1.transactions()).isEqualTo(page0.transactions());
    }

    @Test
    void listTransactions_sizeAll_withTypeAndDateFilters() {
        TransactionListResponse orders = service.listTransactions(
                1001L, TransactionType.ORDER, null, null, null, 0, "all");
        assertThat(orders.transactions()).hasSize(26);
        assertThat(orders.size()).isEqualTo(26);
        assertThat(orders.totalElements()).isEqualTo(26);
        assertThat(orders.totalPages()).isEqualTo(1);

        TransactionListResponse day16 = service.listTransactions(
                1001L, null, null, TODAY.minusDays(16), TODAY.minusDays(16), 0, "all");
        assertThat(day16.transactions()).hasSize(2);
        assertThat(day16.size()).isEqualTo(2);
        assertThat(day16.totalElements()).isEqualTo(2);
        assertThat(day16.totalPages()).isEqualTo(1);
    }

    @Test
    void listTransactions_sizeAll_closingBalanceOverFullFilteredSet() {
        TransactionListResponse response = service.listTransactions(1001L, null, null, null, null, 0, "all");

        // Newest row carries the period closing balance over the full filtered set (395.75).
        assertThat(response.transactions().get(0).closingBalance()).isEqualByComparingTo("395.75");
        // Oldest row carries its own running balance from the chronological full set (153.00).
        assertThat(response.transactions().get(31).closingBalance()).isEqualByComparingTo("153.00");
    }

    @Test
    void listTransactions_invalidSizeRejected() {
        assertThatThrownBy(() -> service.listTransactions(1001L, null, null, null, null, 0, "All"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("size must be 10, 20, or all");
        assertThatThrownBy(() -> service.listTransactions(1001L, null, null, null, null, 0, "1"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("size must be 10, 20, or all");
        assertThatThrownBy(() -> service.listTransactions(1001L, null, null, null, null, 0, "11"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("size must be 10, 20, or all");
        assertThatThrownBy(() -> service.listTransactions(1001L, null, null, null, null, 0, "100"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("size must be 10, 20, or all");
        assertThatThrownBy(() -> service.listTransactions(1001L, null, null, null, null, 0, ""))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("size must be 10, 20, or all");
        assertThatThrownBy(() -> service.listTransactions(1001L, null, null, null, null, 0, "abc"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("size must be 10, 20, or all");
    }

    @Test
    void listTransactions_pageBelowZeroRejectedEvenForSizeAll() {
        assertThatThrownBy(() -> service.listTransactions(1001L, null, null, null, null, -1, "all"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("page must be >= 0");
    }
}

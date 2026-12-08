package com.challenge.transactions.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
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
 * Service layer tests on current behaviour: list mapping/filters/ordering and
 * the webhook upsert contract (create + update preserving id/created, bumping
 * updated). The deliberate sourceId-only upsert bug (cross-type collision) is
 * NOT asserted here -- it is tracked for Task 2.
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
    void listTransactions_mapsSeedDataAndOrders() {
        TransactionListResponse response = service.listTransactions(1001L, null, null, null, null);
        List<TransactionEntryDto> transactions = response.transactions();

        assertThat(transactions).hasSize(32);
        assertThat(transactions.get(0).id()).isEqualTo("a1b2c3d4-0001-4000-8000-000000000032");
        assertThat(transactions.get(0).type()).isEqualTo("ORDER");
        assertThat(transactions.get(0).status()).isEqualTo("COMPLETED");
        assertThat(transactions.get(0).fulfilmentDate()).isEqualTo(TODAY.minusDays(1).toString());
        assertThat(transactions.get(0).newCustomer()).isFalse();
        assertThat(transactions.get(31).id()).isEqualTo("a1b2c3d4-0001-4000-8000-000000000001");
        assertThat(transactions.get(31).fulfilmentDate()).isEqualTo(TODAY.minusDays(28).toString());
    }

    @Test
    void listTransactions_appliesTypeAndStatusFilters() {
        assertThat(service.listTransactions(1001L, TransactionType.ORDER, null, null, null).transactions())
                .hasSize(26);
        assertThat(service.listTransactions(1001L, null, TransactionStatus.COMPLETED, null, null).transactions())
                .hasSize(26);
        assertThat(service.listTransactions(1001L, null, TransactionStatus.FAILED, null, null).transactions())
                .hasSize(1);
        assertThat(service.listTransactions(1001L, TransactionType.PAYIN, null, null, null).transactions())
                .hasSize(0);
    }

    @Test
    void listTransactions_appliesInclusiveDateFilters() {
        List<TransactionEntryDto> day16 = service.listTransactions(1001L, null, null,
                TODAY.minusDays(16), TODAY.minusDays(16)).transactions();
        assertThat(day16).hasSize(2);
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

        assertThat(repository.findBySourceId("100")).isPresent();
        assertThat(repository.findBySourceId("100").get().getId()).isEqualTo(tx.getId());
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
        repository.flush();                                              // force @PreUpdate so updated is refreshed

        assertThat(updated.getId()).isEqualTo(created.getId());          // id preserved
        assertThat(updated.getCreated()).isEqualTo(createdBefore);       // created preserved (@PreUpdate untouched)
        assertThat(updated.getUpdated()).isAfter(updatedBefore);         // updated bumped (@PreUpdate)
        assertThat(updated.getAmount()).isEqualTo(new BigDecimal("99.99"));
        assertThat(updated.getStatus()).isEqualTo(TransactionStatus.CANCELLED);
        assertThat(updated.getFulfilmentDate()).isEqualTo(LocalDate.parse("2024-04-01"));
        assertThat(updated.isNewCustomer()).isTrue();

        // Same logical row: findBySourceId still returns a single transaction.
        assertThat(repository.findBySourceId("200")).hasValueSatisfying(t -> assertThat(t.getId()).isEqualTo(created.getId()));
    }
}

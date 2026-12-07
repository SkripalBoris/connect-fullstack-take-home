package com.challenge.transactions.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase.Replace;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.jdbc.Sql;

import com.challenge.transactions.domain.Transaction;
import com.challenge.transactions.domain.TransactionStatus;
import com.challenge.transactions.domain.TransactionType;

/**
 * Repository layer tests against H2. Verifies the supplier-scoped finder JPQL,
 * inclusive filters, ordering, {@code countQuery} and nullable {@code fulfilmentDate}
 * handling with {@link Page}/{@link Pageable} pagination.
 */
@DataJpaTest
@AutoConfigureTestDatabase(replace = Replace.NONE)
@TestPropertySource(
        locations = "/application-test.properties",
        properties = "spring.datasource.url=jdbc:h2:mem:repo-test-db;DB_CLOSE_DELAY=-1")
class TransactionRepositoryTest {

    @Autowired
    private TransactionRepository repository;

    private static final LocalDate TODAY = LocalDate.now();

    @Test
    void returnsPage0OfAll32ForSupplier1001OrderedByFulfilmentDateDescIdDesc() {
        // Fetch everything in one page to assert full ordering + totals.
        Page<Transaction> page = repository.findTransactions(1001L, null, null, null, null, PageRequest.of(0, 100));

        assertThat(page.getContent()).hasSize(32);
        assertThat(page.getTotalElements()).isEqualTo(32);
        assertThat(page.getTotalPages()).isEqualTo(1);
        // fulfilmentDate DESC, then id DESC for ties (days -6, -9, -12, -16 have two rows).
        assertThat(page.getContent()).extracting(Transaction::getSourceId)
                .containsExactly(
                        "32", "31", "30", "29", "28",
                        "27", "26",
                        "25",
                        "24",
                        "23", "22",
                        "21", "20",
                        "19", "18",
                        "17", "16",
                        "15",
                        "14", "13",
                        "12", "11", "10", "9",
                        "8", "7", "6", "5", "4", "3", "2", "1");
        assertThat(page.getContent().get(0).getFulfilmentDate()).isEqualTo(TODAY.minusDays(1));
        assertThat(page.getContent().get(31).getFulfilmentDate()).isEqualTo(TODAY.minusDays(28));
    }

    @Test
    void returnsEmptyPageForUnknownSupplier() {
        Page<Transaction> page = repository.findTransactions(999L, null, null, null, null, PageRequest.of(0, 10));

        assertThat(page.getContent()).isEmpty();
        assertThat(page.getTotalElements()).isZero();
        assertThat(page.getTotalPages()).isZero();
    }

    @Test
    void countQueryAndPageSize() {
        // Page 0, size 10: first 10 of 32.
        Page<Transaction> page0 = repository.findTransactions(1001L, null, null, null, null, PageRequest.of(0, 10));
        assertThat(page0.getContent()).hasSize(10);
        assertThat(page0.getTotalElements()).isEqualTo(32);
        assertThat(page0.getTotalPages()).isEqualTo(4);
        assertThat(page0.getNumber()).isZero();
        assertThat(page0.getSize()).isEqualTo(10);

        // Page 3 (last): remaining 2.
        Page<Transaction> page3 = repository.findTransactions(1001L, null, null, null, null, PageRequest.of(3, 10));
        assertThat(page3.getContent()).hasSize(2);
        assertThat(page3.getContent()).extracting(Transaction::getSourceId).containsExactly("2", "1");
        assertThat(page3.getTotalElements()).isEqualTo(32);
        assertThat(page3.getTotalPages()).isEqualTo(4);

        // Page 4 (beyond last): empty, totals still reported.
        Page<Transaction> page4 = repository.findTransactions(1001L, null, null, null, null, PageRequest.of(4, 10));
        assertThat(page4.getContent()).isEmpty();
        assertThat(page4.getTotalElements()).isEqualTo(32);
        assertThat(page4.getTotalPages()).isEqualTo(4);
    }

    @Test
    void filtersComposeWithPaginationAndOrder() {
        Page<Transaction> orders = repository.findTransactions(1001L, TransactionType.ORDER, null, null, null,
                PageRequest.of(0, 10));
        assertThat(orders.getContent()).hasSize(10);
        assertThat(orders.getTotalElements()).isEqualTo(26);
        assertThat(orders.getTotalPages()).isEqualTo(3);

        Page<Transaction> completed = repository.findTransactions(1001L, null, TransactionStatus.COMPLETED, null, null,
                PageRequest.of(0, 10));
        assertThat(completed.getTotalElements()).isEqualTo(26);

        // fromDate/toDate inclusive: day -16 has two rows (sourceId "13" order + "14" refund).
        Page<Transaction> day16 = repository.findTransactions(1001L, null, null,
                TODAY.minusDays(16), TODAY.minusDays(16), PageRequest.of(0, 10));
        assertThat(day16.getContent()).hasSize(2);
        assertThat(day16.getTotalElements()).isEqualTo(2);
        assertThat(day16.getContent()).extracting(Transaction::getSourceId).containsExactlyInAnyOrder("13", "14");

        // PAYIN has no rows.
        Page<Transaction> payin = repository.findTransactions(1001L, TransactionType.PAYIN, null, null, null,
                PageRequest.of(0, 10));
        assertThat(payin.getContent()).isEmpty();
        assertThat(payin.getTotalElements()).isZero();
    }

    @Test
    void filtersByTransactionType() {
        assertThat(repository.findTransactions(1001L, TransactionType.ORDER, null, null, null, PageRequest.of(0, 100))
                .getTotalElements()).isEqualTo(26);
        assertThat(repository.findTransactions(1001L, TransactionType.OTHER, null, null, null, PageRequest.of(0, 100))
                .getTotalElements()).isEqualTo(2);
        assertThat(repository.findTransactions(1001L, TransactionType.PAYOUT, null, null, null, PageRequest.of(0, 100))
                .getTotalElements()).isEqualTo(4);
        assertThat(repository.findTransactions(1001L, TransactionType.PAYIN, null, null, null, PageRequest.of(0, 100))
                .getTotalElements()).isZero();
    }

    @Test
    void filtersByTransactionStatus() {
        assertThat(repository.findTransactions(1001L, null, TransactionStatus.COMPLETED, null, null, PageRequest.of(0, 100))
                .getTotalElements()).isEqualTo(26);
        assertThat(repository.findTransactions(1001L, null, TransactionStatus.CANCELLED, null, null, PageRequest.of(0, 100))
                .getTotalElements()).isEqualTo(1);
        assertThat(repository.findTransactions(1001L, null, TransactionStatus.REFUNDED, null, null, PageRequest.of(0, 100))
                .getTotalElements()).isEqualTo(1);
        assertThat(repository.findTransactions(1001L, null, TransactionStatus.FAILED, null, null, PageRequest.of(0, 100))
                .getTotalElements()).isEqualTo(1);
        assertThat(repository.findTransactions(1001L, null, TransactionStatus.PAID, null, null, PageRequest.of(0, 100))
                .getTotalElements()).isEqualTo(3);
    }

    @Test
    void filtersByDateAreInclusive() {
        // fromDate and toDate inclusive: only day -28 (sourceId "1").
        Page<Transaction> singleDay = repository.findTransactions(1001L, null, null,
                TODAY.minusDays(28), TODAY.minusDays(28), PageRequest.of(0, 100));
        assertThat(singleDay.getContent()).hasSize(1);
        assertThat(singleDay.getContent().get(0).getSourceId()).isEqualTo("1");

        // Before all seed data -> nothing.
        assertThat(repository.findTransactions(1001L, null, null,
                TODAY.minusDays(40), TODAY.minusDays(40), PageRequest.of(0, 100)).getContent()).isEmpty();
    }

    @Test
    @Sql("/sql/insert-null-fulfilment-transaction.sql")
    void nullFulfilmentDate_includedWithoutDateFilter_excludedWithDateFilter() {
        // No date filter: nullable row is present (32 seed + 1 fixture).
        Page<Transaction> all = repository.findTransactions(1001L, null, null, null, null, PageRequest.of(0, 100));
        assertThat(all.getTotalElements()).isEqualTo(33);
        assertThat(all.getContent()).extracting(Transaction::getSourceId).contains("99");

        // with fromDate: NULL fulfilmentDate fails the >= comparison and is excluded.
        Page<Transaction> withFromDate = repository.findTransactions(1001L, null, null,
                TODAY.minusDays(28), null, PageRequest.of(0, 100));
        assertThat(withFromDate.getTotalElements()).isEqualTo(32);
        assertThat(withFromDate.getContent()).extracting(Transaction::getSourceId).doesNotContain("99");
    }

    @Test
    void findBySourceId() {
        assertThat(repository.findBySourceId("1")).isPresent();
        assertThat(repository.findBySourceId("1").get().getSourceId()).isEqualTo("1");
        assertThat(repository.findBySourceId("999")).isEmpty();
    }

    @Test
    void findByTransactionTypeAndSourceId_matchesCompositeKey() {
        // sourceId "1" is an ORDER in seed data, not a PAYOUT.
        assertThat(repository.findByTransactionTypeAndSourceId(TransactionType.ORDER, "1"))
                .hasValueSatisfying(t -> assertThat(t.getSourceId()).isEqualTo("1"));
        assertThat(repository.findByTransactionTypeAndSourceId(TransactionType.PAYOUT, "1")).isEmpty();

        // sourceId "7" is a PAYOUT in seed data, not an ORDER.
        assertThat(repository.findByTransactionTypeAndSourceId(TransactionType.PAYOUT, "7"))
                .hasValueSatisfying(t -> assertThat(t.getTransactionType()).isEqualTo(TransactionType.PAYOUT));
        assertThat(repository.findByTransactionTypeAndSourceId(TransactionType.ORDER, "7")).isEmpty();

        assertThat(repository.findByTransactionTypeAndSourceId(TransactionType.ORDER, "999")).isEmpty();
    }
}

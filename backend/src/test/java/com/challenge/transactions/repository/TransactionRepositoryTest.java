package com.challenge.transactions.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase.Replace;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.jdbc.Sql;

import com.challenge.transactions.domain.Transaction;
import com.challenge.transactions.domain.TransactionStatus;
import com.challenge.transactions.domain.TransactionType;

/**
 * Repository layer tests against H2. Verifies the supplier-scoped finder JPQL,
 * inclusive filters, ordering, and nullable {@code fulfilmentDate} handling on
 * current behaviour. No app-code is exercised beyond the repository query.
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
    void returnsAll32TransactionsForSupplier1001OrderedByFulfilmentDateDescIdDesc() {
        List<Transaction> transactions = repository.findTransactions(1001L, null, null, null, null);

        assertThat(transactions).hasSize(32);
        // fulfilmentDate DESC, then id DESC for ties (days -6, -9, -12, -16 have two rows).
        assertThat(transactions).extracting(Transaction::getSourceId)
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
        assertThat(transactions.get(0).getFulfilmentDate()).isEqualTo(TODAY.minusDays(1));
        assertThat(transactions.get(31).getFulfilmentDate()).isEqualTo(TODAY.minusDays(28));
    }

    @Test
    void returnsEmptyForUnknownSupplier() {
        assertThat(repository.findTransactions(999L, null, null, null, null)).isEmpty();
    }

    @Test
    void filtersByTransactionType() {
        assertThat(repository.findTransactions(1001L, TransactionType.ORDER, null, null, null)).hasSize(26);
        assertThat(repository.findTransactions(1001L, TransactionType.OTHER, null, null, null)).hasSize(2);
        assertThat(repository.findTransactions(1001L, TransactionType.PAYOUT, null, null, null)).hasSize(4);
        assertThat(repository.findTransactions(1001L, TransactionType.PAYIN, null, null, null)).hasSize(0);
    }

    @Test
    void filtersByTransactionStatus() {
        assertThat(repository.findTransactions(1001L, null, TransactionStatus.COMPLETED, null, null)).hasSize(26);
        assertThat(repository.findTransactions(1001L, null, TransactionStatus.CANCELLED, null, null)).hasSize(1);
        assertThat(repository.findTransactions(1001L, null, TransactionStatus.REFUNDED, null, null)).hasSize(1);
        assertThat(repository.findTransactions(1001L, null, TransactionStatus.FAILED, null, null)).hasSize(1);
        assertThat(repository.findTransactions(1001L, null, TransactionStatus.PAID, null, null)).hasSize(3);
    }

    @Test
    void filtersByDateAreInclusive() {
        // fromDate and toDate inclusive: only day -28 (sourceId "1").
        List<Transaction> singleDay = repository.findTransactions(1001L, null, null,
                TODAY.minusDays(28), TODAY.minusDays(28));
        assertThat(singleDay).hasSize(1);
        assertThat(singleDay.get(0).getSourceId()).isEqualTo("1");

        // day -16 has two rows (sourceId "13" order + "14" refund).
        List<Transaction> day16 = repository.findTransactions(1001L, null, null,
                TODAY.minusDays(16), TODAY.minusDays(16));
        assertThat(day16).hasSize(2);
        assertThat(day16).extracting(Transaction::getSourceId).containsExactlyInAnyOrder("13", "14");

        // Before all seed data -> nothing.
        assertThat(repository.findTransactions(1001L, null, null,
                TODAY.minusDays(40), TODAY.minusDays(40))).isEmpty();
    }

    @Test
    @Sql("/sql/insert-null-fulfilment-transaction.sql")
    void nullFulfilmentDate_includedWithoutDateFilter_excludedWithDateFilter() {
        // No date filter: nullable row is present (32 seed + 1 fixture).
        List<Transaction> all = repository.findTransactions(1001L, null, null, null, null);
        assertThat(all).hasSize(33);
        assertThat(all).extracting(Transaction::getSourceId).contains("99");

        // with fromDate: NULL fulfilmentDate fails the >= comparison and is excluded.
        List<Transaction> withFromDate = repository.findTransactions(1001L, null, null,
                TODAY.minusDays(28), null);
        assertThat(withFromDate).hasSize(32);
        assertThat(withFromDate).extracting(Transaction::getSourceId).doesNotContain("99");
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

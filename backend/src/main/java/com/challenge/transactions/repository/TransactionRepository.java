package com.challenge.transactions.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.challenge.transactions.domain.Transaction;
import com.challenge.transactions.domain.TransactionStatus;
import com.challenge.transactions.domain.TransactionType;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, String> {

    @Query(value = """
        SELECT t FROM Transaction t
        WHERE t.supplierId = :supplierId
          AND (:type IS NULL OR t.transactionType = :type)
          AND (:status IS NULL OR t.status = :status)
          AND (:fromDate IS NULL OR t.fulfilmentDate >= :fromDate)
          AND (:toDate IS NULL OR t.fulfilmentDate <= :toDate)
        ORDER BY t.fulfilmentDate DESC, t.id DESC
        """,
        countQuery = """
        SELECT COUNT(t) FROM Transaction t
        WHERE t.supplierId = :supplierId
          AND (:type IS NULL OR t.transactionType = :type)
          AND (:status IS NULL OR t.status = :status)
          AND (:fromDate IS NULL OR t.fulfilmentDate >= :fromDate)
          AND (:toDate IS NULL OR t.fulfilmentDate <= :toDate)
        """)
    Page<Transaction> findTransactions(
            @Param("supplierId") Long supplierId,
            @Param("type") TransactionType type,
            @Param("status") TransactionStatus status,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            Pageable pageable);

    @Query(value = """
        SELECT t FROM Transaction t
        WHERE t.supplierId = :supplierId
          AND (:type IS NULL OR t.transactionType = :type)
          AND t.status IN :statuses
          AND (t.transactionType <> :orderType OR t.newCustomer IN :customerTypeFlags)
          AND (:fromDate IS NULL OR t.fulfilmentDate >= :fromDate)
          AND (:toDate IS NULL OR t.fulfilmentDate <= :toDate)
        ORDER BY t.fulfilmentDate DESC, t.id DESC
        """,
        countQuery = """
        SELECT COUNT(t) FROM Transaction t
        WHERE t.supplierId = :supplierId
          AND (:type IS NULL OR t.transactionType = :type)
          AND t.status IN :statuses
          AND (t.transactionType <> :orderType OR t.newCustomer IN :customerTypeFlags)
          AND (:fromDate IS NULL OR t.fulfilmentDate >= :fromDate)
          AND (:toDate IS NULL OR t.fulfilmentDate <= :toDate)
        """)
    Page<Transaction> findTransactionsWithFilters(
            @Param("supplierId") Long supplierId,
            @Param("type") TransactionType type,
            @Param("statuses") List<TransactionStatus> statuses,
            @Param("customerTypeFlags") List<Boolean> customerTypeFlags,
            @Param("orderType") TransactionType orderType,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            Pageable pageable);

    @Query("""
        SELECT t FROM Transaction t
        WHERE t.supplierId = :supplierId
          AND (:type IS NULL OR t.transactionType = :type)
          AND (:status IS NULL OR t.status = :status)
          AND (:fromDate IS NULL OR t.fulfilmentDate >= :fromDate)
          AND (:toDate IS NULL OR t.fulfilmentDate <= :toDate)
        ORDER BY t.fulfilmentDate ASC, t.id ASC
        """)
    List<Transaction> findAllMatching(
            @Param("supplierId") Long supplierId,
            @Param("type") TransactionType type,
            @Param("status") TransactionStatus status,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate);

    @Query("""
        SELECT t FROM Transaction t
        WHERE t.supplierId = :supplierId
          AND (:type IS NULL OR t.transactionType = :type)
          AND t.status IN :statuses
          AND (t.transactionType <> :orderType OR t.newCustomer IN :customerTypeFlags)
          AND (:fromDate IS NULL OR t.fulfilmentDate >= :fromDate)
          AND (:toDate IS NULL OR t.fulfilmentDate <= :toDate)
        ORDER BY t.fulfilmentDate ASC, t.id ASC
        """)
    List<Transaction> findAllMatchingWithFilters(
            @Param("supplierId") Long supplierId,
            @Param("type") TransactionType type,
            @Param("statuses") List<TransactionStatus> statuses,
            @Param("customerTypeFlags") List<Boolean> customerTypeFlags,
            @Param("orderType") TransactionType orderType,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate);

    Optional<Transaction> findByTransactionTypeAndSourceId(TransactionType transactionType, String sourceId);
}

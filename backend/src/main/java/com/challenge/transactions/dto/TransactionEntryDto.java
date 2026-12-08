package com.challenge.transactions.dto;

import java.math.BigDecimal;

import com.challenge.transactions.domain.Transaction;

/**
 * A single transaction entry within a paginated list.
 *
 * <p>{@code closingBalance} is the server-side running balance after this transaction,
 * computed over the <b>full</b> filtered set in chronological order (not page-local). It is
 * the honest closing/running balance: pagination never recomputes it from a partial page,
 * so the frontend must not derive a "full-account closing balance" from {@code transactions}
 * alone.
 */
public record TransactionEntryDto(
        String id,
        String type,
        String referenceId,
        String reference,
        String description,
        BigDecimal amount,
        BigDecimal netAmount,
        BigDecimal feeAmount,
        String status,
        String paymentMethod,
        String fulfilmentDate,
        boolean newCustomer,
        BigDecimal closingBalance
) {
    public static TransactionEntryDto from(Transaction t, BigDecimal closingBalance) {
        return new TransactionEntryDto(
                t.getId(),
                t.getTransactionType().name(),
                t.getReferenceId(),
                t.getReference(),
                t.getDescription(),
                t.getAmount(),
                t.getNetAmount(),
                t.getFeeAmount(),
                t.getStatus().name(),
                t.getPaymentMethod(),
                t.getFulfilmentDate() != null ? t.getFulfilmentDate().toString() : null,
                t.isNewCustomer(),
                closingBalance
        );
    }
}

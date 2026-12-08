package com.challenge.transactions.dto;

import java.util.List;

/**
 * Response for listing a supplier's transactions.
 *
 * <p>{@code transactions} is the current page; {@code size} is the selected result count
 * ({@code 10}, {@code 20}, or the actual content size for {@code all}). The page metadata
 * ({@code page}, {@code size}, {@code totalElements}, {@code totalPages}) is additive: the
 * existing {@code transactions} shape is preserved and the pagination details are exposed
 * so the client can render explicit page controls without recomputing totals page-locally.
 */
public record TransactionListResponse(
        List<TransactionEntryDto> transactions,
        int page,
        int size,
        long totalElements,
        int totalPages
) {}

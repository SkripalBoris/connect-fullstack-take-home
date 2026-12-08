package com.challenge.transactions.controller;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.challenge.transactions.domain.TransactionStatus;
import com.challenge.transactions.domain.TransactionType;
import com.challenge.transactions.dto.TransactionListResponse;
import com.challenge.transactions.service.TransactionService;

@RestController
@RequestMapping("/api/suppliers/{supplierId}/transactions")
public class TransactionController {

    /** Default result count when the client omits `size`. */
    private static final String DEFAULT_SIZE = "10";

    private final TransactionService transactionService;

    public TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    @GetMapping
    public ResponseEntity<TransactionListResponse> listTransactions(
            @PathVariable Long supplierId,
            @RequestParam(required = false) TransactionType type,
            @RequestParam(required = false) TransactionStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(required = false) String size) {

        // Absent `size` defaults to "10"; an empty/explicit `size` is passed through so the
        // service can reject unsupported values (400 via GlobalExceptionHandler).
        String resolvedSize = (size == null) ? DEFAULT_SIZE : size;

        // `size` ("10", "20", "all") is validated by the service; invalid values surface as 400
        // via GlobalExceptionHandler. Page metadata (`size`, `totalElements`, `totalPages`)
        // reflects the selected result count.
        TransactionListResponse response = transactionService.listTransactions(
                supplierId, type, status, fromDate, toDate, page, resolvedSize);

        return ResponseEntity.ok(response);
    }
}

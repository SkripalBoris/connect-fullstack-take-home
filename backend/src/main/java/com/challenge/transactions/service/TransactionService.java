package com.challenge.transactions.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import com.challenge.transactions.domain.Transaction;
import com.challenge.transactions.domain.TransactionStatus;
import com.challenge.transactions.domain.TransactionType;
import com.challenge.transactions.dto.TransactionEntryDto;
import com.challenge.transactions.dto.TransactionListResponse;
import com.challenge.transactions.dto.WebhookEventDto;
import com.challenge.transactions.repository.TransactionRepository;

@Service
public class TransactionService {

    /** Server-fixed page size. The client must not be able to override it. */
    private static final int PAGE_SIZE = 10;

    private final TransactionRepository repository;

    public TransactionService(TransactionRepository repository) {
        this.repository = repository;
    }

    /**
     * Returns page {@code page} (0-based) of a supplier's transactions, size fixed at
     * {@link #PAGE_SIZE}, ordered {@code fulfilmentDate DESC, id DESC}.
     *
     * @param page zero-based page number; must be {@code >= 0}
     */
    public TransactionListResponse listTransactions(
            Long supplierId,
            TransactionType type,
            TransactionStatus status,
            LocalDate fromDate,
            LocalDate toDate,
            int page) {
        if (page < 0) {
            throw new IllegalArgumentException("page must be >= 0");
        }

        Pageable pageable = PageRequest.of(page, PAGE_SIZE,
                Sort.by("fulfilmentDate").descending().and(Sort.by("id").descending()));
        Page<Transaction> pageResult = repository.findTransactions(
                supplierId, type, status, fromDate, toDate, pageable);

        // Server-side running/closing balance over the FULL filtered set (chronological),
        // so it is never page-local and never derived from a partial page. Mirrors the
        // frontend's balanceImpact (PAYOUT/PAYIN reduce; FAILED payout no impact) so the
        // server total is honest and consistent with the client.
        List<Transaction> all = repository.findAllMatching(supplierId, type, status, fromDate, toDate);
        Map<String, BigDecimal> runningBalances = new HashMap<>();
        BigDecimal running = BigDecimal.ZERO;
        for (Transaction t : all) {
            running = running.add(balanceImpact(t));
            runningBalances.put(t.getId(), running);
        }

        Page<TransactionEntryDto> dtoPage = pageResult.map(
                t -> TransactionEntryDto.from(t, runningBalances.get(t.getId())));

        return new TransactionListResponse(
                dtoPage.getContent(),
                dtoPage.getNumber(),
                dtoPage.getSize(),
                dtoPage.getTotalElements(),
                dtoPage.getTotalPages());
    }

    /**
     * Balance impact of a single transaction, mirroring the frontend's
     * {@code balanceImpact}: PAYOUT/PAYIN reduce the balance; a FAILED payout never went
     * through so it has no impact; everything else adds {@code netAmount}.
     */
    private static BigDecimal balanceImpact(Transaction t) {
        BigDecimal net = t.getNetAmount() != null ? t.getNetAmount() : BigDecimal.ZERO;
        if (t.getTransactionType() == TransactionType.PAYOUT && t.getStatus() == TransactionStatus.FAILED) {
            return BigDecimal.ZERO;
        }
        if (t.getTransactionType() == TransactionType.PAYOUT || t.getTransactionType() == TransactionType.PAYIN) {
            return net.negate();
        }
        return net;
    }

    public Transaction upsertFromWebhook(WebhookEventDto event) {
        TransactionType type = TransactionType.valueOf(event.transactionType());

        Transaction transaction = repository
                .findByTransactionTypeAndSourceId(type, event.sourceId())
                .orElseGet(Transaction::new);

        transaction.setTransactionType(type);
        transaction.setSupplierId(event.supplierId());
        transaction.setSourceId(event.sourceId());
        transaction.setReferenceId(event.referenceId());
        transaction.setReference(event.reference());
        transaction.setDescription(event.description());
        transaction.setStatus(TransactionStatus.valueOf(event.status()));
        transaction.setCurrency(event.currency());
        transaction.setAmount(event.amount());
        transaction.setNetAmount(event.netAmount());
        transaction.setFeeAmount(event.feeAmount());
        transaction.setTaxAmount(event.taxAmount());
        transaction.setPaymentMethod(event.paymentMethod());
        transaction.setFulfilmentDate(event.fulfilmentDate() != null ? LocalDate.parse(event.fulfilmentDate()) : null);
        transaction.setPayAtVenue(event.payAtVenue());
        transaction.setNewCustomer(event.newCustomer());

        return repository.save(transaction);
    }
}

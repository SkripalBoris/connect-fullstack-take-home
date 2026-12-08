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
import com.challenge.transactions.domain.CustomerType;
import com.challenge.transactions.domain.TransactionStatus;
import com.challenge.transactions.domain.TransactionType;
import com.challenge.transactions.dto.TransactionEntryDto;
import com.challenge.transactions.dto.TransactionListResponse;
import com.challenge.transactions.dto.WebhookEventDto;
import com.challenge.transactions.repository.TransactionRepository;

@Service
public class TransactionService {

    /** Default result page size when the client omits `size`. */
    private static final int DEFAULT_PAGE_SIZE = 10;

    /** Secondary result page size option (`size=20`). */
    private static final int SECONDARY_PAGE_SIZE = 20;

    /**
     * `size` value meaning "return the entire filtered set on a single page". Kept private;
     * no external contract beyond the documented query values `10`, `20`, `all`.
     */
    private static final String RESULT_COUNT_ALL = "all";

    /** Rejection message for unsupported `size` values. */
    private static final String INVALID_SIZE_MESSAGE = "size must be 10, 20, or all";

    private final TransactionRepository repository;

    public TransactionService(TransactionRepository repository) {
        this.repository = repository;
    }

    /**
     * Returns page {@code page} (0-based) of a supplier's transactions, ordered
     * {@code fulfilmentDate DESC, id DESC}.
     *
     * @param size result count: {@code "10"}, {@code "20"}, or {@code "all"}; defaults to
     *             {@code "10"} when omitted
     * @param page zero-based page number; must be {@code >= 0}
     */
    public TransactionListResponse listTransactions(
            Long supplierId,
            TransactionType type,
            TransactionStatus status,
            LocalDate fromDate,
            LocalDate toDate,
            int page) {
        return listTransactions(supplierId, type, status, fromDate, toDate, page,
                String.valueOf(DEFAULT_PAGE_SIZE));
    }

    /**
     * Returns page {@code page} (0-based) of a supplier's transactions with a selectable
     * result count.
     *
     * <p>Numeric sizes ({@code "10"}/{@code "20"}) use {@link PageRequest#of(int, int,
     * org.springframework.data.domain.Sort)} and report the requested size. {@code "all"}
     * returns the entire filtered set on one page (page is validated but ignored), reporting
     * {@code size} as the actual content size, {@code totalPages} as 1 when non-empty and 0
     * when empty.
     *
     * @param size result count: {@code "10"}, {@code "20"}, or {@code "all"}; any other value
     *             (including blank) throws {@link IllegalArgumentException}
     * @param page zero-based page number; must be {@code >= 0}; ignored for {@code "all"}
     */
    public TransactionListResponse listTransactions(
            Long supplierId,
            TransactionType type,
            TransactionStatus status,
            LocalDate fromDate,
            LocalDate toDate,
            int page,
            String size) {

        return listTransactions(
                supplierId,
                type,
                status == null ? null : List.of(status),
                null,
                fromDate,
                toDate,
                page,
                size);
    }

    public TransactionListResponse listTransactions(
            Long supplierId,
            TransactionType type,
            List<TransactionStatus> statuses,
            List<CustomerType> customerTypes,
            LocalDate fromDate,
            LocalDate toDate,
            int page,
            String size) {

        if (page < 0) {
            throw new IllegalArgumentException("page must be >= 0");
        }
        if (!isSupportedSize(size)) {
            throw new IllegalArgumentException(INVALID_SIZE_MESSAGE);
        }

        List<TransactionStatus> resolvedStatuses = statuses == null || statuses.isEmpty()
                ? List.of(TransactionStatus.values())
                : List.copyOf(statuses);
        List<CustomerType> resolvedCustomerTypes = customerTypes == null || customerTypes.isEmpty()
                ? List.of(CustomerType.values())
                : List.copyOf(customerTypes);
        List<Boolean> customerTypeFlags = resolvedCustomerTypes.stream()
                .map(customerType -> customerType == CustomerType.NEW)
                .toList();

        Sort sort = Sort.by("fulfilmentDate").descending().and(Sort.by("id").descending());
        Pageable pageable;
        if (RESULT_COUNT_ALL.equals(size)) {
            // One page holding the entire filtered set; `page` is validated above but ignored.
            int matchingCount = repository.findAllMatchingWithFilters(
                    supplierId, type, resolvedStatuses, customerTypeFlags, TransactionType.ORDER, fromDate, toDate)
                    .size();
            pageable = PageRequest.of(0, Math.max(1, matchingCount), sort);
        } else {
            pageable = PageRequest.of(page, Integer.parseInt(size), sort);
        }
        Page<Transaction> pageResult = repository.findTransactionsWithFilters(
                supplierId, type, resolvedStatuses, customerTypeFlags, TransactionType.ORDER,
                fromDate, toDate, pageable);

        // Server-side running/closing balance over the FULL filtered set (chronological),
        // so it is never page-local and never derived from a partial page. Mirrors the
        // frontend's balanceImpact (PAYOUT/PAYIN reduce; FAILED payout no impact) so the
        // server total is honest and consistent with the client.
        List<Transaction> all = repository.findAllMatchingWithFilters(
                supplierId, type, resolvedStatuses, customerTypeFlags, TransactionType.ORDER, fromDate, toDate);
        Map<String, BigDecimal> runningBalances = new HashMap<>();
        BigDecimal running = BigDecimal.ZERO;
        for (Transaction t : all) {
            running = running.add(balanceImpact(t));
            runningBalances.put(t.getId(), running);
        }

        Page<TransactionEntryDto> dtoPage = pageResult.map(
                t -> TransactionEntryDto.from(t, runningBalances.get(t.getId())));

        // Numeric sizes report the requested size; `all` reports the actual content size.
        int responseSize = RESULT_COUNT_ALL.equals(size) ? dtoPage.getContent().size() : dtoPage.getSize();

        return new TransactionListResponse(
                dtoPage.getContent(),
                dtoPage.getNumber(),
                responseSize,
                dtoPage.getTotalElements(),
                dtoPage.getTotalPages());
    }

    private static boolean isSupportedSize(String size) {
        return String.valueOf(DEFAULT_PAGE_SIZE).equals(size)
                || String.valueOf(SECONDARY_PAGE_SIZE).equals(size)
                || RESULT_COUNT_ALL.equals(size);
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

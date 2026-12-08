# Phase 9 — multi-select transaction filters

**Branch:** `filters-feature`. **Scope:** frontend + backend transaction filtering and tests. **No schema migration; use the installed `react-select` dependency.**

## Goal

Add a **Filters** button beside the existing `DateRangePicker`. It opens a right-side drawer with dropdown multiselects for transaction status and customer type. Both dropdowns start at **All**; changes are applied together and compose with the existing transaction-type tabs and date range.

## Product decisions

- Status options follow the backend `TransactionStatus` enum: `COMPLETED`, `CANCELLED`, `FAILED`, `PAID`, `RECEIVED`, `REFUNDED`, and `REVERSED`. Use the existing transaction labels (for example, Completed and Cancelled).
- Customer options are **New Customers** (`NEW`, `newCustomer=true`) and **Current Customers** (`CURRENT`, `newCustomer=false`).
- Selections within either group are ORed. Status, customer type, transaction type, and date range groups compose with AND.
- Filtering by customer type constrains `ORDER` entries only. Non-order transactions remain visible, since payout and ledger entries do not have a meaningful customer classification.
- An empty selected-values array means **All**. This is the default for both groups; clearing a control removes that group's explicit values. Selecting every individual option retains the full selected list. `Reset` restores both groups to empty/All, and `Apply filters` commits the draft selections. Closing without applying discards the draft.
- Show a small green circle in the Filters trigger's top-right corner when either applied selection list is nonempty; do not show a counter.
- Applying filters resets pagination to page zero. Existing type and date-range selections persist.

## Frontend

- Add `TransactionFiltersDrawer` and its focused tests under `frontend/src/components/TransactionFiltersDrawer/`.
- Place its trigger in `BalanceOverview`'s header actions immediately beside `DateRangePicker`.
- Implement both selectors with `react-select` `isMulti`, visible labels, and plain-text options and selected values. Empty selected values show the `All statuses` or `All customer types` placeholder and mean All. Selecting every option retains the explicit full list; clearing the control or using `Reset` means All. Use compact option/value typography consistent with card secondary text.
- Keep both comboboxes labelled inside the modal dialog and use react-select's combobox/listbox keyboard semantics. Move focus into the drawer, close on Escape/outside click, and restore focus to the trigger.
- Keep draft selections local until Apply. Include status and customer selections in React Query result and total query keys so data/totals cannot collide across selections. Preserve existing key shapes for callers that omit the new filters.
- Send repeated `status` and `customerType` query parameters through `fetchTransactions` when their selected-values arrays are nonempty. Omit empty arrays to mean All.

## Backend

- Add `CustomerType` (`NEW`, `CURRENT`) as an API enum mapped to the existing `new_customer` boolean. No schema or response changes are required.
- Bind repeated `status` and `customerType` parameters in `TransactionController`. Omitted or empty groups mean all options.
- Extend the repository filtering used by page results, count query, full matching results, and closing-balance calculation. A customer selection matches either non-`ORDER` rows or `ORDER` rows whose `newCustomer` value is selected.
- Preserve the current single-status endpoint behavior and existing service/repository callers where practical. Resolve empty filter lists to all enum values rather than passing empty `IN` lists to JPQL.

## Tests

- Frontend API: repeated query parameters and filter/date/type composition.
- Frontend hook: query keys and total keys vary with selected options; omitted filters preserve prior keys.
- Drawer: both react-select values are empty by default, status/customer multi-selection works, selecting all options retains them, clearing/resetting returns to All, active-filter dot, Apply, Escape, and focus restoration.
- Balance overview: applying filters resets page to zero while preserving other selections.
- Backend controller/repository/service: repeated statuses, New and Current mapping, filters composed with transaction type/date/pagination, totals/count query, non-order visibility, empty input handling, and closing balances computed over the matching set.
- No weakened, skipped, or pending tests.

## Acceptance

- The trigger is next to the date-range picker at desktop and narrow widths.
- Opening the drawer shows both dropdowns empty with All placeholders; opening either dropdown displays its available options.
- Multiple choices can be enabled simultaneously; Apply updates the server result and resets pagination.
- Both selectors have visible labels, and options/selected values are plain text with compact typography.
- An empty filter state sends no `status` or `customerType` parameters and returns the unfiltered set for those groups.
- Existing type tabs, date filtering, pagination, result count, closing balances, and single `status` requests continue to work.
- Backend page results, totals, and closing balances use the same filter semantics; customer filtering leaves non-order transactions visible.
- Focus, keyboard dismissal, outside click, and responsive layout are verified by tests and a browser check.

## Verification

```sh
cd frontend && npm test
cd frontend && npm run build
cd backend && ./mvnw -B test
```

Also run `git diff --check`. Do not claim browser/a11y verification unless exercised in the browser.

# Implementation Plan — Transaction Aggregator + Balance Overview

This index reflects the repository as of **2026-12-08**. The original implementation sequence (Phases 0–6) is in history; Phases 7–9 are implemented on the current ancestry. **Phase 10 is active on `shared-view`.** The phase documents remain the detailed specifications; this file is the navigation and status summary.

## Overview

1. **[01-overview-tasks-findings.md](01-overview-tasks-findings.md)** — original task scope, repository findings, and verified/provisional distinctions.
2. **[02-overview-plan.md](02-overview-plan.md)** — original sequencing, decisions, ownership, review gates, and estimates. Treat its original “before any branch” gates and stacked-branch recipe as historical; implementation branches have since been created and merged/chained.
3. **[99-considerations-future.md](99-considerations-future.md)** — deferred considerations and possible future improvements.

## Phase Plans

| Phase | Plan | Current status |
|---|---|---|
| 0 | [phase-0-docs-commitment.md](phase-0-docs-commitment.md) | Docs-only baseline committed as `0176975`. |
| 1 | [phase-1-add-tests.md](phase-1-add-tests.md) | Pointer to the backend and frontend baseline-test slices. |
| 1a | [phase-1a-add-backend-tests.md](phase-1a-add-backend-tests.md) | Backend test baseline implemented (`34a6a08`). |
| 1b | [phase-1b-add-frontend-tests.md](phase-1b-add-frontend-tests.md) | Frontend test baseline implemented (`d112d58`). |
| 2 | [phase-2-fix-webhook-upsert.md](phase-2-fix-webhook-upsert.md) | Webhook upsert key fix implemented (`320002c`), keyed by transaction type and source ID. |
| 3 | [phase-3-add-pagination.md](phase-3-add-pagination.md) | Server pagination, metadata, filters, and server-authoritative closing balances implemented (`f05db18`). |
| 4 | [phase-4-fix-ui-ux-a11y.md](phase-4-fix-ui-ux-a11y.md) | Main UI/UX/accessibility implementation is in history (`a7ae418` and follow-up commits). |
| 4 follow-up | [phase-4-user-feedback.md](phase-4-user-feedback.md) | Follow-up decisions and verification ideas; consult its current-state notes before treating any item as outstanding. |
| 5 | [phase-5-cleanup-plan.md](phase-5-cleanup-plan.md) | Shared test factory and TransactionDetails split implemented; reviewer/QA verified with non-blocking follow-ups. |
| 6 | [phase-6-result-count-selector.md](phase-6-result-count-selector.md) | Delayed pagination skeletons remain; the 10/20/all result-count selector was later removed to enforce the README's fixed ten-row response cap. |
| 7 | [phase-7-refactor-frontend-structure-css.md](phase-7-refactor-frontend-structure-css.md) | Frontend structure/CSS refactor implemented (`336a877`). The phase doc captures its original plan and acceptance inventory. |
| 8 | [phase-8-date-range-picker.md](phase-8-date-range-picker.md) | Date-range picker is implemented in the current ancestry (`3ce4bf6`). The phase document was written as a plan before implementation. |
| 9 | [phase-9-multi-select-filters.md](phase-9-multi-select-filters.md) | Multi-select status/customer filters are implemented on the current ancestry. Pagination is fixed at ten per response, with page navigation for the full set. |
| 10 | [phase-10-shared-transaction-views.md](phase-10-shared-transaction-views.md) | Active work on `shared-view`: URL-backed list filter state (page/tab/date/filters). |

## Current Checkout

- `shared-view` is based on the fixed-ten pagination, date-range, and filter implementation.
- Phase 9 adds a `react-select` multi-select drawer. Empty selections mean **All**; explicit selection of every option remains explicit. Customer filtering applies to orders while leaving non-order transactions visible.
- The Filters trigger is beside the date picker, with a green active dot (no counter). `MultiSelectFilter` is shared; its style factory is in `frontend/src/components/MultiSelectFilter/consts.ts`.
- Phase 9 has no database migration. It adds repeated `status` and `customerType` parameters and applies identical predicates to page results, counts, and closing-balance calculations.
- Phase 10 keeps the list at `/` and stores shareable list state in query parameters (page/tab/date/filters). Transaction detail selection remains local UI state.
- Pagination uses a fixed backend-configured page size of 10. The frontend follows the response `size` metadata and uses page navigation to expose the full result set; no per-page selector or request-side `size` parameter remains.

## Verification Snapshot

- Latest full-suite runs before the final shared-component extraction: **198 frontend tests** and **50 backend tests** passed.
- After extracting `MultiSelectFilter` and its `consts.ts`, the frontend production build passed and the focused drawer suite passed (**4 tests**).
- The backend development server did not start successfully; no live-browser/API verification is claimed. No commit has been made for Phase 9.

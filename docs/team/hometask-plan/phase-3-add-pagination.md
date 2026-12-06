# Phase 3 — add pagination + update tests

**Branch:** `3-add-pagination` (off `2-fix-webhook-upsert`; no `team/`; no push). **Original task:** T1. **Provisional; U1 partial confirmed.**

## Goal
Server-side pagination, **≤10/response + access full set + works with filters + ordering**, + update tests; **no regression in phase-1/2**; **closing-balance not page-local**; **null `fulfilmentDate`** handled. 

## Decision (U1)
**CONFIRMED (user): offset `Pageable`/`Page` + additive page metadata + explicit page controls (not scroll/infinite).** Provisional: **size fixed 10** (task max-10; optional `size` clamped `min(size,10)`, server-enforced; no arbitrary window), **`page=0`, `page>=0`** (manual check or validation starter under U3; no silent dep), **`countQuery`**, **keep `ORDER BY fulfilmentDate DESC,id DESC`**, **keep `transactions` + add `page/size/totalElements/totalPages`** (naming minor), filters `type/status/fromDate/toDate` inclusive, **reset page on filter**, queryKey includes `page`, `placeholderData`, **keyset rejected for T1**, **honest offset drift** (webhook insert/update `fulfilmentDate`; `id` tiebreak). 

## Closing balance (F6; not page-local)
Current `computeClosingBalances(running=0)` `balanceUtils.ts:48-62` **wrong on page≥2 / filters / split dates**. Recommend **server-side running/closing balance field per transaction**; T1-safe **relabeled 'period/loaded net'** fallback + don't imply full-account closing on partial pages; **not** page-local. **`toDate`/filters change sums.** >10 + page-boundary + split-date test. 

## Null `fulfilmentDate` (F13)
nullable + emitted null + FE types `string`. End-to-end policy; recommend render **'Unknown date'** or reject-on-webhook; `fulfilmentDate:string|null`; null map key; `formatDate(null)`; **deterministic null order + DB note**; null excluded when date filter set; test. 

## Frontend pagination controls (not scroll)
**Prev/Next + page number + “Page N of M” + total**; `<button>`, keyboard, `:focus-visible`, `aria-current`, `aria-live` results count, focus preserve; padding; error + empty + not silent. 

## Index (provisional; not applied)
existing `(fulfilment_date DESC,id DESC)` + `supplier_id`; **recommend composite `(supplier_id, fulfilment_date DESC, id DESC)`**. `schema.sql` source of truth. 

## Files
Backend `TransactionController`,`TransactionService`,`TransactionRepository`,`TransactionListResponse`,`TransactionEntryDto`,`schema.sql`. Frontend `types/transaction`,`api/transactions`,`useTransactions`,`BalanceOverview`,`FilterTabs`,`TransactionsList`,`TransactionCard`(id selection),`balanceUtils`,styles. **shared-DTO serialized; F9 currency/sourceId additive.** 

## Subagent launch strategy (+ per-phase review gate)
- **ONE `team/backend-java`** + **`team/frontend`** (disjoint; serialize shared DTO; backend∥frontend only if disjoint; no 2 backend; backend before frontend on contract). 
- **PER-PHASE GATE:** after implementation launch **`team/qa` + `team/reviewer`**; verify cap10/filters/order/`countQuery`/reset/balance/null + no phase-1/2 regression; **address comments**; re-run; not green if can't verify; no test weakening; **`team/ux`** paging a11y (F6) optional early re-check (**UX required at phase 4**); **critic-last**. 
- **Envelope both ways.** cap 3–4. 

## Acceptance
cap10 server; stable order+tiebreak; filters compose; totals correct; shape kept; reset; empty/overflow; no Invalid Date; closing scope; **>10 + page-boundary + split-date**; `countQuery`; `page>=0`; green + honest. 

## LOC ~350–650. 
## Risks
offset drift; NULL order; shared-DTO; countQuery; stale selection; closing-balance scope. 

## Future (discuss post-impl; see 99)
keyset; server-side balance; **slim list + on-demand `GET .../transactions/{id}` detail** (deferred; interacts with balance + id + F9). 

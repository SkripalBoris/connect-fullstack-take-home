# Phase 1b — add FRONTEND tests to existing code

**Branch:** `1b-add-frontend-tests` (off `1a-add-backend-tests`; no `team/`; no push). **Original task:** T3 (frontend half). **No feature change.** **Provisional; U3 approval needed.**

## Goal
Frontend test infra + **highest-value baseline tests on current behavior**. **No app-code changes**; **no test weakening**; **don't freeze undecided T1/T4 contracts**; **don't assert known bugs** (no `isError`→silent blank; page-local closing balance is a bug; etc. → fix later phases, don't lock in). 

## Scope / evidence
No frontend test runner; `tsc && vite build` only. Targets (ranked): **pure utils** (`balanceUtils` incl. FAILED PAYOUT zero/PAYOUT-PAYIN inversion/reverse accumulation; **`computeClosingBalances` current page-local then revisit phase 3/4**; `filterToType`; `getTransactionDisplay`; **`formatDate` null/Invalid-Date**; `formatCurrency`), **`fetchTransactions`** (URL/params incl. always-`?`, `signal`, non-OK throw), **`useTransactions`** (queryKey; `refetchOnWindowFocus`; later page/reset/`isError` phase 3/4), **components** keyboard/aria current-state (tighten phase 4; don't freeze no-a11y). 

## Conditional infra (U3; no deps w/o user)
**Vitest + `@testing-library/react` + `@testing-library/user-event` + jsdom/happy-dom**; shared **`QueryClientProvider retry:false`**; `vitest.config`; `vi.setSystemTime` (`formatDate`); strict TS; test files typechecked. **CI frontend test job**. 

## Subagent launch strategy (+ per-phase review gate)
- **`team/frontend`**; no app changes to force green; disjoint from backend; no app edits by orchestrator. 
- **PER-PHASE GATE:** after implementation launch **`team/qa` + `team/reviewer`**; verify tests run + not vacuous; **no test weakening**; address comments; re-run; **not green if can't verify**; **`team/ux`** optional early re-check (**UX required at phase 4**); **critic-last**. 
- **Envelope both ways.** cap 3–4. 

## Acceptance
baseline green for right reason; checks can fail; no app change; `npm test`; `tsc`+build; **U3 approval**; honest; **not snapshot-only**. **LOC ~200–350.** 
## Risks
infra w/o approval; flakiness; pre-existing bugs not frozen; page-local balance revised later. 

# Phase-5 cleanup + refactor plan

**Branch:** `5-cleanup-refactor`
**Status:** minimal shared-test-factory slice implemented; QA + reviewer verified; critic verdict `ship-with-follow-ups`; no blocking comments.
**Constraints:** no app-code edits by orchestrator; no test weakening; no push; no unrelated formatting.

## Implemented slice

Create `frontend/src/test/mock-factories/transaction-mock-factory.ts` with one shared
`makeTransaction(overrides: Partial<TransactionEntry> = {}): TransactionEntry`.
Shared defaults provide a common `TransactionEntry`; callers can override any field.
Original per-file differences are preserved explicitly when tests rely on them;
QA checks original defaults against assertions rather than assuming equivalence.

Remove the local `makeTransaction` definitions from:

- `frontend/src/components/BalanceOverview/balanceUtils.test.ts`
- `frontend/src/components/BalanceOverview/BalanceOverview.test.tsx`
- `frontend/src/components/TransactionsList/TransactionsList.test.tsx`
- `frontend/src/components/TransactionCard/TransactionCard.test.tsx`
- `frontend/src/components/TransactionDetails/TransactionDetails.test.tsx`

Replace their local calls with the shared import. Preserve all existing test cases and
assertions. In particular, `TransactionDetails` explicitly passes `netAmount: 35.7`
for its formatted-amount assertion, preserving that test's original effective value.

## Reviewer follow-up addressed: shared-factory default drift

Reviewer default-drift note, addressed in this slice with independent review evidence:

- Shared `closingBalance` default is `0`. No assertion in `BalanceOverview` /
  `TransactionsList` relies on inheriting removed per-file `closingBalance: 150`.
  Some tests explicitly pass `closingBalance: 150` to preserve original effective setup;
  tests needing another value explicitly override it.
- Removed `TransactionDetails` per-file `amount` / `netAmount` differences were only restored
  explicitly where asserted; otherwise the shared defaults apply.

Consequently, unasserted rendered values can differ from earlier per-file fixtures unless
callers pass explicit overrides. The shared `makeTransaction` contract is now locked by
`frontend/src/test/mock-factories/transaction-mock-factory.test.ts` (fresh independent objects,
override application, overrides immutability, shared-default stability).

Reviewer suggestion addressed; independent review evidence recorded. Critic verdict:
`ship-with-follow-ups`; no blocking comments.

## Scout findings not applied in this minimal slice

Frontend scout evidence marks the following as candidates requiring separate,
reviewed slices rather than blanket cleanup:

- `balanceImpact`, `getDateGroupTotal`, `computeClosingBalances`: no production caller
  was reported; retain pending explicit removal/retention decision. Production uses
  `getClosingBalancesByDate`. Do not redefine `closingBalance` as page-local.
- Repeated constants/CSS tokens, additional shared utilities/components, file splits,
  and duplicate-test removal: only proceed when ownership and equivalence checks
  show no coverage or behavior is lost.
- Backend scout evidence (not applied here):
  - `findBySourceId` has no production caller but is used by tests; replace tests
    only in a dedicated backend slice.
  - `referenceType` / `ReferenceType` appears orphaned but removal touches schema,
    seed data, entity, and tests.
  - `currency`, `taxAmount`, `payAtVenue`, and related webhook fields require an
    explicit contract/schema decision; source `sourceId` remains live.
- Pre-existing `.gitignore`, unrelated user changes, and accidental local branches
  are out of scope.

## Required verification

```sh
cd frontend && npm test
cd frontend && npm run build
cd frontend && npx tsc --noEmit   # redundant if `npm run build` already runs `tsc`
cd backend && sh mvnw -B test     # or `./mvnw test`, whichever wrapper exists
```

Confirm no `it.todo`, no `.only`, no `.skip`, no removed assertions, and no test
weakening. Browser, screen-reader, axe, contrast, forced-colors, reduced-motion,
responsive, and zoom checks are not part of this test-factory-only slice unless
separately run.

## Gate

QA + reviewer evidence; address blocking comments; critic-last verdict.
No commit/push until verification and review are complete.

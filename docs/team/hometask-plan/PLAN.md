# Implementation Plan — Transaction Aggregator + Balance Overview (doc set)

**Task size: L.** Plan-only; no app edits; no push; no new deps without user. `docs/team/hometask-plan/` (not `.ai`; not app code). Content restructured as a doc set; **no claim about prior git history**; no `0-docs` commit created by planning.

## Read in this order
1. **[01-overview-tasks-findings.md](01-overview-tasks-findings.md)** — project overview + tasks + **found issues** (scout/critic verified; provisional vs fact).
2. **[02-overview-plan.md](02-overview-plan.md)** — **overview plan**: order, **stacked branches** (no `team/`), per-phase→subagent model **incl. per-phase QA+reviewer+address-comments**, decision table (U1/U2/U3 + T4 scope), cross-cutting, **LOC estimates**, critic mapping.
3. **Phase docs** (order set by user):
   - **[phase-0-docs-commitment.md](phase-0-docs-commitment.md)** — **Phase 0: docs commitment** (docs-only `0-docs`; no code; reviewer+QA+address; then phases). 
   - **[phase-1-add-tests.md](phase-1-add-tests.md)** — Phase 1 (split pointer). 
   - **[phase-1a-add-backend-tests.md](phase-1a-add-backend-tests.md)** — **1a** add BACKEND tests. 
   - **[phase-1b-add-frontend-tests.md](phase-1b-add-frontend-tests.md)** — **1b** add FRONTEND tests. 
   - **[phase-2-fix-webhook-upsert.md](phase-2-fix-webhook-upsert.md)** — **fix deliberate bug + update tests** (**U2**). 
   - **[phase-3-add-pagination.md](phase-3-add-pagination.md)** — **add pagination + update tests** (**U1**; offset+metadata; size10; explicit controls; closing-balance; null; index). 
   - **[phase-4-fix-ui-ux-a11y.md](phase-4-fix-ui-ux-a11y.md)** — **fix UI + UX + a11y + update tests** (F1–F14 + paddings; contrast measured). 
   - **[phase-4-user-feedback.md](phase-4-user-feedback.md)** — **user follow-ups plan-update** (not implemented): theme toggle; pinned pagination + stability; main + side-panel margins; **no purple + less AI-looked**; **`it.todo` explanation + actual 2**; `4-followup`. 
4. **[99-considerations-future.md](99-considerations-future.md)** — **considerations + future improvements** (doc committed in `0-docs`; items discussed after implementation, not committed to).

## Order + branches (user-set; no `team/`)
`0-docs → 1a-add-backend-tests → 1b-add-frontend-tests → 2-fix-webhook-upsert → 3-add-pagination → 4-fix-ui-ux-a11y`
```sh
git switch -c 0-docs main
git add docs/team/hometask-plan                        # docs-only; NOT .gitignore/app
git commit -m "docs: hometask implementation plan"   # docs/team/hometask-plan only
git switch -c 1a-add-backend-tests 0-docs
git switch -c 1b-add-frontend-tests 1a-add-backend-tests
git switch -c 2-fix-webhook-upsert 1b-add-frontend-tests
git switch -c 3-add-pagination 2-fix-webhook-upsert
git switch -c 4-fix-ui-ux-a11y 3-add-pagination
# git diff <parent>...<branch> ; rebase after review ; no push ; plan not inside task branches
```

## Per-phase review gate (non-negotiable)
**After implementation in each phase:** launch **`team/qa`** + **`team/reviewer`** (verify changes; evidence; no test weakening; not green if can't verify) → **address comments** (revise; re-run QA+reviewer on changes; converge) → phase **`team/ux`** (phase 4; WCAG; parallel reviewer; disjoint) → **`team/critic-last`** (ship/ship-with-follow-ups/block). **Nothing ships with open blocking comments.** **cap 3–4; one backend worker; disjoint; serialize shared.**

## Gate before any branch
Sign-off **U1** (phase 3; partially confirmed offset+metadata + controls), **U2** (phase 2), **U3** (phase 1; test infra + CI), **T4 scope** (phase 4); **no branch before recorded approval.** `git switch` by user/worker; **orchestrator no mutating git.**

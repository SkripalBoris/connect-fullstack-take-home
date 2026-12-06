# Phase 0 — docs commitment (no code)

**Branch:** `0-docs` (off `main`; no `team/`; no push; keep). **Order:** `0-docs → 1a-add-backend-tests → 1b-add-frontend-tests → 2-fix-webhook-upsert → 3-add-pagination → 4-fix-ui-ux-a11y`. **Plan-only; no app edits.**

## Goal
Land **only the plan docs** on a docs-only branch so the plan is reviewable + agreed **before any implementation**. **Nothing else in this phase.**

## Scope / what to commit
- **`docs/team/hometask-plan/**`** only: `PLAN.md`, `01-overview-tasks-findings.md`, `02-overview-plan.md`, `phase-0-docs-commitment.md`, `phase-1-add-tests.md`, `phase-1a-add-backend-tests.md`, `phase-1b-add-frontend-tests.md`, `phase-2-fix-webhook-upsert.md`, `phase-3-add-pagination.md`, `phase-4-fix-ui-ux-a11y.md`, `99-considerations-future.md`. 
- **No app code** (`backend/`,`frontend/`,`src/`); **no `pom.xml`/`package.json`/locks/CI/test**; **no `schema.sql`/`data.sql`**; **no `opencode.json`/`.opencode`/`policies`**; **no `.env*`**; **no `.ai`**; **no new deps**; **no push**. 

## Executable (user/worker; orchestrator no mutating git)
```sh
git switch -c 0-docs main
git add docs/team/hometask-plan
git commit -m "docs: hometask implementation plan"
git diff main...0-docs         # review docs-only diff ; NO push
# subsequent phases branch off 0-docs:
git switch -c 1a-add-backend-tests 0-docs   # then 1b-add-frontend-tests ; order updated; see 02
```

## Acceptance criteria
- Docs-only diff; no app/config/secret/CI changes; `docs/team/hometask-plan/**` present + links resolve. 
- Index `PLAN.md` reflects order `0-docs→1a→1b→2→3→4`; U1/U2/U3/T4-scope gates; per-phase review gate; LOC; considerations link. 
- **No builds/tests required** (no code); **honestly note nothing to compile/test in this phase** (not "green"). 

## Subagent launch strategy (per-phase; honor handoff + report envelope + cap 3–4)
- **Implement (docs):** docs are authored by **orchestrator** under `docs/team/**`; **no app worker needed**; orchestrator **no app edits**; no shell; no mutating git. 
- **PER-PHASE REVIEW GATE (non-negotiable, applies here too):** after the docs commit, launch **`team/reviewer`** + **`team/qa`** (read-only; parallel; disjoint; cap-respecting). 
  - `team/reviewer`: review diff `main...0-docs`; confirm docs-only; no app/config/`.env`; consistency; ordering; no `team/` branch; links; provisional honesty. 
  - `team/qa`: verify docs artifacts exist + content checks; **no tests to run** (no code) → report honestly `not green because nothing to verify`, not a fake pass; check no test-weakening implications for later phases. 
  - **Address comments:** revise docs; re-run `team/reviewer` + `team/qa` on changes; converge; no silent dismissal. 
- **`team/ux`** not needed (no UI). **`team/critic-last`** after QA+reviewer. **nested `team/scout`** allowed (read-only; max2). 

## Provisional / risks
Gates U1/U2/U3/T4 still need sign-off; docs provisional; no app changes. 

## Future
Docs live on `docs/team/hometask-plan/` + `0-docs`, merged before `1a-add-backend-tests`. 

# Smart Fitness Coach AI — 6-Day Execution Roadmap

This roadmap breaks down the full enterprise build into 6 focused daily milestones. Each day ends with runnable tests and green `ruff` checks.

---

## Day 1: Deterministic Core, Contracts & Bilingual Seed Data
**Goal:** Establish 100% deterministic math, canonical `Pydantic v2` contracts, bilingual datasets, and Layer 3 validators.

- [x] `src/core/config.py`: `Pydantic BaseSettings` for env, LLM models, DB paths, and safety thresholds.
- [x] `src/schemas/`: Canonical `Enums` (`Allergen`, `DietaryTag`, `Injury`, `Equipment`, `BudgetTier`, `GoalMode`) and `Pydantic v2` models (`UserProfile`, `MacroTargets`, `FoodItem`, `ExerciseItem`, `MealPlan`, `WorkoutPlan`, `WeeklyPlan`, `GroceryList`, `WeeklyCheckin`).
- [x] `src/domain/calculators.py`: `Mifflin-St Jeor` BMR, TDEE, calorie floors (`1200` female / `1500` male), macro splits, deterministic `portion_multiplier` calibration, and weekly grocery aggregation.
- [x] `src/data/`: Curated bilingual (`ar`/`en`) Egyptian/Arabic meals (per-100g macros, serving options, structured ingredients, allergens, budget tier) and exercises (muscle group, equipment, contraindicated injuries).
- [x] `src/domain/validators.py`: Layer 3 validator (`+-5%` kcal, `0` allergens, `0` injured-joint exercises, schema integrity).
- [x] `tests/unit/`: Complete unit test suite for calculators, datasets, and validators.
- [x] **Verification:** `ruff check src tests` and `pytest tests/unit -v` (`9/9` passed with zero LLM calls).

---

## Day 2: Layer 1 Guardrails, Constrained LangGraph & Two-Tier Memory
**Goal:** Build the defense-in-depth safety gate, stateful multi-agent workflow, and persistent memory.

- [ ] `src/guardrails/`: Layer 1 medical red-flag screening (pregnancy, chronic conditions, eating disorders, extreme deficits), prompt-injection guard, and `Out-of-Scope` filter.
- [ ] `src/memory/`: Short-term `SqliteSaver`/`PostgresSaver` setup (`thread_id`) + Long-term cross-thread preference store (`read_user_memory`, `update_user_memory`).
- [ ] `src/agent/`:
  - `LiteLLM` failover gateway (`Groq -> Gemini`).
  - `Adaptive Router` (`quick_qa` vs `targeted_swap` vs `full_plan` / `weekly_checkin`).
  - `Supervisor`, `Nutrition Agent`, `Workout Agent`, and `Coach Chat Node`.
  - `Corrective Self-Repair Loop` (`max 2 retries` driven by Layer 3 structured errors).
- [ ] `src/services/`: Clean application service layer decoupling agents/domain from HTTP.
- [ ] `tests/unit/` + `tests/integration/`: Guardrail, memory persistence, and mock-LLM graph flow tests.

---

## Day 3: Hybrid Qdrant Retrieval, Semantic Cache & MCP Tooling
**Goal:** Upgrade retrieval to production hybrid search with hard pre-filtering and standardized MCP tool contracts.

- [ ] `src/retrieval/`:
  - Idempotent `Qdrant` indexer (dense + `BM25` sparse vectors) for bilingual food and exercise datasets.
  - **Layer 2 Pre-Retrieval Hard Metadata Filtering** (allergens, budget, injuries, equipment).
  - Lightweight **Semantic Cache** for recurring `Coach Chat` queries.
- [ ] `src/mcp/`: Standardized `MCP`-style tool contracts (`search_foods`, `search_exercises`, `calculate_targets`, `read_user_memory`, `update_user_memory`).
- [ ] Wire `Nutrition Agent`, `Workout Agent`, and `Coach Chat Node` to the new retrieval + cache + MCP layer.
- [ ] **Verification:** Tests confirming `0%` unsafe item leakage from Qdrant filters and working Arabic/English/Egyptian-dialect hybrid queries.

---

## Day 4: Thin FastAPI + SSE & Hybrid Arabic RTL Streamlit UI
**Goal:** Deliver decoupled backend APIs with SSE streaming and an interactive Arabic RTL dashboard + Coach Chatbot.

- [ ] `src/api/`: Thin `FastAPI` app with `/api/v1/health`, `/api/v1/plans`, `/api/v1/plans/swap`, `/api/v1/checkins`, `/api/v1/chat` (`SSE` streaming), rate limiting, and structured JSON logging.
- [ ] `apps/streamlit_app.py` & `apps/components/`:
  - Arabic RTL layout communicating strictly via `httpx` (`API_BASE_URL`).
  - Onboarding form -> KPI cards -> Tabbed Plan Dashboard (Nutrition, Workout, Grocery List) + one-click Swap buttons -> Weekly Check-in -> Embedded **Coach Chatbot** sharing `thread_id`.
- [ ] `tests/integration/`: `FastAPI` `TestClient` route tests + headless `Streamlit AppTest`.

---

## Day 5: Evaluation Harness, Red Teaming & Observability
**Goal:** Measure real system reliability, safety, latency, and cost for CV-grade proof.

- [ ] `tests/evals/`:
  - Golden persona benchmark (`n=15+` personas across budgets, allergies, injuries, Arabic/English).
  - Adversarial Red Team suite (prompt injections, extreme calorie deficits, hidden allergen traps, medical diagnosis requests).
- [ ] `LangSmith` tracing and automated eval runner outputting: Schema Validity Rate, Calorie Tolerance Pass Rate, Allergen/Injury Violation Rate (`target: 0%`), Red-Team Block Rate (`target: 100%`), `p50/p95` latency, and cost per plan.
- [ ] Fix any edge cases uncovered by evals and lock baseline metrics.

---

## Day 6: Production Packaging, CI/CD & CV/Portfolio Integration
**Goal:** Containerize, verify CI, and publish verified project artifacts to CV and Portfolio.

- [ ] `Dockerfile` (multi-stage non-root) + `docker-compose.yml` (`api`, `ui`, `postgres`, `qdrant`) + `deploy/` configs.
- [ ] Update `.github/workflows/ci.yml` (`ruff` + `pytest` + Docker build check) and verify green pipeline.
- [ ] Capture UI/architecture screenshots and update `README.md` with final verified metrics.
- [ ] Update `D:\Code\ai-ml\SYNC.md`, `D:\Code\ai-ml\career\portfolio-and-resume\resume\cv.tex`, and Portfolio.

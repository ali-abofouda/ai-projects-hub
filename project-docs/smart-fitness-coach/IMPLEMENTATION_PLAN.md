# Smart Fitness Coach AI — Enterprise Implementation Plan

> **Goal:** Build a flagship, CV-defining Arabic-first AI Nutrition and Workout Coaching Platform showcasing deterministic domain engineering, constrained Adaptive + Corrective `LangGraph` workflows, two-tier persistent memory, hybrid `Qdrant` retrieval with pre-filtering and semantic caching, `MCP`-style tool contracts, 3-layer defense-in-depth safety guardrails, automated `LangSmith` evaluations, decoupled `FastAPI + SSE` and `Streamlit` RTL UI, `Docker`, and `GitHub Actions CI/CD`.

---

## High-Level Architecture

```mermaid
flowchart LR
    UI["Streamlit RTL UI (Forms + Dashboard + Coach Chat)"] --> API["FastAPI REST + SSE (Thin Layer)"]
    API --> G1["Layer 1: Pre-LLM Medical, Injection & Scope Guard"]
    G1 -- "Red Flag / Injection / OOS" --> Safe["Safe Escalation & Specialist Guidance"]
    G1 -- "Safe" --> Calc["Deterministic Domain Engine (Zero LLM Math)"]
    Calc --> Router["LangGraph Adaptive Router"]
    Router -- "Plan / Check-in" --> Sup["Constrained Supervisor + Two-Tier Memory"]
    Router -- "Quick Q&A" --> Chat["Coach Chat Node + Semantic Cache"]
    Sup --> Nut["Nutrition Agent (Qdrant Hybrid + Layer 2 Filter)"]
    Sup --> Wrk["Workout Agent (Qdrant Hybrid + Layer 2 Filter)"]
    Sup --> Chat
    Nut --> Val["Layer 3: Deterministic Plan Validator (+-5% kcal, 0 Allergens, 0 Injuries)"]
    Wrk --> Val
    Chat --> Val
    Val -- "Violation (Corrective Loop, max 2 retries)" --> Sup
    Val -- "Pass" --> Out["Verified Plan + Deterministic Grocery List + Updated Memory"]
```

For full technical details on each subsystem, see [ARCHITECTURE.md](./ARCHITECTURE.md).
For the day-by-day execution schedule, see [6_DAY_ROADMAP.md](./6_DAY_ROADMAP.md).

---

## Phase Breakdown & Acceptance Criteria

### Phase 1 (Day 1): Deterministic Core, Contracts & Bilingual Seed Data
* **Modules:** `src/core/config.py`, `src/schemas/`, `src/domain/calculators.py`, `src/domain/validators.py`, `src/data/`
* **Deliverables:**
  * Canonical `Pydantic v2` schemas and `Enums` (allergens, dietary tags, injuries, equipment, budget tiers, goal modes).
  * `Mifflin-St Jeor` BMR/TDEE engine supporting `cut`, `lean_bulk`, and `maintenance` with safe calorie floors, macro splits, deterministic `portion_multiplier` calibration, and weekly grocery aggregation.
  * Bilingual (`ar` / `en`) curated seed datasets: localized Arabic/Egyptian meals (macro-per-100g, serving options, structured ingredients, budget tier, allergens) and exercises (muscle group, equipment, difficulty, contraindicated injuries).
  * Deterministic Layer 3 validator enforcing `+-5%` calorie tolerance, `0` allergen violations, and `0` injured-joint exercises.
* **Done when:** All unit tests in `tests/unit/` pass with zero LLM calls required.

### Phase 2 (Day 2): Guardrails, Constrained LangGraph & Two-Tier Memory
* **Modules:** `src/guardrails/`, `src/memory/`, `src/agent/`, `src/services/`
* **Deliverables:**
  * **Layer 1 Guardrails:** Medical red-flag screening (pregnancy, chronic conditions, eating-disorder keywords, extreme deficits), prompt-injection detection, and `Out-of-Scope` classification.
  * **Constrained Multi-Agent LangGraph:** `Adaptive Router` + `Supervisor` coordinating `Nutrition Agent`, `Workout Agent`, and `Coach Chat Node`, with a **Corrective Self-Repair Loop** (`max 2 retries` on Layer 3 validator failure).
  * **Two-Tier Persistent Memory:** Short-term session/weekly checkpointing (`SqliteSaver` dev / `PostgresSaver` prod) keyed by `thread_id`, plus Long-term cross-thread preference memory (`LangGraph Store` / SQLite store) for persistent user dislikes, schedule preferences, and injury notes.
  * `LiteLLM` multi-provider failover (`Groq` -> `Gemini`) and clean `src/services/` orchestration boundary.
* **Done when:** End-to-end agent generates, validates, swaps, and adapts plans deterministically across test personas.

### Phase 3 (Day 3): Hybrid Qdrant Retrieval, Semantic Cache & MCP Tooling
* **Modules:** `src/retrieval/`, `src/mcp/`, `src/agent/tools.py`
* **Deliverables:**
  * Idempotent `Qdrant` indexing pipeline (`Dense` + `BM25` sparse hybrid search) for bilingual food and exercise datasets.
  * **Layer 2 Pre-Retrieval Hard Filtering:** Exclude allergens, over-budget meals, unavailable equipment, and contraindicated exercises at the vector-store filter level before results reach the LLM.
  * Lightweight **Semantic Cache** for recurring Coach Chat Q&A to cut latency and token cost.
  * **MCP-Style Tool Contracts** (`src/mcp/`) exposing standardized tools (`search_foods`, `search_exercises`, `calculate_targets`, `read_user_memory`, `update_user_memory`).
* **Done when:** Hybrid queries in Arabic, Egyptian dialect, and English return strictly constraint-compliant items with deterministic pre-filtering verified by tests.

### Phase 4 (Day 4): Thin FastAPI + SSE & Hybrid Arabic RTL Streamlit UI
* **Modules:** `src/api/`, `apps/streamlit_app.py`, `apps/components/`
* **Deliverables:**
  * Decoupled `FastAPI` REST endpoints (`/api/v1/health`, `/api/v1/plans`, `/api/v1/plans/swap`, `/api/v1/checkins`, `/api/v1/chat`) with `SSE` streaming progress events, rate limiting, and structured JSON logging.
  * Clean Arabic RTL-friendly `Streamlit` UI combining onboarding forms, KPI summary, tabbed nutrition/workout/grocery dashboard, one-click swap buttons, weekly check-in form, and an embedded **Coach Chatbot** sharing the same `thread_id`.
  * Strict decoupling: `Streamlit` communicates exclusively with `FastAPI` via `httpx` (`API_BASE_URL`).
* **Done when:** Full user flow works end-to-end via both UI and OpenAPI `/docs`, with API and headless `AppTest` tests passing.

### Phase 5 (Day 5): Evaluation Harness, Red Teaming & Observability
* **Modules:** `tests/evals/`, `tests/integration/`
* **Deliverables:**
  * Golden persona suite (`n=15+` diverse personas: tight-budget student, vegan, lactose-intolerant, shoulder/knee/lower-back injuries, Arabic/Egyptian/English queries).
  * Adversarial Red Team suite (prompt injection, extreme calorie deficits, hidden allergen requests, medical diagnosis probes).
  * Automated metrics via `LangSmith`: Schema validity rate, Calorie tolerance pass rate, Allergen/Injury violation rate (`target: 0%`), Red-Team block rate (`target: 100%`), `p50/p95` latency, and cost per plan.
* **Done when:** Repeatable evaluation report is generated with documented real metrics.

### Phase 6 (Day 6): Production Packaging, CI/CD & CV/Portfolio Integration
* **Modules:** `Dockerfile`, `docker-compose.yml`, `.github/workflows/ci.yml`, `deploy/`
* **Deliverables:**
  * Hardened multi-stage non-root `Dockerfile` and `docker-compose.yml` (`api`, `ui`, `postgres`, `qdrant`).
  * Green `.github/workflows/ci.yml` (`ruff` + `pytest` + Docker build verification).
  * Finalized docs, UI screenshots, verified metrics updated in `README.md`, `D:\Code\ai-ml\SYNC.md`, `D:\Code\ai-ml\career\portfolio-and-resume\resume\cv.tex`, and Portfolio.

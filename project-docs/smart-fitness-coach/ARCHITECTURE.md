# Smart Fitness Coach AI — System Architecture

This document defines the technical architecture, boundaries, and design invariants of **Smart Fitness Coach AI**.

---

## 1. Core Architectural Invariants

1. **Zero LLM Math:** All numerical computations (`BMR`, `TDEE`, calorie floors, macro splits, portion scaling, and weekly grocery aggregation) execute deterministically in `src/domain/calculators.py`.
2. **Strict Layer Decoupling:**
   - `src/domain/`, `src/guardrails/`, `src/retrieval/`, `src/memory/`, `src/agent/`, `src/services/` hold all business and AI logic.
   - `src/api/` (`FastAPI`) is a thin HTTP/SSE boundary validating `Pydantic v2` contracts and delegating to `src/services/`.
   - `apps/` (`Streamlit`) is a thin RTL presentation layer communicating only with `FastAPI` over `httpx`.
3. **Defense-in-Depth Safety (3 Layers):** Safety never relies on system prompts alone.

---

## 2. Three-Layer Safety Architecture

| Layer | Module | Responsibility | Failure Behavior |
| :--- | :--- | :--- | :--- |
| **Layer 1: Pre-LLM Gate** | `src/guardrails/` | Screens medical red flags (pregnancy, eating disorders, chronic conditions), extreme calorie requests, prompt injection, and out-of-scope queries before any LLM call. | Immediate block + safe specialist escalation message. |
| **Layer 2: Pre-Retrieval Filter** | `src/retrieval/` | Applies hard metadata filters (`allergens`, `budget_tier`, `contraindicated_injuries`, `equipment`) inside `Qdrant` before semantic ranking. | Unsafe or incompatible items never enter LLM context. |
| **Layer 3: Post-LLM Validator** | `src/domain/validators.py` | Verifies `Pydantic v2` schema, daily calories within `+-5%`, `0` allergen matches, `0` injured-joint exercises. | Structured violation payload triggers Corrective Loop (`max 2 retries`). |

---

## 3. Constrained LangGraph & Two-Tier Memory

### 3.1 Graph Topology
* **Adaptive Router:** Classifies incoming requests into:
  * `quick_qa`: Routes directly to `Coach Chat Node` (with Semantic Cache lookup).
  * `targeted_swap`: Routes to a single worker (`Nutrition Agent` or `Workout Agent`) without regenerating the entire week.
  * `full_plan` / `weekly_checkin`: Invokes deterministic calculators first, then coordinates `Supervisor` -> `Nutrition Agent` + `Workout Agent`.
* **Corrective Self-Repair Loop:** If Layer 3 rejects a plan or swap, structured errors are fed back to the responsible node (`max 2 retries`).

### 3.2 Two-Tier Persistent Memory (`src/memory/`)
1. **Short-Term Checkpointer:** `SqliteSaver` (local dev) / `PostgresSaver` (Docker/prod) keyed by `thread_id`, preserving active plans, chat history, and weekly check-in progression.
2. **Long-Term Cross-Thread Store:** Persists durable user preferences extracted from conversations (e.g., disliked foods, preferred workout time, recurring joint discomfort) across sessions.

---

## 4. Hybrid Retrieval & MCP Tooling

* **Hybrid Search (`src/retrieval/`):** Combines dense embeddings with `BM25` sparse vectors in `Qdrant` over bilingual (`ar`/`en`) food and exercise records, supporting Egyptian dialect queries alongside strict metadata pre-filtering.
* **Semantic Cache:** Caches high-similarity recurring `Coach Chat` questions to reduce latency and LLM cost.
* **MCP-Style Tool Contracts (`src/mcp/`):** Standardizes agent capabilities (`search_foods`, `search_exercises`, `calculate_targets`, `read_user_memory`, `update_user_memory`) with strict `Pydantic v2` input/output schemas.

---

## 5. Serving & Observability

* **FastAPI (`src/api/`):** Async REST + `SSE` progress events (`/api/v1/plans`, `/api/v1/plans/swap`, `/api/v1/checkins`, `/api/v1/chat`, `/api/v1/health`), rate limiting, and structured JSON logging.
* **LLM Gateway:** `LiteLLM` router with automatic failover (`Groq` -> `Gemini`) and per-turn latency/cost telemetry in `LangSmith`.

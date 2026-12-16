# Smart Fitness Coach AI

Enterprise-grade, Arabic-first personalized **Nutrition & Workout AI Coaching Platform** built with deterministic domain engineering, constrained Adaptive + Corrective **LangGraph** workflows, two-tier persistent memory, hybrid `Qdrant` retrieval with semantic caching, `MCP`-style tool contracts, 3-layer defense-in-depth safety guardrails, automated `LangSmith` evaluations, **FastAPI** (REST + SSE), **Streamlit** RTL UI, **Docker**, and **GitHub Actions CI/CD**.

* Workspace Sync Board: [SYNC.md](file:///D:/Code/ai-ml/SYNC.md)
* System Architecture: [docs/ARCHITECTURE.md](./ARCHITECTURE.md)
* Phased Implementation Plan: [docs/IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md)
* 6-Day Execution Roadmap: [docs/6_DAY_ROADMAP.md](./6_DAY_ROADMAP.md)
* Agent Operating Rules: `AGENTS.md`

---

## Core Engineering Pillars

1. **Zero LLM Math (`Deterministic Domain Engine`):** `BMR` (`Mifflin-St Jeor`), `TDEE`, target calories, calorie floors, macro splits, portion scaling, and weekly grocery aggregation are computed strictly in Python and verified by `Pytest`.
2. **3-Layer Defense-in-Depth Guardrails:**
   - **Layer 1 (Pre-LLM):** Medical red-flag screening (pregnancy, chronic conditions, eating disorders, extreme deficits), prompt-injection guard, and out-of-scope classification.
   - **Layer 2 (Pre-Retrieval):** Hard metadata filtering in `Qdrant` excluding allergens, over-budget meals, unavailable equipment, and contraindicated exercises before results enter LLM context.
   - **Layer 3 (Post-LLM):** Deterministic plan validator enforcing `+-5%` calorie tolerance, `0` allergen violations, `0` injured-joint exercises, and `Pydantic v2` schema validity.
3. **Constrained Multi-Agent LangGraph & Two-Tier Memory:** `Adaptive Router` + `Supervisor` coordinating `Nutrition Agent`, `Workout Agent`, and `Coach Chat Node` with a `Corrective Self-Repair Loop` (`max 2 retries`), short-term checkpointing (`SqliteSaver` / `PostgresSaver`), and long-term cross-thread preference memory.
4. **Hybrid Retrieval, Semantic Cache & MCP Tooling:** Bilingual (`ar` / `en`) `Qdrant` hybrid search (`Dense + BM25`), semantic caching for recurring Coach Chat queries, and standardized `MCP`-style tool contracts.
5. **Automated Evals & Red Teaming:** Golden persona suite (`n=15+`) and adversarial Red Team benchmarks tracked in `LangSmith`.
6. **Production Serving & CI/CD:** Decoupled thin `FastAPI` (REST + `SSE` streaming) + `Streamlit` RTL UI, multi-stage `Docker` / `docker-compose.yml`, and `.github/workflows/ci.yml` (`ruff` + `pytest`).

---

## Project Structure

```text
smart-fitness-coach/
├── .github/workflows/ci.yml       # Automated lint (ruff) & test (pytest) pipeline
├── docs/
│   ├── ARCHITECTURE.md            # Technical architecture & safety invariants
│   ├── IMPLEMENTATION_PLAN.md     # Phased architecture & acceptance criteria
│   └── 6_DAY_ROADMAP.md           # Day-by-day 6-day execution checklist
├── src/
│   ├── core/                      # Pydantic Settings, structured logging, tracing
│   ├── schemas/                   # Canonical Pydantic v2 contracts & Enums
│   ├── domain/                    # Deterministic BMR/TDEE/Macro/Grocery engine & Layer 3 validators
│   ├── data/                      # Bilingual (ar/en) food & exercise seed datasets
│   ├── guardrails/                # Layer 1 medical, injection & scope guardrails
│   ├── retrieval/                 # Qdrant hybrid search (Dense + BM25), Layer 2 filters & Semantic Cache
│   ├── memory/                    # Short-term checkpointer & long-term cross-thread store
│   ├── mcp/                       # Standardized MCP-style tool contracts
│   ├── agent/                     # LangGraph Adaptive Router, Supervisor, Workers & Corrective Loop
│   ├── services/                  # Application orchestration layer
│   └── api/                       # Thin FastAPI REST & SSE streaming endpoints
├── apps/
│   ├── streamlit_app.py           # Hybrid Arabic RTL UI (Forms + Dashboard + Coach Chatbot)
│   └── components/                # Modular Streamlit UI components
├── tests/
│   ├── unit/                      # Calculators, validators, guardrails, retrieval filters
│   ├── integration/               # FastAPI routes, LangGraph flows & Streamlit AppTest
│   └── evals/                     # Golden personas & Red Team adversarial benchmarks
├── deploy/                        # Deployment & container helper configs
├── .env.example
├── .gitignore
├── AGENTS.md
├── pyproject.toml
├── requirements.txt
└── README.md
```

---

## 6-Day Implementation Phases

- [x] **Day 1 — Deterministic Core & Bilingual Data:** `Pydantic v2` contracts, `Mifflin-St Jeor` calculators, grocery aggregator, bilingual food/exercise datasets, Layer 3 validators, and `Pytest` unit suite (`9/9` passed).
- [ ] **Day 2 — Guardrails, Constrained LangGraph & Two-Tier Memory:** Layer 1 safety gate, `Adaptive Router` + `Supervisor` + `Corrective Loop`, `LiteLLM` failover (`Groq -> Gemini`), and short-term/long-term persistent memory.
- [ ] **Day 3 — Hybrid Qdrant Retrieval, Semantic Cache & MCP Tools:** `Qdrant` (`Dense + BM25`) with Layer 2 pre-retrieval hard filtering, Coach Chat semantic cache, and `MCP`-style tool contracts.
- [ ] **Day 4 — Thin FastAPI + SSE & Hybrid Streamlit RTL UI:** Decoupled `FastAPI` REST + `SSE` endpoints and `Streamlit` Arabic RTL dashboard with embedded **Coach Chatbot** sharing `thread_id`.
- [ ] **Day 5 — Evaluation Harness, Red Teaming & Observability:** Golden persona eval suite (`n=15+`), adversarial Red Team tests, `LangSmith` latency/cost/safety metrics, and headless UI tests.
- [ ] **Day 6 — Production Packaging, CI/CD & CV Integration:** Multi-stage non-root `Dockerfile`, `docker-compose.yml`, green GitHub Actions CI, and CV/Portfolio/`SYNC.md` integration.

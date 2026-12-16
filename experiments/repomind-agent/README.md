# RepoMind — Agentic RAG Codebase & Impact Analysis Platform

An end-to-end **Production-Ready AI Engineering Platform** for repository analysis and deterministic change-impact assessment.

> **Detailed Architecture & Phased Plan:** [docs/IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md)

---

## Core Capabilities

- **AST Dependency Graph & Deterministic Blast Radius (`Zero LLM Guessing`):**
  Builds a directed import and symbol-reference graph via Python `ast` (`dep_graph.json`) and runs reverse BFS (`get_blast_radius`) to compute `direct_dependents`, `transitive_dependents`, `affected_tests`, and a deterministic `risk_level`.
- **Incremental Dual-Index RAG (`AST + FAISS`):**
  Splits source code into AST-aware function/class chunks (`code_index`) and documentation/tests (`docs_tests_index`), tracked via a SHA-256 `manifest.json` per repository so only added, modified, or deleted files are re-indexed.
- **Adaptive Agentic RAG (`LangGraph`):**
  Routes queries via `route_query` (`impact_analysis`, `code_qa`, `docs_git`, `out_of_scope`), runs `grade_context -> rewrite_query` (bounded by `max_rewrites=2`), and persists sessions with `SqliteSaver`.
- **LLM Gateway & Caching:**
  Multi-provider failover (`Groq -> Gemini`), retries, latency/token telemetry, and response caching.
- **Security Guardrails:**
  Repository boundary enforcement (`path_guard.py`), secret redaction before LLM calls or output (`secret_filter.py`), read-only `git` allowlist, and recursion/rewrite caps.
- **FastAPI + SSE Streaming & UI:**
  REST endpoints (`/repos/index`, `/analyze`, `/analyze/stream`, `/threads/{thread_id}`, `/health`) with `astream_events` v2 SSE streaming, `Streamlit` web UI, and `CLI`.
- **Automated Evals & Observability:**
  `LangSmith` tracing plus offline `evals/` (`Recall@K`, deterministic `Citation Accuracy`, and `LLM-as-a-Judge` groundedness).

---

## Project Structure

```text
repomind-agent/
├── docs/
│   └── IMPLEMENTATION_PLAN.md     # End-to-end architecture and 6-phase plan
├── agent/
│   ├── graph.py                   # Adaptive Agentic RAG StateGraph + SqliteSaver
│   ├── gateway/                   # LLM router (Groq -> Gemini failover) + cache
│   ├── guardrails/                # path_guard.py + secret_filter.py
│   └── utils/                     # config.py, dep_graph.py, indexer.py, nodes.py, tools.py
├── api/                           # FastAPI app + SSE streaming routes
├── apps/                          # CLI + Streamlit UI
├── evals/                         # Golden dataset + evaluation runner
└── tests/                         # Pytest suite
```

---

## Implementation Status

| Phase | Scope | Status |
| :--- | :--- | :--- |
| **Phase 1** | Core config (`Pydantic BaseSettings`), `path_guard.py`, `secret_filter.py` | Complete (`6/6 Pytest`) |
| **Phase 2** | `dep_graph.py` (`AST` + `Blast Radius`), `indexer.py` (`Incremental Dual FAISS`), `tools.py` | Planned |
| **Phase 3** | `gateway/` (`Failover + Cache`) + `agent/graph.py` (`Adaptive Router -> Grade -> Rewrite`) | Planned |
| **Phase 4** | `FastAPI` + `SSE` streaming + `Streamlit` UI & `CLI` | Planned |
| **Phase 5** | `evals/` (`Recall@K`, `Citation Check`, `LLM-as-a-Judge`) + `LangSmith` | Planned |
| **Phase 6** | Full `Pytest` coverage, multi-stage `Dockerfile`, `docker-compose.yml`, CI | Planned |

---

## Quickstart

```bash
# 1. Create and activate virtual environment
python -m venv .venv
.venv\Scripts\activate

# 2. Install project in editable mode
pip install -e .

# 3. Configure environment variables
copy .env.example .env

# 4. Run tests
pytest
```

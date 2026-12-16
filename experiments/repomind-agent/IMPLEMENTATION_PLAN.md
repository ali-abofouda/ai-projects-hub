# RepoMind — خطة البناء الشاملة (End-to-End Agentic RAG Platform)

> **الرؤية الهندسية:** تحويل `RepoMind` من مجرد سكربت تحليل كود إلى **منصة هندسية متكاملة (`Production-Ready AI System`)** تضم:
> `Adaptive Agentic RAG (AST Dual-Index + Incremental Indexing + Dependency Graph Blast Radius + Grade/Rewrite)` + `LLM Gateway (Failover & Cache)` + `Guardrails` + `FastAPI & SSE Streaming` + `Automated Evals & LangSmith` + `Docker & CI`.

---

## 1. المعمارية الشاملة (`End-to-End System Architecture`)

```mermaid
flowchart TB
    CLIENT["Clients (Streamlit UI / CLI / REST)"] --> API["FastAPI Gateway (REST + SSE astream_events)"]
    API --> GUARD["Input Guardrails (Repo Scope & Path Lock)"]
    GUARD --> ROUTER{"Adaptive Router (route_query)"}

    ROUTER -->|out_of_scope| DIRECT["Direct Guarded Response"]
    ROUTER -->|impact_analysis / code_qa / docs_git| GRAPH["LangGraph Agentic RAG (SqliteSaver + thread_id)"]

    GRAPH --> GW["LLM Gateway (Groq -> Gemini Failover + Retry + Cache)"]
    GRAPH --> TOOLS["ToolNode (Code RAG / Docs-Tests RAG / Blast Radius Graph / Symbol Ref / Git / File Reader)"]
    TOOLS --> SECRET["Output Guardrail (Secret Redaction Filter)"]

    GRAPH --> GRADE{"grade_context (Relevant?)"}
    GRADE -->|No (max 2 rewrites)| REWRITE["rewrite_query"]
    REWRITE --> GRAPH
    GRADE -->|Yes| GEN["generate_report (Verified Citations)"]

    INDEX["Incremental Indexer (SHA-256 Manifest + AST Dual FAISS + AST Dependency Graph)"] -.-> TOOLS
    API -.-> OBS["LangSmith Tracing + Gateway Metrics"]
    EVAL["Offline Evals (Recall@K, Citation Check, LLM-as-a-Judge)"] -.-> GRAPH
```

---

## 2. مكونات المنصة الأساسية

### أ. محرك الفهرسة والاسترجاع ورسم الاعتماديات (`AST Dual-Index + Incremental + Dependency Graph`)
- **تقطيع ذكي للكود (`AST Chunking`):** تحليل ملفات Python عبر `ast` لاستخراج الدوال والكلاسات مع `Metadata` (`file_path`, `symbol_name`, `start_line`, `end_line`).
- **فهرسة تدريجية (`Incremental Indexing`):** حفظ فهرس كل مستودع تحت `.repomind_index/<repo_hash>/` مع `manifest.json` (`file_path -> {sha256, chunk_ids, index_type}`):
  - تخطّي الملفات غير المعدّلة (`unchanged`)، وحذف مقاطع الملفات المعدّلة أو المحذوفة من `FAISS` و`Dependency Graph`، وإعادة فهرسة الجديد/المعدّل فقط مع إرجاع إحصائيات التحديث (`added`, `modified`, `deleted`, `unchanged`).
- **فهرسان منفصلان (`Dual FAISS`):**
  1. `code_index`: للكود المصدري.
  2. `docs_tests_index`: للتوثيق (`README.md`, `docs/`) والاختبارات (`tests/`).
- **رسم الاعتماديات وحساب نطاق التأثير حتمياً (`AST Dependency Graph & Blast Radius`):**
  - بناء `Directed Dependency Graph` (`dep_graph.json`) عبر `ast` (`ast.Import`, `ast.ImportFrom`, وتعريفات/استدعاءات الرموز) دون مكتبات خارجية ثقيلة.
  - أداة `get_blast_radius` تنفّذ `Reverse BFS` حتمياً (`Zero LLM Guessing`) لإرجاع: `direct_dependents`، `transitive_dependents`، `affected_tests`، و`risk_level`.
- **توجيه تكيفي (`Adaptive RAG Routing`):**
  - عقدة `route_query` في بداية الرسم البياني تصنف الطلب إلى: `impact_analysis`، `code_qa`، `docs_git`، أو `out_of_scope` (رد مباشر دون إهدار أدوات).
  - مسارات الاسترجاع تمر عبر حلقة `agent -> tools -> grade_context -> rewrite_query (بحد أقصى محاولتان) -> generate_report`.

### ب. بوابة النماذج والكاش (`LLM Gateway Layer`)
- **تعدد المزودين والـ `Failover`:** المزود الأساسي `ChatGroq` (`openai/gpt-oss-120b`) مع تحويل تلقائي (`Fallback`) إلى `ChatGoogleGenerativeAI` (`gemini-2.5-flash`) عند حدوث `RateLimitError` أو `Timeout`.
- **تتبع التكلفة والكمون (`Telemetry`):** تسجيل `latency_ms`، عدد التوكنز، ونسبة نجاح المزود في كل نداء.
- **طبقة كاش (`Response / Semantic Cache`):** تخزين نتائج الاستعلامات المتكررة للمستودع نفسه لتقليل التكلفة وزمن الاستجابة.

### ج. دروع الأمان والحماية (`Guardrails`)
- **حماية المسارات (`Path Traversal Guard`):** منع قراءة أي ملف خارج جذر المستودع المستهدف.
- **تنقية الأسرار (`Secret Redaction`):** حجب أي أنماط مفاتيح (`API_KEY`, `ghp_`, `gsk_`, `.env`) قبل إرسال المقاطع إلى الـ `LLM` أو عرضها.
- **تقييد `Git` للقراءة فقط:** السماح بأوامر `git log` و`git diff` فقط عبر قائمة بيضاء (`Allowlist`).
- **سقف الحلقات:** `recursion_limit` + حد أقصى لمحاولات إعادة صياغة البحث (`max_rewrites=2`).

### د. واجهة برمجة التطبيقات والبث (`FastAPI + SSE`)
- `POST /api/v1/repos/index`: فهرسة مستودع محلي وإرجاع إحصائيات الفهرس.
- `POST /api/v1/analyze`: استعلام متزامن يرجع التقرير النهائي مع المراجع.
- `POST /api/v1/analyze/stream`: بث حي (`Server-Sent Events`) لحالة الأدوات وتوكنز التقرير عبر `astream_events(..., version="v2")`.
- `GET /api/v1/threads/{thread_id}`: استرجاع سجل الجلسة من `SqliteSaver`.
- `GET /api/v1/health`: فحص جاهزية الخادم والبوابة.

### هـ. التقييم الآلي والمراقبة (`Evaluation & Observability`)
- **تتبع `LangSmith`:** مراقبة مسار كل عقدة وفشل الأدوات وأزمنة بوابة النماذج.
- **مجموعة التقييم الآلي (`evals/`):**
  1. `Golden Dataset`: أسئلة أثر تعديلات حقيقية على مستودع مرجعي.
  2. `Deterministic Citation Check`: التحقق برمجياً من أن كل ملف ورقم سطر مذكور في التقرير موجود فعلياً في المستودع.
  3. `Retrieval Recall@K`: هل استرجعت الأدوات الملفات الصحيحة؟
  4. `LLM-as-a-Judge`: تقييم `Groundedness` و`Correctness` وحفظ النتائج كـ `JSON / Markdown Report`.

---

## 3. هيكل المشروع المستهدف

```text
repomind-agent/
├── .env.example
├── .gitignore
├── Dockerfile                     # Multi-stage production container
├── docker-compose.yml
├── langgraph.json
├── pyproject.toml
├── requirements.txt
├── README.md
├── docs/
│   └── IMPLEMENTATION_PLAN.md
├── agent/
│   ├── graph.py                   # Agentic RAG StateGraph (Grade + Rewrite + SqliteSaver)
│   ├── gateway/
│   │   ├── router.py              # Groq -> Gemini Failover + Retries + Telemetry
│   │   └── cache.py               # Query/Response Cache
│   ├── guardrails/
│   │   ├── path_guard.py          # Repo boundary enforcement
│   │   └── secret_filter.py       # Secret/env redaction
│   └── utils/
│       ├── config.py              # Pydantic BaseSettings
│       ├── dep_graph.py           # AST Dependency Graph & deterministic Blast Radius (Reverse BFS)
│       ├── indexer.py             # AST Code Chunking + Incremental Dual FAISS (manifest.json)
│       ├── nodes.py               # route_query, agent, grade_context, rewrite_query, generate_report
│       ├── prompts.py
│       ├── schemas.py
│       ├── state.py
│       └── tools.py               # 6 Code/Docs/BlastRadius/Symbol/Git/File tools
├── api/
│   ├── main.py                    # FastAPI app + CORS + Lifespan
│   └── routes.py                  # /repos/index, /analyze, /analyze/stream, /threads, /health
├── apps/
│   ├── cli.py                     # Async streaming CLI
│   └── streamlit_app.py           # SaaS Web UI connected to FastAPI / Agent
├── evals/
│   ├── golden_dataset.json
│   └── run_evals.py               # Recall@K + Citation Accuracy + Groundedness
└── tests/
    ├── test_api.py
    ├── test_evals.py
    ├── test_gateway.py
    ├── test_guardrails.py
    └── test_indexer_and_tools.py
```

---

## 4. مراحل التنفيذ (تُبنى على 6 مراحل منظمة)

1. **المرحلة 1 — النواة والإعدادات (مكتملة):** `pyproject.toml`, `config.py` (`Pydantic BaseSettings`), `guardrails/` (`path_guard.py`, `secret_filter.py`), مع `6/6 Pytest`.
2. **المرحلة 2 — محرك الفهرسة ورسم الاعتماديات والأدوات:** `dep_graph.py` (`AST Dependency Graph` + `Reverse BFS Blast Radius`), `indexer.py` (`AST` + `Incremental Dual FAISS` + `manifest.json`), `tools.py` (`search_code`, `search_docs_and_tests`, `get_blast_radius`, `find_symbol_references`, `read_file_snippet`, `get_git_history`).
3. **المرحلة 3 — بوابة النماذج والوكيل التكيفي:** `gateway/` (`Failover + Cache`) + `agent/graph.py` (`Adaptive Router -> Grade -> Rewrite -> Generate` + `SqliteSaver`).
4. **المرحلة 4 — طبقة `FastAPI` والبث الحي:** بناء الـ `API Endpoints` مع `SSE` (`astream_events v2`) وربطها بـ `Streamlit` و`CLI`.
5. **المرحلة 5 — التقييم الآلي والمراقبة (`Evals`):** بناء `golden_dataset.json` و`run_evals.py` (`Citation Check` + `Recall@K` + `LLM-as-a-Judge`) + `LangSmith`.
6. **المرحلة 6 — الاختبارات والحاوية (`Docker` & `CI`):** تغطية كل الطبقات بـ `pytest` + بناء `Dockerfile` متعدد المراحل + `docker-compose.yml` والرفع إلى `GitHub`.

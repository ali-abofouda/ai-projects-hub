# الدروس المستفادة وتحليل المشاريع (Project Deep Dives & Takeaways)

> **الغرض:** توثيق ما تعلمناه عملياً من كل مشروع، كيف استفدنا منه في بناء المشاريع التالية، وما هي أسئلة المقابلات الهندسية الحاسمة لكل مشروع.

---

## خريطة الاستفادة التراكمية عبر المشاريع

| المشروع | المشكلة التي حلها | أهم ما أضافه لمهاراتنا | المرجع التفصيلي |
| :--- | :--- | :--- | :--- |
| **HR Policy RAG Assistant** | بحث هجين آمن في سياسات الموارد البشرية | `Qdrant Hybrid + BM25`, `Cross-Encoder`, `ONNX Semantic Cache`, `3-Tier Guardrails`, `LangSmith Evals`, `Cloud Run` | [hr-policy-rag-assistant.md](./hr-policy-rag-assistant.md) |
| **Tab3 — AI FDE E-Commerce** | تحديث متجر تقليدي بوكيل تسوق عربي آمن | تحديث `Legacy -> FastAPI`, عزل `MongoDB Atlas` للقراءة فقط، `Groq Failover`, `Prompt Guard 2`, `Multi-Stage Docker` | [tab3-ai-fde.md](./tab3-ai-fde.md) |
| **SQL Data Explorer & Task Notes** | وكلاء `LangGraph` متخصصون للبيانات والمهام | حماية `SQLite ?mode=ro`, معمارية `agent/` + `apps/`, ذاكرة `SqliteSaver`, وبث التوكنز `astream_events` | [agentic-side-projects.md](./agentic-side-projects.md) |
| **RepoMind (مخطط)** | تحليل المستودعات وتأثير التعديلات | `AST Dual-Index RAG`, `CRAG Grade/Rewrite`, `LLM Gateway`, `SSE Streaming`, `Offline Evals` | قادم مع بدء التنفيذ |

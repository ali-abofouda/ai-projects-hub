# Adaptive Tech Assistant (Mini-Project)

A clean, modular Python mini-project applying **Adaptive RAG** and **Corrective RAG (CRAG)** with `LangGraph`:
- **Query Analysis (`RouteQuery`):** routes each question to `direct` (simple general chat), `vectorstore` (local `FAISS` knowledge base), or `web_search` (`Tavily` / `Wikipedia`).
- **CRAG Fallback (`GradeDocuments`):** filters irrelevant retrieved chunks and falls back to `transform_query` + `web_search` when local docs do not cover the question.
- **Groundedness Guard (`GradeHallucinations`):** checks that generated answers are grounded in retrieved context with a bounded `retries` guard.

## Project Structure

```text
adaptive-tech-assistant/
├── data/
│   └── knowledge_base.txt   # Local domain knowledge base
├── src/
│   ├── config.py            # .env loading & LLM factory (ChatGroq / Gemini)
│   ├── retriever.py         # FastEmbed + FAISS local retriever
│   ├── chains.py            # Router, graders, rewriter, generator & web tool
│   └── graph.py             # LangGraph StateGraph & routing logic
├── tests/
│   └── test_routing.py      # Deterministic unit tests (zero LLM calls)
├── main.py                  # Interactive CLI runner
├── .env.example
├── .gitignore
└── requirements.txt
```

## Quick Start

1. Copy `.env.example` to `.env` and set `GROQ_API_KEY` (and optionally `TAVILY_API_KEY`).
2. Run from this folder using the lab virtual environment:
   ```powershell
   ..\..\learning\agentic-systems-lab\.venv\Scripts\python.exe main.py --query "What is the difference between CRAG and Adaptive RAG?"
   ```
   Or start interactive mode:
   ```powershell
   ..\..\learning\agentic-systems-lab\.venv\Scripts\python.exe main.py
   ```

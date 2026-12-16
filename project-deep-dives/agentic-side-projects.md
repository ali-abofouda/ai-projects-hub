# SQL Data Explorer & Task Notes Agents — Lessons Learned & Deep Dive

> **المشاريع:** `experiments/sql-data-explorer-agent` و`experiments/task-notes-agent`
> **التوثيق المرجعي:** [SQL Data Explorer Docs](../experiments/sql-data-explorer-agent/) | [Task & Notes Docs](../experiments/task-notes-agent/)

<QuickFlashcards
  title="اختبار سريع — وكلاء SQL والذاكرة والبث"
  :cards="[
    { q: 'ما هي طبقات حماية وكيل SQL Data Explorer من أوامر التعديل والحذف؟', a: '1) فلترة Regex تمنع تعدد الجمل (;) وكلمات INSERT/UPDATE/DELETE/DROP/ALTER/PRAGMA. 2) فتح SQLite بوضع URI للقراءة فقط (?mode=ro). 3) recursion_limit=24 لمنع الدوران.' },
    { q: 'كيف تتحقق ذاكرة الجلسات في Task & Notes Agent؟', a: 'عبر LangGraph SqliteSaver Checkpointer وربط كل جلسة بـ thread_id مستقل في configs عند استدعاء الجراف.' },
    { q: 'ما الفرق بين stream() العادي و astream_events في تجربة المستخدم؟', a: 'astream_events يبث التوكنز وأحداث استدعاء الأدوات لحظياً (Token-by-Token) مما يقلص زمن الانتظار المحسوس (TTFT) بدلاً من انتظار انتهاء العقدة كاملة.' }
  ]"
/>

---

## 1. ماذا أضاف المشروعان لخبرتنا قبل بناء الأنظمة الأكبر؟
1. **معمارية `LangGraph` القياسية (`agent/ + utils/ + langgraph.json + apps/`):**
   * فصل منطق الجراف والحالة والأدوات داخل `agent/` ليُدار عبر `LangGraph Studio`، وفصل واجهات التشغيل (`CLI`, `Streamlit`) في `apps/` بدون تكرار كود.
2. **أمان قواعد البيانات (`Defense-in-Depth` في `SQL Data Explorer`):**
   * عدم الثقة بالـ `System Prompt` وحده لمنع `DROP TABLE`؛ بل فرض قيد برمجي (`Regex`) + قيد على مستوى محرك قاعدة البيانات (`?mode=ro`).
3. **التعافي الذاتي في `ReAct` (`Self-Correction`):**
   * إذا كتب الوكيل استعلام `SQL` فيه اسم عمود خاطئ، تعيد الأداة رسالة الخطأ إلى `ToolNode` فيقرأها الوكيل، يستعلم عن `describe_table`، ويصحح الاستعلام تلقائياً ضمن سقف `recursion_limit=24`.
4. **الذاكرة الدائمة والبث التدفقي (`Task & Notes Agent`):**
   * حفظ الحالة في `SqliteSaver` (`checkpoints.db`) مع فصل قاعدة البيانات التطبيقية (`workspace.db`) عن قاعدة بيانات نقاط التفتيش.

---

## 2. أسئلة المقابلات المتوقعة

### س1: لماذا لا يكفي كتابة "لا تحذف الجداول" في الـ `System Prompt` لوكيل SQL؟
<details>
<summary>اعرض الإجابة النموذجية</summary>

* لأن الـ `Prompt` توجيه احتمالي يمكن تجاوزه بالخطأ أو عبر `Prompt Injection`. الأمان الحقيقي يطبق **دفاعاً متعدد الطبقات**: تحقق نحوي يمنع الجمل المتعددة والأوامر التعديلية، مع فتح الاتصال بقاعدة البيانات بصلاحية قراءة فقط على مستوى النظام/المشغّل (`SQLite ?mode=ro` أو مستخدم `READONLY` في `Postgres`).

</details>

### س2: متى تختار `MemorySaver` مقابل `SqliteSaver` مقابل `PostgresSaver` في `LangGraph`؟
<details>
<summary>اعرض الإجابة النموذجية</summary>

* **`MemorySaver`:** للتجارب السريعة والاختبارات فقط؛ يضيع بمجرد إغلاق العملية.
* **`SqliteSaver`:** ممتاز للتطبيقات المحلية أو أحادية العقدة (`Single-Instance CLI / Prototype`).
* **`PostgresSaver`:** المعيار الإنتاجي للخوادم المتعددة (`Cloud Run / Kubernetes`) لأنه يدعم التزامن العالي والكتابة الآمنة واستمرارية الجلسات عبر الحاويات.

</details>

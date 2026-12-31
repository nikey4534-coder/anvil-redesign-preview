(() => {
  "use strict";

  /* ------------------------------------------------------------------------
     0. File-protocol safe routing (/login, /signup work on HTTP and file://)
     ------------------------------------------------------------------------ */
  if (window.location.protocol === "file:") {
    document.querySelectorAll("a[data-route]").forEach((a) => {
      const target = a.getAttribute("data-route");
      if (target === "login") a.setAttribute("href", "./login/index.html");
      if (target === "signup") a.setAttribute("href", "./signup/index.html");
    });
  }

  /* ------------------------------------------------------------------------
     1. Clipboard helper for all [data-copy] buttons
     ------------------------------------------------------------------------ */
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.getAttribute("data-copy");
      if (!text) return;
      try {
        await copyText(text);
        const stateEl = btn.querySelector(".demo-strip__cmd-state") || btn;
        const prev = stateEl.textContent;
        btn.classList.add("is-copied");
        stateEl.textContent = "Copied";
        window.setTimeout(() => {
          btn.classList.remove("is-copied");
          stateEl.textContent = prev;
        }, 1600);
      } catch {
        // Ignore clipboard errors in restricted contexts
      }
    });
  });

  /* ------------------------------------------------------------------------
     2. Interactive Trace Workbench Data (Preserving exact original trace #1)
     ------------------------------------------------------------------------ */
  const COLOR_MAP = {
    root: "var(--span-root)",
    embedding: "var(--span-embed)",
    retrieval: "var(--span-retrieval)",
    error: "var(--span-error)",
    retry: "var(--span-retry)",
    llm: "var(--span-llm)",
  };

  const TRACES = [
    {
      key: "answer_question",
      id: "8f3a1c92",
      name: "answer_question",
      status: "ok",
      totalMs: 1840,
      durationLabel: "1.84 s",
      costLabel: "$0.0041",
      tokensLabel: "1.9k tok",
      ticks: ["0", "370ms", "740ms", "1.1s", "1.5s", "1.8s"],
      defaultSpanId: "s8",
      spans: [
        {
          id: "s1",
          name: "answer_question",
          kind: "root",
          kindLabel: "ROOT",
          depth: 0,
          startPct: 0,
          widthPct: 100,
          startMs: 0,
          durationMs: 1840,
          durationText: "1.84 s",
          status: "ok",
          model: "pipeline",
          tokens: "1,900 total",
          cost: "$0.00410",
          input: JSON.stringify(
            {
              question: "How do I rotate my Anvil API key without dropping traces?",
              user_id: "usr_91f2a",
              env: "production",
            },
            null,
            2
          ),
          output: JSON.stringify(
            {
              answer:
                "Create a secondary key in Settings → API Keys, roll your app config, and revoke the old key after buffered spans flush (~5s).",
              citations: ["docs/auth#key-rotation", "docs/sdk#buffering"],
            },
            null,
            2
          ),
          metadata: {
            "trace.id": "8f3a1c92",
            "sdk.version": "anvil-sdk 0.4.2 (python)",
            "service.name": "docs-assistant-api",
            "pii.redaction": "enabled (0 matches)",
            "http.route": "POST /v1/answer",
          },
          costBreakdown: [
            ["embed_query (text-embedding-3-small)", "$0.00001"],
            ["rerank (cohere-rerank-v3)", "$0.00020"],
            ["gpt-4o (1,420 in · 480 out)", "$0.00389"],
            ["Total rolled-up trace cost", "$0.00410"],
          ],
        },
        {
          id: "s2",
          name: "embed_query",
          kind: "embedding",
          kindLabel: "EMBEDDING",
          depth: 1,
          startPct: 1,
          widthPct: 7,
          startMs: 18,
          durationMs: 128,
          durationText: "128 ms",
          status: "ok",
          model: "text-embedding-3-small",
          tokens: "112 in",
          cost: "$0.00001",
          input: '"How do I rotate my Anvil API key without dropping traces?"',
          output: "vector[1536] · norm=1.000 · dims=1536",
          metadata: {
            provider: "openai",
            model: "text-embedding-3-small",
            dimensions: "1536",
            cache_hit: "false",
          },
          costBreakdown: [
            ["Input tokens (112 @ $0.02 / 1M)", "$0.000002"],
            ["Rounded span cost", "$0.00001"],
          ],
        },
        {
          id: "s3",
          name: "vector_search",
          kind: "retrieval",
          kindLabel: "RETRIEVAL",
          depth: 1,
          startPct: 9,
          widthPct: 13,
          startMs: 165,
          durationMs: 241,
          durationText: "241 ms",
          status: "ok",
          model: "pgvector",
          tokens: "12 chunks",
          cost: "$0.00000",
          input: JSON.stringify({ index: "anvil_docs_v4", top_k: 12, filter: { lang: "en" } }, null, 2),
          output: JSON.stringify(
            [
              { id: "docs/auth#key-rotation", score: 0.914 },
              { id: "docs/sdk#buffering", score: 0.882 },
              { id: "docs/docker#env-vars", score: 0.791 },
            ],
            null,
            2
          ),
          metadata: {
            "db.system": "postgres + pgvector",
            "index.type": "hnsw (ef_search=64)",
            "docs.returned": "12",
          },
          costBreakdown: [
            ["Self-hosted Postgres vector query", "$0.00000"],
          ],
        },
        {
          id: "s4",
          name: "rerank",
          kind: "retrieval",
          kindLabel: "RETRIEVAL",
          depth: 2,
          startPct: 17,
          widthPct: 8,
          startMs: 312,
          durationMs: 147,
          durationText: "147 ms",
          status: "ok",
          model: "cohere-rerank-v3",
          tokens: "12 → 4 docs",
          cost: "$0.00020",
          input: "query + 12 candidate chunks (avg 310 tokens each)",
          output: "Top 4 chunks retained (cutoff score >= 0.82)",
          metadata: {
            provider: "cohere",
            model: "rerank-english-v3.0",
            top_n: "4",
          },
          costBreakdown: [
            ["1 search unit ($2.00 / 1k searches)", "$0.00020"],
          ],
        },
        {
          id: "s5",
          name: "fetch_user_context",
          kind: "error",
          kindLabel: "ERROR",
          depth: 1,
          startPct: 9,
          widthPct: 6,
          startMs: 165,
          durationMs: 110,
          durationText: "error",
          status: "error",
          model: "redis-profile",
          tokens: "—",
          cost: "$0.00000",
          input: JSON.stringify({ user_id: "usr_91f2a", timeout_ms: 100 }, null, 2),
          output:
            "TimeoutError: Redis connection pool exhausted after 100ms\n  at fetch_user_context (app/context.py:42)\n  → automatically retried by tenacity (attempt 2/3)",
          metadata: {
            "error.type": "TimeoutError",
            "retry.attempt": "1",
            "retry.scheduled": "true (+18ms backoff)",
            "upstream.host": "redis.internal:6379",
          },
          costBreakdown: [
            ["Internal service call (failed)", "$0.00000"],
          ],
        },
        {
          id: "s6",
          name: "fetch_user_context (retry)",
          kind: "retry",
          kindLabel: "RETRY",
          depth: 1,
          startPct: 16,
          widthPct: 5,
          startMs: 294,
          durationMs: 92,
          durationText: "92 ms",
          status: "ok",
          model: "redis-profile",
          tokens: "—",
          cost: "$0.00000",
          input: JSON.stringify({ user_id: "usr_91f2a", attempt: 2 }, null, 2),
          output: JSON.stringify({ plan: "self-hosted", sdk: "python", org_role: "admin" }, null, 2),
          metadata: {
            "retry.attempt": "2",
            "recovered_from": "s5 (fetch_user_context)",
            "cache.hit": "true",
          },
          costBreakdown: [
            ["Internal retry call (succeeded)", "$0.00000"],
          ],
        },
        {
          id: "s7",
          name: "build_prompt",
          kind: "root",
          kindLabel: "PROMPT",
          depth: 1,
          startPct: 25,
          widthPct: 4,
          startMs: 460,
          durationMs: 71,
          durationText: "71 ms",
          status: "ok",
          model: "template-v3",
          tokens: "1,420 tok",
          cost: "$0.00000",
          input: "4 reranked docs + user_context + system_prompt (docs_qa_v3)",
          output: "Assembled 3 chat messages (1,420 prompt tokens, within 8k budget)",
          metadata: {
            "prompt.template": "docs_qa_v3",
            "prompt.tokens": "1420",
            "context.chunks": "4",
          },
          costBreakdown: [
            ["Local prompt rendering", "$0.00000"],
          ],
        },
        {
          id: "s8",
          name: "gpt-4o",
          kind: "llm",
          kindLabel: "LLM",
          depth: 1,
          startPct: 30,
          widthPct: 68,
          startMs: 552,
          durationMs: 1250,
          durationText: "1.25 s",
          status: "ok",
          isSlowest: true,
          model: "gpt-4o",
          tokens: "1,420 / 480",
          cost: "$0.00389",
          input:
            "[system] Answer using only the verified Anvil documentation below. Cite section paths.\n[user] How do I rotate my Anvil API key without dropping traces?\n[context] 4 chunks attached (docs/auth#key-rotation, docs/sdk#buffering...)",
          output:
            "Create a secondary key under Settings → API Keys, deploy your service with the new `ANVIL_API_KEY`, and revoke the previous key once the SDK's async buffer finishes draining (default flush interval: 5s). No in-flight spans are dropped.",
          metadata: {
            provider: "openai",
            model: "gpt-4o-2024-08-06",
            temperature: "0.1",
            "ttft_ms": "318 ms",
            "finish_reason": "stop",
          },
          costBreakdown: [
            ["Prompt tokens: 1,420 @ $2.50 / 1M", "$0.00355"],
            ["Completion tokens: 480 @ $10.00 / 1M", "$0.00480 × cached 0.07"],
            ["Net span cost (prompt cache hit)", "$0.00389"],
          ],
        },
      ],
    },
    {
      key: "support_agent_refund",
      id: "4c91b0e7",
      name: "support_agent_refund",
      status: "ok",
      totalMs: 2610,
      durationLabel: "2.61 s",
      costLabel: "$0.0118",
      tokensLabel: "4.2k tok",
      ticks: ["0", "520ms", "1.0s", "1.6s", "2.1s", "2.6s"],
      defaultSpanId: "t2_s6",
      spans: [
        {
          id: "t2_s1",
          name: "support_agent_refund",
          kind: "root",
          kindLabel: "ROOT",
          depth: 0,
          startPct: 0,
          widthPct: 100,
          startMs: 0,
          durationMs: 2610,
          durationText: "2.61 s",
          status: "ok",
          model: "agent",
          tokens: "4,210 total",
          cost: "$0.01180",
          input: JSON.stringify({ ticket_id: "tkt_4901", request: "Charged twice on invoice #9914" }, null, 2),
          output: JSON.stringify({ action: "refund_issued", refund_id: "re_3Q8x9L", amount_usd: 49.0 }, null, 2),
          metadata: { "trace.id": "4c91b0e7", "agent.steps": "2", "user.tier": "pro" },
          costBreakdown: [
            ["gpt-4o (plan_tools)", "$0.00410"],
            ["gpt-4o (compose_reply)", "$0.00770"],
            ["Total trace cost", "$0.01180"],
          ],
        },
        {
          id: "t2_s2",
          name: "policy_retrieval",
          kind: "retrieval",
          kindLabel: "RETRIEVAL",
          depth: 1,
          startPct: 2,
          widthPct: 9,
          startMs: 52,
          durationMs: 235,
          durationText: "235 ms",
          status: "ok",
          model: "pgvector",
          tokens: "5 policies",
          cost: "$0.00000",
          input: "duplicate charge refund eligibility window",
          output: "Matched policy: AUTO_REFUND_DUPLICATE_UNDER_100USD",
          metadata: { "docs.returned": "5", "db.system": "pgvector" },
          costBreakdown: [["Self-hosted vector lookup", "$0.00000"]],
        },
        {
          id: "t2_s3",
          name: "gpt-4o (plan_tools)",
          kind: "llm",
          kindLabel: "LLM",
          depth: 1,
          startPct: 12,
          widthPct: 27,
          startMs: 313,
          durationMs: 705,
          durationText: "705 ms",
          status: "ok",
          model: "gpt-4o",
          tokens: "1,640 / 118",
          cost: "$0.00410",
          input: "Ticket #4901 + refund policy context + 3 tool schemas",
          output: 'tool_call: stripe.lookup_charge(invoice="9914")',
          metadata: { provider: "openai", finish_reason: "tool_calls", temperature: "0" },
          costBreakdown: [
            ["Prompt: 1,640 tok", "$0.00292"],
            ["Completion: 118 tok", "$0.00118"],
          ],
        },
        {
          id: "t2_s4",
          name: "stripe.lookup_charge",
          kind: "retry",
          kindLabel: "TOOL",
          depth: 2,
          startPct: 40,
          widthPct: 11,
          startMs: 1044,
          durationMs: 288,
          durationText: "288 ms",
          status: "ok",
          model: "stripe-api",
          tokens: "—",
          cost: "$0.00000",
          input: JSON.stringify({ invoice: "9914" }, null, 2),
          output: JSON.stringify({ duplicate_detected: true, charges: ["ch_1a", "ch_1b"], amount: 4900 }, null, 2),
          metadata: { "http.status": "200", "tool.name": "stripe.lookup_charge" },
          costBreakdown: [["External tool call", "$0.00000"]],
        },
        {
          id: "t2_s5",
          name: "stripe.create_refund",
          kind: "retry",
          kindLabel: "TOOL",
          depth: 2,
          startPct: 52,
          widthPct: 10,
          startMs: 1357,
          durationMs: 262,
          durationText: "262 ms",
          status: "ok",
          model: "stripe-api",
          tokens: "—",
          cost: "$0.00000",
          input: JSON.stringify({ charge: "ch_1b", reason: "duplicate" }, null, 2),
          output: JSON.stringify({ id: "re_3Q8x9L", status: "succeeded" }, null, 2),
          metadata: { "idempotency.key": "tkt_4901_dup", "http.status": "200" },
          costBreakdown: [["External tool call", "$0.00000"]],
        },
        {
          id: "t2_s6",
          name: "gpt-4o (compose_reply)",
          kind: "llm",
          kindLabel: "LLM",
          depth: 1,
          startPct: 63,
          widthPct: 36,
          startMs: 1644,
          durationMs: 942,
          durationText: "942 ms",
          status: "ok",
          isSlowest: true,
          model: "gpt-4o",
          tokens: "2,120 / 332",
          cost: "$0.00770",
          input: "Conversation history + Stripe refund receipt re_3Q8x9L ($49.00)",
          output: "We confirmed the duplicate $49.00 charge on invoice #9914 and issued refund re_3Q8x9L. Funds settle in 3–5 business days.",
          metadata: { provider: "openai", ttft_ms: "274 ms", finish_reason: "stop" },
          costBreakdown: [
            ["Prompt: 2,120 tok", "$0.00438"],
            ["Completion: 332 tok", "$0.00332"],
          ],
        },
      ],
    },
    {
      key: "sql_analyst_query",
      id: "e207d4a1",
      name: "sql_analyst_query",
      status: "error",
      totalMs: 940,
      durationLabel: "940 ms",
      costLabel: "$0.0023",
      tokensLabel: "1.1k tok",
      ticks: ["0", "190ms", "380ms", "560ms", "750ms", "940ms"],
      defaultSpanId: "t3_s4",
      spans: [
        {
          id: "t3_s1",
          name: "sql_analyst_query",
          kind: "root",
          kindLabel: "ROOT",
          depth: 0,
          startPct: 0,
          widthPct: 100,
          startMs: 0,
          durationMs: 940,
          durationText: "940 ms",
          status: "error",
          model: "pipeline",
          tokens: "1,110 total",
          cost: "$0.00230",
          input: JSON.stringify({ question: "Clear test orders from staging_orders and show revenue" }, null, 2),
          output: "Blocked by sql_guardrail_check: mutating statement (DELETE) rejected in read-only analyst mode.",
          metadata: { "trace.id": "e207d4a1", "guardrail.status": "blocked" },
          costBreakdown: [["claude-3.5-sonnet", "$0.00230"]],
        },
        {
          id: "t3_s2",
          name: "schema_retrieval",
          kind: "retrieval",
          kindLabel: "RETRIEVAL",
          depth: 1,
          startPct: 2,
          widthPct: 18,
          startMs: 18,
          durationMs: 169,
          durationText: "169 ms",
          status: "ok",
          model: "schema-index",
          tokens: "6 tables",
          cost: "$0.00000",
          input: "Relevant tables for orders and revenue",
          output: "orders, staging_orders, line_items, invoices",
          metadata: { "tables.matched": "4" },
          costBreakdown: [["Local schema cache", "$0.00000"]],
        },
        {
          id: "t3_s3",
          name: "claude-3.5-sonnet",
          kind: "llm",
          kindLabel: "LLM",
          depth: 1,
          startPct: 22,
          widthPct: 62,
          startMs: 206,
          durationMs: 583,
          durationText: "583 ms",
          status: "ok",
          isSlowest: true,
          model: "claude-3-5-sonnet",
          tokens: "890 / 220",
          cost: "$0.00230",
          input: "Generate SQL to answer user request using attached schema.",
          output: "DELETE FROM staging_orders WHERE is_test = true;\nSELECT SUM(total_cents)/100.0 FROM orders;",
          metadata: { provider: "anthropic", ttft_ms: "210 ms", finish_reason: "end_turn" },
          costBreakdown: [
            ["Prompt: 890 tok", "$0.00110"],
            ["Completion: 220 tok", "$0.00120"],
          ],
        },
        {
          id: "t3_s4",
          name: "sql_guardrail_check",
          kind: "error",
          kindLabel: "ERROR",
          depth: 1,
          startPct: 85,
          widthPct: 13,
          startMs: 799,
          durationMs: 122,
          durationText: "error",
          status: "error",
          model: "sqlglot-ast",
          tokens: "—",
          cost: "$0.00000",
          input: "DELETE FROM staging_orders WHERE is_test = true;",
          output:
            "GuardrailViolation: Disallowed AST node `exp.Delete` detected.\nOnly read-only SELECT statements are permitted on analyst role.",
          metadata: { "error.type": "GuardrailViolation", "rule.id": "READ_ONLY_SQL" },
          costBreakdown: [["Local AST check", "$0.00000"]],
        },
      ],
    },
  ];

  const wbState = {
    traceIdx: 0,
    selectedSpanId: TRACES[0].defaultSpanId,
    filter: "all",
    search: "",
    insTab: "io",
    replaying: false,
  };

  const els = {
    traceTabs: document.getElementById("traceTabs"),
    urlText: document.getElementById("wbUrlText"),
    traceName: document.getElementById("wbTraceName"),
    traceStatus: document.getElementById("wbTraceStatus"),
    traceMetrics: document.getElementById("wbTraceMetrics"),
    searchInput: document.getElementById("wbSearchInput"),
    filterGroup: document.getElementById("wbFilterGroup"),
    slowestBtn: document.getElementById("wbSlowestBtn"),
    replayBtn: document.getElementById("wbReplayBtn"),
    spanCount: document.getElementById("wfSpanCount"),
    axis: document.getElementById("wfAxis"),
    rows: document.getElementById("wfRows"),
    propBar: document.getElementById("wfPropBar"),
    propLegend: document.getElementById("wfPropLegend"),
    insName: document.getElementById("insName"),
    insKind: document.getElementById("insKind"),
    insTiming: document.getElementById("insTiming"),
    insKpis: document.getElementById("insKpis"),
    insTabs: document.getElementById("insTabs"),
    insBody: document.getElementById("insBody"),
  };

  function getActiveTrace() {
    return TRACES[wbState.traceIdx];
  }

  function spanMatches(span) {
    if (wbState.filter !== "all") {
      if (wbState.filter === "error" && span.status !== "error" && span.kind !== "error") return false;
      if (wbState.filter === "llm" && span.kind !== "llm") return false;
      if (wbState.filter === "retrieval" && span.kind !== "retrieval" && span.kind !== "embedding") return false;
    }
    const q = wbState.search.trim().toLowerCase();
    if (!q) return true;
    const hay = `${span.name} ${span.model} ${span.kindLabel} ${span.input} ${span.output}`.toLowerCase();
    return hay.includes(q);
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function renderTraceTabs() {
    els.traceTabs.innerHTML = TRACES.map((t, idx) => {
      const dotColor = t.status === "error" ? "var(--span-error)" : "var(--ok)";
      const active = idx === wbState.traceIdx ? "is-active" : "";
      return `
        <button type="button" role="tab" aria-selected="${idx === wbState.traceIdx}" class="wb-trace-tab ${active}" data-trace-idx="${idx}">
          <span class="wb-trace-tab__dot" style="background:${dotColor};"></span>
          <span>${escapeHtml(t.name)}</span>
          <span class="wb-trace-tab__id">#${escapeHtml(t.id)}</span>
        </button>
      `;
    }).join("");

    els.traceTabs.querySelectorAll("[data-trace-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-trace-idx"));
        wbState.traceIdx = idx;
        wbState.selectedSpanId = TRACES[idx].defaultSpanId;
        wbState.filter = "all";
        wbState.search = "";
        els.searchInput.value = "";
        syncFilterButtons();
        renderWorkbench();
      });
    });
  }

  function syncFilterButtons() {
    els.filterGroup.querySelectorAll("[data-filter]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-filter") === wbState.filter);
    });
  }

  function renderProportionBar(trace) {
    const childSpans = trace.spans.filter((s) => s.depth > 0);
    const groups = [
      { key: "llm", label: "LLM", color: "var(--span-llm)", ms: 0 },
      { key: "retrieval", label: "Retrieval", color: "var(--span-retrieval)", ms: 0 },
      { key: "embedding", label: "Embed", color: "var(--span-embed)", ms: 0 },
      { key: "retry", label: "Tool/Retry", color: "var(--span-retry)", ms: 0 },
      { key: "error", label: "Error", color: "var(--span-error)", ms: 0 },
      { key: "root", label: "Prompt", color: "var(--span-root)", ms: 0 },
    ];
    let sum = 0;
    childSpans.forEach((s) => {
      const g = groups.find((x) => x.key === s.kind) || groups[groups.length - 1];
      g.ms += s.durationMs;
      sum += s.durationMs;
    });
    const activeGroups = groups.filter((g) => g.ms > 0);
    els.propBar.innerHTML = activeGroups
      .map((g) => `<div class="wb-proportion__seg" style="width:${((g.ms / sum) * 100).toFixed(1)}%; background:${g.color};"></div>`)
      .join("");
    els.propLegend.innerHTML = activeGroups
      .map(
        (g) => `
          <span class="wb-legend-item">
            <span class="wf-swatch" style="background:${g.color};"></span>
            <span>${g.label} ${Math.round((g.ms / sum) * 100)}%</span>
          </span>
        `
      )
      .join("");
  }

  function renderInspector(trace) {
    const span = trace.spans.find((s) => s.id === wbState.selectedSpanId) || trace.spans[0];
    if (!span) return;
    const pct = ((span.durationMs / trace.totalMs) * 100).toFixed(1);
    const endMs = span.startMs + span.durationMs;

    els.insName.textContent = span.name;
    els.insKind.textContent = span.kindLabel;
    els.insKind.style.color = COLOR_MAP[span.kind] || "var(--ink-secondary)";
    els.insTiming.textContent = `+${span.startMs.toLocaleString()} ms → ${endMs.toLocaleString()} ms · ${pct}% of trace`;

    els.insKpis.innerHTML = `
      <div class="ins-kpi">
        <span class="ins-kpi__label">Model / Target</span>
        <span class="ins-kpi__val">${escapeHtml(span.model)}</span>
      </div>
      <div class="ins-kpi">
        <span class="ins-kpi__label">Tokens</span>
        <span class="ins-kpi__val">${escapeHtml(span.tokens)}</span>
      </div>
      <div class="ins-kpi">
        <span class="ins-kpi__label">Span Cost</span>
        <span class="ins-kpi__val">${escapeHtml(span.cost)}</span>
      </div>
    `;

    if (wbState.insTab === "io") {
      const outClass = span.status === "error" ? "ins-code ins-code--error" : "ins-code";
      const outLabel = span.status === "error" ? "Exception & Recovery" : "Output";
      els.insBody.innerHTML = `
        <div>
          <div class="ins-block__label"><span>Input</span><span>${escapeHtml(span.durationText)}</span></div>
          <pre class="ins-code">${escapeHtml(span.input)}</pre>
        </div>
        <div>
          <div class="ins-block__label"><span>${outLabel}</span><span>${span.status.toUpperCase()}</span></div>
          <pre class="${outClass}">${escapeHtml(span.output)}</pre>
        </div>
      `;
    } else if (wbState.insTab === "meta") {
      const rows = Object.entries(span.metadata)
        .map(
          ([k, v]) => `
            <div class="ins-kv">
              <span class="ins-kv__k">${escapeHtml(k)}</span>
              <span class="ins-kv__v">${escapeHtml(v)}</span>
            </div>
          `
        )
        .join("");
      els.insBody.innerHTML = `
        <div>
          <div class="ins-block__label"><span>Span Attributes</span><span>${Object.keys(span.metadata).length} keys</span></div>
          <div class="ins-kv-list">${rows}</div>
        </div>
      `;
    } else {
      const rows = span.costBreakdown
        .map(
          ([k, v]) => `
            <div class="ins-kv">
              <span class="ins-kv__k">${escapeHtml(k)}</span>
              <span class="ins-kv__v">${escapeHtml(v)}</span>
            </div>
          `
        )
        .join("");
      els.insBody.innerHTML = `
        <div>
          <div class="ins-block__label"><span>Cost Accounting</span><span>USD</span></div>
          <div class="ins-kv-list">${rows}</div>
        </div>
      `;
    }
  }

  function renderWorkbench() {
    const trace = getActiveTrace();
    renderTraceTabs();

    els.urlText.textContent = `anvil.local/traces/${trace.id}`;
    els.traceName.textContent = trace.name;
    els.traceStatus.textContent = trace.status;
    els.traceStatus.className = `status-badge ${trace.status === "error" ? "status-badge--error" : "status-badge--ok"}`;
    els.traceMetrics.innerHTML = `
      <span>${escapeHtml(trace.durationLabel)}</span>
      <span class="wb-metrics__sep">·</span>
      <span>${escapeHtml(trace.costLabel)}</span>
      <span class="wb-metrics__sep">·</span>
      <span>${escapeHtml(trace.tokensLabel)}</span>
    `;

    const slowest = trace.spans.find((s) => s.isSlowest) || trace.spans[trace.spans.length - 1];
    els.slowestBtn.textContent = `Slowest: ${slowest.name}`;

    els.axis.innerHTML = trace.ticks
      .map((t) => `<span class="wf-axis__tick">${escapeHtml(t)}</span>`)
      .join("");

    const matchedSpans = trace.spans.filter(spanMatches);
    const filtering = wbState.filter !== "all" || wbState.search.trim().length > 0;
    els.spanCount.textContent = filtering
      ? `${matchedSpans.length} / ${trace.spans.length} SPANS`
      : `${trace.spans.length} SPANS`;

    if (matchedSpans.length === 0) {
      els.rows.innerHTML = `<div class="wf-empty">No spans match the current filter. Press Esc or click "All" to reset.</div>`;
    } else {
      if (!matchedSpans.some((s) => s.id === wbState.selectedSpanId)) {
        wbState.selectedSpanId = matchedSpans[0].id;
      }

      els.rows.innerHTML = trace.spans
        .map((span, idx) => {
          const isMatch = spanMatches(span);
          const isSelected = span.id === wbState.selectedSpanId;
          const depthClass = span.depth === 2 ? "wf-label--d2" : span.depth === 1 ? "wf-label--d1" : "";
          const branch = span.depth === 2 ? "└" : span.depth === 1 ? "├" : "";
          const rowMods = [
            isSelected ? "is-selected" : "",
            !isMatch ? "is-dimmed" : "",
            span.status === "error" ? "wf-row--error" : "",
            span.isSlowest ? "wf-row--slowest" : "",
          ]
            .filter(Boolean)
            .join(" ");

          const barMods = [
            span.depth === 0 ? "wf-bar--root" : "",
            span.isSlowest ? "wf-bar--slowest" : "",
            wbState.replaying ? "is-replaying" : "",
          ]
            .filter(Boolean)
            .join(" ");

          const delay = wbState.replaying ? `animation-delay: ${idx * 75}ms;` : "";
          const color = COLOR_MAP[span.kind] || "var(--span-root)";

          return `
            <button type="button" role="option" aria-selected="${isSelected}" class="wf-row ${rowMods}" data-span-id="${span.id}">
              <span class="wf-label ${depthClass}" title="${escapeHtml(span.name)}">
                ${branch ? `<span class="wf-tree-branch" aria-hidden="true">${branch}</span>` : ""}
                <span class="wf-swatch" style="background:${color};"></span>
                <span class="wf-name">${escapeHtml(span.name)}</span>
                ${span.isSlowest ? `<span class="wf-slow-tag">slowest</span>` : ""}
              </span>
              <span class="wf-track">
                <span class="wf-bar ${barMods}" style="left:${span.startPct}%; width:${span.widthPct}%; background:${color}; ${delay}"></span>
              </span>
              <span class="wf-dur">${escapeHtml(span.durationText)}</span>
            </button>
          `;
        })
        .join("");

      els.rows.querySelectorAll("[data-span-id]").forEach((rowBtn) => {
        rowBtn.addEventListener("click", () => {
          wbState.selectedSpanId = rowBtn.getAttribute("data-span-id");
          wbState.replaying = false;
          renderWorkbench();
        });
      });
    }

    renderProportionBar(trace);
    renderInspector(trace);
  }

  // Filter buttons
  els.filterGroup.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      wbState.filter = btn.getAttribute("data-filter");
      wbState.replaying = false;
      syncFilterButtons();
      renderWorkbench();
    });
  });

  // Search input
  els.searchInput.addEventListener("input", (e) => {
    wbState.search = e.target.value;
    wbState.replaying = false;
    renderWorkbench();
  });

  // Slowest span shortcut
  els.slowestBtn.addEventListener("click", () => {
    const trace = getActiveTrace();
    const slowest = trace.spans.find((s) => s.isSlowest) || trace.spans[trace.spans.length - 1];
    wbState.filter = "all";
    wbState.search = "";
    els.searchInput.value = "";
    syncFilterButtons();
    wbState.selectedSpanId = slowest.id;
    wbState.replaying = false;
    renderWorkbench();
  });

  // Replay timeline animation
  els.replayBtn.addEventListener("click", () => {
    wbState.replaying = false;
    renderWorkbench();
    window.requestAnimationFrame(() => {
      wbState.replaying = true;
      renderWorkbench();
    });
  });

  // Inspector sub-tabs
  els.insTabs.querySelectorAll("[data-instab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      wbState.insTab = tab.getAttribute("data-instab");
      els.insTabs.querySelectorAll("[data-instab]").forEach((t) => {
        const active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      renderInspector(getActiveTrace());
    });
  });

  // Global keyboard shortcut: "/" focuses span search, "Escape" resets search
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
      e.preventDefault();
      els.searchInput.focus();
      els.searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
    } else if (e.key === "Escape" && document.activeElement === els.searchInput) {
      els.searchInput.value = "";
      wbState.search = "";
      els.searchInput.blur();
      renderWorkbench();
    }
  });

  // Capability #4 jump filter chips
  document.querySelectorAll("[data-jump-filter]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const targetTrace = chip.getAttribute("data-jump-trace");
      const targetFilter = chip.getAttribute("data-jump-filter");
      const idx = TRACES.findIndex((t) => t.key === targetTrace);
      if (idx >= 0) {
        wbState.traceIdx = idx;
      }
      wbState.filter = targetFilter || "all";
      wbState.search = "";
      els.searchInput.value = "";
      wbState.replaying = false;
      syncFilterButtons();
      renderWorkbench();
      document.getElementById("workbench").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  /* ------------------------------------------------------------------------
     3. Capability #3 — Kill-Safe SDK Outage Simulator
     ------------------------------------------------------------------------ */
  const ks = {
    offline: false,
    buffered: 0,
    drained: 142,
    timer: null,
    led: document.getElementById("ksLed"),
    stateText: document.getElementById("ksStateText"),
    toggleBtn: document.getElementById("ksToggleBtn"),
    bufferedEl: document.getElementById("ksBuffered"),
    drainedEl: document.getElementById("ksDrained"),
  };

  function updateKillSafeUI() {
    ks.bufferedEl.textContent = String(ks.buffered);
    ks.drainedEl.textContent = String(ks.drained);
    ks.bufferedEl.classList.toggle("killsafe-meter__v--warn", ks.buffered > 0);
  }

  function startKillSafeLoop() {
    if (ks.timer) window.clearInterval(ks.timer);
    ks.timer = window.setInterval(() => {
      if (ks.offline) {
        ks.buffered = Math.min(ks.buffered + Math.floor(Math.random() * 3) + 1, 99);
        updateKillSafeUI();
      } else if (ks.buffered > 0) {
        const batch = Math.min(ks.buffered, 4);
        ks.buffered -= batch;
        ks.drained += batch;
        ks.stateText.textContent = ks.buffered > 0 ? "Reconnected · draining..." : "Collector reachable";
        ks.led.className = ks.buffered > 0 ? "status-led status-led--amber" : "status-led";
        updateKillSafeUI();
      } else {
        ks.drained += 1;
        updateKillSafeUI();
      }
    }, 950);
  }

  if (ks.toggleBtn) {
    ks.toggleBtn.addEventListener("click", () => {
      ks.offline = !ks.offline;
      ks.toggleBtn.classList.toggle("is-offline", ks.offline);
      if (ks.offline) {
        ks.toggleBtn.textContent = "Reconnect collector";
        ks.stateText.textContent = "Anvil offline · buffering";
        ks.led.className = "status-led status-led--ember";
      } else {
        ks.toggleBtn.textContent = "Simulate outage";
        ks.stateText.textContent = ks.buffered > 0 ? "Reconnected · draining..." : "Collector reachable";
        ks.led.className = ks.buffered > 0 ? "status-led status-led--amber" : "status-led";
      }
    });
    startKillSafeLoop();
  }

  /* ------------------------------------------------------------------------
     4. Instrumentation / SDK Code Studio (Preserving exact original app.py)
     ------------------------------------------------------------------------ */
  const SDK_SNIPPETS = {
    python: {
      meta: "Python · anvil-sdk",
      hint: "Hover highlighted lines to inspect emitted spans",
      raw: `from anvil_sdk import Anvil, observe

anvil = Anvil(api_key="ak_...")

@observe(anvil, name="answer_question")
def answer(q: str) -> str:
    docs = retriever.search(q)      # retrieval span
    return llm.invoke(prompt(docs)) # llm span, tokens + cost`,
      lines: [
        {
          html: `<span class="tok-kw">from</span> anvil_sdk <span class="tok-kw">import</span> <span class="tok-cls">Anvil</span>, observe`,
        },
        { html: `` },
        {
          html: `anvil <span class="tok-op">=</span> <span class="tok-cls">Anvil</span>(api_key<span class="tok-op">=</span><span class="tok-str">"ak_..."</span>)`,
        },
        { html: `` },
        {
          emit: "root",
          html: `<span class="tok-fn">@observe</span>(anvil, name<span class="tok-op">=</span><span class="tok-str">"answer_question"</span>)`,
        },
        {
          emit: "root",
          html: `<span class="tok-kw">def</span> <span class="tok-fn">answer</span>(q: <span class="tok-cls">str</span>) <span class="tok-op">-&gt;</span> <span class="tok-cls">str</span>:`,
        },
        {
          emit: "retrieval",
          html: `    docs <span class="tok-op">=</span> retriever.<span class="tok-fn">search</span>(q)      <span class="tok-cmt"># retrieval span</span>`,
        },
        {
          emit: "llm",
          html: `    <span class="tok-kw">return</span> llm.<span class="tok-fn">invoke</span>(<span class="tok-fn">prompt</span>(docs)) <span class="tok-cmt"># llm span, tokens + cost</span>`,
        },
      ],
      emits: [
        { key: "root", label: "ROOT · answer_question", color: "var(--span-root)" },
        { key: "retrieval", label: "RETRIEVAL · vector_search", color: "var(--span-retrieval)" },
        { key: "llm", label: "LLM · gpt-4o · tokens + $", color: "var(--span-llm)" },
      ],
    },
    langchain: {
      meta: "Python · LangChain callback handler",
      hint: "Drop-in callback — no chain rewrites required",
      raw: `from anvil_sdk import Anvil
from anvil_sdk.langchain import AnvilCallbackHandler

anvil = Anvil(api_key="ak_...")
handler = AnvilCallbackHandler(anvil, trace_name="answer_question")

result = qa_chain.invoke(
    {"question": q},
    config={"callbacks": [handler]}, # auto-captures every step
)`,
      lines: [
        { html: `<span class="tok-kw">from</span> anvil_sdk <span class="tok-kw">import</span> <span class="tok-cls">Anvil</span>` },
        { html: `<span class="tok-kw">from</span> anvil_sdk.langchain <span class="tok-kw">import</span> <span class="tok-cls">AnvilCallbackHandler</span>` },
        { html: `` },
        { html: `anvil <span class="tok-op">=</span> <span class="tok-cls">Anvil</span>(api_key<span class="tok-op">=</span><span class="tok-str">"ak_..."</span>)` },
        {
          emit: "root",
          html: `handler <span class="tok-op">=</span> <span class="tok-cls">AnvilCallbackHandler</span>(anvil, trace_name<span class="tok-op">=</span><span class="tok-str">"answer_question"</span>)`,
        },
        { html: `` },
        { html: `result <span class="tok-op">=</span> qa_chain.<span class="tok-fn">invoke</span>(` },
        { html: `    {<span class="tok-str">"question"</span>: q},` },
        {
          emit: "llm",
          html: `    config<span class="tok-op">=</span>{<span class="tok-str">"callbacks"</span>: [handler]}, <span class="tok-cmt"># auto-captures every step</span>`,
        },
        { html: `)` },
      ],
      emits: [
        { key: "root", label: "CHAIN · answer_question", color: "var(--span-root)" },
        { key: "llm", label: "ALL RETRIEVER + LLM SPANS", color: "var(--span-llm)" },
      ],
    },
    typescript: {
      meta: "TypeScript · kill-safe async buffer",
      hint: "Zero impact on request latency if collector is offline",
      raw: `import { Anvil, observe } from "@anvil-ai/sdk";

const anvil = new Anvil({ apiKey: process.env.ANVIL_API_KEY });

export const answer = observe(anvil, "answer_question", async (q: string) => {
  const docs = await retriever.search(q);    // nested retrieval span
  return await llm.complete(buildPrompt(docs)); // llm span + cost
});`,
      lines: [
        { html: `<span class="tok-kw">import</span> { <span class="tok-cls">Anvil</span>, observe } <span class="tok-kw">from</span> <span class="tok-str">"@anvil-ai/sdk"</span>;` },
        { html: `` },
        { html: `<span class="tok-kw">const</span> anvil <span class="tok-op">=</span> <span class="tok-kw">new</span> <span class="tok-cls">Anvil</span>({ apiKey: process.env.ANVIL_API_KEY });` },
        { html: `` },
        {
          emit: "root",
          html: `<span class="tok-kw">export const</span> answer <span class="tok-op">=</span> <span class="tok-fn">observe</span>(anvil, <span class="tok-str">"answer_question"</span>, <span class="tok-kw">async</span> (q: <span class="tok-cls">string</span>) <span class="tok-op">=&gt;</span> {`,
        },
        {
          emit: "retrieval",
          html: `  <span class="tok-kw">const</span> docs <span class="tok-op">=</span> <span class="tok-kw">await</span> retriever.<span class="tok-fn">search</span>(q);       <span class="tok-cmt">// nested retrieval span</span>`,
        },
        {
          emit: "llm",
          html: `  <span class="tok-kw">return await</span> llm.<span class="tok-fn">complete</span>(<span class="tok-fn">buildPrompt</span>(docs)); <span class="tok-cmt">// llm span + cost</span>`,
        },
        { html: `});` },
      ],
      emits: [
        { key: "root", label: "ROOT · answer_question", color: "var(--span-root)" },
        { key: "retrieval", label: "RETRIEVAL · retriever.search", color: "var(--span-retrieval)" },
        { key: "llm", label: "LLM · llm.complete", color: "var(--span-llm)" },
      ],
    },
    docker: {
      meta: "Shell · MIT self-hosted",
      hint: "FastAPI · Postgres · Redis · Next.js locally",
      raw: `# 1. Clone the open-source repository
git clone https://github.com/nishanroy561/Anvil.git
cd Anvil

# 2. Boot FastAPI, Postgres, Redis, and the Next.js console
docker compose up -d

# 3. Open your private instance
# → http://localhost:3000`,
      lines: [
        { html: `<span class="tok-cmt"># 1. Clone the open-source repository</span>` },
        { html: `git clone https://github.com/nishanroy561/Anvil.git` },
        { html: `cd Anvil` },
        { html: `` },
        { html: `<span class="tok-cmt"># 2. Boot FastAPI, Postgres, Redis, and the Next.js console</span>` },
        { emit: "root", html: `<span class="tok-fn">docker compose up</span> <span class="tok-kw">-d</span>` },
        { html: `` },
        { html: `<span class="tok-cmt"># 3. Open your private instance</span>` },
        { html: `<span class="tok-cmt"># → http://localhost:3000</span>` },
      ],
      emits: [
        { key: "root", label: "LOCAL STACK · http://localhost:3000", color: "var(--ok)" },
      ],
    },
  };

  let activeSdkKey = "python";
  const sdkTabs = document.getElementById("sdkTabs");
  const sdkCodeBlock = document.getElementById("sdkCodeBlock");
  const sdkLangMeta = document.getElementById("sdkLangMeta");
  const sdkHintMeta = document.getElementById("sdkHintMeta");
  const sdkEmitPills = document.getElementById("sdkEmitPills");
  const sdkCopyBtn = document.getElementById("sdkCopyBtn");

  function highlightEmit(emitKey) {
    sdkCodeBlock.querySelectorAll(".code-line").forEach((line) => {
      line.classList.toggle("is-linked", Boolean(emitKey) && line.getAttribute("data-emit") === emitKey);
    });
    sdkEmitPills.querySelectorAll(".emit-pill").forEach((pill) => {
      pill.classList.toggle("is-active", Boolean(emitKey) && pill.getAttribute("data-emit-pill") === emitKey);
    });
  }

  function renderSdkStudio() {
    const spec = SDK_SNIPPETS[activeSdkKey];
    sdkLangMeta.textContent = spec.meta;
    sdkHintMeta.textContent = spec.hint;

    sdkCodeBlock.innerHTML = spec.lines
      .map((line, i) => {
        const emitAttr = line.emit ? ` data-emit="${line.emit}"` : "";
        return `<div class="code-line"${emitAttr}><span class="code-ln">${i + 1}</span><span class="code-text">${line.html || " "}</span></div>`;
      })
      .join("");

    sdkEmitPills.innerHTML = spec.emits
      .map(
        (e) => `
          <button type="button" class="emit-pill" data-emit-pill="${e.key}">
            <span class="wf-swatch" style="background:${e.color};"></span>
            <span>${escapeHtml(e.label)}</span>
          </button>
        `
      )
      .join("");

    sdkCodeBlock.querySelectorAll("[data-emit]").forEach((line) => {
      const key = line.getAttribute("data-emit");
      line.addEventListener("mouseenter", () => highlightEmit(key));
      line.addEventListener("mouseleave", () => highlightEmit(null));
    });

    sdkEmitPills.querySelectorAll("[data-emit-pill]").forEach((pill) => {
      const key = pill.getAttribute("data-emit-pill");
      pill.addEventListener("mouseenter", () => highlightEmit(key));
      pill.addEventListener("mouseleave", () => highlightEmit(null));
      pill.addEventListener("click", () => highlightEmit(key));
    });
  }

  sdkTabs.querySelectorAll("[data-sdktab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeSdkKey = btn.getAttribute("data-sdktab");
      sdkTabs.querySelectorAll("[data-sdktab]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      renderSdkStudio();
    });
  });

  sdkCopyBtn.addEventListener("click", async () => {
    try {
      await copyText(SDK_SNIPPETS[activeSdkKey].raw);
      sdkCopyBtn.classList.add("is-copied");
      sdkCopyBtn.textContent = "Copied ✓";
      window.setTimeout(() => {
        sdkCopyBtn.classList.remove("is-copied");
        sdkCopyBtn.textContent = "Copy snippet";
      }, 1600);
    } catch {
      // Ignore
    }
  });

  // Initial render
  renderWorkbench();
  renderSdkStudio();
})();

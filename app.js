(() => {
  "use strict";

  const STORAGE_KEY = "subhk_settings_v1";
  const DRAFT_KEY = "subhk_draft_v1";

  // Common Taiwan / Mainland terms -> Hong Kong Traditional Chinese equivalents
  const HK_TERM_MAP = [
    ["軟體", "軟件"],
    ["硬體", "硬件"],
    ["網路", "網絡"],
    ["網際網路", "互聯網"],
    ["螢幕", "熒幕"],
    ["影片", "影片"],
    ["視頻", "影片"],
    ["音頻", "音訊"],
    ["滑鼠", "滑鼠"],
    ["隨身碟", "USB手指"],
    ["光碟", "光碟"],
    ["預設", "預設"],
    ["默認", "預設"],
    ["設定", "設定"],
    ["設置", "設定"],
    ["資料夾", "資料夾"],
    ["文件夾", "資料夾"],
    ["檔案", "檔案"],
    ["記憶體", "記憶體"],
    ["內存", "記憶體"],
    ["伺服器", "伺服器"],
    ["服務器", "伺服器"],
    ["連結", "連結"],
    ["鏈接", "連結"],
    ["界面", "介面"],
    ["介面卡", "介面卡"],
    ["程序", "程式"],
    ["代碼", "程式碼"],
    ["帳號", "戶口"],
    ["賬號", "戶口"],
    ["登入", "登入"],
    ["登錄", "登入"],
    ["登出", "登出"],
    ["刷新", "重新整理"],
    ["緩存", "快取"],
    ["項目", "項目"],
    ["屏幕", "熒幕"],
    ["質量", "質素"],
    ["素質", "質素"],
    ["出租車", "的士"],
    ["計程車", "的士"],
    ["公車", "巴士"],
    ["便利商店", "便利店"],
    ["衛生間", "洗手間"],
    ["馬上", "即刻"],
    ["筆電", "手提電腦"],
    ["筆記型電腦", "手提電腦"],
    ["捷運", "地鐵"],
    ["發票", "收據"],
    ["泡麵", "即食麵"],
    ["便當", "飯盒"],
    ["信息", "訊息"],
    ["通過", "透過"],
    ["聯繫", "聯絡"],
    ["支持", "支援"],
    ["反饋", "意見回饋"],
    ["菜單", "選單"],
    ["窗口", "視窗"],
    ["打印", "列印"],
    ["郵箱", "電郵地址"],
    ["電子郵件", "電郵"],
    ["博客", "網誌"],
    ["部落格", "網誌"],
    ["視頻通話", "視像通話"]
  ];

  // Realistic Japanese sample SRT for instant testing
  const SAMPLE_SRT = `1
00:00:01,200 --> 00:00:03,800
おはようございます！
今日もいい天気ですね。

2
00:00:04,300 --> 00:00:07,600
ほんとに。昨日までずっと雨だったから、
やっと洗濯物が乾くよ。

3
00:00:08,100 --> 00:00:11,400
そうだ、今日の午後の会議のことだけど、
資料の準備はもう終わった？

4
00:00:11,900 --> 00:00:15,200
あ、やばい！まだ最後のグラフを
直してなかったんだ。

5
00:00:15,700 --> 00:00:19,000
大丈夫、私が手伝うから。
コーヒーでも飲んで少し落ち着いて。

6
00:00:19,500 --> 00:00:22,600
さくらさん、本当にありがとう。
助かったよ！

7
00:00:23,200 --> 00:00:26,800
お礼なら、仕事が終わったら
渋谷でラーメンおごってね。

8
00:00:27,300 --> 00:00:30,500
もちろん！部長にも早めに報告して、
今日は定時で上がろう。
`;

  // App state
  const state = {
    cues: [], // { id, index, start, end, startMs, endMs, src, dst, status: 'pending'|'working'|'done'|'error', error }
    fileName: "",
    filter: "all",
    search: "",
    isRunning: false,
    isPaused: false,
    stopRequested: false,
    abortController: null,
    lastBuffer: null,
    lastFile: null
  };

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  const els = {
    btnLoadSample: $("btnLoadSample"),
    btnEmptySample: $("btnEmptySample"),
    btnToggleSettings: $("btnToggleSettings"),
    btnTheme: $("btnTheme"),
    settingsPanel: $("settingsPanel"),
    layout: document.querySelector(".layout"),
    dropZone: $("dropZone"),
    fileInput: $("fileInput"),
    encodingSelect: $("encodingSelect"),
    fileInfo: $("fileInfo"),
    engineSelect: $("engineSelect"),
    geminiConfig: $("geminiConfig"),
    openaiConfig: $("openaiConfig"),
    mymemoryConfig: $("mymemoryConfig"),
    geminiApiKey: $("geminiApiKey"),
    geminiModel: $("geminiModel"),
    openaiBaseUrl: $("openaiBaseUrl"),
    openaiApiKey: $("openaiApiKey"),
    openaiModel: $("openaiModel"),
    styleSelect: $("styleSelect"),
    batchSize: $("batchSize"),
    maxLineChars: $("maxLineChars"),
    hkNormalizeCheck: $("hkNormalizeCheck"),
    preserveBreaksCheck: $("preserveBreaksCheck"),
    contextNote: $("contextNote"),
    glossaryInput: $("glossaryInput"),
    btnTranslate: $("btnTranslate"),
    btnPause: $("btnPause"),
    btnStop: $("btnStop"),
    btnRetryErrors: $("btnRetryErrors"),
    exportMode: $("exportMode"),
    btnCopy: $("btnCopy"),
    btnExport: $("btnExport"),
    bomCheck: $("bomCheck"),
    statTotal: $("statTotal"),
    statDone: $("statDone"),
    statWarn: $("statWarn"),
    statError: $("statError"),
    progressFill: $("progressFill"),
    statusText: $("statusText"),
    searchInput: $("searchInput"),
    filterTabs: document.querySelectorAll(".filter-tabs .tab"),
    btnClearAll: $("btnClearAll"),
    emptyState: $("emptyState"),
    tableWrapper: $("tableWrapper"),
    srtBody: $("srtBody"),
    toast: $("toast")
  };

  let toastTimer = null;
  function showToast(msg, type = "info") {
    els.toast.textContent = msg;
    els.toast.className = `toast ${type}`;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.add("hidden"), 3400);
  }

  // Settings persistence
  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (saved.theme) document.documentElement.dataset.theme = saved.theme;
      updateThemeIcon();
      if (saved.engine) {
        els.engineSelect.value = saved.engine === "google-free" ? "mymemory" : saved.engine;
      }
      if (saved.geminiApiKey) els.geminiApiKey.value = saved.geminiApiKey;
      if (saved.geminiModel) els.geminiModel.value = saved.geminiModel;
      if (saved.openaiBaseUrl) els.openaiBaseUrl.value = saved.openaiBaseUrl;
      if (saved.openaiApiKey) els.openaiApiKey.value = saved.openaiApiKey;
      if (saved.openaiModel) els.openaiModel.value = saved.openaiModel;
      if (saved.style) els.styleSelect.value = saved.style;
      if (saved.batchSize) els.batchSize.value = saved.batchSize;
      if (saved.maxLineChars) els.maxLineChars.value = saved.maxLineChars;
      if (typeof saved.hkNormalize === "boolean") els.hkNormalizeCheck.checked = saved.hkNormalize;
      if (typeof saved.preserveBreaks === "boolean") els.preserveBreaksCheck.checked = saved.preserveBreaks;
      if (saved.contextNote) els.contextNote.value = saved.contextNote;
      if (saved.glossary) els.glossaryInput.value = saved.glossary;
    } catch {
      // Ignore corrupt storage
    }
    syncEnginePanels();
  }

  function saveSettings() {
    const data = {
      theme: document.documentElement.dataset.theme,
      engine: els.engineSelect.value,
      geminiApiKey: els.geminiApiKey.value.trim(),
      geminiModel: els.geminiModel.value.trim() || "gemini-2.5-flash",
      openaiBaseUrl: els.openaiBaseUrl.value.trim() || "https://api.openai.com/v1",
      openaiApiKey: els.openaiApiKey.value.trim(),
      openaiModel: els.openaiModel.value.trim() || "gpt-4o-mini",
      style: els.styleSelect.value,
      batchSize: Math.max(1, Math.min(50, parseInt(els.batchSize.value, 10) || 15)),
      maxLineChars: Math.max(10, Math.min(40, parseInt(els.maxLineChars.value, 10) || 18)),
      hkNormalize: els.hkNormalizeCheck.checked,
      preserveBreaks: els.preserveBreaksCheck.checked,
      contextNote: els.contextNote.value,
      glossary: els.glossaryInput.value
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }

  function saveDraft() {
    try {
      if (!state.cues.length) {
        localStorage.removeItem(DRAFT_KEY);
        return;
      }
      localStorage.setItem(DRAFT_KEY, JSON.stringify({
        fileName: state.fileName,
        cues: state.cues
      }));
    } catch {
      // Ignore quota errors for very large SRTs
    }
  }

  function loadDraft() {
    try {
      const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (draft && Array.isArray(draft.cues) && draft.cues.length) {
        state.fileName = draft.fileName || "draft.srt";
        state.cues = draft.cues.map((c) => ({
          ...c,
          status: c.status === "working" ? "pending" : c.status
        }));
        els.fileInfo.textContent = `已還原上次草稿：${state.fileName}（${state.cues.length} 句）`;
        els.fileInfo.classList.remove("hidden");
        renderAll();
      }
    } catch {
      // Ignore corrupt draft
    }
  }

  function updateThemeIcon() {
    els.btnTheme.textContent = document.documentElement.dataset.theme === "light" ? "🌙" : "☀️";
  }

  function syncEnginePanels() {
    const engine = els.engineSelect.value;
    els.geminiConfig.classList.toggle("hidden", engine !== "gemini");
    els.openaiConfig.classList.toggle("hidden", engine !== "openai");
    els.mymemoryConfig.classList.toggle("hidden", engine !== "mymemory");
  }

  // SRT Parsing & Formatting
  function timecodeToMs(tc) {
    const m = tc.trim().match(/^(\d{2}):(\d{2}):(\d{2})[,.](\d{3})$/);
    if (!m) return 0;
    return (
      parseInt(m[1], 10) * 3600000 +
      parseInt(m[2], 10) * 60000 +
      parseInt(m[3], 10) * 1000 +
      parseInt(m[4], 10)
    );
  }

  function parseSRT(rawText) {
    const text = rawText.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
    if (!text) return [];

    const blocks = text.split(/\n{2,}/);
    const cues = [];
    let autoIndex = 1;

    for (const block of blocks) {
      const lines = block.split("\n");
      if (lines.length < 2) continue;

      let timeLineIdx = -1;
      for (let i = 0; i < Math.min(3, lines.length); i++) {
        if (lines[i].includes("-->")) {
          timeLineIdx = i;
          break;
        }
      }
      if (timeLineIdx === -1) continue;

      const idxText = timeLineIdx > 0 ? lines[timeLineIdx - 1].trim() : String(autoIndex);
      const index = /^\d+$/.test(idxText) ? parseInt(idxText, 10) : autoIndex;
      const [startRaw, endRaw] = lines[timeLineIdx].split("-->").map((s) => s.trim().split(/\s+/)[0]);
      const start = startRaw.replace(".", ",");
      const end = endRaw.replace(".", ",");
      const src = lines.slice(timeLineIdx + 1).join("\n").trim();

      cues.push({
        id: autoIndex,
        index,
        start,
        end,
        startMs: timecodeToMs(start),
        endMs: timecodeToMs(end),
        src,
        dst: "",
        status: "pending",
        error: ""
      });
      autoIndex++;
    }

    return cues;
  }

  function decodeBuffer(buffer, mode) {
    if (mode !== "auto") {
      try {
        return { text: new TextDecoder(mode).decode(buffer), encoding: mode };
      } catch {
        return { text: new TextDecoder("utf-8").decode(buffer), encoding: "utf-8" };
      }
    }

    const bytes = new Uint8Array(buffer);
    if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
      return { text: new TextDecoder("utf-16le").decode(buffer), encoding: "utf-16le" };
    }
    if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
      return { text: new TextDecoder("utf-16be").decode(buffer), encoding: "utf-16be" };
    }

    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
      return { text, encoding: "utf-8" };
    } catch {
      try {
        const text = new TextDecoder("shift_jis").decode(buffer);
        return { text, encoding: "shift_jis" };
      } catch {
        return { text: new TextDecoder("utf-8").decode(buffer), encoding: "utf-8" };
      }
    }
  }

  function applyHkNormalizer(text) {
    if (!els.hkNormalizeCheck.checked || !text) return text;
    let out = text;
    // Longer phrases first
    const sorted = [...HK_TERM_MAP].sort((a, b) => b[0].length - a[0].length);
    for (const [from, to] of sorted) {
      if (from !== to && out.includes(from)) {
        out = out.split(from).join(to);
      }
    }
    return out;
  }

  // Quality metrics for Hong Kong Chinese subtitles
  function getCueQuality(cue) {
    if (!cue.dst) return { warnings: [], cps: 0, maxLine: 0 };
    const maxAllowed = parseInt(els.maxLineChars.value, 10) || 18;
    const plainLines = cue.dst
      .replace(/<[^>]+>/g, "")
      .split("\n")
      .map((l) => l.trim());
    const maxLine = Math.max(0, ...plainLines.map((l) => l.length));
    const totalChars = plainLines.join("").replace(/\s+/g, "").length;
    const durSec = Math.max(0.4, (cue.endMs - cue.startMs) / 1000);
    const cps = totalChars / durSec;

    const warnings = [];
    if (maxLine > maxAllowed) warnings.push(`行長 ${maxLine} 字`);
    if (cps > 12) warnings.push(`偏快 ${cps.toFixed(1)} 字/秒`);
    return { warnings, cps, maxLine };
  }

  // Rendering
  function getFilteredCues() {
    const q = state.search.trim().toLowerCase();
    return state.cues.filter((cue) => {
      if (q && !cue.src.toLowerCase().includes(q) && !cue.dst.toLowerCase().includes(q)) {
        return false;
      }
      if (state.filter === "done") return cue.status === "done";
      if (state.filter === "pending") return cue.status === "pending" || cue.status === "working";
      if (state.filter === "error") return cue.status === "error";
      if (state.filter === "warn") return cue.status === "done" && getCueQuality(cue).warnings.length > 0;
      return true;
    });
  }

  function updateStats() {
    const total = state.cues.length;
    const done = state.cues.filter((c) => c.status === "done").length;
    const warn = state.cues.filter((c) => c.status === "done" && getCueQuality(c).warnings.length > 0).length;
    const err = state.cues.filter((c) => c.status === "error").length;

    els.statTotal.textContent = total;
    els.statDone.textContent = done;
    els.statWarn.textContent = warn;
    els.statError.textContent = err;

    const pct = total ? Math.round(((done + err) / total) * 100) : 0;
    els.progressFill.style.width = `${pct}%`;

    const hasCues = total > 0;
    els.btnTranslate.disabled = !hasCues || state.isRunning;
    els.btnCopy.disabled = !hasCues;
    els.btnExport.disabled = !hasCues;
    els.btnClearAll.disabled = !hasCues || state.isRunning;
    els.btnRetryErrors.classList.toggle("hidden", err === 0 || state.isRunning);
  }

  function renderTable() {
    const hasCues = state.cues.length > 0;
    els.emptyState.classList.toggle("hidden", hasCues);
    els.tableWrapper.classList.toggle("hidden", !hasCues);
    if (!hasCues) {
      els.srtBody.innerHTML = "";
      return;
    }

    const filtered = getFilteredCues();
    const frag = document.createDocumentFragment();

    for (const cue of filtered) {
      const tr = document.createElement("tr");
      const quality = getCueQuality(cue);
      if (cue.status === "error") tr.classList.add("row-error");
      else if (cue.status === "working") tr.classList.add("row-working");
      else if (quality.warnings.length > 0) tr.classList.add("row-warn");

      const durSec = ((cue.endMs - cue.startMs) / 1000).toFixed(1);

      const tdIdx = document.createElement("td");
      tdIdx.className = "cell-idx";
      tdIdx.textContent = cue.index;

      const tdTime = document.createElement("td");
      tdTime.className = "cell-time";
      tdTime.innerHTML = `${cue.start.replace(",", ".")}<br>${cue.end.replace(",", ".")}<br><span class="cell-dur">${durSec}s</span>`;

      const tdSrc = document.createElement("td");
      tdSrc.className = "cell-src";
      tdSrc.textContent = cue.src;

      const tdDst = document.createElement("td");
      const ta = document.createElement("textarea");
      ta.className = "dst-input";
      ta.rows = Math.max(2, cue.src.split("\n").length);
      ta.value = cue.dst;
      ta.placeholder = cue.status === "working" ? "翻譯中…" : "等待翻譯或手動輸入…";
      ta.addEventListener("input", () => {
        cue.dst = ta.value;
        cue.status = ta.value.trim() ? "done" : "pending";
        cue.error = "";
        updateRowBadges(tr, tdActBadges, cue);
        updateStats();
        saveDraft();
      });
      tdDst.appendChild(ta);

      const tdAct = document.createElement("td");
      const tdActBadges = document.createElement("div");
      tdActBadges.className = "meta-badges";
      tdAct.appendChild(tdActBadges);

      const actions = document.createElement("div");
      actions.className = "row-actions";

      const btnRetrans = document.createElement("button");
      btnRetrans.className = "btn btn-ghost btn-sm";
      btnRetrans.type = "button";
      btnRetrans.textContent = "重譯";
      btnRetrans.disabled = state.isRunning;
      btnRetrans.addEventListener("click", () => retranslateSingleCue(cue));

      actions.appendChild(btnRetrans);
      tdAct.appendChild(actions);

      updateRowBadges(tr, tdActBadges, cue);

      tr.append(tdIdx, tdTime, tdSrc, tdDst, tdAct);
      frag.appendChild(tr);
    }

    els.srtBody.innerHTML = "";
    els.srtBody.appendChild(frag);
  }

  function updateRowBadges(tr, container, cue) {
    const quality = getCueQuality(cue);
    tr.classList.remove("row-error", "row-warn", "row-working");
    container.innerHTML = "";

    if (cue.status === "working") {
      tr.classList.add("row-working");
      container.appendChild(makeBadge("翻譯中…", "working"));
    } else if (cue.status === "error") {
      tr.classList.add("row-error");
      container.appendChild(makeBadge(cue.error ? "失敗" : "錯誤", "err", cue.error));
    } else if (cue.status === "done") {
      if (quality.warnings.length) {
        tr.classList.add("row-warn");
        for (const w of quality.warnings) {
          container.appendChild(makeBadge(w, "warn"));
        }
      } else {
        container.appendChild(makeBadge("OK", "ok"));
      }
    } else {
      container.appendChild(makeBadge("未翻譯", ""));
    }
  }

  function makeBadge(text, cls, title = "") {
    const span = document.createElement("span");
    span.className = `mini-badge ${cls}`.trim();
    span.textContent = text;
    if (title) span.title = title;
    return span;
  }

  function renderAll() {
    updateStats();
    renderTable();
  }

  // Translation Prompt Builder
  function buildSystemPrompt() {
    const style = els.styleSelect.value;
    const maxLine = parseInt(els.maxLineChars.value, 10) || 18;
    const preserveBreaks = els.preserveBreaksCheck.checked;
    const contextNote = els.contextNote.value.trim();
    const glossary = els.glossaryInput.value.trim();

    let styleInstruction = "";
    if (style === "hk-cantonese") {
      styleInstruction =
        "使用自然、道地嘅香港廣東話口語翻譯（例如適當使用：佢、咗、嘅、唔、喺、畀、啲、冇、咁、啦、喇、嘛、咩、幾、好唔好等），切合角色語氣與情緒，避免過度生硬書面語或內地／台灣用語。";
    } else if (style === "hk-hybrid") {
      styleInstruction =
        "採用香港常用混合字幕風格：旁白、新聞、正式場合或敬語較強的句子用「港式書面語」；日常對話、吐槽或輕鬆交流則自然帶入「香港廣東話口語」，保持整體順暢易讀。";
    } else {
      styleInstruction =
        "使用標準、自然流暢的香港繁體中文書面語（zh-HK），嚴格遵守香港字幕習慣與詞彙（例如：軟件、硬件、網絡、熒幕、影片、戶口、質素、即刻、的士、巴士、透過、聯絡、支援），避免簡體字、內地用語或台灣慣用詞。";
    }

    const parts = [
      "你是一位專業的香港影視字幕翻譯員，擅長將日文字幕（.srt）翻譯成香港繁體中文（zh-HK）。",
      styleInstruction,
      `字幕排版要求：每行盡量不超過 ${maxLine} 個中文字；譯文須簡潔有力、方便觀眾閱讀。`,
      preserveBreaks
        ? "若原文有多行，盡量保持相應的換行（\\n）節奏；若譯文很短可合併為一行。"
        : "可視乎語氣自由調整換行（最多兩行）。",
      "必須保留原文中的時間/語氣標籤（例如 <i>、</i> 或 ♪），不要擅自增減字幕句數或合併不同 id 的字幕。",
      '輸出格式要求：只回傳合法 JSON 物件，結構必須為 {"translations":[{"id":數字,"text":"譯文"}]}，不要包含任何額外說明或 markdown 程式碼區塊。'
    ];

    if (contextNote) {
      parts.push(`作品類型／語氣備註：${contextNote}`);
    }
    if (glossary) {
      parts.push(`必須嚴格遵守以下人名／專有名詞詞彙表：\n${glossary}`);
    }

    return parts.join("\n\n");
  }

  function extractJsonObject(raw) {
    const cleaned = raw.trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/i, "").trim();
    try {
      return JSON.parse(cleaned);
    } catch {
      const start = cleaned.indexOf("{");
      const end = cleaned.lastIndexOf("}");
      if (start !== -1 && end > start) {
        return JSON.parse(cleaned.slice(start, end + 1));
      }
      throw new Error("AI 回傳格式並非有效 JSON");
    }
  }

  // Translation Engines
  async function translateBatchGemini(items, signal) {
    const apiKey = els.geminiApiKey.value.trim();
    if (!apiKey) throw new Error("請先輸入 Gemini API Key");
    const model = els.geminiModel.value.trim() || "gemini-2.5-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    const payload = {
      system_instruction: {
        parts: [{ text: buildSystemPrompt() }]
      },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `請翻譯以下日文字幕陣列，保留每個項目的 id：\n${JSON.stringify(items)}`
            }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.3,
        responseMimeType: "application/json"
      }
    };

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify(payload),
      signal
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Gemini API 錯誤 (${res.status})：${errBody.slice(0, 180)}`);
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = extractJsonObject(text);
    if (!Array.isArray(parsed.translations)) {
      throw new Error("Gemini 回傳缺少 translations 陣列");
    }
    return parsed.translations;
  }

  async function translateBatchOpenAI(items, signal) {
    const baseUrl = (els.openaiBaseUrl.value.trim() || "https://api.openai.com/v1").replace(/\/+$/, "");
    const apiKey = els.openaiApiKey.value.trim();
    const model = els.openaiModel.value.trim() || "gpt-4o-mini";

    const headers = { "Content-Type": "application/json" };
    if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;

    const body = {
      model,
      temperature: 0.3,
      messages: [
        { role: "system", content: buildSystemPrompt() },
        {
          role: "user",
          content: `請翻譯以下日文字幕陣列，只回傳 JSON：\n${JSON.stringify(items)}`
        }
      ]
    };

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`API 錯誤 (${res.status})：${errBody.slice(0, 180)}`);
    }

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content || "";
    const parsed = extractJsonObject(content);
    if (!Array.isArray(parsed.translations)) {
      throw new Error("模型回傳缺少 translations 陣列");
    }
    return parsed.translations;
  }

  async function translateBatchMyMemory(items, signal) {
    const results = [];
    for (const item of items) {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(item.text)}&langpair=ja|zh-HK`;
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error(`MyMemory 翻譯請求失敗 (${res.status})`);
      const data = await res.json();
      if (data?.responseStatus && Number(data.responseStatus) !== 200) {
        throw new Error(`MyMemory 翻譯錯誤：${data.responseDetails || data.responseStatus}`);
      }
      const translated = String(data?.responseData?.translatedText || "").trim();
      if (!translated) {
        throw new Error("MyMemory 未回傳譯文");
      }
      results.push({ id: item.id, text: translated });
    }
    return results;
  }

  async function translateBatch(batchCues, signal) {
    const items = batchCues.map((c) => ({ id: c.id, text: c.src }));
    const engine = els.engineSelect.value;
    if (engine === "gemini") return translateBatchGemini(items, signal);
    if (engine === "openai") return translateBatchOpenAI(items, signal);
    return translateBatchMyMemory(items, signal);
  }

  // Translation Runner
  async function runTranslation(targetCues) {
    if (state.isRunning || !targetCues.length) return;
    saveSettings();

    const engine = els.engineSelect.value;
    if (engine === "gemini" && !els.geminiApiKey.value.trim()) {
      showToast("請先在左側輸入 Gemini API Key，或切換至「MyMemory 翻譯（免 Key）」", "error");
      els.geminiApiKey.focus();
      return;
    }

    state.isRunning = true;
    state.isPaused = false;
    state.stopRequested = false;
    state.abortController = new AbortController();

    els.btnTranslate.disabled = true;
    els.btnPause.classList.remove("hidden");
    els.btnPause.textContent = "暫停";
    els.btnStop.classList.remove("hidden");
    els.btnRetryErrors.classList.add("hidden");
    els.btnClearAll.disabled = true;

    const batchSize =
      engine === "mymemory"
        ? Math.min(4, parseInt(els.batchSize.value, 10) || 4)
        : Math.max(1, Math.min(50, parseInt(els.batchSize.value, 10) || 15));

    let completed = 0;
    let failed = 0;

    try {
      for (let i = 0; i < targetCues.length; i += batchSize) {
        while (state.isPaused && !state.stopRequested) {
          els.statusText.textContent = `已暫停（已完成 ${completed}/${targetCues.length} 句）`;
          await new Promise((r) => setTimeout(r, 200));
        }
        if (state.stopRequested) break;

        const batch = targetCues.slice(i, i + batchSize);
        batch.forEach((c) => {
          c.status = "working";
          c.error = "";
        });
        els.statusText.textContent = `正在翻譯第 ${i + 1}–${Math.min(i + batch.length, targetCues.length)} 句（共 ${targetCues.length} 句）…`;
        renderAll();

        try {
          const translatedList = await translateBatch(batch, state.abortController.signal);
          const map = new Map(translatedList.map((item) => [Number(item.id), String(item.text || "").trim()]));

          for (const cue of batch) {
            if (map.has(cue.id)) {
              cue.dst = applyHkNormalizer(map.get(cue.id));
              cue.status = "done";
              cue.error = "";
              completed++;
            } else {
              cue.status = "error";
              cue.error = "模型未回傳此句譯文";
              failed++;
            }
          }
        } catch (err) {
          if (err.name === "AbortError") break;
          for (const cue of batch) {
            cue.status = "error";
            cue.error = err.message || "翻譯失敗";
            failed++;
          }
          showToast(err.message || "翻譯批次失敗", "error");
        }

        saveDraft();
        renderAll();
      }
    } finally {
      state.isRunning = false;
      state.isPaused = false;
      state.abortController = null;
      els.btnPause.classList.add("hidden");
      els.btnStop.classList.add("hidden");
      renderAll();

      if (state.stopRequested) {
        els.statusText.textContent = `已停止（本次完成 ${completed} 句，失敗 ${failed} 句）`;
      } else if (failed > 0) {
        els.statusText.textContent = `完成翻譯：成功 ${completed} 句，失敗 ${failed} 句（可按「重試失敗句」）`;
      } else {
        els.statusText.textContent = `翻譯完成！成功翻譯 ${completed} 句，可校對或下載 .srt。`;
        showToast(`翻譯完成，共 ${completed} 句`, "success");
      }
    }
  }

  async function retranslateSingleCue(cue) {
    if (state.isRunning) return;
    await runTranslation([cue]);
  }

  // Export Helpers
  function buildOutputContent(mode) {
    if (mode === "txt") {
      return state.cues
        .map((c) => `[${c.index}] ${c.start} --> ${c.end}\nJP: ${c.src}\nHK: ${c.dst || ""}`)
        .join("\n\n");
    }

    return state.cues
      .map((c) => {
        const hk = (c.dst || "").trim();
        let body = hk || c.src;
        if (mode === "bilingual-hk-jp") {
          body = hk ? `${hk}\n${c.src}` : c.src;
        } else if (mode === "bilingual-jp-hk") {
          body = hk ? `${c.src}\n${hk}` : c.src;
        }
        return `${c.index}\n${c.start} --> ${c.end}\n${body}`;
      })
      .join("\n\n") + "\n";
  }

  function getExportFileName(mode) {
    const base = (state.fileName || "subtitle.srt").replace(/\.[^.]+$/, "");
    if (mode === "txt") return `${base}.zh-HK.txt`;
    if (mode === "hk-only") return `${base}.zh-HK.srt`;
    return `${base}.bilingual.zh-HK.srt`;
  }

  function downloadOutput() {
    const mode = els.exportMode.value;
    const content = buildOutputContent(mode);
    const bom = els.bomCheck.checked ? "\uFEFF" : "";
    const blob = new Blob([bom + content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = getExportFileName(mode);
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`已下載 ${a.download}`, "success");
  }

  async function copyOutput() {
    const mode = els.exportMode.value;
    const content = buildOutputContent(mode);
    try {
      await navigator.clipboard.writeText(content);
      showToast("已複製到剪貼簿", "success");
    } catch {
      showToast("無法存取剪貼簿，請改用下載檔案", "error");
    }
  }

  // File Loading
  function loadBuffer(buffer, fileName) {
    const { text, encoding } = decodeBuffer(buffer, els.encodingSelect.value);
    const cues = parseSRT(text);
    if (!cues.length) {
      showToast("未能解析出任何 SRT 字幕，請確認檔案格式或編碼", "error");
      return;
    }
    state.lastBuffer = buffer;
    state.fileName = fileName;
    state.cues = cues;
    state.filter = "all";
    els.filterTabs.forEach((t) => t.classList.toggle("active", t.dataset.filter === "all"));

    els.fileInfo.textContent = `已載入：${fileName}（${cues.length} 句・偵測編碼 ${encoding}）`;
    els.fileInfo.classList.remove("hidden");
    els.statusText.textContent = `已載入 ${cues.length} 句日文字幕，按「開始翻譯全部」開始。`;

    saveDraft();
    renderAll();
    showToast(`已載入 ${cues.length} 句字幕`, "success");
  }

  function handleFile(file) {
    if (!file) return;
    state.lastFile = file;
    const reader = new FileReader();
    reader.onload = () => loadBuffer(reader.result, file.name);
    reader.readAsArrayBuffer(file);
  }

  function loadSample() {
    state.lastBuffer = null;
    state.lastFile = null;
    state.fileName = "sample_japanese.srt";
    state.cues = parseSRT(SAMPLE_SRT);
    state.filter = "all";
    els.filterTabs.forEach((t) => t.classList.toggle("active", t.dataset.filter === "all"));
    els.fileInfo.textContent = `已載入範例：${state.fileName}（${state.cues.length} 句）`;
    els.fileInfo.classList.remove("hidden");
    els.statusText.textContent = "已載入範例日文字幕，選擇引擎後按「開始翻譯全部」。";
    saveDraft();
    renderAll();
    showToast("已載入 8 句示範日文字幕", "success");
  }

  // Event Bindings
  function bindEvents() {
    els.btnTheme.addEventListener("click", () => {
      document.documentElement.dataset.theme =
        document.documentElement.dataset.theme === "light" ? "dark" : "light";
      updateThemeIcon();
      saveSettings();
    });

    els.btnToggleSettings.addEventListener("click", () => {
      const collapsed = els.layout.classList.toggle("sidebar-collapsed");
      els.btnToggleSettings.setAttribute("aria-expanded", String(!collapsed));
    });

    els.btnLoadSample.addEventListener("click", loadSample);
    els.btnEmptySample.addEventListener("click", loadSample);

    els.dropZone.addEventListener("click", () => els.fileInput.click());
    els.dropZone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        els.fileInput.click();
      }
    });
    els.fileInput.addEventListener("change", (e) => handleFile(e.target.files[0]));

    ["dragenter", "dragover"].forEach((evt) => {
      els.dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        els.dropZone.classList.add("dragover");
      });
    });
    ["dragleave", "drop"].forEach((evt) => {
      els.dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        els.dropZone.classList.remove("dragover");
      });
    });
    els.dropZone.addEventListener("drop", (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (file) handleFile(file);
    });

    els.encodingSelect.addEventListener("change", () => {
      if (state.lastBuffer && state.fileName) {
        loadBuffer(state.lastBuffer, state.fileName);
      }
    });

    els.engineSelect.addEventListener("change", () => {
      syncEnginePanels();
      saveSettings();
    });

    [
      els.geminiApiKey,
      els.geminiModel,
      els.openaiBaseUrl,
      els.openaiApiKey,
      els.openaiModel,
      els.styleSelect,
      els.batchSize,
      els.maxLineChars,
      els.hkNormalizeCheck,
      els.preserveBreaksCheck,
      els.contextNote,
      els.glossaryInput
    ].forEach((el) => {
      el.addEventListener("change", () => {
        saveSettings();
        if (el === els.maxLineChars) renderAll();
      });
    });

    document.querySelectorAll(".toggle-pw").forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = $(btn.dataset.target);
        const hidden = input.type === "password";
        input.type = hidden ? "text" : "password";
        btn.textContent = hidden ? "隱藏" : "顯示";
      });
    });

    els.btnTranslate.addEventListener("click", () => {
      const pending = state.cues.filter((c) => c.status !== "done");
      runTranslation(pending.length ? pending : state.cues);
    });

    els.btnRetryErrors.addEventListener("click", () => {
      const errs = state.cues.filter((c) => c.status === "error");
      runTranslation(errs);
    });

    els.btnPause.addEventListener("click", () => {
      state.isPaused = !state.isPaused;
      els.btnPause.textContent = state.isPaused ? "繼續" : "暫停";
    });

    els.btnStop.addEventListener("click", () => {
      state.stopRequested = true;
      state.isPaused = false;
      state.abortController?.abort();
    });

    els.btnExport.addEventListener("click", downloadOutput);
    els.btnCopy.addEventListener("click", copyOutput);

    els.searchInput.addEventListener("input", () => {
      state.search = els.searchInput.value;
      renderTable();
    });

    els.filterTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        state.filter = tab.dataset.filter;
        els.filterTabs.forEach((t) => t.classList.toggle("active", t === tab));
        renderTable();
      });
    });

    els.btnClearAll.addEventListener("click", () => {
      if (state.isRunning) return;
      state.cues = [];
      state.fileName = "";
      state.lastBuffer = null;
      els.fileInfo.classList.add("hidden");
      els.statusText.textContent = "已清空，請重新上載日文 .srt 檔案。";
      saveDraft();
      renderAll();
    });
  }

  // Init
  loadSettings();
  bindEvents();
  loadDraft();
  renderAll();
})();

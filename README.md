# SubHK — 日文 `.srt` 港式中文翻譯工具

純前端零安裝網頁應用程式，將日文字幕（`.srt`）批量翻譯成香港繁體中文（`zh-HK`）或地道廣東話口語。

## 使用方法

1. 直接以 Chrome / Edge / Safari 雙擊開啟 [`index.html`](index.html)。
2. 拖放日文 `.srt` 檔案到左側（支援自動偵測 `UTF-8`、`Shift_JIS`、`UTF-16`），或按 **「載入範例 SRT」** 立即試玩。
3. 選擇翻譯引擎：
   - **Gemini API（推薦）**：輸入你的 Gemini API Key（只儲存於本機瀏覽器 `localStorage`）。
   - **OpenAI 相容 API**：支援 OpenAI、DeepSeek、OpenRouter、本地 Ollama 等。
   - **MyMemory 翻譯（免 Key）**：原生支援瀏覽器 CORS 及 `ja → zh-HK`，免 API Key 直接產生草稿，並自動套用內建港式詞彙轉換表。
4. 選擇 **港式中文風格**：
   - 港式書面語（標準香港字幕）
   - 地道廣東話口語（動畫／綜藝／日常）
   - 混合風格（旁白書面語・對白口語）
5. 按 **「開始翻譯全部」**，完成後可逐句校對、單句重譯、檢查字數／閱讀速度（CPS），並匯出純港式中文或雙語 `.srt`／`.txt`。

## 檔案結構

- `index.html` — 主介面結構
- `styles.css` — 深色／淺色工作室主題樣式
- `app.js` — SRT 解析器、編碼偵測、多引擎翻譯、港式詞彙修正、草稿自動儲存與匯出邏輯

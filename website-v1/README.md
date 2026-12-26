# 扭轉乾坤 GACHA CHANGE 網站原型（第一版）

修正前的版本，供前後對照使用，請勿再修改。目前版本在 `website/`。與當時唯一的差別是分頁標題加註「第一版」，並使用獨立的展示資料。

用 Chrome 開啟 `index.html` 即可使用，不需安裝或連網。

- `js/data.js`：活動日期、六大類別、展示帳號、模擬物品。要改日期或物品改這裡，改完按「重置資料」。
- `js/store.js`：代幣、庫存與抽選的所有規則。日後接正式後端時替換這一層。
- `js/student.js`、`js/staff.js`：兩端畫面。`js/app.js`：切換頁面與按鈕動作。`js/qr.js`：產生 QR Code。
- `css/tokens.css`：品牌色彩與字體。`css/style.css`：版面與元件。
- `assets/`：取自品牌 CIS 與海報原始檔的向量素材。
- `tests.html`：核心邏輯測試。

字體為源泉圓體月（GenSenRounded2 TW），採 SIL Open Font License 1.1，已縮減為常用字嵌入。
學號、物品與紀錄皆為模擬資料。

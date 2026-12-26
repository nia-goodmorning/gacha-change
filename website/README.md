# 扭轉乾坤 GACHA CHANGE 網站原型

用 Chrome 開啟 `index.html` 即可使用，不需安裝或連網。

- `js/data.js`：活動日期、六大類別、展示帳號、模擬物品。要改日期或物品改這裡，改完按「重置資料」。
- `js/store.js`：代幣、庫存與抽選的所有規則。日後接正式後端時替換這一層。
- `js/student.js`、`js/staff.js`：兩端畫面。`js/app.js`：切換頁面與按鈕動作。`js/qr.js`：產生 QR Code。
- `js/motion.js`：按鈕回彈、滑動底色、頁面滑入、代幣數字滾動、扭蛋揭曉。
- `js/posters.js`：兩張海報的主視覺，扭蛋可漂浮。海報改版時由 `海報1.svg`（期末募集）、`海報2.svg`（開學交換）重新轉出。
- 系統開啟「減少動態效果」時，所有動畫會自動關閉。
- `css/tokens.css`：品牌色彩與字體。`css/style.css`：版面與元件。
- 選擇身分頁的插圖為 `assets/gate-left.svg`、`gate-right.svg`、`gate-machine.svg`（扭蛋機），掉落的扭蛋由 `js/app.js` 產生。
- `assets/`：取自品牌 CIS 與海報原始檔的向量素材。
- `tests.html`：核心邏輯測試。

字體為源泉圓體月（GenSenRounded2 TW），採 SIL Open Font License 1.1，已縮減為常用字嵌入。
學號、姓名、物品與紀錄皆為模擬資料。展示帳號的姓名在 `js/data.js` 修改；沒有姓名資料的學號顯示「您好！同學」。

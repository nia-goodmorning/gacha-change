/* 學生端畫面 */
const ruleBanner = `<div class="rule"><img src="assets/capsule-orange.svg" alt=""><p>投入實體代幣後，無論是否領取物品，皆不退還代幣。</p></div>`;

const Student = {
  tabs: [['home', '首頁', 'nav-home'], ['wallet', '代幣', 'nav-token'], ['records', '紀錄', 'nav-record'], ['stock', '庫存', 'nav-stock']],
  shell(page, body) {
    const id = Store.s.session;
    return `<div class="s-head"><div><img src="assets/logo-white.svg" alt="扭轉乾坤 GACHA CHANGE"><p class="hi"><strong>您好！${esc(studentName(id))}</strong><span>${esc(id)}</span></p><button class="link" data-act="logout">登出</button></div></div>
    <nav class="s-nav" aria-label="學生端"><i class="thumb" aria-hidden="true"></i>${this.tabs.map(([k, n, i]) => `<a href="#/s/${k}" ${k === page ? 'aria-current="page"' : ''}><img src="assets/${i}.svg" alt="">${n}</a>`).join('')}</nav>
    <main class="s-main" data-key="s-${page}">${body}</main>`;
  },
  render(page) {
    if (!Store.s.session || !Store.s.students[Store.s.session]) return this.login();
    if (!this[page] || !this.tabs.some(t => t[0] === page)) page = 'home';
    return this.shell(page, this[page](Store.s.students[Store.s.session]));
  },
  login() {
    return `<main class="s-main" data-key="login" style="max-width:480px"><div class="stack-l">
      <img src="assets/logo-orange.svg" alt="扭轉乾坤 GACHA CHANGE" style="width:240px;margin:12px auto 0">
      <form class="card stack" data-submit="login"><h1>學號登入</h1>
        <label class="field"><span>學號</span><input type="text" data-f="login" value="${esc(F.login)}" placeholder="B11400001" autocomplete="off" autocapitalize="characters"></label>
        ${errBox('login')}<button class="btn wide">登入</button></form>
      <section class="stack"><div><h2>展示帳號</h2><p class="muted small">點選即可登入，不需密碼。學號皆為模擬資料。</p></div>
        <div class="accts">${DEMO_STUDENTS.map(s => { const n = Store.s.students[s.id].tokens; return `<button data-act="quick" data-v="${s.id}"><strong>${s.id}　${s.name}</strong><span class="small muted">目前 ${n} 枚代幣${n || Store.s.students[s.id].log.length ? '' : '，尚未提供物品'}</span></button>`; }).join('')}</div></section>
    </div></main>`;
  },
  home() {
    const cur = EVENT.phases[Store.s.phase];
    return `<div class="stack-l">
      <section class="hero ${cur.key}">${POSTERS[cur.key]}<img src="assets/logo-white.svg" alt=""><div class="hero-t"><h1>${cur.name}</h1><p>${cur.tag}</p></div></section>
      <section class="phases">${Object.values(EVENT.phases).map(p => `<article class="phase ${p.key}"><header><h2>${p.name}</h2>${p.key === cur.key ? '<span class="tag now">進行中</span>' : ''}</header>
        <dl><dt>日期</dt><dd>${p.date}</dd><dt>時間</dt><dd>${p.time}</dd><dt>地點</dt><dd>${EVENT.place}</dd><dt>提醒</dt><dd class="small">${p.bring}</dd></dl></article>`).join('')}</section>
      ${ruleBanner}
      <div class="two"><section class="card stack"><h2>參與方式</h2><ol class="steps">
        <li><div><h3>期末帶物品來</h3><p class="small muted">工作人員審核、登記你的學號與物品。</p></div></li>
        <li><div><h3>取得數位代幣</h3><p class="small muted">每件合格物品 1 枚，可在「代幣」查看。</p></div></li>
        <li><div><h3>開學兌換實體代幣</h3><p class="small muted">出示兌換憑證，1 枚換 1 枚。</p></div></li>
        <li><div><h3>選類別、轉扭蛋</h3><p class="small muted">先看庫存選好大類，再到該類別的扭蛋機操作。</p></div></li>
        <li><div><h3>交出抽選卡，看結果</h3><p class="small muted">系統從該類別隨機分配一件，現場決定領取或放棄。</p></div></li></ol></section>
      <section class="card stack"><h2>活動規則</h2><ul class="dots">
        <li>每件合格物品可取得一枚數位代幣。</li><li>一枚數位代幣可兌換一枚實體代幣。</li><li>一枚實體代幣可進行一次扭蛋抽選。</li>
        <li>僅限提供過合格物品且持有代幣的學生參與。</li><li>代幣僅限大型扭蛋活動期間使用，逾期失效。</li><li>活動後剩餘的可用物品，將統一捐贈給願意接收的單位。</li></ul>
        <h3>不收的物品</h3><p class="small">食品飲料、已開封消耗品、藥品、化妝品、個人衛生用品、破損或危險物品、無法確認安全的電器、大型家具。</p></section></div>
    </div>`;
  },
  wallet(s) {
    const open = Store.s.phase === 'exchange', ack = Store.s.ack[s.id];
    let t;
    if (!s.tokens) t = `<h2>目前沒有可兌換的代幣</h2><p class="muted">${s.log.length ? '你的代幣都已兌換完畢。' : '期末募集時提供合格物品，就能取得代幣。'}</p>`;
    else if (!open) t = `<h2>兌換憑證尚未開放</h2><p class="muted">開學交換當天（${EVENT.phases.exchange.date} ${EVENT.phases.exchange.time}）會在這裡顯示 QR Code。</p>`;
    else if (!ack) t = `<h2>出示憑證前，請先確認</h2>${ruleBanner}<button class="btn wide" data-act="ack">我知道了，出示憑證</button>`;
    else t = `<h2>代幣兌換憑證</h2>${qrSvg(s.voucher)}<div class="code">${s.voucher}</div><p class="muted small">請向工作人員出示。每組憑證限用一次，兌換後若還有餘額會產生新的憑證。</p>`;
    return `<div class="stack-l"><h1>數位代幣錢包</h1><div class="two">
      <div class="stack"><section class="wallet"><div><p>剩餘數位代幣</p><p class="num"><span class="roll" data-who="${esc(s.id)}" data-n="${s.tokens}"><b>${s.tokens}</b></span><small>枚</small></p><p>有效期限 <strong>${EVENT.tokenExpiryText}</strong></p><p class="small muted">逾期失效，僅限大型扭蛋活動期間使用</p></div></section>
      ${open && s.tokens && !ack ? '' : ruleBanner}</div>
      <section class="card ticket">${t}</section></div></div>`;
  },
  records(s) {
    const sum = k => s.log.filter(l => l.type === k).reduce((a, l) => a + l.n, 0);
    return `<div class="stack-l"><h1>代幣使用紀錄</h1>
      <div class="stats" style="grid-template-columns:repeat(3,1fr)"><div class="stat"><p class="small">取得</p><p class="num">${sum('earn')}</p></div><div class="stat"><p class="small">已兌換</p><p class="num">${sum('redeem')}</p></div><div class="stat key"><p class="small">剩餘</p><p class="num">${s.tokens}</p></div></div>
      <section class="card">${s.log.length ? `<ul class="logs">${s.log.slice().reverse().map(l => `<li><h3>${esc(l.text)}</h3><span class="num">${l.type === 'earn' ? '+' : '−'}${l.n}</span><span class="small">${l.t}</span><span class="small">剩餘 ${l.bal} 枚</span></li>`).join('')}</ul>` : '<p>還沒有紀錄。提供合格物品後，取得的代幣會顯示在這裡。</p>'}</section></div>`;
  },
  stock() {
    const cat = F.scat, list = Store.stock(cat), c = CATS.find(x => x.id === cat);
    const rows = Math.min(8, Math.max(...CATS.map(x => Store.stock(x.id).length))); // 清單固定高度，切換類別時版面不會上下跳動
    return `<div class="stack-l"><div><h1>物品類別與庫存</h1><p class="muted">抽選時選擇的是大類，實際品項由系統隨機分配。</p></div>
      <div class="cats">${CATS.map(x => `<button class="cat" data-act="scat" data-v="${x.id}" aria-pressed="${x.id === cat}"><img src="${x.icon}" alt=""><span>${x.name}</span><span class="small">剩 <strong>${Store.available(x.id)}</strong> 個</span></button>`).join('')}</div>
      <section class="card"><div class="row between"><h2>${c.name}</h2><span>可抽取 <strong>${Store.available(cat)}</strong> 個</span></div>
      <ul class="stock" data-key="${cat}" style="--rows:${rows}">${list.map(r => `<li class="${r.available ? '' : 'zero'}"><span>${esc(r.label)}</span><strong>${r.available ? r.available + ' 個' : '已抽完'}</strong></li>`).join('') || '<li>這個類別目前沒有物品</li>'}</ul></section>
      ${ruleBanner}</div>`;
  }
};

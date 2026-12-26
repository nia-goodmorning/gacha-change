/* 工作人員端畫面 */
const ST = { available: '可抽取', reserved: '待領取', claimed: '已領取' };
const photo = (i, cls = '') => i.photo ? `<div class="photo ${cls}"><img src="${i.photo}" alt="${esc(i.name)}"></div>` : `<div class="photo sim ${cls}"><img src="${CATS.find(c => c.id === i.cat).icon}" alt=""><span>模擬示意圖</span></div>`;
const opt = (arr, v) => arr.map(([k, n]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(n)}</option>`).join('');
const tick = key => `<svg class="tick" data-key="${esc(key)}" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path pathLength="1" d="M15 27.5l7.5 7.5L37.5 18.5"/></svg>`;
const labels = cat => [...new Set(Store.s.items.filter(i => !cat || i.cat === cat).map(i => i.label))];

const Staff = {
  tabs: [['dashboard', '管理首頁'], ['register', '物品登記'], ['items', '物品管理'], ['redeem', '代幣兌換'], ['draw', '扭蛋抽選']],
  render(page) {
    if (!this.tabs.some(t => t[0] === page)) page = 'dashboard';
    return `<div class="t"><header class="t-head" ${navOpen ? 'inert' : ''}><button class="ham" data-act="nav" aria-label="開啟選單" aria-expanded="${navOpen}" aria-controls="t-nav"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5h16M4 12h16M4 17.5h16"/></svg></button><img src="assets/logo-white.svg" alt="扭轉乾坤 GACHA CHANGE"><span class="staff">STAFF</span></header><nav class="t-nav ${navOpen ? 'on' : ''}" id="t-nav" aria-label="工作人員端"><button class="ham x" data-act="nav" aria-label="關閉選單"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><i class="thumb" aria-hidden="true"></i><img class="logo" src="assets/logo-white.svg" alt="扭轉乾坤 GACHA CHANGE"><span class="staff">STAFF</span>${this.tabs.map(([k, n]) => `<a href="#/t/${k}" ${k === page ? 'aria-current="page"' : ''}>${n}</a>`).join('')}<div class="t-pile" aria-hidden="true"></div></nav><div class="t-scrim ${navOpen ? 'on' : ''}" data-act="nav"></div><main class="t-main" data-key="t-${page}" ${navOpen ? 'inert' : ''}>${this[page]()}</main></div>`;
  },
  locked(title, need) {
    return `<div class="stack-l"><h1>${title}</h1><section class="card lock"><img src="assets/machine.svg" alt=""><h2>${title}在「${EVENT.phases[need].name}」階段開放</h2><p class="muted">${EVENT.phases[need].date}　${EVENT.phases[need].time}</p><button class="btn" data-act="phase" data-v="${need}">切換到${EVENT.phases[need].name}</button></section></div>`;
  },

  dashboard() {
    const s = Store.stats(), max = Math.max(1, ...CATS.map(c => Store.s.items.filter(i => i.cat === c.id).length));
    const pend = Store.s.draws.filter(d => d.status === 'pending');
    return `<div class="stack-l"><div class="row between"><h1>管理首頁</h1><span class="tag now">${EVENT.phases[Store.s.phase].name}階段</span></div>
      <div class="stats">${[['已募集物品', s.collected, '件'], ['目前可抽取', s.available, '件'], ['數位代幣發放', s.issued, '枚'], ['已兌換實體代幣', s.redeemed, '枚'], ['已領取物品', s.claimed, '件']].map(([n, v, u], i) => `<div class="stat ${i === 1 ? 'key' : ''}"><p class="small">${n}</p><p><span class="num">${v}</span> ${u}</p></div>`).join('')}</div>
      <div class="two w"><section class="card"><div class="row between"><h2>各類別可抽取庫存</h2><span class="small muted">可抽取／已募集</span></div><ul class="bars">${CATS.map(c => { const n = Store.available(c.id), t = Store.s.items.filter(i => i.cat === c.id).length; return `<li><img src="${c.icon}" alt=""><span>${c.name}</span><div class="bar" style="width:${t / max * 100}%"><i style="width:${t ? n / t * 100 : 0}%"></i></div><span><strong>${n}</strong>／${t}</span></li>`; }).join('')}</ul></section>
      <section class="card stack"><h2>待領取</h2>${pend.length ? `<ul class="logs">${pend.map(d => { const i = Store.s.items.find(x => x.id === d.item); return `<li><h3>${esc(i.name)}</h3><button class="btn sm" data-act="resume" data-v="${d.id}">處理</button><span class="small">抽選卡 ${esc(d.card)}</span></li>`; }).join('')}</ul>` : '<p class="muted">目前沒有等待領取的物品。</p>'}
        <a class="btn line" href="#/t/${Store.s.phase === 'collect' ? 'register' : 'redeem'}">${Store.s.phase === 'collect' ? '登記物品' : '兌換代幣'}</a></section></div></div>`;
  },

  register() {
    if (Store.s.phase !== 'collect') return this.locked('物品登記', 'collect');
    const r = F.reg; if (!r.id) r.id = Store.nextItemId();
    const checks = [['a', '功能正常，沒有嚴重破損'], ['b', '乾淨，無異味、發霉或明顯髒污'], ['c', '適合大學生使用，方便搬運與存放']];
    if (r.cat === 'electric') checks.push(['d', '電器已檢查功能及安全狀況']);
    const ok = checks.every(([k]) => r['chk_' + k]);
    return `<div class="stack-l"><div><h1>物品登記</h1><p class="muted">審核通過並完成登記後，系統會發放一枚數位代幣給該學號。</p></div>
      ${F.regDone ? `<section class="done ok" role="status">${tick(F.regDone.item.id)}<div><h2>已登記 ${esc(F.regDone.item.id)}，發放 1 枚數位代幣</h2><p>${esc(F.regDone.item.owner)} 目前持有 ${F.regDone.tokens} 枚</p></div></section>` : ''}
      <form class="two w" data-submit="register"><section class="card stack">
        <div class="grid2"><label class="field"><span>學生學號</span><input type="text" data-f="reg.owner" value="${esc(r.owner)}" placeholder="B11400001" list="ids" autocomplete="off"></label><datalist id="ids">${DEMO_STUDENTS.map(s => `<option value="${s.id}">`).join('')}</datalist>
        <label class="field"><span>個別物品編號</span><input type="text" data-f="reg.id" value="${esc(r.id)}" autocomplete="off"></label></div>
        <label class="field"><span>物品名稱</span><input type="text" data-f="reg.name" value="${esc(r.name)}" placeholder="例如：透明掀蓋收納盒" autocomplete="off"></label>
        <fieldset style="border:0;padding:0;margin:0"><legend class="legend">物品大類</legend><div class="pick" style="margin-top:6px">${CATS.map(c => `<label><input type="radio" name="rc" data-f="reg.cat" data-r value="${c.id}" ${r.cat === c.id ? 'checked' : ''}><span><img src="${c.icon}" alt="">${c.name}</span></label>`).join('')}</div></fieldset>
        <label class="field"><span>統一品項名稱<small class="muted" style="font-weight:500">　學生端顯示的名稱，可留到整理階段再統整</small></span><input type="text" data-f="reg.label" value="${esc(r.label)}" placeholder="例如：收納盒" list="lb" autocomplete="off"></label><datalist id="lb">${labels(r.cat).map(l => `<option value="${esc(l)}">`).join('')}</datalist>
        <fieldset style="border:0;padding:0;margin:0"><legend class="legend">物品狀況</legend><div class="pick" style="margin-top:6px">${CONDITIONS.map(c => `<label><input type="radio" name="cd" data-f="reg.cond" value="${c}" ${r.cond === c ? 'checked' : ''}><span>${c}</span></label>`).join('')}</div></fieldset>
        <label class="field"><span>物品備註</span><textarea data-f="reg.note" placeholder="尺寸、配件或使用痕跡">${esc(r.note)}</textarea></label></section>
      <div class="stack"><section class="card stack"><h2>物品照片</h2>${r.photo ? `<div class="photo"><img src="${r.photo}" alt="已選擇的物品照片"></div>` : `<div class="photo sim"><img src="${(CATS.find(c => c.id === r.cat) || { icon: 'assets/capsule-green.svg' }).icon}" alt=""><span>未上傳時使用示意圖</span></div>`}
        <label class="btn line">拍照或選擇照片<input type="file" accept="image/*" data-photo="reg" class="vh"></label></section>
      <section class="card stack"><h2>物品審核</h2><div>${checks.map(([k, t]) => `<label class="check"><input type="checkbox" data-f="reg.chk_${k}" data-r ${r['chk_' + k] ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
        ${errBox('reg')}<button class="btn wide" ${ok ? '' : 'disabled'}>登記並發放 1 枚代幣</button>${ok ? '' : '<p class="small muted">完成所有審核項目後才能登記。未通過的物品請當場退還。</p>'}</section></div></form></div>`;
  },

  items() {
    const q = F.q.trim().toLowerCase();
    const list = Store.s.items.filter(i => (!F.fcat || i.cat === F.fcat) && (!F.flabel || i.label === F.flabel) && (!F.fst || i.status === F.fst) && (!q || [i.id, i.name, i.label, i.owner, i.note].join(' ').toLowerCase().includes(q)));
    const view = F.view;
    return `<div class="stack-l"><div class="row between"><h1>物品管理</h1><div class="seg" style="border:2px solid var(--line)"><i class="thumb" aria-hidden="true"></i><button data-act="view" data-v="list" aria-pressed="${view === 'list'}">個別物品</button><button data-act="view" data-v="sum" aria-pressed="${view === 'sum'}">品項統計</button></div></div>
      ${view === 'sum' ? `<div class="two">${CATS.map(c => { const rows = Store.stock(c.id); return `<section class="card"><div class="row"><img src="${c.icon}" alt="" style="height:34px"><h2>${c.name}</h2></div><table><thead><tr><th>品項</th><th class="n">可抽取</th><th class="n">待領取</th><th class="n">已領取</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.label)}</td><td class="n"><strong>${r.available}</strong></td><td class="n">${r.reserved}</td><td class="n">${r.claimed}</td></tr>`).join('')}</tbody></table></section>`; }).join('')}</div>` : `
      <div class="filters"><input type="search" data-f="q" data-r value="${esc(F.q)}" placeholder="搜尋編號、名稱、學號" aria-label="搜尋"><select data-f="fcat" data-r aria-label="大類">${opt([['', '全部大類'], ...CATS.map(c => [c.id, c.name])], F.fcat)}</select><select data-f="flabel" data-r aria-label="品項">${opt([['', '全部品項'], ...labels(F.fcat).map(l => [l, l])], F.flabel)}</select><select data-f="fst" data-r aria-label="狀態">${opt([['', '全部狀態'], ...Object.entries(ST)], F.fst)}</select></div>
      <div class="stack"><p class="muted">共 ${list.length} 件。勾選多件可統整品項名稱。</p><div class="items">${list.slice(0, F.more).map(i => `<article class="item"><input type="checkbox" data-act="sel" data-v="${i.id}" aria-label="選取 ${i.id}" ${F.sel.includes(i.id) ? 'checked' : ''}>${photo(i, 'mini')}<div class="c"><strong>${esc(i.name)}</strong><span class="small muted">${esc(i.id)}　品項：${esc(i.label)}</span></div><span class="o small">${Store.catName(i.cat)}<br>${esc(i.owner)}</span><span class="o small">${esc(i.cond)}</span><div class="act"><span class="tag ${i.status}">${ST[i.status]}</span><button class="link" data-act="edit" data-v="${i.id}">編輯</button></div></article>`).join('') || '<section class="card">沒有符合條件的物品，請調整搜尋或篩選。</section>'}</div>
      ${list.length > F.more ? `<button class="btn line" data-act="more">顯示更多（還有 ${list.length - F.more} 件）</button>` : ''}
      ${F.sel.length ? `<form class="merge" data-submit="merge"><strong>已選 ${F.sel.length} 件</strong><input type="text" data-f="mlabel" value="${esc(F.mlabel)}" placeholder="統整後的品項名稱" list="ml" aria-label="統整後的品項名稱"><datalist id="ml">${labels().map(l => `<option value="${esc(l)}">`).join('')}</datalist><button class="btn sm">統整品項</button><button type="button" class="link" data-act="unsel">取消選取</button></form>` : ''}</div>`}</div>`;
  },
  editForm(i) {
    const e = F.ed;
    return `<form class="stack" data-submit="edit"><div class="row between"><h2>編輯 ${esc(i.id)}</h2><span class="tag ${i.status}">${ST[i.status]}</span></div>${photo(Object.assign({}, i, { photo: e.photo || i.photo }))}
      <label class="btn line sm">更換照片<input type="file" accept="image/*" data-photo="ed" class="vh"></label>
      <label class="field"><span>物品名稱</span><input type="text" data-f="ed.name" value="${esc(e.name)}"></label>
      <div class="grid2"><label class="field"><span>物品大類</span><select data-f="ed.cat" ${i.status !== 'available' ? 'disabled' : ''}>${opt(CATS.map(c => [c.id, c.name]), e.cat)}</select></label><label class="field"><span>統一品項名稱</span><input type="text" data-f="ed.label" value="${esc(e.label)}"></label></div>
      <label class="field"><span>物品狀況</span><select data-f="ed.cond">${opt(CONDITIONS.map(c => [c, c]), e.cond)}</select></label>
      <label class="field"><span>物品備註</span><textarea data-f="ed.note">${esc(e.note)}</textarea></label>${errBox('ed')}
      <div class="row"><button class="btn">儲存</button><button type="button" class="btn line" data-act="close">關閉</button></div>
      <div><h3>操作紀錄</h3><p class="small muted">提供者 ${esc(i.owner)}</p><ul class="logs">${i.log.slice().reverse().map(l => `<li><span>${esc(l.text)}</span><span class="small">${l.t}</span></li>`).join('')}</ul></div></form>`;
  },

  redeem() {
    if (Store.s.phase !== 'exchange') return this.locked('代幣兌換', 'exchange');
    let right = `<section class="card lock"><img src="assets/capsule-orange.svg" alt="" style="width:72px"><p class="muted">掃描或輸入憑證後，這裡會顯示學號與餘額。</p></section>`;
    if (F.rdDone) right = `<section class="done ok" role="status">${tick(F.rdDone.id + F.rdDone.bal)}<div class="stack"><h2>請發給學生 ${F.rdDone.n} 枚實體代幣</h2><p>${esc(F.rdDone.id)} 的數位代幣已扣除 ${F.rdDone.n} 枚，剩餘 ${F.rdDone.bal} 枚。</p><div class="row"><button class="btn line" data-act="rdnew">下一位</button></div></div></section>`;
    else if (F.rd) {
      const s = Store.s.students[F.rd];
      right = `<form class="card stack" data-submit="redeem"><div class="row between"><div><p class="small muted">學生學號</p><h2>${esc(s.id)}</h2></div><div style="text-align:right"><p class="small muted">代幣餘額</p><p class="num" style="font-size:34px;line-height:1.2">${s.tokens} 枚</p></div></div>
        <label class="field"><span>兌換數量</span><div class="qty"><button type="button" data-act="qty" data-v="-1" aria-label="減少">−</button><input type="number" inputmode="numeric" min="1" data-f="rdn" value="${esc(F.rdn)}"><button type="button" data-act="qty" data-v="1" aria-label="增加">＋</button></div></label>
        ${errBox('rdn')}${ruleBanner}<p class="small muted">發放前請口頭提醒學生這項規則。</p><button class="btn wide">扣除並發放實體代幣</button></form>`;
    }
    return `<div class="stack-l"><div><h1>代幣兌換</h1><p class="muted">一枚數位代幣兌換一枚實體代幣。</p></div><div class="two">
      <section class="card stack"><h2>讀取學生憑證</h2><button class="btn green wide" data-act="scanV">掃描 QR Code（模擬）</button><form class="stack" data-submit="lookup"><label class="field"><span>或輸入兌換序號</span><input type="text" data-f="rdcode" value="${esc(F.rdcode)}" placeholder="GC-XXXXXX" autocomplete="off" autocapitalize="characters"></label>${errBox('lookup')}<button class="btn line">查詢</button></form></section>${right}</div></div>`;
  },

  draw() {
    if (Store.s.phase !== 'exchange') return this.locked('扭蛋抽選', 'exchange');
    const d = Store.s.draws.find(x => x.id === F.draw);
    if (d) {
      const i = Store.s.items.find(x => x.id === d.item);
      return `<div class="stack-l"><div class="row between"><h1>抽選結果</h1><span class="muted">抽選卡 ${esc(d.card)}</span></div>
        ${d.status === 'claimed' ? `<section class="done ok" role="status">${tick(d.id)}<div><h2>已領取</h2><p>物品已移出抽選池，請將 ${esc(i.id)} 交給學生。</p></div></section>` : d.status === 'abandoned' ? `<section class="done back" role="status"><h2>請將扭蛋放回該類別的扭蛋機</h2><p>學生已放棄，${esc(i.id)} 重新加入抽選池。代幣不退還。</p></section>` : ''}
        <section class="card result">${photo(i)}<div class="stack"><h2 style="font-size:26px">${esc(i.name)}</h2><dl><dt>物品編號</dt><dd>${esc(i.id)}</dd><dt>物品類別</dt><dd>${Store.catName(i.cat)}</dd><dt>物品狀況</dt><dd>${esc(i.cond)}</dd><dt>物品備註</dt><dd>${esc(i.note) || '無'}</dd></dl></div></section>
        ${d.status === 'pending' ? `<div class="decide"><button class="btn" data-act="settle" data-v="claimed">領取</button><button class="btn line" data-act="settle" data-v="abandoned">放棄</button></div><p class="muted">物品已暫時保留，其他人不會抽到。選擇放棄不退還代幣。</p>` : `<div class="row"><button class="btn" data-act="drnew">下一位</button></div>`}</div>`;
    }
    const pend = Store.s.draws.filter(x => x.status === 'pending');
    return `<div class="stack-l"><div><h1>扭蛋抽選</h1><p class="muted">請在學生投幣前，先確認想抽的類別還有庫存。</p></div>
      ${pend.length ? `<section class="done back row between"><strong>有 ${pend.length} 筆抽選等待領取</strong><div class="row">${pend.map(p => `<button class="btn line sm" data-act="resume" data-v="${p.id}">${esc(p.card)}</button>`).join('')}</div></section>` : ''}
      <div class="two w"><section class="card stack"><h2>1. 學生指定的大類</h2><div class="cats three">${CATS.map(c => { const n = Store.available(c.id); return `<button class="cat" style="background:var(--cream)" data-act="dcat" data-v="${c.id}" aria-pressed="${F.dcat === c.id}" ${n ? '' : 'disabled'}><img src="${c.icon}" alt=""><span>${c.name}</span><span class="small">${n ? `可抽取 <strong>${n}</strong>` : '無庫存'}</span></button>`; }).join('')}</div></section>
      <section class="card stack"><h2>2. 扭蛋內的抽選卡</h2><button class="btn green wide" data-act="scanC" ${F.dcat ? '' : 'disabled'}>掃描抽選卡（模擬）</button><form class="stack" data-submit="draw"><label class="field"><span>或輸入抽選卡序號</span><input type="text" data-f="card" value="${esc(F.card)}" placeholder="CARD-001" autocomplete="off" autocapitalize="characters"></label>${errBox('draw')}<button class="btn wide" ${F.dcat ? '' : 'disabled'}>${F.dcat ? `從「${Store.catName(F.dcat)}」隨機分配` : '請先選擇大類'}</button></form></section></div>${ruleBanner}</div>`;
  }
};

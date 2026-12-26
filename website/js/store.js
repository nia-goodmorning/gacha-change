/*
 * 共用資料層。學生端與工作人員端只透過這裡讀寫資料。
 * 每個動作都是「讀取最新資料 → 檢查規則 → 寫回」，回傳 { ok, msg, … }。
 * 日後要接正式後端時，把 load／save 換成 API 即可，畫面不需更動。
 */
const Store = (function () {
  const KEY = (typeof STORE_KEY === 'string' && STORE_KEY) || 'gacha-change-v1'; // 測試頁使用獨立的 key，不影響展示資料
  const mem = {};
  let usable = false; try { localStorage.setItem(KEY + "-t", "1"); localStorage.removeItem(KEY + "-t"); usable = true; } catch (e) {} // 無法使用時改存在記憶體，重新整理後會還原
  const box = {
    get: () => usable ? localStorage.getItem(KEY) : mem.v || null,
    set(v) { if (!usable) { mem.v = v; return true; } try { localStorage.setItem(KEY, v); return true; } catch (e) { return false; } }
  };
  let S = null;
  const no = msg => ({ ok: false, msg });
  const yes = (o) => Object.assign({ ok: true }, o);
  const pad = (n, w) => String(n).padStart(w, '0');
  const clone = o => JSON.parse(JSON.stringify(o));

  /* ---------- 展示時間：跟著活動階段走，每次操作前進 1 分鐘 ---------- */
  function fmt(d) { return `${d.getFullYear()}/${pad(d.getMonth() + 1, 2)}/${pad(d.getDate(), 2)} ${pad(d.getHours(), 2)}:${pad(d.getMinutes(), 2)}`; }
  function stamp() { const d = new Date(EVENT.phases[S.phase].clock); d.setMinutes(d.getMinutes() + S.tick[S.phase]++); return fmt(d); }

  /* ---------- 序號 ---------- */
  const CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  function newVoucher() {
    let c; do { c = 'GC-'; for (let i = 0; i < 6; i++) c += CH[Math.floor(Math.random() * CH.length)]; }
    while (S.usedVouchers.includes(c) || Object.values(S.students).some(s => s.voucher === c));
    return c;
  }

  /* ---------- 初始資料 ---------- */
  function seed() {
    S = { phase: 'collect', tick: { collect: 0, exchange: 0 }, session: null, students: {}, items: [], draws: [], usedVouchers: [], ack: {} };
    const owners = [];
    for (let i = 11; i <= 22; i++) owners.push('B114000' + i);
    const queue = ['B11400002', 'B11400003', 'B11400002', 'B11400002'];
    DEMO_STUDENTS.forEach(s => addStudent(s.id));
    owners.forEach(addStudent);
    const all = [];
    SEED_ITEMS.forEach(([cat, label, n, kinds]) => { for (let i = 0; i < n; i++) { const k = kinds[i % kinds.length]; all.push({ cat, label, name: k[0], note: k[1], cond: CONDITIONS[(i * 2 + label.length) % 3] }); } });
    all.forEach((it, i) => {
      const owner = i % 23 === 5 && queue.length ? queue.shift() : owners[i % owners.length];
      const day = 6 + Math.floor(i / (all.length / 3)), m = (i * 3) % 118;
      const t = `2027/01/${pad(day, 2)} ${pad(18 + Math.floor(m / 60), 2)}:${pad(m % 60, 2)}`;
      S.items.push(Object.assign(it, { id: 'GC-' + pad(i + 1, 4), owner, photo: '', status: 'available', log: [{ t, text: '審核通過，完成登記' }] }));
    });
    /* 依時間順序補上取得紀錄，讓紀錄與餘額一致 */
    S.items.slice().sort((a, b) => a.log[0].t < b.log[0].t ? -1 : 1).forEach(it => earn(it.owner, it, it.log[0].t));
    save();
  }
  function addStudent(id) { S.students[id] = { id, tokens: 0, voucher: '', log: [] }; }
  function earn(id, it, t) {
    const s = S.students[id]; s.tokens += 1; if (!s.voucher) s.voucher = newVoucher();
    s.log.push({ t, type: 'earn', n: 1, bal: s.tokens, text: `提供「${it.name}」`, item: it.id });
  }

  function save() { return box.set(JSON.stringify(S)); }
  function load() {
    const raw = box.get(); if (!raw) { seed(); return S; }
    try { S = JSON.parse(raw); if (!S.items || !S.students) throw 0; } catch (e) { seed(); }
    return S;
  }
  /* 交易：失敗（包含儲存空間不足）時完全還原 */
  function tx(fn) {
    load(); const before = clone(S);
    const r = fn();
    if (!r.ok) { S = before; return r; }
    if (!save()) { S = before; return no('瀏覽器儲存空間不足，這次操作沒有存入。請改用較小的照片，或重置展示資料。'); }
    return r;
  }
  const expired = () => !EVENT.demo && new Date() > new Date(EVENT.tokenExpiry);

  /* ---------- 查詢 ---------- */
  const catName = id => (CATS.find(c => c.id === id) || {}).name || '';
  function stock(cat) {
    const m = {};
    S.items.filter(i => i.cat === cat).forEach(i => { const r = m[i.label] || (m[i.label] = { label: i.label, available: 0, reserved: 0, claimed: 0, total: 0 }); r[i.status]++; r.total++; });
    return Object.values(m);
  }
  const available = cat => S.items.filter(i => i.status === 'available' && (!cat || i.cat === cat)).length;
  function stats() {
    let issued = 0, redeemed = 0;
    Object.values(S.students).forEach(s => s.log.forEach(l => { if (l.type === 'earn') issued += l.n; else redeemed += l.n; }));
    return { collected: S.items.length, available: available(), issued, redeemed, claimed: S.items.filter(i => i.status === 'claimed').length, reserved: S.items.filter(i => i.status === 'reserved').length };
  }
  const normId = v => String(v || '').trim().toUpperCase();
  const nextItemId = () => { let n = S.items.length + 1; while (S.items.some(i => i.id === 'GC-' + pad(n, 4))) n++; return 'GC-' + pad(n, 4); };

  /* ---------- 動作 ---------- */
  function login(id) {
    return tx(() => { id = normId(id); if (!S.students[id]) return no('查無此學號。請點選下方的展示帳號，或先到工作人員端登記物品。'); S.session = id; return yes(); });
  }
  const logout = () => tx(() => { S.session = null; return yes(); });
  const ack = id => tx(() => { S.ack[id] = true; return yes(); });
  const setPhase = p => tx(() => { S.phase = p; return yes(); });

  function register(f) {
    return tx(() => {
      if (S.phase !== 'collect') return no('目前是開學交換階段，不開放物品登記。');
      const sid = normId(f.owner), id = normId(f.id), name = String(f.name || '').trim();
      if (!/^[A-Z]\d{8}$/.test(sid)) return no('學號格式不正確，應為 1 個英文字母加 8 位數字，例如 B11400001。');
      if (!name) return no('請填寫物品名稱。');
      if (!CATS.some(c => c.id === f.cat)) return no('請選擇物品大類。');
      if (!CONDITIONS.includes(f.cond)) return no('請選擇物品狀況。');
      if (!id) return no('請填寫物品編號。');
      if (S.items.some(i => i.id === id)) return no(`物品編號 ${id} 已登記過，不能重複發放代幣。`);
      if (!f.passed) return no('物品尚未通過審核，請確認所有審核項目。');
      const t = stamp();
      const it = { id, owner: sid, name, label: String(f.label || '').trim() || name, cat: f.cat, cond: f.cond, note: String(f.note || '').trim(), photo: f.photo || '', status: 'available', log: [{ t, text: '審核通過，完成登記' }] };
      if (!S.students[sid]) addStudent(sid);
      S.items.push(it); earn(sid, it, t);
      return yes({ item: it, tokens: S.students[sid].tokens });
    });
  }

  function editItem(id, f) {
    return tx(() => {
      const it = S.items.find(i => i.id === id); if (!it) return no('找不到這件物品。');
      if (!String(f.name || '').trim() || !String(f.label || '').trim()) return no('物品名稱與品項名稱不能空白。');
      if (f.cat !== it.cat && it.status !== 'available') return no('待領取或已領取的物品不能更改大類。');
      Object.assign(it, { name: f.name.trim(), label: f.label.trim(), cat: f.cat, cond: f.cond, note: String(f.note || '').trim() });
      if (f.photo) it.photo = f.photo;
      it.log.push({ t: stamp(), text: '修改物品資訊' });
      return yes({ item: it });
    });
  }
  function mergeLabel(ids, label) {
    return tx(() => {
      label = String(label || '').trim(); if (!label) return no('請輸入統整後的品項名稱。');
      const list = S.items.filter(i => ids.includes(i.id)); if (!list.length) return no('請先勾選物品。');
      if (new Set(list.map(i => i.cat)).size > 1) return no('只能統整同一大類的物品。');
      const t = stamp();
      list.forEach(i => { if (i.label !== label) { i.log.push({ t, text: `品項名稱由「${i.label}」統整為「${label}」` }); i.label = label; } });
      return yes({ n: list.length });
    });
  }

  function lookup(code) {
    load(); code = normId(code);
    if (!code) return no('請輸入兌換序號。');
    if (S.usedVouchers.includes(code)) return no('這組憑證已經兌換過，不能重複使用。請學生重新整理代幣頁，出示新的憑證。');
    const s = Object.values(S.students).find(x => x.voucher === code);
    return s ? yes({ student: clone(s) }) : no('查無此兌換序號，請確認後重新輸入。');
  }
  function redeem(code, n) {
    return tx(() => {
      if (S.phase !== 'exchange') return no('代幣兌換於開學交換階段開放。');
      if (expired()) return no('代幣已超過使用期限，無法兌換。');
      code = normId(code); const r = lookup(code); if (!r.ok) return r;
      const s = S.students[r.student.id]; n = Number(n);
      if (!Number.isInteger(n) || n < 1) return no('兌換數量至少為 1 枚。');
      if (n > s.tokens) return no(`餘額不足：目前只有 ${s.tokens} 枚代幣，不能兌換 ${n} 枚。`);
      s.tokens -= n; S.usedVouchers.push(code); s.voucher = s.tokens ? newVoucher() : '';
      s.log.push({ t: stamp(), type: 'redeem', n, bal: s.tokens, text: '兌換實體代幣' });
      return yes({ id: s.id, n, bal: s.tokens });
    });
  }

  function draw(cat, card) {
    return tx(() => {
      if (S.phase !== 'exchange') return no('扭蛋抽選於開學交換階段開放。');
      card = normId(card);
      if (!CATS.some(c => c.id === cat)) return no('請先選擇物品大類。');
      if (!/^[A-Z0-9-]{3,16}$/.test(card)) return no('抽選卡序號格式不正確，請輸入 3 至 16 個英文字母、數字或連字號。');
      if (S.draws.some(d => d.card === card && d.status === 'pending')) return no('這張抽選卡正在等待領取，請先完成該筆結果。');
      if (S.draws.some(d => d.card === card && d.status === 'claimed')) return no('這張抽選卡已完成領取，不能再次使用。');
      const pool = S.items.filter(i => i.cat === cat && i.status === 'available');
      if (!pool.length) return no(`「${catName(cat)}」目前沒有可抽取的物品，請改選其他類別。`);
      const it = pool[Math.floor(Math.random() * pool.length)], t = stamp();
      it.status = 'reserved'; it.log.push({ t, text: `抽選卡 ${card} 抽中，暫時保留` });
      const d = { id: 'D' + pad(S.draws.length + 1, 4), card, cat, item: it.id, status: 'pending', t };
      S.draws.push(d); return yes({ draw: d, item: it });
    });
  }
  function settle(drawId, act) {
    return tx(() => {
      const d = S.draws.find(x => x.id === drawId); if (!d) return no('找不到這筆抽選結果。');
      if (d.status !== 'pending') return no(`這筆結果已經${d.status === 'claimed' ? '領取' : '放棄'}，不能重複操作。`);
      if (act !== 'claimed' && act !== 'abandoned') return no('操作不正確。');
      const it = S.items.find(i => i.id === d.item), t = stamp();
      d.status = act; d.t2 = t;
      it.status = act === 'claimed' ? 'claimed' : 'available';
      it.log.push({ t, text: act === 'claimed' ? '學生領取' : '學生放棄，重新加入抽選池' });
      return yes({ draw: d, item: it });
    });
  }

  return { load, seed, stats, stock, available, catName, nextItemId, login, logout, ack, setPhase, register, editItem, mergeLabel, lookup, redeem, draw, settle, get s() { return S; } };
})();

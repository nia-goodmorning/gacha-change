/* 路由、事件與展示模式 */
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
const blankReg = () => ({ owner: '', id: '', name: '', cat: '', label: '', cond: '狀況良好', note: '', photo: '' });
const fresh = () => ({ login: '', scat: 'living', reg: blankReg(), regDone: null, q: '', fcat: '', flabel: '', fst: '', view: 'list', more: 20, sel: [], mlabel: '', ed: null, rdcode: '', rd: null, rdn: 1, rdDone: null, dcat: '', card: '', draw: null, err: {} });
let F = fresh();
function errBox(k) { return F.err[k] ? `<p class="err" role="alert">${esc(F.err[k])}</p>` : ''; }
const $ = s => document.querySelector(s), modal = $('#modal');
const go = h => { if (location.hash === h) render(); else location.hash = h; };
const route = () => location.hash.replace(/^#\//, '').split('/');
let demoOff = false; try { demoOff = localStorage.getItem('gacha-demo-off') === '1'; } catch (e) {} // 展示列是否收起，重新整理後保留
let navOpen = false; // 工作人員端手機版的漢堡選單
function setNav(on) { if (navOpen === on) return; navOpen = on; render(); const el = $(on ? '.t-nav [aria-current]' : '.t-head .ham'); if (el) el.focus({ preventScroll: true }); }
let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

function render(viaNav) {
  Store.load();
  if (F.rd && !Store.s.students[F.rd]) F.rd = null;
  const [role, page] = route(), S = Store.s;
  const act = document.activeElement, key = act && act.dataset ? act.dataset.f : null, pos = key && act.type !== 'radio' && act.type !== 'checkbox' && act.type !== 'number' ? act.selectionStart : null;
  const seg = (a, v, n, on) => `<button data-act="${a}" data-v="${v}" aria-pressed="${on}">${n}</button>`;
  Motion.patch($('#demo'), `<div class="demo-in ${demoOff ? 'off' : ''}" ${demoOff ? 'inert' : ''}><div class="demo-row"><b>展示模式</b><div class="seg" role="group" aria-label="切換角色"><i class="thumb" aria-hidden="true"></i>${seg('role', 's', '學生端', role === 's')}${seg('role', 't', '工作人員端', role === 't')}</div><div class="seg" role="group" aria-label="切換活動階段"><i class="thumb" aria-hidden="true"></i>${seg('phase', 'collect', '期末出清', S.phase === 'collect')}${seg('phase', 'exchange', '開學交換', S.phase === 'exchange')}</div><button class="link" data-act="askReset">重置<span>資料</span></button></div></div><button class="demo-tab" data-act="demo" aria-expanded="${!demoOff}" aria-label="${demoOff ? '顯示' : '隱藏'}展示列"><span>${demoOff ? '' : '隱藏'}</span><svg viewBox="0 0 16 10" aria-hidden="true"><path d="M2.5 7.5 8 2.5l5.5 5"/></svg></button>`);
  Motion.patch($('#app'), role === 's' ? Student.render(page || 'home') : role === 't' ? Staff.render(page || 'dashboard') : `<main class="gate" data-key="gate"><div class="gate-art"><img src="assets/logo-white.svg" alt="扭轉乾坤 GACHA CHANGE"></div><div class="gate-go"><div><h1>學期末宿舍二手交換日</h1><p>${EVENT.slogan}</p></div><div class="row"><a class="btn" href="#/s/home">我是學生</a><a class="btn green" href="#/t/dashboard">我是工作人員</a></div><p class="small muted">展示原型，學號與物品皆為模擬資料</p></div></main>`);
  $('#demo').inert = navOpen; document.body.classList.toggle('nav-open', navOpen);
  Motion.play(viaNav);
  if (key) { const el = document.querySelector(`#app [data-f="${key}"]${act.type === 'radio' ? `[value="${act.value}"]` : ''}`); if (el && el !== document.activeElement) { el.focus({ preventScroll: true }); if (pos != null) try { el.setSelectionRange(pos, pos); } catch (e) {} } }
}
const setErr = (k, r) => { F.err = r && !r.ok ? { [k]: r.msg } : {}; };
function open(html) { modal.innerHTML = html; if (!modal.open) modal.showModal(); }
function openEdit(id) { const i = Store.s.items.find(x => x.id === id); if (!F.ed || F.ed.id !== id) F.ed = { id, name: i.name, label: i.label, cat: i.cat, cond: i.cond, note: i.note, photo: '' }; open(Staff.editForm(i)); }

/* 送出表單 */
const Submit = {
  login() { const r = Store.login(F.login); setErr('login', r); if (r.ok) { F.login = ''; go('#/s/home'); } else render(); },
  register() { const r = Store.register(Object.assign({}, F.reg, { passed: ['a', 'b', 'c'].concat(F.reg.cat === 'electric' ? 'd' : []).every(k => F.reg['chk_' + k]) })); setErr('reg', r); F.regDone = r.ok ? r : null; if (r.ok) { F.reg = blankReg(); } render(); if (r.ok) scrollTo(0, 0); },
  merge() { const r = Store.mergeLabel(F.sel, F.mlabel); toast(r.ok ? `已統整 ${r.n} 件物品` : r.msg); if (r.ok) { F.sel = []; F.mlabel = ''; F.flabel = ''; } render(); },
  edit() { const id = F.ed.id, r = Store.editItem(id, F.ed); setErr('ed', r); if (r.ok) { modal.close(); toast('已儲存'); render(); } else openEdit(id); },
  lookup() { const r = Store.lookup(F.rdcode); setErr('lookup', r); F.rdDone = null; F.rd = r.ok ? r.student.id : null; F.rdv = r.ok ? r.student.voucher : ''; F.rdn = 1; render(); },
  redeem() { const r = Store.redeem(F.rdv, F.rdn); setErr('rdn', r); if (r.ok) { F.rdDone = r; F.rd = null; F.rdcode = ''; } render(); },
  draw() { const r = Store.draw(F.dcat, F.card); setErr('draw', r); if (r.ok) { F.draw = r.draw.id; F.card = ''; F.dcat = ''; } render(); if (r.ok) { scrollTo(0, 0); Motion.reveal(r.item); } }
};
/* 按鈕 */
const Act = {
  demo() { demoOff = !demoOff; try { localStorage.setItem('gacha-demo-off', demoOff ? '1' : ''); } catch (e) {} render(); },
  nav() { setNav(!navOpen); },
  role(v) { go(v === 's' ? '#/s/home' : '#/t/dashboard'); },
  phase(v) { Store.setPhase(v); F.err = {}; F.regDone = F.rdDone = F.rd = null; render(); toast(`已切換到${EVENT.phases[v].name}階段`); },
  askReset() { open(`<div class="stack"><h2>要重置展示資料嗎？</h2><p>所有登記、兌換、抽選與領取紀錄都會清除，恢復成預設的模擬資料。這個動作無法復原。</p><div class="row"><button class="btn line" data-act="close" autofocus>先不要</button><button class="btn" data-act="reset">重置資料</button></div></div>`); },
  reset() { Store.seed(); Motion.remember(); F = fresh(); modal.close(); go(route()[0] === 't' ? '#/t/dashboard' : route()[0] === 's' ? '#/s/home' : '#/'); toast('展示資料已重置'); },
  close() { modal.close(); },
  quick(v) { F.login = v; Submit.login(); }, logout() { Store.logout(); render(); }, ack() { Store.ack(Store.s.session); render(); },
  scat(v) { F.scat = v; render(); }, view(v) { F.view = v; render(); }, more() { F.more += 20; render(); },
  sel(v) { F.sel = F.sel.includes(v) ? F.sel.filter(x => x !== v) : F.sel.concat(v); render(); }, unsel() { F.sel = []; render(); }, edit(v) { F.err = {}; F.ed = null; openEdit(v); },
  qty(v) { F.rdn = Math.max(1, (Number(F.rdn) || 0) + Number(v)); F.err = {}; render(); }, rdnew() { F.rdDone = null; render(); },
  scanV() {
    const list = Object.values(Store.s.students).filter(s => s.voucher), me = Store.s.session;
    list.sort((a, b) => (b.id === me) - (a.id === me) || a.id.localeCompare(b.id));
    if (!list.length) return toast('目前沒有學生持有可兌換的憑證');
    const s = list.find(x => x.id === F.scanId) || list[0]; F.scanId = s.id;
    open(`<div class="stack"><h2>模擬掃描學生憑證</h2><div class="scan">${qrSvg(s.voucher)}</div><label class="field"><span>出示憑證的學生</span><select data-scan>${opt(list.map(x => [x.id, `${x.id}（${x.tokens} 枚）${x.id === me ? '　學生端登入中' : ''}`]), s.id)}</select></label><div class="row"><button class="btn green" data-act="doScanV" data-v="${s.voucher}">讀取這張憑證</button><button class="btn line" data-act="close">取消</button></div></div>`);
  },
  doScanV(v) { modal.close(); F.rdcode = v; Submit.lookup(); },
  dcat(v) { F.dcat = v; F.err = {}; render(); },
  scanC() { let n = 1; const c = k => 'CARD-' + String(k).padStart(3, '0'); while (Store.s.draws.some(d => d.card === c(n) && d.status !== 'abandoned')) n++; open(`<div class="stack"><h2>模擬掃描抽選卡</h2><div class="scan"><div class="cardimg"><img src="assets/capsule-orange.svg" alt=""><strong>${c(n)}</strong></div></div><div class="row"><button class="btn green" data-act="doScanC" data-v="${c(n)}">讀取並抽選</button><button class="btn line" data-act="close">取消</button></div></div>`); },
  doScanC(v) { modal.close(); F.card = v; Submit.draw(); },
  settle(v) { const r = Store.settle(F.draw, v); if (!r.ok) toast(r.msg); render(); scrollTo(0, 0); },
  resume(v) { F.draw = v; if (Store.s.phase !== 'exchange') Store.setPhase('exchange'); go('#/t/draw'); }, drnew() { F.draw = null; render(); }
};

document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) Act[b.dataset.act](b.dataset.v); });
document.addEventListener('click', e => { if (e.target.closest('.t-nav a[aria-current]')) setNav(false); }); // 點目前所在的頁面：只關閉選單
document.addEventListener('keydown', e => { if (e.key === 'Escape' && navOpen) setNav(false); });
matchMedia('(min-width: 960px)').addEventListener('change', e => { if (e.matches) setNav(false); });
document.addEventListener('submit', e => { const f = e.target.dataset.submit; if (f) { e.preventDefault(); Submit[f](); } });
document.addEventListener('input', e => {
  const el = e.target, k = el.dataset.f; if (!k) return;
  const v = el.type === 'checkbox' ? el.checked : el.value, p = k.split('.');
  if (p[1]) F[p[0]][p[1]] = v; else F[k] = v;
  if (k === 'fcat') F.flabel = '';
  if (['q', 'fcat', 'flabel', 'fst'].includes(k)) F.more = 20;
  if ('r' in el.dataset && !e.isComposing) render();
});
document.addEventListener('compositionend', e => { if (e.target.dataset && 'r' in e.target.dataset) render(); });
document.addEventListener('change', e => {
  if (e.target.matches('.pick input')) Motion.bounce(e.target.nextElementSibling);
  if ('scan' in e.target.dataset) { F.scanId = e.target.value; return Act.scanV(); }
  const k = e.target.dataset.photo, file = k && e.target.files[0]; if (!file) return;
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => { const z = Math.min(1, 560 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * z; c.height = img.height * z; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); F[k].photo = c.toDataURL('image/jpeg', .72); URL.revokeObjectURL(url); if (k === 'ed') openEdit(F.ed.id); else render(); };
  img.onerror = () => toast('無法讀取這個檔案，請改選 JPG 或 PNG 照片');
  img.src = url;
});
modal.addEventListener('close', () => { F.ed = null; });
addEventListener('hashchange', () => { const nav = navOpen; navOpen = false; F.err = {}; F.regDone = null; if (route()[1] !== 'draw') { const d = Store.s.draws.find(x => x.id === F.draw); if (d && d.status !== 'pending') F.draw = null; } render(nav); scrollTo(0, 0); const ham = nav && $('.t-head .ham'); if (ham) ham.focus({ preventScroll: true }); });
addEventListener('storage', () => { if (!modal.open) render(); });
Store.load(); Motion.remember();
render();

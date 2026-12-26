/* 動態效果與畫面更新。系統開啟「減少動態效果」時，全部直接切換。 */
const Motion = (function () {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const order = ['gate', 'login', 's-home', 's-wallet', 's-records', 's-stock', 't-dashboard', 't-register', 't-items', 't-redeem', 't-draw'];
  let hot = [], entered = null; // 這次更新中剛被選取的按鈕、剛換上的頁面

  /* 只更新有變動的部分：保留原本的按鈕與捲動位置，狀態才能平順過渡 */
  function same(a, b) { return a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.nodeType !== 1 || (a.dataset.key === b.dataset.key && a.getAttribute('type') === b.getAttribute('type'))); }
  function sync(a, b) {
    if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
    if (a.classList.contains('thumb') || a.classList.contains('t-pile')) return;
    for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) {
      if ((name === 'aria-pressed' && value === 'true') || name === 'aria-current') hot.push(a);
      a.setAttribute(name, value);
    }
    for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
    children(a, b);
    if (a.nodeName === 'INPUT') {
      if (a.type === 'checkbox' || a.type === 'radio') a.checked = b.hasAttribute('checked');
      else if (a.type !== 'file' && a.value !== b.value) a.value = b.value;
    } else if (a.nodeName === 'TEXTAREA') { if (a.value !== b.value) a.value = b.value; }
    else if (a.nodeName === 'SELECT' && a.value !== b.value) a.value = b.value;
  }
  function children(a, b) {
    const next = [...b.childNodes], old = [...a.childNodes];
    next.forEach((n, i) => {
      const o = old[i];
      if (o && same(o, n)) return sync(o, n);
      if (o) o.replaceWith(n); else a.append(n);
    });
    old.slice(next.length).forEach(o => o.remove());
  }
  function patch(root, html) {
    const t = document.createElement('div'); t.innerHTML = html;
    const before = root.querySelector('main'), from = before && before.dataset.key;
    children(root, t);
    const m = root.querySelector('main');
    if (from && m && m.dataset.key !== from) entered = { el: m, from };
  }

  function bounce(el) { if (el && !calm.matches) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(.94)', offset: .25 }, { transform: 'scale(1.045)', offset: .6 }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' }); }
  /* 換頁滑入：手機由畫面外整頁滑入，電腦短距離滑入；從漢堡選單換頁時，等選單開始收起再滑入 */
  function slide(el, dir, wait) {
    if (calm.matches) return;
    const wide = innerWidth >= 960;
    el.animate([{ transform: `translateX(${dir * (wide ? 120 : innerWidth)}px)`, opacity: wide ? 0 : .3 }, { transform: 'none', opacity: 1 }], { duration: wide ? 420 : 480, delay: wait ? 140 : 0, fill: 'backwards', easing: 'cubic-bezier(.22, .8, .24, 1)' });
  }

  /* 滑動底色對齊目前選項 */
  function thumbs(jump) {
    document.querySelectorAll('.thumb').forEach(t => {
      const on = t.parentNode.querySelector('[aria-pressed=true], [aria-current]'), still = jump || t.style.opacity !== '1';
      if (!on) { t.style.opacity = 0; return; }
      if (still) t.style.transition = 'none';
      t.style.width = on.offsetWidth + 'px'; t.style.height = on.offsetHeight + 'px';
      t.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`; t.style.opacity = 1;
      if (still) { t.offsetWidth; t.style.transition = ''; }
    });
  }
  function play(viaNav) {
    thumbs();
    hot.forEach(el => bounce(el.closest('.s-nav') ? el.querySelector('img') : el)); hot = [];
    if (entered) { slide(entered.el, !viaNav && order.indexOf(entered.el.dataset.key) < order.indexOf(entered.from) ? -1 : 1, viaNav); entered = null; }
    tokens(); pile();
  }

  /* 工作人員端選單底部：扭蛋不斷掉落，互相碰撞、沿著堆積面滑落；堆滿後底部的扭蛋會漏出去，上方再補進新的。手機版在選單打開時播放 */
  const desk = matchMedia('(min-width: 960px)'); let piled = null;
  function pile() {
    const box = document.querySelector('.t-pile'), show = box && (desk.matches || box.parentNode.classList.contains('on'));
    if (piled && (!show || piled !== box)) { piled.replaceChildren(); piled = null; }
    if (!show || piled) return;
    piled = box;
    const R = 17, DT = 1 / 120, G = 520, MAX = 300, eggs = []; // 秒、重力、最快落下速度（px/秒）
    let W = box.clientWidth, H = box.clientHeight, wait = 0, full = false;
    const room = () => Math.round(W * Math.min(H * .5, 118) * .8 / 1080); // 堆積高度約為此區的一半，上方保持空白
    /* 扭蛋大小都相同，只有彼此的間距 r 略有不同，堆起來才不會太整齊 */
    function drop() {
      const r = R * (1 + Math.random() * .2), el = document.createElement('i');
      el.style.width = el.style.height = R * 2 + 'px'; el.innerHTML = EGG_SVG; box.append(el);
      eggs.push({ el, r, x: r + Math.random() * (W - 2 * r), y: -r, vx: (Math.random() - .5) * 90, vy: 40, a: Math.random() * 6.3, w: (Math.random() - .5) * 5, hit: false, out: false });
    }
    function step() {
      if ((wait -= DT) <= 0) {
        const inside = eggs.filter(e => !e.out);
        if (inside.length >= room()) { full = true; const low = inside.filter(e => e.hit && e.y > H - e.r * 1.6); if (low.length) low[Math.floor(Math.random() * low.length)].out = true; }
        drop(); wait = full ? 1 + Math.random() * .7 : .35 + Math.random() * .4;
      }
      for (const e of eggs) { e.px = e.x; e.py = e.y; e.was = e.hit; e.hit = false; e.fall = e.vy; e.vy = Math.min(e.vy + G * DT, MAX); e.x += e.vx * DT; e.y += e.vy * DT; }
      for (let k = 0; k < 6; k++) {
        for (let i = 0; i < eggs.length; i++) {
          const a = eggs[i]; if (a.out) continue;
          for (let j = i + 1; j < eggs.length; j++) {
            const b = eggs[j]; if (b.out) continue;
            const dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r, d2 = dx * dx + dy * dy;
            if (d2 >= min * min || !d2) continue;
            const d = Math.sqrt(d2), p = (min - d) / d / 2; a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p; a.hit = b.hit = true;
          }
          if (a.x < a.r) a.x = a.r; else if (a.x > W - a.r) a.x = W - a.r;
          if (a.y > H - R) { a.y = H - R; a.hit = true; }
        }
      }
      for (const e of eggs) {
        e.vx = (e.x - e.px) / DT; e.vy = (e.y - e.py) / DT;
        if (e.hit) {
          if (!e.was && e.fall > 110) e.vy = -.24 * e.fall; // 落地輕彈
          e.vx *= .994; if (Math.hypot(e.vx, e.vy) < 3) { e.x = e.px; e.y = e.py; e.vx = e.vy = 0; }
          e.w += (e.vx / e.r - e.w) * .12; // 滾動
        }
        e.a += e.w * DT;
      }
      for (let i = eggs.length; i--;) if (eggs[i].y > H + 24) { eggs[i].el.remove(); eggs.splice(i, 1); }
    }
    const draw = () => { for (const e of eggs) e.el.style.transform = `translate(${(e.x - R).toFixed(2)}px, ${(e.y - R).toFixed(2)}px) rotate(${e.a.toFixed(3)}rad)`; };
    if (calm.matches) { while (eggs.length < room()) step(); wait = 1e9; for (let n = 0; n < 480; n++) step(); draw(); return; } // 減少動態效果：直接顯示堆好的樣子
    let last = performance.now(), left = 0;
    requestAnimationFrame(function tick(now) {
      if (piled !== box || !box.isConnected) return;
      W = box.clientWidth; H = box.clientHeight;
      left += Math.min(Math.max(now - last, 0) / 1000, .05); last = now;
      while (left >= DT) { step(); left -= DT; }
      draw(); requestAnimationFrame(tick);
    });
  }
  desk.addEventListener('change', pile);
  addEventListener('resize', () => { if (calm.matches && piled) { piled.replaceChildren(); piled = null; pile(); } });

  /* 代幣數字滾動：和這個學號上次看到的餘額比較，有增減才播放 */
  let seen = {};
  function remember() { seen = {}; Object.values(Store.s.students).forEach(s => { seen[s.id] = s.tokens; }); }
  function tokens() {
    const r = document.querySelector('.roll'); if (!r || document.hidden) return;
    const to = Number(r.dataset.n), from = seen[r.dataset.who] || 0; seen[r.dataset.who] = to;
    if (from === to || calm.matches) return;
    r.querySelectorAll('.reel, .delta').forEach(e => e.remove());
    const n = Math.min(8, Math.abs(to - from)), list = Array.from({ length: n + 1 }, (_, i) => Math.round(from + (to - from) * i / n)), up = to > from;
    const reel = document.createElement('span'), delta = document.createElement('span'); reel.className = 'reel'; delta.className = 'delta'; reel.ariaHidden = delta.ariaHidden = 'true';
    reel.innerHTML = `<span>${(up ? list : list.slice().reverse()).map(v => `<i>${v}</i>`).join('')}</span>`; delta.textContent = (up ? '+' : '−') + Math.abs(to - from);
    r.append(reel, delta);
    const far = `translateY(${-100 * n / (n + 1)}%)`, time = 600 + n * 120, o = { duration: time, delay: 380, fill: 'both', easing: 'cubic-bezier(.3, 1.25, .5, 1)' };
    r.firstChild.animate([{ opacity: 0 }, { opacity: 0 }], { duration: time + 380 });
    reel.firstChild.animate([{ transform: up ? 'none' : far }, { transform: up ? far : 'none' }], o).onfinish = () => reel.remove();
    delta.animate([{ opacity: 0, transform: 'translateY(8px) scale(.7)' }, { opacity: 1, transform: 'none', offset: .25 }, { opacity: 1, transform: 'translateY(-8px)', offset: .7 }, { opacity: 0, transform: 'translateY(-28px)' }], { duration: 1500, delay: 380, fill: 'both', easing: 'ease-out' }).onfinish = () => delta.remove();
  }
  document.addEventListener('visibilitychange', tokens);

  /* 扭蛋揭曉：搖晃 → 打開 → 物品出現，約 1.8 秒；點一下可略過 */
  function reveal(item) {
    if (calm.matches) return;
    const old = document.querySelector('.reveal'); if (old) old.remove();
    const el = document.createElement('div'); el.className = 'reveal'; el.ariaHidden = 'true';
    el.innerHTML = `<div class="egg"><i class="ring"></i>${[0, 1, 2, 3, 4, 5, 6, 7].map(n => `<i class="dot" style="--a:${n * 45 + 22}deg;--c:var(--${['yellow', 'white', 'green', 'blue'][n % 4]})"></i>`).join('')}
      <div class="prize"><img src="${item.photo || CATS.find(c => c.id === item.cat).icon}" alt="" class="${item.photo ? 'pic' : ''}"></div>
      <svg viewBox="238 303 68 68"><path class="cap" d="M272,350.21c12.62,0,23.75-6.5,30.23-16.32-1.53-15.35-14.48-27.33-30.23-27.33s-28.7,11.99-30.23,27.33c6.48,9.82,17.61,16.32,30.23,16.32Z"/><path class="cup" d="M272,353.51c-12.15,0-23.03-5.52-30.28-14.18,1.22,15.67,14.3,28,30.28,28s29.07-12.34,30.28-28c-7.25,8.66-18.13,14.18-30.28,14.18Z"/></svg></div>`;
    const end = () => el.remove();
    el.addEventListener('click', end); el.addEventListener('animationend', e => { if (e.target === el) end(); });
    document.body.append(el);
  }

  /* 展示列高度會隨螢幕寬度改變，橘色頁首固定在它的下緣 */
  const demo = document.querySelector('#demo');
  new ResizeObserver(() => { document.documentElement.style.setProperty('--bar', demo.offsetHeight + 'px'); thumbs(true); }).observe(demo);
  if (document.fonts) document.fonts.ready.then(() => thumbs(true));
  addEventListener('load', () => thumbs(true)); // LOGO 載入後選單高度才固定
  return { patch, play, bounce, remember, reveal };
})();

/* قارئ الملفات: يعرض الصفحات داخل الموقع، مع فهرس وتكبير وشريط تنقّل. لا تحميل ولا نسخ ولا طباعة. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), src = $('#docs'); if (!src) return;
  const up = document.body.dataset.up, docs = JSON.parse(src.textContent), S = String.fromCharCode(1605, 1606, 1575, 1585, 1577, 124, 8750, 124, 1586);
  const V = document.currentScript.src.split('?')[1] || '', clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mem = (k, v) => { try { if (v === undefined) return localStorage[k]; localStorage[k] = v; } catch {} };
  const I = { x: 'M6 6l12 12M18 6 6 18', list: 'M4 6h.01M4 12h.01M4 18h.01M9 6h11M9 12h11M9 18h11', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14' }, ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/></svg>`;
  const A4 = 841.89 / 595.28, GAP = 16, PAD = 14, ZMAX = 4;
  let ui, sc, pg, pdf, on = -1, z = 1, base = 0, cur = 1, busy = false, raf = 0, wait = 0, RATIO = A4, pushed = false, lastTop = 0, moved = 0, job = 0; const live = new Map();
  const ph = () => base * z * RATIO, step = () => ph() + GAP;

  function build() {
    ui = document.createElement('dialog'); ui.className = 'rd'; ui.setAttribute('aria-label', 'قارئ الملفات');
    ui.innerHTML = `<header><button class="ib" data-a="shut" aria-label="أغلق الملف">${ic('x')}</button><h2></h2><output aria-live="off"></output><i class="line"></i></header>
<div class="sc" tabindex="0"><div class="pg"></div></div>
<div class="load"><span class="spin"><img src="${up}emblem.webp" alt=""></span><p role="status"></p><button class="btn" data-a="again" hidden>أعد المحاولة</button></div>
<footer><button class="ib" data-a="list" aria-label="فهرس الملف">${ic('list')}<span>الفهرس</span></button><input type="range" dir="rtl" min="1" value="1" aria-label="انتقل إلى صفحة"><button class="ib" data-a="out" aria-label="صغّر">${ic('minus')}</button><button class="ib" data-a="in" aria-label="كبّر">${ic('plus')}</button></footer>
<aside aria-label="فهرس الملف" hidden><h3>الفهرس</h3><button class="ib" data-a="list" aria-label="أغلق الفهرس">${ic('x')}</button><ol></ol></aside>`;
    const w = $('.bar .mini'); if (w) { const k = w.cloneNode(true); k.inert = false; $('header', ui).after(k); }        // الساعة والكرونومتر والأجندة داخل القارئ أيضًا
    document.body.append(ui); sc = $('.sc', ui); pg = $('.pg', ui); if (window.Waqt) Waqt.adopt(ui);
    ui.addEventListener('click', e => {
      const a = e.target.closest('[data-a]'), g = e.target.closest('[data-go]'), l = e.target.closest('.lk');
      if (l) { e.preventDefault(); follow(l.dest); } else if (g) { drawer(false); go(+g.dataset.go); }
      else if (a) ({ shut, list: () => drawer(), in: () => zoom(z < 1.2 ? 1.5 : z * 1.35), out: () => zoom(z / 1.35 < 1.1 ? 1 : z / 1.35), again: () => load(on, cur) })[a.dataset.a]();
      else if (!$('aside', ui).hidden && !e.target.closest('aside')) drawer(false);
    });
    ui.addEventListener('cancel', e => { e.preventDefault(); $('aside', ui).hidden ? shut() : drawer(false); });
    ['contextmenu', 'dragstart', 'copy', 'selectstart'].forEach(t => ui.addEventListener(t, e => e.preventDefault()));
    sc.addEventListener('scroll', () => { raf || (raf = requestAnimationFrame(() => { raf = 0; track(); })); }, { passive: true });
    const r = $('input', ui); r.addEventListener('input', () => { pill(+r.value); go(+r.value); });
    addEventListener('resize', () => { if (on >= 0 && pdf) fit(); });
    addEventListener('keydown', e => {
      if (on < 0) return; const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && 'spc'.includes(k)) return e.preventDefault();
      if (k === '+' || k === '=') zoom(z * 1.35); else if (k === '-') zoom(z / 1.35); else if (k === 'arrowleft') go(cur + 1); else if (k === 'arrowright') go(cur - 1); else return; e.preventDefault();
    });
    gestures();
  }
  function pill(n) { $('output', ui).textContent = `${n} / ${docs[on].n}`; }
  function drawer(v) { const a = $('aside', ui); a.hidden = v === undefined ? !a.hidden : !v; if (!a.hidden) { let h; for (const b of a.querySelectorAll('[data-go]')) { b.classList.remove('now'); if (+b.dataset.go <= cur) h = b; } if (h) { h.classList.add('now'); h.scrollIntoView({ block: 'center' }); } } }

  async function open(i, page) {
    ui || build(); document.documentElement.classList.add('reading');
    if (!ui.open) { ui.showModal ? ui.showModal() : ui.setAttribute('open', ''); if (!pushed) { history.pushState({ rd: 1 }, ''); pushed = true; } }
    if (on === i && pdf) { fit(); go(page || cur, true); } else await load(i, page || +mem('k:' + docs[i].s) || 1);
  }
  function shut() { if (pushed) history.back(); else hide(); }
  function hide() { pushed = false; job++; drawer(false); ui.close ? ui.close() : ui.removeAttribute('open'); document.documentElement.classList.remove('reading'); drop(() => true); marks(); }
  addEventListener('popstate', () => { if (ui && (ui.open || pushed)) hide(); });

  const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.append(s); });
  const lib = () => window.pdfjsLib ? Promise.resolve() : script(`${up}pdfjs/pdf.min.js`).then(() => { pdfjsLib.GlobalWorkerOptions.workerSrc = `${up}pdfjs/pdf.worker.min.js`; });
  async function pull(d, say) {
    const r = await fetch(`${up}${d.s}.bin`); if (!r.ok) throw new Error(r.status);
    if (!r.body || !r.body.getReader) return new Uint8Array(await r.arrayBuffer());
    const o = new Uint8Array(d.b), rd = r.body.getReader(); let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; if (n + value.length > d.b) throw new Error('size'); o.set(value, n); n += value.length; say(Math.round(n / d.b * 100)); }
    if (n !== d.b) throw new Error('size'); return o;
  }
  async function unseal(b, name) {
    const k = await crypto.subtle.importKey('raw', (await crypto.subtle.digest('SHA-256', new TextEncoder().encode(S + name))).slice(0, 16), 'AES-GCM', false, ['decrypt']);
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, k, b.subarray(12)));
  }
  async function load(i, page) {
    const me = ++job, d = docs[i], box = $('.load', ui), p = $('p', box), again = $('.btn', box);
    drop(() => true); if (pdf) { pdf.destroy(); pdf = null; } on = i; cur = page; z = 1; RATIO = d.r || A4; pg.replaceChildren();
    $('h2', ui).textContent = d.t; pill(page); box.hidden = false; box.classList.remove('bad'); again.hidden = true; p.textContent = 'نفتح لك الملف…'; $('footer', ui).inert = true;
    const r = $('input', ui); r.max = d.n; r.value = page;
    $('aside ol', ui).innerHTML = d.toc.map(([l, t, n, s]) => `<li class="l${l}"><button data-go="${n}"><span><b></b>${s ? '<small></small>' : ''}</span><i>${n}</i></button></li>`).join('');
    $('aside', ui).querySelectorAll('li').forEach((li, k) => { $('b', li).textContent = d.toc[k][1]; if (d.toc[k][3]) $('small', li).textContent = d.toc[k][3]; }); $('[data-a=list]', ui).hidden = d.toc.length < 2;
    try {
      const [raw] = await Promise.all([pull(d, v => { if (me === job) p.textContent = `نفتح لك الملف… ${v}٪`; }), lib()]); if (me !== job) return;
      const data = await unseal(raw, d.s.split('/').pop()); if (me !== job) return;
      const f = await pdfjsLib.getDocument({ data, isEvalSupported: false, useSystemFonts: false }).promise; if (me !== job) return f.destroy();
      pdf = f; pg.innerHTML = Array.from({ length: d.n }, (_, k) => `<div class="p" data-n="${k + 1}"></div>`).join('');
      fit(); go(page, true); box.hidden = true; $('footer', ui).inert = false; sc.focus({ preventScroll: true });
    } catch (e) { if (me !== job) return; console.warn(e); box.classList.add('bad'); p.textContent = 'تعذّر فتح الملف. تحقّق من اتصالك بالإنترنت.'; again.hidden = false; }
  }

  // ---------- المقاسات والتكبير ----------
  function size() { pg.style.setProperty('--w', base * z + 'px'); pg.style.setProperty('--h', ph() + 'px'); }
  function fit() { const k = (sc.scrollTop - PAD) / step(), had = base; base = Math.min(sc.clientWidth - (sc.clientWidth < 700 ? 16 : 60), 880); size(); if (had) sc.scrollTop = k * step() + PAD; track(); }
  function zoom(v, x = sc.clientWidth / 2, y = sc.clientHeight / 2) {
    v = clamp(v, 1, ZMAX); if (Math.abs(v - z) < .001) return;
    const r = pg.getBoundingClientRect(), s = sc.getBoundingClientRect(), ox = s.left + x - r.left, oy = s.top + y - r.top, w0 = base * z, n = Math.max(0, Math.floor((oy - PAD) / step())), fy = (oy - PAD - n * step()) / ph(), fx = (ox - (r.width - w0) / 2) / w0;
    moved = performance.now() + 700; z = v; size(); const q = pg.getBoundingClientRect();
    sc.scrollTop += q.top + PAD + n * step() + fy * ph() - (s.top + y); sc.scrollLeft += q.left + (q.width - base * z) / 2 + fx * base * z - (s.left + x);
    ui.classList.toggle('wide', z > 1.01); track();
  }
  function go(n, still) { n = clamp(n, 1, docs[on].n); if (!pdf) return; moved = performance.now() + 700; sc.scrollTo({ top: PAD + (n - 1) * step() - 8, behavior: still || Math.abs(n - cur) > 2 ? 'instant' : 'smooth' }); track(); }
  async function follow(d) { try { const a = typeof d === 'string' ? await pdf.getDestination(d) : d; go(await pdf.getPageIndex(a[0]) + 1); } catch {} }
  function track() {
    if (!pdf) return; const t = sc.scrollTop, n = clamp(Math.floor((t + sc.clientHeight * .42 - PAD) / step()) + 1, 1, docs[on].n);
    if (n !== cur || !$('output', ui).textContent) { cur = n; mem('k:' + docs[on].s, n); } pill(cur); $('input', ui).value = cur;
    $('.line', ui).style.transform = `scaleX(${docs[on].n > 1 ? (cur - 1) / (docs[on].n - 1) : 1})`;
    if (Math.abs(t - lastTop) > 26) { ui.classList.toggle('calm', t > lastTop && t > 120 && performance.now() > moved); lastTop = t; }      // الشريط يختفي أثناء القراءة، ويعود مع الصعود أو بلمسة
    clearTimeout(wait); wait = setTimeout(pump, live.size ? 70 : 0);
  }

  // ---------- الرسم: الصفحات الظاهرة وجاراتها فقط ----------
  const span = () => [Math.floor((sc.scrollTop - PAD) / step()) + 1, Math.floor((sc.scrollTop + sc.clientHeight - PAD) / step()) + 1];
  const drop = f => { for (const [n, o] of live) if (f(n)) { o.task && o.task.cancel(); o.el.replaceChildren(); if (o.c) o.c.width = o.c.height = 0; live.delete(n); } };
  const want = () => { const [a, b] = span(), l = []; for (let n = a; n <= b; n++) l.push(n); const m = (a + b) / 2; l.sort((x, y) => Math.abs(x - m) - Math.abs(y - m)); if (z < 2.2) l.push(b + 1, a - 1); return l.filter(n => n >= 1 && n <= docs[on].n); };
  const target = () => { const px = base * z * Math.min(devicePixelRatio || 1, 3); return Math.round(Math.min(px, Math.sqrt(11e6 / RATIO))); };
  async function pump() {
    if (busy || !pdf) return; busy = true; const me = job;
    try {
      for (;;) {
        const [a, b] = span(); drop(n => n < a - 3 || n > b + 3);
        const w = target(), n = want().find(n => { const o = live.get(n); return !o || Math.abs(o.w - w) > 2; }); if (!n || me !== job) break;
        await draw(n, w, me);
      }
    } finally { busy = false; if (me !== job && pdf) pump(); }
  }
  async function draw(n, w, me) {
    const el = pg.children[n - 1], page = await pdf.getPage(n); if (me !== job) return;
    const v0 = page.getViewport({ scale: 1 }), v = page.getViewport({ scale: w / v0.width }), c = document.createElement('canvas'); c.width = w; c.height = Math.round(v.height);
    const old = live.get(n), task = page.render({ canvasContext: c.getContext('2d', { alpha: false }), viewport: v }); live.set(n, { el, c: old && old.c, w, task });
    try { await task.promise; } catch (e) { if (live.get(n)?.task === task) live.set(n, { el, c: old && old.c, w }); return; }
    if (me !== job || !live.has(n)) { c.width = 0; return; }
    if (old && old.c) old.c.width = 0; live.set(n, { el, c, w }); el.replaceChildren(c);
    for (const a of await page.getAnnotations().catch(() => [])) if (a.subtype === 'Link' && a.dest) {
      const [x1, y1, x2, y2] = v0.convertToViewportRectangle(a.rect), l = document.createElement('a'); l.className = 'lk'; l.href = '#'; l.dest = a.dest; l.tabIndex = -1;
      l.style.cssText = `left:${Math.min(x1, x2) / v0.width * 100}%;top:${Math.min(y1, y2) / v0.height * 100}%;width:${Math.abs(x2 - x1) / v0.width * 100}%;height:${Math.abs(y2 - y1) / v0.height * 100}%`; if (live.get(n)?.c === c) el.append(l);
    }
    page.cleanup();
  }

  // ---------- الأصابع: تكبير بإصبعين، وضغطتان للتكبير ----------
  function gestures() {
    let g = null, tap = 0, tx = 0, ty = 0, t0 = 0; const mid = t => { const s = sc.getBoundingClientRect(); return [(t[0].clientX + t[1].clientX) / 2 - s.left, (t[0].clientY + t[1].clientY) / 2 - s.top]; }, far = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    sc.addEventListener('touchstart', e => { t0 = Date.now(); if (e.touches.length === 2) { const [x, y] = mid(e.touches), r = pg.getBoundingClientRect(), s = sc.getBoundingClientRect(); g = { d: far(e.touches), k: 1, x, y }; pg.style.transformOrigin = `${s.left + x - r.left}px ${s.top + y - r.top}px`; } }, { passive: true });
    sc.addEventListener('touchmove', e => { if (!g || e.touches.length !== 2) return; e.preventDefault(); g.k = clamp(far(e.touches) / g.d, .85 / z, ZMAX / z); pg.style.transform = `scale(${g.k})`; }, { passive: false });
    sc.addEventListener('touchend', e => {
      if (g && e.touches.length < 2) { const { k, x, y } = g; g = null; pg.style.transform = ''; zoom(z * k, x, y); tap = 0; return; }
      if (e.changedTouches.length !== 1 || e.touches.length || e.target.closest('.lk')) return; const t = e.changedTouches[0], now = Date.now(), s = sc.getBoundingClientRect();
      if (now - tap < 320 && Math.hypot(t.clientX - tx, t.clientY - ty) < 32) { e.preventDefault(); tap = 0; zoom(z > 1.2 ? 1 : 2.2, t.clientX - s.left, t.clientY - s.top); } else { tap = now; tx = t.clientX; ty = t.clientY; const at = sc.scrollTop; setTimeout(() => { if (tap === now && Math.abs(sc.scrollTop - at) < 4 && t0 && now - t0 < 260) ui.classList.toggle('calm'); }, 330); }
    }, { passive: false });
    sc.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); const s = sc.getBoundingClientRect(); zoom(z * Math.exp(-e.deltaY / 240), e.clientX - s.left, e.clientY - s.top); }, { passive: false });
    sc.addEventListener('dblclick', e => { const s = sc.getBoundingClientRect(); zoom(z > 1.2 ? 1 : 2, e.clientX - s.left, e.clientY - s.top); });
  }

  // ---------- أزرار الصفحة ----------
  function marks() { document.querySelectorAll('[data-read]:not([data-page]) [data-word]').forEach(b => { const i = +b.closest('[data-read]').dataset.read, n = +mem('k:' + docs[i].s); if (n > 1) b.textContent = `أكمل من الصفحة ${n}`; }); }
  marks();
  // رابط فيه رقم صفحة، مثل ‎#p17: يفتح الملف عند فصل الوحدة
  let start = docs.length === 1 && +(location.hash.match(/^#p(\d+)$/) || [])[1]; if (start > 1 && start <= docs[0].n) document.querySelectorAll('[data-read="0"]:not([data-page]) [data-word]').forEach(b => { b.textContent = `اقرأ من الصفحة ${start}`; }); else start = 0;
  addEventListener('contextmenu', e => { if (e.target.closest('.bk')) e.preventDefault(); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-read]'); if (!b || b.closest('dialog')) return; e.preventDefault(); const s = start; start = 0; open(+b.dataset.read, +b.dataset.page || s); });
})();

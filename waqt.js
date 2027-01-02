/* شريط الوقت: ساعة ذهبية وساعة رقمية، والتاريخان الميلادي والهجري، والكرونومتر، وأجندة التقويم.
   يعمل في كل صفحة وداخل قارئ الملفات. والمواعيد والكرونومتر تُحفظ في جهاز الزائر وحده. */
(() => {
  const D = document, H = D.documentElement, $ = (s, r = D) => r.querySelector(s), each = (s, f, r = D) => r.querySelectorAll(s).forEach(f), band = $('#wq'); if (!band) return;
  const up = D.body.dataset.up, two = n => String(n).padStart(2, '0'), put = (n, v) => { if (n.textContent !== v) n.textContent = v; };
  const el = (t, c, x) => { const e = D.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const get = k => { try { return JSON.parse(localStorage[k]); } catch { return null; } }, set = (k, v) => { try { localStorage[k] = JSON.stringify(v); } catch {} };
  const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  /* ---------- التاريخ ---------- */
  const DAY = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const MON = ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const HIJ = ['محرّم', 'صفر', 'ربيع الأوّل', 'ربيع الثاني', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوّال', 'ذو القعدة', 'ذو الحجّة'];
  let SHIFT = +band.dataset.h || 0;              // يصحّحه الأستاذ من خانته إذا اختلفت رؤية الهلال في الجزائر عن تقويم أم القرى
  let F = null; try { F = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }); if (F.resolvedOptions().calendar !== 'islamic-umalqura') F = null; } catch {}
  function hijri(y, m, d) {                      // [السنة، الشهر من 1 إلى 12، اليوم]
    const t = Date.UTC(y, m, d + SHIFT, 12);
    if (F) { const o = {}; for (const p of F.formatToParts(t)) o[p.type] = parseInt(p.value, 10); if (o.day && o.month && o.year) return [o.year, o.month, o.day]; }
    const f = Math.floor; let l = f(t / 864e5) + 2440588 - 1948440 + 10632; const n = f((l - 1) / 10631); l = l - 10631 * n + 354;      // متصفّح قديم: التقويم الهجري الحسابي
    const j = f((10985 - l) / 5316) * f((50 * l) / 17719) + f(l / 5670) * f((43 * l) / 15238); l = l - f((30 - j) / 15) * f((17719 * j) / 50) - f(j / 16) * f((15238 * j) / 43) + 29;
    const k = f((24 * l) / 709); return [30 * n + j - 30, k, l - f((709 * k) / 24)];
  }
  const greg = (y, m, d) => `${DAY[new Date(y, m, d).getDay()]} ${d} ${MON[m]} ${y}`, hijt = h => `${h[2]} ${HIJ[h[1] - 1]} ${h[0]} هـ`;
  const key = (y, m, d) => `${y}-${two(m + 1)}-${two(d)}`, ymd = k => k.split('-').map((x, i) => i === 1 ? x - 1 : +x);

  /* ---------- الساعتان ---------- */
  let T = 0, was = -9, today = '';
  function tick() {
    clearTimeout(T); const n = new Date(), P = [n.getHours(), n.getMinutes(), n.getSeconds()], z = P[0] * 3600 + P[1] * 60 + P[2], jump = z - was !== 1; was = z;
    each('.dg [data-u]', e => put(e, two(P[e.dataset.u])));
    each('.ck', c => { c.classList.toggle('jump', jump); c.style.setProperty('--h', `${z / 120}deg`); c.style.setProperty('--m', `${z / 10}deg`); c.style.setProperty('--s', `${z * 6}deg`); });
    const k = key(n.getFullYear(), n.getMonth(), n.getDate()); if (k !== today) { today = k; dates(); }
    if (!D.hidden) T = setTimeout(tick, 1003 - Date.now() % 1000);
  }
  function dates(r = D) {
    const [y, m, d] = ymd(today), h = hijri(y, m, d), g = greg(y, m, d), t = { g, s: `${DAY[new Date(y, m, d).getDay()]} ${d} ${MON[m]}`, h: hijt(h), n: String(d) };
    each('[data-d]', e => put(e, t[e.dataset.d]), r); next();
  }

  /* ---------- الكرونومتر: يُحسب من لحظة البداية، فيستمرّ حين ينتقل التلميذ إلى صفحة أخرى ---------- */
  const CK = 'manara.chrono', fresh = (m = 'up', dur = 36e5) => ({ m, dur, acc: 0, t0: 0, laps: [], end: 0 }); let c = { ...fresh(), ...get(CK) }, B = 0, pc, ac;
  const gone = () => Math.max(0, c.acc + (c.t0 ? Date.now() - c.t0 : 0)), shown = () => c.m === 'down' ? Math.max(0, c.dur - gone()) : gone();
  const hms = ms => { const s = Math.floor(ms / 1000 + (c.m === 'down' && ms % 1000 ? 1 : 0)); return [Math.min(99, Math.floor(s / 3600)), Math.floor(s / 60) % 60, s % 60].map(two); };
  const txt = ms => { const a = hms(ms); return a[0] === '00' ? `${a[1]}:${a[2]}` : `${+a[0]}:${a[1]}:${a[2]}`; };
  const keep = () => set(CK, c);
  function bell() {
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const t = ac.currentTime + .05;
      for (const k of [0, 1.7, 3.4]) for (const [f, g, d] of [[587, .26, 2.8], [1174, .12, 2], [1761, .07, 1.3], [2489, .04, .8]]) { const o = ac.createOscillator(), v = ac.createGain(); o.frequency.value = f; v.gain.setValueAtTime(0, t + k); v.gain.linearRampToValueAtTime(g, t + k + .01); v.gain.exponentialRampToValueAtTime(.0004, t + k + d); o.connect(v).connect(ac.destination); o.start(t + k); o.stop(t + k + d); } } catch {}
    try { navigator.vibrate && navigator.vibrate([350, 250, 350, 250, 350]); } catch {}
  }
  function beat() {
    clearTimeout(B); const late = c.t0 && c.m === 'down' ? gone() - c.dur : -1;
    if (late >= 0) { c.acc = c.dur; c.t0 = 0; c.end = Date.now() - late; keep(); if (late < 6e4) bell(); }
    const e = gone(), run = !!c.t0, over = !!c.end, v = over ? 'انتهى الوقت' : txt(shown());
    H.classList.toggle('chr-run', run); H.classList.toggle('chr-on', run || e > 0); H.classList.toggle('chr-end', over);
    each('[data-w=chr]', b => { put($('.vl', b), v); b.setAttribute('aria-label', `الكرونومتر، ${v}`); });
    each('[data-w=chr] .ic', i => i.style.setProperty('--t', `${Math.floor(e / 1000) * 6}deg`));
    if (pc && pc.open) face();
    if (run && !D.hidden) { const r = shown() % 1000; B = setTimeout(beat, (c.m === 'down' ? r || 1000 : 1000 - r) + 4); }
  }
  const act = {
    go() { if (c.end || (c.m === 'down' && gone() >= c.dur)) c = fresh(c.m, c.dur); if (c.t0) { c.acc = gone(); c.t0 = 0; } else { c.t0 = Date.now(); try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} } },
    lap() { c.laps.push(gone()); }, zero() { c = fresh(c.m, c.dur); }
  };
  const PRE = [[18e5, '30 دقيقة'], [36e5, 'ساعة'], [72e5, 'ساعتان'], [126e5, '3 سا و30 د'], [162e5, '4 سا و30 د']];
  function face() {
    const a = hms(shown()), e = gone(), run = !!c.t0;
    each('[data-q]', i => put(i, a[i.dataset.q]), pc); $('.ic', pc).style.setProperty('--t', `${Math.floor(e / 1000) * 6}deg`);
    each('[data-m]', b => b.setAttribute('aria-pressed', b.dataset.m === c.m), pc); $('.pre', pc).hidden = c.m === 'up'; each('[data-t]', b => b.setAttribute('aria-pressed', +b.dataset.t === c.dur), pc);
    put($('[data-c=go]', pc), run ? 'توقّف' : c.end ? 'ابدأ من جديد' : e ? 'تابع' : 'ابدأ'); $('[data-c=lap]', pc).disabled = !run; $('[data-c=zero]', pc).disabled = !e;
    const L = $('.laps', pc); if (L.childElementCount !== c.laps.length) { L.replaceChildren(...c.laps.map((t, i) => { const li = el('li'); li.append(el('b', '', `التمرين ${i + 1}`), el('span', '', txt(t - (c.laps[i - 1] || 0)))); return li; })); if (L.lastChild) L.lastChild.scrollIntoView({ block: 'nearest' }); }
  }
  function sheet(title, html) {
    const d = el('dialog', 'wp'); d.setAttribute('aria-label', title); d.innerHTML = `<div class="wh"><h2>${title}</h2><button class="wx" aria-label="إغلاق">${X}</button></div>${html}`;
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('.wx')) d.close(); }); D.body.append(d); return d;
  }
  function chrono() {
    if (!pc) {
      pc = sheet('الكرونومتر', `<div class="seg"><button data-m="up">يعدّ من الصفر</button><button data-m="down">عدّ تنازلي</button></div>
<div class="face"><span class="ic"><img src="${up}g/chrono.webp" alt=""><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 59V34"/></svg></span><span class="dg"><i data-q="0"></i><s>:</s><i data-q="1"></i><s>:</s><i data-q="2"></i></span></div>
<div class="pre" aria-label="مدّة العدّ التنازلي">${PRE.map(([t, n]) => `<button data-t="${t}">${n}</button>`).join('')}</div>
<div class="go"><button class="btn big" data-c="go"></button><button class="btn ghost" data-c="lap">أنهيتُ تمرينًا</button><button class="btn ghost" data-c="zero">صفّر</button></div><ol class="laps"></ol>
<p class="wn">يستمرّ العدّ حتى لو انتقلت إلى صفحة أخرى أو فتحت ملفًّا.</p>`);
      pc.addEventListener('click', e => { const b = e.target.closest('[data-c],[data-m],[data-t]'); if (!b || b.disabled) return; if (b.dataset.c) act[b.dataset.c](); else if (b.dataset.m) { if (b.dataset.m === c.m) return; c = fresh(b.dataset.m, c.dur); } else c = fresh('down', +b.dataset.t); keep(); beat(); });
    }
    pc.showModal(); beat();
  }

  /* ---------- الأجندة: تقويم ميلادي وهجري، ومواعيد يكتبها التلميذ ---------- */
  const AK = 'manara.agenda'; let ag = get(AK) || {}, pa, Y, M, sel;
  const GE = { '1-1': 'رأس السنة الميلادية', '1-12': 'رأس السنة الأمازيغية، يناير', '2-18': 'اليوم الوطني للشهيد', '3-14': 'اليوم العالمي للرياضيات', '3-19': 'عيد النصر', '4-16': 'يوم العلم', '5-1': 'عيد العمّال', '5-19': 'اليوم الوطني للطالب', '7-5': 'عيد الاستقلال والشباب', '8-20': 'اليوم الوطني للمجاهد', '10-5': 'اليوم العالمي للمعلّم', '11-1': 'ذكرى اندلاع ثورة التحرير' };
  const HE = { '1-1': 'أوّل محرّم، رأس السنة الهجرية', '1-10': 'عاشوراء', '3-12': 'المولد النبوي الشريف', '9-1': 'أوّل رمضان', '10-1': 'عيد الفطر', '12-10': 'عيد الأضحى' };
  const feast = (m, d, h) => [GE[`${m + 1}-${d}`], HE[`${h[1]}-${h[2]}`]].filter(Boolean);
  const far = k => { const n = Math.round((Date.UTC(...ymd(k)) - Date.UTC(...ymd(today))) / 864e5), r = n % 100; return n === 0 ? 'اليوم' : n === 1 ? 'غدًا' : n === 2 ? 'بعد يومين' : `بعد ${n} ${r > 2 && r < 11 ? 'أيّام' : r > 10 ? 'يومًا' : 'يوم'}`; };
  const coming = () => Object.keys(ag).filter(k => k >= today && ag[k].length).sort().flatMap(k => ag[k].map(t => [k, t]));
  function next() { const n = coming()[0]; each('[data-w=cal] .vl', v => put(v, n ? `${far(n[0])}: ${n[1]}` : 'اكتب مواعيدك')); }
  function month() {
    const off = new Date(Y, M, 1).getDay(), N = new Date(Y, M + 1, 0).getDate(), a = hijri(Y, M, 1), b = hijri(Y, M, N), G = $('.gd', pa), [sy, sm, sd] = ymd(sel);
    put($('.mo b', pa), `${MON[M]} ${Y}`); put($('.mo small', pa), a[1] === b[1] ? `${HIJ[a[1] - 1]} ${a[0]} هـ` : `${HIJ[a[1] - 1]}${a[0] === b[0] ? '' : ` ${a[0]}`} – ${HIJ[b[1] - 1]} ${b[0]} هـ`);
    const C = Array.from({ length: off }, () => el('span'));
    for (let d = 1; d <= N; d++) {
      const k = key(Y, M, d), h = hijri(Y, M, d), x = el('button'), w = (off + d - 1) % 7, f = feast(M, d, h), n = (ag[k] || []).length;
      x.dataset.k = k; x.className = [k === today && 'now', w > 4 && 'we'].filter(Boolean).join(' '); x.setAttribute('aria-pressed', k === sel); x.setAttribute('aria-label', [greg(Y, M, d), hijt(h), ...f, n && `المواعيد: ${n}`].filter(Boolean).join('، '));
      x.append(el('b', '', d), el('small', '', h[2])); if (n || f.length) { const u = el('u'); if (f.length) u.append(el('i', 'f')); if (n) u.append(el('i')); x.append(u); } C.push(x);
    }
    G.replaceChildren(...C);
    const h = hijri(sy, sm, sd), t = $('.dy h3', pa); t.replaceChildren(greg(sy, sm, sd), el('em', '', hijt(h))); put($('.fs', pa), feast(sm, sd, h).join('، ')); $('.fs', pa).hidden = !$('.fs', pa).textContent;
    $('.ag', pa).replaceChildren(...(ag[sel] || []).map((s, i) => { const li = el('li'), r = el('button'); r.innerHTML = X; r.dataset.r = i; r.setAttribute('aria-label', `احذف: ${s}`); li.append(el('span', '', s), r); return li; }));
    const q = coming().filter(x => x[0] !== sel).slice(0, 5), nx = $('.nx', pa); nx.hidden = !q.length; $('div', nx).replaceChildren(...q.map(([k, s]) => { const r = el('button'); r.dataset.k = k; r.append(el('b', '', s), el('span', '', far(k))); return r; }));
  }
  const move = n => { const d = new Date(Y, M + n, 1); Y = d.getFullYear(); M = d.getMonth(); month(); };
  function agenda() {
    if (!pa) {
      pa = sheet('الأجندة', `<div class="mo"><button data-n="-1" aria-label="الشهر السابق"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button><div aria-live="polite"><b></b><small></small></div><button data-n="1" aria-label="الشهر التالي"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button></div>
<div class="wd" aria-hidden="true">${['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'].map(d => `<span>${d}</span>`).join('')}</div><div class="gd"></div>
<div class="dy"><h3></h3><p class="fs"></p><ul class="ag"></ul><form class="ad"><input maxlength="90" enterkeyhint="done" autocomplete="off" aria-label="موعد جديد" placeholder="مثال: فرض الرياضيات"><button class="btn">أضف</button></form></div>
<div class="nx"><h3>المواعيد القادمة</h3><div></div></div><p class="wn">مواعيدك محفوظة في جهازك وحده. والتاريخ الهجري حسب تقويم أم القرى، وقد يختلف يومًا عن رؤية الهلال.</p>`);
      pa.addEventListener('click', e => {
        const n = e.target.closest('[data-n]'), k = e.target.closest('[data-k]'), r = e.target.closest('[data-r]');
        if (n) move(+n.dataset.n); else if (k) { sel = k.dataset.k; [Y, M] = ymd(sel); month(); } else if (r) { ag[sel].splice(+r.dataset.r, 1); if (!ag[sel].length) delete ag[sel]; set(AK, ag); month(); next(); }
      });
      $('.ad', pa).addEventListener('submit', e => { e.preventDefault(); const i = $('input', e.target), s = i.value.trim(); if (!s) return i.focus(); (ag[sel] = ag[sel] || []).push(s); i.value = ''; set(AK, ag); month(); next(); });
      let x0 = null, y0; const g = $('.gd', pa); g.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true }); g.addEventListener('touchend', e => { if (x0 === null) return; const t = e.changedTouches[0], dx = t.clientX - x0; if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(t.clientY - y0)) move(dx > 0 ? 1 : -1); x0 = null; });
    }
    sel = today; [Y, M] = ymd(today); month(); pa.showModal(); $('.wx', pa).focus({ preventScroll: true }); pa.scrollTop = 0;
  }

  /* ---------- التشغيل ---------- */
  D.addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (b) b.dataset.w === 'chr' ? chrono() : agenda(); });
  D.addEventListener('visibilitychange', () => { if (!D.hidden) { tick(); beat(); } });
  addEventListener('pageshow', e => { if (e.persisted) { c = { ...fresh(), ...get(CK) }; ag = get(AK) || {}; tick(); beat(); next(); } });
  addEventListener('storage', e => { if (e.key === CK) { c = { ...fresh(), ...get(CK) }; beat(); } else if (e.key === AK) { ag = get(AK) || {}; next(); if (pa && pa.open) month(); } });
  window.Waqt = { adopt(n) { dates(n); was = -9; tick(); beat(); }, shift(n) { SHIFT = n; band.dataset.h = n; dates(); } };      // adopt للقارئ: شريط جديد أُضيف إلى الصفحة. وshift لخانة الأستاذ
  tick(); beat(); D.addEventListener('DOMContentLoaded', () => dates());      // ما كان في آخر الصفحة يُملأ بعد وصوله
  const bar = $('.bar'), mini = $('.mini', bar); if (mini && window.IntersectionObserver) new IntersectionObserver(([e]) => { const p = !e.isIntersecting && e.boundingClientRect.top < 200; bar.classList.toggle('past', p); mini.inert = !p; }, { rootMargin: `-${bar.offsetHeight + 14}px 0px 0px` }).observe(band);
})();

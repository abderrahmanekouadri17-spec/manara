(() => {
  // لا شريط تثبيت تلقائيًّا، حتى لا يخلط الزائر بين الموقع والتطبيق. وتبقى «إضافة إلى الشاشة الرئيسية» في قائمة المتصفّح
  addEventListener('beforeinstallprompt', e => e.preventDefault());
  const $ = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
  const up = document.body.dataset.up, ua = navigator.userAgent;
  // جهاز الأستاذ: أزرار الرفع والإضافة لا تظهر إلا في جهاز فُعّلت فيه خانته (rafa.js)
  try { if (localStorage['manara.key']) document.documentElement.classList.add('ustadh'); } catch {}
  // باب الأستاذ: ثلاث ضغطات متتابعة على الشعار في أسفل الصفحة تفتح خانته من أيّ متصفّح. لا ترفع الخانة شيئًا بلا مفتاحه
  let taps = []; $('footer img').addEventListener('click', e => { taps = [...taps.filter(t => e.timeStamp - t < 1600), e.timeStamp]; if (taps.length > 2) { taps = []; location.href = ($('.fab') || { href: `${up}nashr/` }).href; } });
  // الأيقونة المضغوطة هي التي تنتقل إلى الصفحة التالية
  document.addEventListener('click', e => { const a = e.target.closest('a[href]'), g = a && a.querySelector('.gem'); if (!g || e.defaultPrevented) return; all('.gem').forEach(x => { x.style.viewTransitionName = x === g ? 'gem' : 'none'; }); });
  addEventListener('pageshow', e => { if (e.persisted) all('.gem').forEach(x => { x.style.viewTransitionName = ''; }); });
  const cur = $('nav [aria-current]'); if (cur && cur.parentNode.scrollWidth > cur.parentNode.clientWidth) cur.parentNode.scrollLeft += cur.getBoundingClientRect().left - innerWidth / 2 + cur.offsetWidth / 2;
  // تحميل التطبيق: الإصدار والحجم، وتنبيه المتصفّحات الداخلية وهواتف آيفون
  if ($('#get')) {
    const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios) { $('#ios').classList.add('on'); $('#get').remove(); $('#meta').remove(); }
    else if (/Android/.test(ua) && /FBAN|FBAV|FB_IAB|Instagram|Messenger|TikTok|musical_ly|Snapchat|; wv\)/.test(ua)) $('#inapp').classList.add('on');
    fetch(up + 'version.json', { cache: 'no-store' }).then(r => r.json()).then(v => {
      if ($('#meta')) $('#meta').textContent = `لهواتف أندرويد 7 فما فوق، ${Math.round(v.bytes / 1e6)} ميغابايت`;
      $('#sha').textContent = v.sha256; $('#cert').textContent = v.cert;
    }).catch(() => {});
    all('a[href$=".apk"]').forEach(a => a.addEventListener('click', () => setTimeout(() => { if ($('#meta')) $('#meta').textContent = 'بدأ التنزيل. تابعه في إشعارات هاتفك.'; }, 900)));
  }
  // صفّ الكتب المتحرّك: سهم من كل جهة ينقلك إلى الكتب التالية، ويبهت عند آخر الصفّ
  all('.lane').forEach(w => {
    const u = $('.strip', w), [r, l] = all('.ar', w), B = u.children, far = () => Math.abs(u.scrollLeft), end = () => u.scrollWidth - u.clientWidth;
    const ends = () => { r.hidden = l.hidden = end() < 8; r.setAttribute('aria-disabled', far() < 8); l.setAttribute('aria-disabled', far() > end() - 8); };
    const fit = () => { const b = $('.bk', u); w.style.setProperty('--y', `${Math.round(b.getBoundingClientRect().top - w.getBoundingClientRect().top + b.offsetHeight / 2)}px`); ends(); };
    const go = d => { const s = Math.abs(B[1].getBoundingClientRect().left - B[0].getBoundingClientRect().left), n = Math.max(1, Math.round((u.clientWidth - 48) / s)); u.scrollBy({ left: -d * n * s, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    if (B.length < 2) return; for (const b of [r, l]) b.addEventListener('click', () => b.getAttribute('aria-disabled') === 'true' || go(+b.dataset.ar));
    u.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', fit); addEventListener('load', fit); fit();
  });
  // معادلة أطول من عرض الشاشة تُمرَّر أفقيًّا وحدها
  all('.prose .katex').forEach(k => { if (!k.closest('.katex-display') && k.offsetWidth > k.closest('.prose').clientWidth - 40) { const s = document.createElement('span'); s.className = 'long'; k.replaceWith(s); s.append(k); } });
  all('[data-share]').forEach(b => b.addEventListener('click', () => {
    const u = ($('link[rel=canonical]') || location).href, was = b.textContent;
    if (navigator.share) return navigator.share({ title: document.title, url: u }).catch(() => {});
    navigator.clipboard.writeText(u).then(() => { b.textContent = 'نُسخ الرابط'; setTimeout(() => { b.textContent = was; }, 2500); });
  }));
  all('.yt').forEach(b => b.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.title = document.title;
    const d = document.createElement('div'); d.className = 'yt'; d.append(f); b.replaceWith(d);
  }));
  // البحث: يتجاهل التشكيل وأشكال الهمزة والتاء المربوطة
  const norm = t => t.normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').toLowerCase();
  let data; const box = $('#seek'), q = $('#q'), hits = $('#hits');
  const run = () => {
    const w = norm(q.value).split(/\s+/).filter(Boolean).map(k => k.length > 4 && k.startsWith('ال') ? k.slice(2) : k); hits.replaceChildren();
    if (!w.length || !data) return;
    const r = data.map(p => { const t = norm(p.t), x = norm(`${p.s} ${p.x}`); return [p, w.every(k => t.includes(k) || x.includes(k)) ? w.filter(k => t.includes(k)).length + 1 + (/^[ak]\//.test(p.h) ? .5 : 0) : 0]; }).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 20);
    if (!r.length) { hits.textContent = 'لا نتيجة لهذه الكلمات. جرّب كلمة أقصر.'; return; }
    const ul = document.createElement('ul'); ul.className = 'rows';
    for (const [p] of r) {
      const li = document.createElement('li'), a = document.createElement('a'), tx = document.createElement('span'), b = document.createElement('b'), m = document.createElement('span');
      a.href = up + p.h; tx.className = 'tx'; b.textContent = p.t; m.className = 'mt'; m.textContent = p.s;
      const i = document.createElement('img'); i.className = p.g ? 'th ic' : 'th'; i.alt = ''; i.src = up + p.c; tx.append(b, m); a.append(i, tx); li.append(a); ul.append(li);
    }
    hits.append(ul);
  };
  $('#find').addEventListener('click', () => { box.showModal(); q.focus(); data || fetch(up + 'posts.json').then(r => r.json()).then(d => { data = d; run(); }).catch(() => { hits.textContent = 'تعذّر البحث الآن. تحقّق من اتصالك ثم أعد المحاولة.'; }); });
  q.addEventListener('input', run); q.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
})();

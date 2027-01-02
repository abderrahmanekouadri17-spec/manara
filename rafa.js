/* خانة الأستاذ: يرفع منها ملفًّا إلى موقعه من الهاتف أو الحاسوب.
   الملف يُغلَّف في الجهاز نفسه بالصيغة التي لا يقرؤها إلا قارئ الموقع، فلا يصل الأصل إلى أيّ مكان.
   لا يرفع شيئًا إلا من يملك مفتاح GitHub الخاص بالأستاذ، وهو محفوظ في جهازه وحده. */
(() => {
  const root = document.querySelector('#rafa'); if (!root || top !== self) return;
  const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)], up = document.body.dataset.up;
  const C = JSON.parse($('#tree').textContent), API = `https://api.github.com/repos/${C.repo}/`, S = String.fromCharCode(1605, 1606, 1575, 1585, 1577, 124, 8750, 124, 1586);
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ''; v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} return ''; };
  const nap = ms => new Promise(r => setTimeout(r, ms)), at = id => C.places.find(p => p.id === id), YEARS = ['2as', 'bac/3se', 'bac/3m', 'bac/3tm'], KEY = 'manara.key', DOOR = 'nashr/bab.json', MAX = 30e6;
  const pages = n => n === 1 ? 'صفحة واحدة' : n === 2 ? 'صفحتان' : n % 100 > 2 && n % 100 < 11 ? `${n} صفحات` : `${n} صفحة`, size = b => b > 1e6 ? `${(b / 1e6).toFixed(1).replace('.0', '')} ميغابايت` : `${Math.max(1, Math.round(b / 1e3))} كيلوبايت`;
  let key = store(KEY), file = null, edit = null, list = [], auto = true, job = null, door;
  const show = s => { root.dataset.state = s; const on = !['wait', 'login', 'key'].includes(s); $('.st-off').hidden = !on; document.documentElement.classList.toggle('ustadh', on || !!store(KEY)); };
  const say = (e, t, bad) => { e.textContent = t; e.classList.toggle('bad', !!bad); }, no = t => Object.assign(new Error(t), { say: t });

  /* ---------- GitHub ---------- */
  class Bad extends Error { constructor(code, text = '') { super(`${code} ${text}`.slice(0, 300)); this.code = code; } }
  const WHY = { net: 'انقطع الاتصال بالإنترنت. تحقّق منه ثم أعد المحاولة.', 401: 'انتهى المفتاح أو حُذف. أنشئ مفتاحًا جديدًا.', 403: 'هذا المفتاح لا يسمح بالرفع. أعد الخطوات، واختر manara في الخطوة الثانية.', 404: 'هذا المفتاح لا يصل إلى موقعك. أعد الخطوات، واختر manara في الخطوة الثانية.', 413: 'الملف أكبر ممّا يقبله GitHub. قسّمه إلى جزأين.' };
  const why = e => (e.code === 422 && /too.large/i.test(e.message) ? WHY[413] : WHY[e.code]) || (e.code >= 500 ? 'خدمة GitHub متعبة الآن. انتظر دقيقة ثم أعد المحاولة.' : e.say || `لم ينجح الرفع (${e.code || e.message}). أعد المحاولة.`);
  const heads = raw => ({ Authorization: `Bearer ${key}`, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' });
  async function api(path, { method = 'GET', body, raw } = {}) {
    let r; try { r = await fetch(/^https:/.test(path) ? path : API + path, { method, cache: 'no-store', headers: { ...heads(raw), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) }); } catch { throw new Bad('net'); }
    if (!r.ok) throw new Bad(r.status, await r.text().catch(() => '')); return raw ? r.text() : r.json();
  }
  const b64 = bytes => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = () => no(new Bad('read')); f.readAsDataURL(new Blob([bytes])); });
  const blob = (text, tell = () => {}) => new Promise((ok, no) => {
    const x = new XMLHttpRequest(); x.open('POST', `${API}git/blobs`); for (const [k, v] of Object.entries(heads())) x.setRequestHeader(k, v); x.setRequestHeader('Content-Type', 'application/json');
    x.upload.onprogress = e => e.lengthComputable && tell(e.loaded / e.total); x.onerror = () => no(new Bad('net'));
    x.onload = () => { if (x.status < 300) ok(JSON.parse(x.responseText).sha); else no(new Bad(x.status, x.responseText)); }; x.send(`{"encoding":"base64","content":"${text}"}`);
  });
  const fetchList = ref => api(`contents/_builder/rafa.json?ref=${ref}`, { raw: 1 }).then(JSON.parse);
  // إيداع واحد فيه كل شيء. إن سبقه تعديل آخر في الموقع أُعيد فوقه
  async function commit(change, msg) {
    for (let i = 0; ; i++) {
      const head = (await api('git/ref/heads/main')).object.sha, base = (await api(`git/commits/${head}`)).tree.sha, { next, files } = change(await fetchList(head));
      const text = `[\n${next.map(d => JSON.stringify(d)).join(',\n')}\n]\n`, file = (path, sha) => ({ path, mode: '100644', type: 'blob', sha });
      const tree = await api('git/trees', { method: 'POST', body: { base_tree: base, tree: [...files.map(([p, sha]) => file(p, sha)), { path: '_builder/rafa.json', mode: '100644', type: 'blob', content: text }] } });
      const who = { name: 'Manara', email: 'noreply@users.noreply.github.com', date: new Date().toISOString().replace(/\.\d+/, '') }, c = await api('git/commits', { method: 'POST', body: { message: msg, tree: tree.sha, parents: [head], author: who, committer: who } });
      try { await api('git/refs/heads/main', { method: 'PATCH', body: { sha: c.sha, force: false } }); list = next; return; } catch (e) { if (![409, 422].includes(e.code) || i > 3) throw e; await nap(900 * (i + 1)); }
    }
  }

  // تصحيح اليوم الهجري لكل الزوّار: يُحفظ في _builder/hijri.json ثم تُبنى الصفحات
  for (const b of all('[data-hj]')) b.addEventListener('click', async () => {
    const s = $('#hs'), B = all('[data-hj]'), now = +$('#wq').dataset.h || 0, to = now + +b.dataset.hj; if (Math.abs(to) > 2) return say(s, 'التصحيح يومان على الأكثر.', true);
    B.forEach(x => { x.disabled = true; }); say(s, 'نحفظ التصحيح…');
    try {
      for (let i = 0; ; i++) {
        const head = (await api('git/ref/heads/main')).object.sha, base = (await api(`git/commits/${head}`)).tree.sha, who = { name: 'Manara', email: 'noreply@users.noreply.github.com', date: new Date().toISOString().replace(/\.\d+/, '') };
        const tree = await api('git/trees', { method: 'POST', body: { base_tree: base, tree: [{ path: '_builder/hijri.json', mode: '100644', type: 'blob', content: `{"shift":${to}}\n` }] } }), c = await api('git/commits', { method: 'POST', body: { message: 'تصحيح التاريخ الهجري', tree: tree.sha, parents: [head], author: who, committer: who } });
        try { await api('git/refs/heads/main', { method: 'PATCH', body: { sha: c.sha, force: false } }); break; } catch (e) { if (![409, 422].includes(e.code) || i > 3) throw e; await nap(900 * (i + 1)); }
      }
      Waqt.shift(to); say(s, 'حُفظ. يظهر لكل الزوّار بعد دقيقتين إلى عشر دقائق.');
    } catch (e) { say(s, why(e), true); } finally { B.forEach(x => { x.disabled = false; }); }
  });

  /* ---------- المفتاح ---------- */
  // لكل جهاز مفتاح باسم مختلف، فـGitHub لا يقبل اسمين متشابهين
  for (const a of all('a[href*="personal-access-tokens/new"]')) { const u = new URL(a.href); u.searchParams.set('name', `Manara ${matchMedia('(pointer:coarse)').matches ? 'phone' : 'computer'} ${new Date().toISOString().slice(2, 10)} ${Math.floor(Math.random() * 900 + 100)}`); a.href = u.href; }
  async function enter(k) {
    key = k; await api('git/blobs', { method: 'POST', body: { content: 'منارة', encoding: 'utf-8' } });     // هل يسمح بالكتابة؟
    const me = await api('https://api.github.com/user').catch(() => null); if (me && me.login.toLowerCase() !== C.repo.split('/')[0].toLowerCase()) throw no('هذا المفتاح من حساب آخر. ادخل إلى GitHub بحسابك أنت، ثم أنشئه من جديد.');
    store(KEY, k);
  }
  // المتصفّح الذي داخل فيسبوك ونحوه قد لا يفتح نافذة اختيار الملفات
  $('#outer').hidden = !/FBAN|FBAV|FB_IAB|Instagram|Messenger|TikTok|musical_ly|Snapchat|; wv\)/.test(navigator.userAgent);
  $('#kf').addEventListener('submit', async e => {
    e.preventDefault(); const v = $('#kv').value.trim(), b = $('#kf button'), s = $('#ks');
    if (!/^(github_pat_|ghp_)\w{20,}$/.test(v)) return say(s, v ? 'هذا ليس المفتاح كاملًا. المفتاح سطر طويل يبدأ بـ github_pat_' : 'ألصق المفتاح أوّلًا.', true);
    b.disabled = true; say(s, 'نتحقّق من المفتاح…');
    try { await enter(v); $('#kv').value = ''; say(s, ''); await begin('mail'); scrollTo({ top: 0 }); wide(); } catch (x) { key = ''; say(s, why(x), true); } finally { b.disabled = false; }
  });
  // مفتاح يفتح المستودعات الخاصة أيضًا أوسع من اللازم
  async function wide() { try { $('#wide').hidden = !(await api('https://api.github.com/user/repos?visibility=private&per_page=1')).length; } catch {} }
  $('#off').addEventListener('click', () => { if (!confirm(door ? 'تخرج من هذا الجهاز، وتعود متى شئت بإيمايلك وكلمة السرّ. هل تخرج؟' : 'تُحذف الخانة ومفتاحها من هذا الجهاز. ملفاتك في الموقع لا تتغيّر. هل تريد ذلك؟')) return; store(KEY, null); key = ''; gate(); scrollTo({ top: 0 }); });

  /* ---------- الدخول من أيّ جهاز: إيمايل الأستاذ وكلمة سرّه ---------- */
  // المفتاح محفوظ في nashr/bab.json داخل قفل لا يفتحه إلا الإيمايل وكلمة السرّ معًا، ولا يُكتب أيٌّ منهما هناك
  const E8 = new TextEncoder(), rnd = n => crypto.getRandomValues(new Uint8Array(n)), to64 = b => btoa(String.fromCharCode(...b)), of64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  const mail = t => { let [a, d = ''] = t.normalize('NFKC').trim().toLowerCase().split('@'); if (/^g(oogle)?mail\.com$/.test(d)) { a = a.split('+')[0].replace(/\./g, ''); d = 'gmail.com'; } return `${a}@${d}`; };
  // الحركات والهمزات والمسافات الزائدة لا تُحسب، حتى لا تُرفض كلمة صحيحة كُتبت بلوحة مفاتيح أخرى
  const word = t => t.normalize('NFKC').replace(/[\u064b-\u065f\u0670\u0640\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeffء]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ؤ/g, 'و').replace(/[ئى]/g, 'ي').replace(/ة/g, 'ه').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g, ' ').trim();
  const lock = async (m, p, salt, n) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: n }, await crypto.subtle.importKey('raw', E8.encode(`${mail(m)}\n${word(p)}`), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  async function shut(m, p) { const s = rnd(16), i = rnd(12), n = 1e6, c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: i }, await lock(m, p, s, n), E8.encode(key)); return { v: 1, n, s: to64(s), i: to64(i), c: to64(new Uint8Array(c)) }; }
  const unlock = async (d, m, p) => new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: of64(d.i) }, await lock(m, p, of64(d.s), d.n), of64(d.c)));
  async function getDoor() {
    try { const r = await fetch(`${API}contents/${DOOR}?ref=main`, { cache: 'no-store', headers: { Accept: 'application/vnd.github.raw+json' } }); if (r.ok) return await r.json(); if (r.status === 404) return null; } catch {}
    let r; try { r = await fetch(`${up}${DOOR}?${Date.now()}`, { cache: 'no-store' }); } catch { throw new Bad('net'); } return r.ok ? r.json() : null;
  }
  const gate = () => { $('#havep').hidden = !door; show(door === null ? 'key' : 'login'); };
  function weak(p, m) {
    const w = word(p).toLowerCase(); if (w.length < 12) return 'كلمة السرّ قصيرة. اكتب 12 حرفًا على الأقل.'; if (/^[\d\s./-]+$/.test(w)) return 'لا تكتفِ بالأرقام. أضف كلمات.';
    let r = w; for (const t of [...mail(m).split('@')[0].split(/\d+/), ...m.toLowerCase().split(/[^a-z]+/), 'قوادري', 'احمد', 'عبد الرحمان', 'عبد الرحمن', 'عبد', 'مناره', 'رياضيات', 'استاذ', 'manara', 'math', 'password', 'azerty', 'qwerty']) if (t.length > 2) r = r.split(t).join('');
    r = r.replace(/(19|20)\d\d|0?12345\d*|(.)\2{2,}/g, '').replace(/\s/g, ''); return r.length < 8 || new Set(r).size < 6 ? 'هذه الكلمة سهلة التخمين. ابتعد عن اسمك وإيمايلك، أو اضغط «اقترح لي».' : '';
  }
  for (const b of all('[data-see]')) b.addEventListener('change', () => { $(`#${b.dataset.see}`).type = b.checked ? 'text' : 'password'; });
  const hide = i => { $(`#${i}`).type = 'password'; $(`[data-see=${i}]`).checked = false; };
  $('#first').addEventListener('click', () => { show('key'); scrollTo({ top: 0 }); }); $('#have').addEventListener('click', () => { show('login'); scrollTo({ top: 0 }); });
  $('#later').addEventListener('click', () => { try { sessionStorage.later = 1; } catch {} show('form'); scrollTo({ top: 0 }); }); $('#chg').addEventListener('click', () => { say($('#ms'), ''); show('mail'); scrollTo({ top: 0 }); });
  $('#lf').addEventListener('submit', async e => {
    e.preventDefault(); const m = $('#lm').value, p = $('#lp').value, s = $('#ls'), b = $('#lf .btn'); if (!/^\S+@\S+\.\S+$/.test(m.trim())) return say(s, 'اكتب إيمايلك كاملًا.', true); if (!word(p)) return say(s, 'اكتب كلمة السرّ.', true);
    hide('lp'); b.disabled = true; say(s, 'نتحقّق…');
    try {
      door = await getDoor(); if (!door) return gate(); key = await unlock(door, m, p).catch(() => { throw no('الإيمايل أو كلمة السرّ غير صحيحة.'); });
      await begin(); store(KEY, key); $('#lf').reset(); say(s, ''); scrollTo({ top: 0 });
    } catch (x) { key = ''; if (x.code === 401) { show('key'); say($('#ks'), why(x), true); } else say(s, why(x), true); } finally { b.disabled = false; }
  });
  const WORDS = 'قمر نجم شمس بحر نهر جبل وادي سهل غيم مطر ثلج ريح برق رعد فجر صبح عصر ليل نهار ربيع صيف خريف ورد ياسمين نرجس زيتون نخيل تمر تين عنب رمان تفاح موز برتقال ليمون مشمش خوخ لوز جوز قمح شعير ذرة عدس حمص رز خبز ملح سكر عسل لبن جبن زبدة شاي قهوة كوب صحن ملعقة قدر باب نافذة جدار سقف بيت قصر برج جسر طريق درب ساحة حديقة بستان حقل نبع شلال خليج موج سفينة قارب شراع مجداف مرساة قطار سيارة دراجة حافلة جناح ريشة حمامة عصفور نسر صقر بلبل هدهد لقلق نحلة فراشة غزال حصان جمل خروف ثعلب نمر فيل زرافة سلحفاة سمكة دلفين حوت مرجان صدف رمل صخر حجر رخام طين خشب حديد نحاس فضة ذهب زمرد ياقوت عقيق كتاب قلم دفتر ورق حبر مسطرة لوح طباشير مكتب كرسي مصباح شمعة فانوس قفل صندوق حقيبة ساعة نظارة عمامة برنوس قميص معطف جورب خاتم سوار قلادة منديل وشاح خيط قماش حرير قطن صوف سجاد وسادة بساط خيمة رماد جمر ظل لون ازرق اخضر اصفر بني رمادي مربع مثلث مكعب كرة هرم زاوية محور نقطة سطر عمود رقم جدول سهم قوس بوصلة خريطة علم راية طبل ناي عود لحن نشيد قصة شعر حكاية رسالة طابع بريد سوق دكان ميزان كيس سلة جرة فخار منجل محراث بذور سنبلة غصن جذع جذر ورقة زهرة ثمرة ظرف زجاج مرمر بخور مسك عنبر زعفران نعناع زعتر كمون فلفل بصل ثوم جزر خيار بطيخ شمام كرز توت فراولة مانجو هلال كوكب شهاب مجرة مدار افق سحاب ضباب ندى صقيع نسيم عاصفة واحة كثيب غابة سنديان صنوبر سرو ارز قصب خيزران قرنفل زنبق اقحوان بنفسج ريحان حبق لبلاب صبار مسبح ملعب شبكة صفارة مضمار سباق قفاز خوذة درع سيف رمح حصن قلعة بوابة مفرش مطرقة مسمار منشار فرشاة سلم حبل دلو مظلة مروحة مدفع ستار مسرح لوحة تمثال متحف مكتبة رواق قبة محراب نقش زخرفة خزف مزهرية صينية فنجان غلاية مطحنة غربال رغيف كعك حلوى مربى شراب عصير'.split(' ');
  $('#sug').addEventListener('click', () => { const r = crypto.getRandomValues(new Uint32Array(5)); $('#mp').value = [...[...r].slice(0, 4).map(x => WORDS[x % WORDS.length]), 100 + r[4] % 900].join(' '); $('#mp').type = 'text'; $('[data-see=mp]').checked = true; say($('#ms'), 'اكتبها الآن في ورقة عندك.'); });
  $('#mf').addEventListener('submit', async e => {
    e.preventDefault(); const m = $('#mm').value, p = $('#mp').value, s = $('#ms'), b = $('#mf .wide'); if (!/^\S+@\S+\.\S+$/.test(m.trim())) return say(s, 'اكتب إيمايلك كاملًا.', true); const w = weak(p, m); if (w) return say(s, w, true);
    hide('mp'); b.disabled = true; say(s, 'نحفظ دخولك…');
    try { const d = await shut(m, p), sha = await blob(await b64(E8.encode(JSON.stringify(d)))); await commit(l => ({ next: l, files: [[DOOR, sha]] }), 'دخول الأستاذ'); door = d; $('#sm').textContent = m.trim(); $('#mf').reset(); say(s, ''); $('#saved').hidden = false; show('form'); scrollTo({ top: 0 }); }
    catch (x) { if (x.code === 401) { store(KEY, null); key = ''; show('key'); say($('#ks'), why(x), true); } else say(s, why(x), true); } finally { b.disabled = false; }
  });

  /* ---------- قراءة الملف في الجهاز ---------- */
  const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(new Bad('net')); document.head.append(s); });
  const lib = () => window.pdfjsLib ? Promise.resolve() : script(`${up}pdfjs/pdf.min.js`).then(() => { pdfjsLib.GlobalWorkerOptions.workerSrc = `${up}pdfjs/pdf.worker.min.js`; });
  const clean = t => String(t || '').normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b\u202a-\u202e\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
  const pic = (c, q = .82) => new Promise(r => c.toBlob(b => b && b.type === 'image/webp' ? r(b) : c.toBlob(r, 'image/jpeg', .86), 'image/webp', q));
  // عدّة صور تصير ملفًّا واحدًا: كل صورة في صفحة A4
  async function bind(files) {
    const T = new TextEncoder(), W = 595.28, H = 841.89, out = [], off = []; let len = 0; const put = (...a) => a.forEach(x => { const b = typeof x === 'string' ? T.encode(x) : x; out.push(b); len += b.length; }), obj = (n, ...a) => { off[n] = len; put(`${n} 0 obj\n`, ...a, '\nendobj\n'); };
    put('%PDF-1.4\n', new Uint8Array([37, 226, 227, 207, 211, 10])); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${files.length}/Kids[${files.map((_, i) => `${3 + 3 * i} 0 R`).join(' ')}]>>`);
    for (const [i, f] of files.entries()) {
      let m; try { m = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { throw no(`لم أستطع فتح الصورة «${f.name}». احفظها بصيغة JPG ثم أعد المحاولة.`); }
      const k = Math.min(1, 2000 / Math.max(m.width, m.height)), c = document.createElement('canvas'); c.width = Math.round(m.width * k); c.height = Math.round(m.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(m, 0, 0, c.width, c.height); m.close();
      const j = new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', .86))).arrayBuffer()), s = Math.min(W / c.width, H / c.height), w = c.width * s, h = c.height * s, d = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${((W - w) / 2).toFixed(2)} ${((H - h) / 2).toFixed(2)} cm /I Do Q`, n = 3 + 3 * i;
      obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`); obj(n + 1, `<</Length ${d.length}>>stream\n${d}\nendstream`); obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`, j, '\nendstream');
    }
    const at = len, n = off.length; put(`xref\n0 ${n}\n0000000000 65535 f \n${off.slice(1).map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer<</Size ${n}/Root 1 0 R>>\nstartxref\n${at}\n%%EOF\n`);
    return new Uint8Array(await new Blob(out).arrayBuffer());
  }
  async function outline(pdf) {
    const o = [], go = async (l, k) => { for (const x of l || []) { if (o.length >= 300) return; let n = 0; try { const d = typeof x.dest === 'string' ? await pdf.getDestination(x.dest) : x.dest; if (d) n = (typeof d[0] === 'object' ? await pdf.getPageIndex(d[0]) : d[0]) + 1; } catch {} const t = clean(x.title); if (n && t) o.push([k, t, n]); if (k < 2) await go(x.items, k + 1); } };
    await go(await pdf.getOutline().catch(() => null), 0);
    return o.filter(x => !x[0]).length === 1 && o.length > 2 ? o.slice(1).map(([l, ...x]) => [l - 1, ...x]) : o;                 // عنوان واحد فوق الجميع لا يفيد فهرسًا
  }
  async function take(files) {
    const f = files[0], ext = (f.name.match(/\.(\w+)$/) || [])[1]?.toLowerCase() || '', pdfs = files.filter(x => /pdf/.test(x.type) || /\.pdf$/i.test(x.name)), pics = files.filter(x => /^image\//.test(x.type));
    if (pdfs.length > 1 || (pdfs.length && pics.length)) throw no('ارفع ملفات PDF واحدًا بعد الآخر.');
    if (!pdfs.length && pics.length !== files.length) throw no(/^(docx?|pptx?|xlsx?|odt)$/.test(ext) ? 'هذا ملف Word أو ما يشبهه. احفظه بصيغة PDF أوّلًا (حفظ باسم، ثم PDF)، ثم ارفعه.' : /^(tex|zip|rar|7z)$/.test(ext) ? 'هذا ملف منبع أو ملف مضغوط، ولا يُنشر في الموقع. ارفع ملف PDF.' : /^(mp4|mov|mkv|webm|mp3|m4a)$/.test(ext) ? 'الفيديو مكانه يوتيوب، ثم تضع رابطه في مقال من أسفل هذه الصفحة.' : 'هذه الخانة تقبل ملفات PDF والصور.');
    if (files.reduce((n, x) => n + x.size, 0) > (pdfs.length ? MAX : 3e8)) throw no(`حجم الملف ${size(f.size)}، والحدّ ${size(MAX)}. صغّره أو قسّمه إلى جزأين.`);
    await lib(); const bytes = pdfs.length ? new Uint8Array(await f.arrayBuffer()) : await bind(pics); if (bytes.length > MAX) throw no('الصور كثيرة على ملف واحد. قسّمها إلى ملفّين.');
    let pdf; try { pdf = await pdfjsLib.getDocument({ data: bytes.slice(), isEvalSupported: false, useSystemFonts: false }).promise; } catch (e) { throw no(e.name === 'PasswordException' ? 'هذا الملف محميّ بكلمة سرّ. احفظ نسخة منه بلا كلمة سرّ ثم ارفعها.' : 'لم أستطع فتح هذا الملف. تأكّد أنّه ملف PDF سليم.'); }
    try {
      const p = await pdf.getPage(1), v = p.getViewport({ scale: 1 }), k = Math.min(560 / v.width, 792 / v.height), w = p.getViewport({ scale: k }), a = document.createElement('canvas'), c = document.createElement('canvas'); a.width = Math.round(w.width); a.height = Math.round(w.height); c.width = 560; c.height = 792;
      await p.render({ canvasContext: a.getContext('2d', { alpha: false }), viewport: w }).promise; const x = c.getContext('2d'); x.fillStyle = '#fffefb'; x.fillRect(0, 0, 560, 792); x.drawImage(a, (560 - a.width) / 2, (792 - a.height) / 2);
      const info = pdfs.length ? await pdf.getMetadata().then(m => clean(m.info.Title)).catch(() => '') : '', name = clean(f.name.replace(/\.\w+$/, '').replace(/[_-]+/g, ' ')), ar = t => /[\u0621-\u064a]{2}/.test(t) && !/^(img|image|صوره?|لقطه)/i.test(t), ratio = v.height / v.width;
      return { bytes, cover: await pic(c), n: pdf.numPages, toc: pdfs.length ? await outline(pdf) : [], r: Math.abs(ratio - 841.89 / 595.28) > .02 ? +ratio.toFixed(4) : 0, name: pdfs.length || pics.length === 1 ? f.name : pics.length === 2 ? 'صورتان' : `${pics.length} ${pics.length <= 10 ? 'صور' : 'صورة'}`, hint: ar(info) ? info : ar(name) ? name : '' };
    } finally { pdf.destroy(); }
  }
  async function seal(bytes) {
    const name = [...crypto.getRandomValues(new Uint8Array(7))].map(x => x.toString(16).padStart(2, '0')).join(''), h = b => crypto.subtle.digest('SHA-256', b), iv = new Uint8Array(await h(bytes)).slice(0, 12);
    const k = await crypto.subtle.importKey('raw', (await h(new TextEncoder().encode(S + name))).slice(0, 16), 'AES-GCM', false, ['encrypt']), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, bytes)), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return { name, box: o };
  }

  /* ---------- الاستمارة ---------- */
  const val = n => (all(`[name=${n}]:checked`)[0] || {}).value || '', years = () => all('[name=y]:checked').map(x => x.value), unit = () => $('#unit').value;
  const twin = (p, g) => { const f = k => p.units.find(u => u[0] === k); return f(g) || (['z', 'transf'].includes(g) ? f('ztr') : g === 'ztr' ? f('z') : null); };
  const BACK = { b: 'bac/dz', f: 'bac/ajnabi', m: 'bac/muqtaraha' }, NO_UNIT = 'xgk';
  function units(keep = unit()) {
    const k = val('k'), y = years(), seen = new Map(), src = (y.length ? y : YEARS).map(at); for (const p of src) for (const [g, t] of p.units) if (!seen.has(g)) seen.set(g, t);
    if (seen.has('ztr') && seen.has('z')) seen.delete('ztr');
    const s = $('#unit'); s.replaceChildren(new Option(NO_UNIT.includes(k) && k ? 'بلا وحدة: الملف عامّ' : 'اختر الوحدة', ''), ...[...seen].map(([g, t]) => new Option(t, g))); s.value = seen.has(keep) ? keep : '';
    const miss = s.value ? src.filter(p => !twin(p, s.value)) : []; $('#un').textContent = y.length && miss.length ? `هذه الوحدة ليست في برنامج ${miss.map(p => p.t).join(' و')}، فلن يظهر الملف هناك.` : '';
  }
  function guess() {
    if (!auto) return; const k = val('k'), g = unit(), t = g && $('#unit').selectedOptions[0].text, y = years().filter(x => x !== '2as'), who = y.length === 1 ? `: ${at(y[0]).t.replace('ثالثة ', '')}` : '';
    $('#title').value = k && t ? { s: `${t}: ملخّص الدرس`, t: `${t}: تمارين`, h: `${t}: تمارين محلولة`, b: `${t} في البكالوريا${who}`, f: `${t} في البكالوريات الأجنبية`, m: `${t}: تمارين مقترحة`, x: `${t}: اختبار`, g: `الدليل الذهبي: ${t}`, k: '' }[k] || file?.hint || '' : file?.hint || '';
  }
  function kind() {
    const only3 = !!BACK[val('k')]; for (const b of all('[name=y]')) { const off = only3 && b.value === '2as'; b.disabled = off; if (off) b.checked = false; } units(); guess();
  }
  $('#uf').addEventListener('change', e => { const n = e.target.name; if (e.target.id === 'file') return; if (n === 'k') kind(); else if (n === 'y') { units(); guess(); } else if (e.target.id === 'unit') { units(); guess(); } say($('#us'), ''); });
  $('#title').addEventListener('input', () => { auto = !$('#title').value.trim(); });
  function card(img, name, info) { $('.ph').hidden = true; $('.got').hidden = false; const i = $('.got img'); if (i.src.startsWith('blob:')) URL.revokeObjectURL(i.src); i.src = img; $('#fn').textContent = name; $('#fi').textContent = info; }
  async function pick(files) {
    if (!files.length) return; const d = $('#drop'), s = $('#us'); d.classList.add('busy'); say(s, 'نقرأ الملف…'); $('#send').disabled = true;
    try { file = await take(files); card(URL.createObjectURL(file.cover), file.name, `${pages(file.n)}، ${size(file.bytes.length)}`); say(s, ''); if (auto) guess(); } catch (e) { say(s, e.say || 'لم أستطع قراءة الملف. أعد المحاولة.', true); console.warn(e); if (!file && !edit) { $('.ph').hidden = false; $('.got').hidden = true; } } finally { d.classList.remove('busy'); $('#send').disabled = false; $('#file').value = ''; }
  }
  $('#file').addEventListener('change', e => pick([...e.target.files]));
  for (const t of ['dragenter', 'dragover', 'dragleave', 'drop']) addEventListener(t, e => { if (root.dataset.state !== 'form' || !e.dataTransfer?.types.includes('Files')) return; e.preventDefault(); $('#drop').classList.toggle('over', t === 'dragenter' || t === 'dragover'); if (t === 'drop') pick([...e.dataTransfer.files]); });
  function clear() { file = null; edit = null; auto = true; $('#uf').reset(); $('.ph').hidden = false; $('.got').hidden = true; $('#undo').hidden = true; $('#ft').textContent = 'ارفع ملفًّا'; $('#send').textContent = 'ارفع إلى موقعي'; say($('#us'), ''); kind(); }
  // من داخل وحدة: المكان مختار وحده
  function from() {
    const q = new URLSearchParams(location.search), c = q.get('c'), p = c && at(c); if (!p) return; const k = Object.keys(BACK).find(x => BACK[x] === c) || { adilla: 'g', 'bac/mawadi': 'x' }[c];
    if (k) $(`[name=k][value=${k}]`).checked = true; kind(); const y = YEARS.includes(c) ? [c] : p.full && q.get('u') ? [`bac/${q.get('u')}`] : YEARS.slice(1); for (const b of all('[name=y]')) b.checked = y.includes(b.value); units(p.full ? '' : q.get('u') || ''); guess();
  }
  const where = (k, y, g) => {
    const o = [], add = (id, u = g) => { const p = at(id), w = u && p && twin(p, u); if (u && !w) return; o.push(`${id}:${u ? w[0] : ''}`); };
    if (k === 'x' && !g) { if (y.includes('2as')) o.push('2as:'); for (const s of y.filter(s => s !== '2as')) o.push(`bac/mawadi:${s.slice(4)}`, `${s}:`); return o; }
    y.forEach(s => add(s)); if (BACK[k]) add(BACK[k]); if (k === 'g' && y.some(s => s !== '2as')) g ? add('adilla') : o.push('adilla:'); if ('gk'.includes(k)) o.push('kutub:'); return o;
  };
  $('#uf').addEventListener('submit', async e => {
    e.preventDefault(); const k = val('k'), y = years(), g = unit(), t = clean($('#title').value), d = clean($('#desc').value), s = $('#us'), miss = (m, el) => { say(s, m, true); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
    if (!file && !edit) return miss('اختر الملف أوّلًا.', $('#drop')); if (!k) return miss('اختر نوع الملف.', $('.opts')); if (!y.length) return miss('اختر لمن هذا الملف.', $('#who')); if (!g && !NO_UNIT.includes(k)) return miss('اختر الوحدة.', $('#unit'));
    if (t.length < 3) return miss('اكتب عنوان الملف.', $('#title')); const places = where(k, y, g); if (!places.length) return miss('هذه الوحدة ليست في برنامج من اخترت.', $('#unit'));
    const about = k === 'x' ? t : g ? `${C.kinds[k]} في ${$('#unit').selectedOptions[0].text}` : t;
    job = { k, t, d: d || `${about}، من إعداد الأستاذ أحمد عبد الرحمان قوادري.`, own: d, sel: { y, g }, in: places, file, old: edit, id: edit ? edit.id : `r${Date.now().toString(36)}` }; run(upload);
  });

  /* ---------- الرفع ---------- */
  let step = null; const bar = (v, t, m = '') => { $('#wb').style.transform = `scaleX(${v})`; $('#ws').textContent = t; $('#wm').textContent = m; };
  async function run(f) {
    step = f; show('work'); $('#wa').hidden = true; $('#ws').classList.remove('bad'); $('#wt').textContent = f === upload ? job.old ? 'نحفظ التعديل' : 'نرفع ملفك' : 'نحذف الملف'; scrollTo({ top: 0 });
    const lock = await navigator.wakeLock?.request('screen').catch(() => null);
    try { await f(); } catch (e) { console.warn(e); $('#ws').textContent = why(e); $('#ws').classList.add('bad'); $('#wm').textContent = ''; $('#wa').hidden = false; if (e.code === 401) { store(KEY, null); key = ''; show('key'); say($('#ks'), why(e), true); } } finally { lock?.release?.(); }
  }
  $('#again').addEventListener('click', () => run(step)); $('#back').addEventListener('click', () => show('form'));
  async function upload() {
    const J = job, F = J.file; let part = J.old && J.old.parts[0];
    if (F) {
      if (!J.up) { bar(.03, 'نجهّز الملف في جهازك…'); const { name, box } = await seal(F.bytes), c = `k/c/${J.id}${J.old ? name.slice(0, 4) : ''}.${F.cover.type === 'image/webp' ? 'webp' : 'jpg'}`; J.up = { name, box, c, text: await b64(box) }; }
      const U = J.up, tell = v => bar(.05 + .75 * v, v < 1 ? `نرفع الملف… ${Math.round(v * 100)}٪` : 'نحفظ الملف…', 'اترك هذه الصفحة مفتوحة.'); tell(0); U.sha ||= await blob(U.text, tell); U.csha ||= await blob(await b64(F.cover));
      part = { l: '', n: F.n, toc: F.toc, s: `k/d/${U.name}`, b: U.box.length, c: U.c, ...(F.r ? { r: F.r } : {}) };
    }
    bar(.84, 'نضعه في موقعك…'); const d = { id: J.id, k: J.k, t: J.t, d: J.d, b: [], in: J.in, parts: [part], sel: J.sel, own: J.own, at: J.old ? J.old.at : new Date().toISOString(), e: Date.now().toString(36) };
    // القائمة تُقرأ من الموقع قبل كل إيداع، فقد يكون الملف عُدّل من جهاز آخر، أو وصل الإيداع السابق وانقطع ردّه
    await commit(l => {
      const cur = l.find(x => x.id === d.id), was = cur && cur.parts[0]; if (!F && was) d.parts = cur.parts;
      const gone = F && was && was.s !== part.s ? [[`${was.s}.bin`, null], [was.c, null]] : [];
      return { next: cur ? l.map(x => x === cur ? d : x) : [d, ...l], files: F ? [...gone, [`${part.s}.bin`, J.up.sha], [part.c, J.up.csha]] : [] };
    }, `${J.old ? 'تعديل' : 'رفع'} ملف: ${J.t}`);
    const ok = await live(p => p.some(x => x.h === `k/${d.id}/` && x.e === d.e)), word = J.old ? 'حُفظ التعديل' : 'وصل ملفك إلى الموقع'; if (ok) await renew(d.id, [...d.in, ...(J.old ? J.old.in : [])]); clear(); rows(); done(word, ok ? `«${d.t}» ظاهر الآن في مكانه.` : `«${d.t}» محفوظ، وسيظهر وحده بعد دقائق قليلة.`, `${up}k/${d.id}/`);
  }
  async function remove() {
    const d = job.old; bar(.5, 'نحذف الملف…'); await commit(l => { const x = l.find(q => q.id === d.id); return { next: l.filter(q => q.id !== d.id), files: x ? x.parts.flatMap(p => [[`${p.s}.bin`, null], [p.c, null]]) : [] }; }, `حذف ملف: ${d.t}`);
    const ok = await live(p => !p.some(x => x.h === `k/${d.id}/`)); if (ok) await renew(d.id, d.in); clear(); rows(); done('حُذف الملف', ok ? `«${d.t}» لم يعد في الموقع.` : `«${d.t}» سيختفي وحده بعد دقائق قليلة.`, up);
  }
  // ننتظر حتى تُبنى الصفحات ويظهر التغيير للزوّار
  async function live(test) {
    const t0 = Date.now(); for (let t = 0; t < 420; t = (Date.now() - t0) / 1e3) { bar(.86 + .13 * (1 - Math.exp(-t / 70)), 'حُفظ في موقعك، ونبني صفحته الآن…', 'يأخذ هذا نحو دقيقتين. يمكنك إغلاق الصفحة، فالملف وصل.'); await nap(6000); try { const r = await fetch(`${up}posts.json?${Date.now()}`, { cache: 'no-store' }); if (r.ok && test(await r.json())) return true; } catch {} } return false;
  }
  // المتصفّح يحتفظ بالصفحات عشر دقائق، فنجدّد ما تغيّر منها حتى يرى الأستاذ ملفّه في مكانه حالًا
  const renew = (id, places) => Promise.all([...new Set(['', 'mulakhasat/', 'tamarin/', 'kutub/', `k/${id}/`, ...places.flatMap(x => { const [c, g] = x.split(':'), u = g && at(c)?.units.find(u => u[0] === g); return [`${c}/`, ...(u ? [`${c}/${u[2]}/`] : [])]; })])].map(u => fetch(up + u, { cache: 'reload' }).catch(() => {})));
  function done(t, s, href) { $('#dt').textContent = t; $('#ds').textContent = s; $('#see').href = href; $('#see').textContent = href === up ? 'الصفحة الرئيسية' : 'افتح الملف'; show('done'); scrollTo({ top: 0 }); }
  $('#more').addEventListener('click', () => { clear(); show('form'); scrollTo({ top: 0 }); }); $('#undo').addEventListener('click', clear);

  /* ---------- ما رُفع من هنا ---------- */
  function rows() {
    const u = $('#list'); u.replaceChildren(); $('#ln').textContent = list.length ? 'يمكنك تعديل العنوان أو المكان، أو تبديل الملف، أو حذفه.' : 'لم ترفع شيئًا من هذه الخانة بعد.';
    for (const d of list) {
      const li = document.createElement('li'), i = document.createElement('img'), a = document.createElement('a'), b = document.createElement('b'), m = document.createElement('span'), x = document.createElement('span'), g = document.createElement('span'), e = document.createElement('button'), r = document.createElement('button');
      i.src = up + d.parts[0].c; i.alt = ''; i.width = 60; i.height = 85; i.loading = 'lazy'; a.href = `${up}k/${d.id}/`; b.textContent = d.t; a.append(b); m.className = 'mt'; m.textContent = `${C.kinds[d.k]}، ${pages(d.parts[0].n)}`; x.append(a, m); g.className = 'go'; e.className = r.className = 'btn ghost'; e.textContent = 'عدّل'; r.textContent = 'احذف'; g.append(e, r); li.append(i, x, g); u.append(li);
      e.addEventListener('click', () => load(d)); r.addEventListener('click', () => { if (!confirm(`هل تحذف «${d.t}» من الموقع؟ لا يمكن التراجع.`)) return; job = { old: d }; run(remove); });
    }
  }
  function load(d) {
    clear(); edit = d; auto = false; $(`[name=k][value=${d.k}]`).checked = true; kind(); for (const b of all('[name=y]')) b.checked = d.sel.y.includes(b.value); units(d.sel.g); $('#title').value = d.t; $('#desc').value = d.own || ''; card(up + d.parts[0].c, d.t, pages(d.parts[0].n));
    $('#ft').textContent = 'عدّل الملف'; $('#send').textContent = 'احفظ التعديل'; $('#undo').hidden = false; show('form'); $('#ft').scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  async function begin(to = 'form') { list = await fetchList('main'); clear(); from(); rows(); show(to); }
  addEventListener('beforeunload', e => { if (root.dataset.state === 'work' && $('#wa').hidden && !/نبني/.test($('#ws').textContent)) e.preventDefault(); });
  (async () => {
    door = await getDoor().catch(() => undefined); if (!key) return gate();
    let later; try { later = sessionStorage.later; } catch {}
    try { await begin(door === null && !later ? 'mail' : 'form'); } catch (e) { if (e.code === 401) { store(KEY, null); key = ''; gate(); show('key'); say($('#ks'), why(e), true); } else { clear(); from(); rows(); show('form'); say($('#us'), why(e), true); } }
  })();
})();

// يبني موقع «منارة الرياضيات» كاملًا من مقالات الأستاذ (Issues) ومن القوالب التي في هذا الملف.
// الاستعمال: node build.mjs issues.json مجلّد_الموقع [عنوان_الموقع]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import MarkdownIt from 'markdown-it';
import katex from 'katex';
import sharp from 'sharp';

const [, , ISSUES, OUT, SITE = 'https://abderrahmanekouadri17-spec.github.io/manara/'] = process.argv;
const REPO = process.env.GITHUB_REPOSITORY || 'abderrahmanekouadri17-spec/manara';
const NEW = `https://github.com/${REPO}/issues/new?template=article.yml`;
const APK = `https://github.com/${REPO}/releases/latest/download/manara.apk`;
const NAME = 'منارة الرياضيات';
const TEACHER = 'الأستاذ أحمد عبد الرحمان قوادري';

export const SECTIONS = [
  { id: 'mulakhasat', t: 'ملخّصات', icon: 'summary', tint: '#e4f3eb', d: 'أهمّ ما في الدرس في صفحات قليلة، للمراجعة قبل الفرض.' },
  { id: 'tamarin', t: 'تمارين محلولة', icon: 'solved', tint: '#e5eefb', d: 'تمارين مع حلولها المفصّلة، خطوة بعد خطوة.' },
  { id: 'bac', t: 'البكالوريا', icon: 'bac', tint: '#fbe9ea', d: 'مواضيع البكالوريا وحلولها، ونصائح للتحضير.' },
  { id: 'kutub', t: 'كتبي', icon: 'books', tint: '#fbf1d6', d: 'مؤلّفات الأستاذ: كتب وأدلّة في الرياضيات.' },
  { id: 'video', t: 'فيديوهات', icon: 'video', tint: '#efe9f9', d: 'شروح مصوّرة للدروس والتمارين.' },
  { id: 'akhbar', t: 'إعلانات', icon: 'news', tint: '#e3f2f5', d: 'مواعيد وأخبار تهمّ التلاميذ، وجديد التطبيق.' },
];
const YEARS = ['كل السنوات', 'السنة الأولى', 'السنة الثانية', 'السنة الثالثة'];
const MONTHS = ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = iso => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Algiers', day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(new Date(iso)).map(x => [x.type, x.value])); return `${+p.day} ${MONTHS[p.month - 1]} ${p.year}`; };
const count = n => n === 0 ? 'قريبًا' : n === 1 ? 'مقال واحد' : n === 2 ? 'مقالان' : n <= 10 ? `${n} مقالات` : `${n} مقالًا`;
const pagesOf = n => n === 1 ? 'صفحة واحدة' : n === 2 ? 'صفحتان' : n <= 10 ? `${n} صفحات` : `${n} صفحة`;
const size = b => b > 1e6 ? `${(b / 1e6).toFixed(1).replace('.0', '')} ميغابايت` : `${Math.max(1, Math.round(b / 1e3))} كيلوبايت`;
const write = (p, s) => { const f = path.join(OUT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };

/* ---------- قراءة المقالات ---------- */
const FIELD = { 'القسم': 'section', 'السنة': 'year', 'نصّ المقال': 'text', 'رابط فيديو من يوتيوب': 'video' };
function parse(body) {
  const o = {}; let cur = null;
  for (const line of String(body || '').replace(/\r/g, '').split('\n')) {
    const k = FIELD[(line.match(/^### (.+?)\s*$/) || [])[1]];
    if (k && !(k in o)) { cur = k; o[k] = ''; } else if (cur) o[cur] += line + '\n';
  }
  for (const k in o) { o[k] = o[k].trim(); if (o[k] === '_No response_') o[k] = ''; }
  return o;
}
const ytId = u => (String(u || '').match(/(?:youtu\.be\/|v=|shorts\/|live\/|embed\/)([\w-]{11})/) || [])[1] || '';

/* ---------- الصور والملفات المرفقة: تُحفظ في الموقع نفسه ---------- */
const ATT = /https:\/\/github\.com\/(?:user-attachments|[\w.-]+\/[\w.-]+)\/(?:assets|files)\/[^\s)"'<>\]]+/g;
async function media(n, text, video) {
  const dir = path.join(OUT, 'media', String(n)), idx = path.join(dir, 'index.json');
  const old = fs.existsSync(idx) ? JSON.parse(fs.readFileSync(idx, 'utf8')) : {}, map = {};
  const names = Object.fromEntries([...text.matchAll(/\[([^\]]+)\]\((https:\/\/github\.com\/[^)\s]+)\)/g)].map(m => [m[2], m[1]]));
  const urls = [...new Set(text.match(ATT) || [])];
  if (video) urls.push(`https://i.ytimg.com/vi/${video}/hqdefault.jpg`);
  let k = 0;
  for (const u of urls) {
    k++;
    if (old[u] && fs.existsSync(path.join(OUT, old[u].src))) { map[u] = old[u]; continue; }
    try {
      const local = process.env.LOCAL_MEDIA && path.join(process.env.LOCAL_MEDIA, path.basename(u));
      const buf = local && fs.existsSync(local) ? fs.readFileSync(local) : Buffer.from(await (await fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r; })).arrayBuffer());
      fs.mkdirSync(dir, { recursive: true });
      const id = (u.match(/([0-9a-f]{8})-[0-9a-f-]{27}/) || [])[1] || String(k);
      if (buf.subarray(0, 5).toString() === '%PDF-') {
        const name = (names[u] || path.basename(decodeURIComponent(u))).replace(/\.pdf$/i, '').replace(/[^\p{L}\p{M}\p{N} _-]+/gu, ' ').trim().replace(/\s+/g, '-') || 'ملف';
        const src = `media/${n}/${name}.pdf`, tmp = path.join(dir, `${id}-c`);
        fs.writeFileSync(path.join(OUT, src), buf);
        execFileSync('pdftoppm', ['-f', '1', '-l', '1', '-singlefile', '-scale-to-x', '720', '-scale-to-y', '-1', '-png', path.join(OUT, src), tmp]);
        const cover = `media/${n}/${id}.webp`;
        await sharp(`${tmp}.png`).webp({ quality: 82 }).toFile(path.join(OUT, cover)); fs.rmSync(`${tmp}.png`);
        const pages = +(execFileSync('pdfinfo', [path.join(OUT, src)]).toString().match(/Pages:\s+(\d+)/) || [0, 0])[1];
        map[u] = { kind: 'pdf', src, cover, pages, bytes: buf.length, name: name.replace(/-/g, ' ') };
      } else if (buf.subarray(4, 8).toString() === 'ftyp') {
        const src = `media/${n}/${id}.mp4`; fs.writeFileSync(path.join(OUT, src), buf); map[u] = { kind: 'video', src };
      } else {
        const src = `media/${n}/${u.includes('ytimg') ? 'yt' : id}.webp`;
        const r = await sharp(buf).rotate().resize({ width: 1500, withoutEnlargement: true }).webp({ quality: 84 }).toFile(path.join(OUT, src));
        map[u] = { kind: u.includes('ytimg') ? 'yt' : 'image', src, w: r.width, h: r.height };
      }
    } catch (e) { console.log(`::warning::المقال ${n}: تعذّر حفظ ${u} (${e.message})`); }
  }
  if (Object.keys(map).length) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(idx, JSON.stringify(map, null, 1)); }
  return map;
}

/* ---------- النصّ والمعادلات ---------- */
const md = new MarkdownIt({ html: false, linkify: true, breaks: true });
md.renderer.rules.table_open = () => '<div class="scroll"><table>';
md.renderer.rules.table_close = () => '</table></div>';
const link = md.renderer.rules.link_open || ((t, i, o, e, s) => s.renderToken(t, i, o));
md.renderer.rules.link_open = (t, i, o, e, s) => { if (/^https?:/.test(t[i].attrGet('href') || '')) { t[i].attrSet('rel', 'noopener'); t[i].attrSet('target', '_blank'); } return link(t, i, o, e, s); };
function render(text, map, up, title) {
  const keep = []; const hold = h => `\uE000${keep.push(h) - 1}\uE001`;
  const tex = (t, d) => hold(katex.renderToString(t.trim(), { displayMode: d, throwOnError: false, strict: false, output: 'html' }));
  let s = text
    .replace(/```math\n([\s\S]+?)```/g, (_, t) => `\n\n${tex(t, true)}\n\n`)
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => `\n\n${tex(t, true)}\n\n`)
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, t) => `\n\n${tex(t, true)}\n\n`)
    .replace(/\\\((.+?)\\\)/g, (_, t) => tex(t, false))
    .replace(/\$`(.+?)`\$/g, (_, t) => tex(t, false))
    .replace(/(^|[^\\$\w])\$(?!\s)([^$\n]+?)(?<![\s\\])\$(?!\d)/gm, (_, a, t) => a + tex(t, false))
    .replace(/<img\b[^>]*?src="([^"]+)"[^>]*>/g, (_, u) => `\n\n![](${u})\n\n`);
  const block = (u, m) => {
    if (m.kind === 'image') return `<figure><a href="${up}${m.src}" target="_blank"><img src="${up}${m.src}" width="${m.w}" height="${m.h}" alt="${esc(title)}" loading="lazy"></a></figure>`;
    if (m.kind === 'video') return `<figure><video src="${up}${m.src}" controls playsinline preload="metadata"></video></figure>`;
    return `<div class="pdf"><a class="cov" href="${up}${encodeURI(m.src)}" target="_blank"><img src="${up}${m.cover}" alt="غلاف الملف" loading="lazy"></a><div><h3>${esc(m.name)}</h3><p>${m.pages ? pagesOf(m.pages) + '، ' : ''}${size(m.bytes)}</p><a class="btn" href="${up}${encodeURI(m.src)}" target="_blank">افتح الملف</a><a class="btn ghost" href="${up}${encodeURI(m.src)}" download>حمّله</a></div></div>`;
  };
  for (const [u, m] of Object.entries(map)) {
    if (m.kind === 'yt') continue;
    const q = u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    s = s.replace(new RegExp(`!?\\[[^\\]]*\\]\\(${q}(?:\\s+"[^"]*")?\\)|${q}`, 'g'), () => `\n\n${hold(block(u, m))}\n\n`);
  }
  let h = md.render(s);
  h = h.replace(/<p>((?:\s|<br>|\uE000\d+\uE001)+)<\/p>/g, '$1');
  for (let i = 0; i < 2; i++) h = h.replace(/\uE000(\d+)\uE001/g, (_, i) => keep[i]);
  return h;
}
const plain = t => t.replace(ATT, '').replace(/```[\s\S]*?```|\$\$[\s\S]+?\$\$/g, ' ').replace(/<[^>]+>|!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[$#*_>`|~]/g, '').replace(/\\[a-zA-Z]+/g, ' ').replace(/\s+/g, ' ').trim();

/* ---------- قالب الصفحات ---------- */
const ico = (up, n, s, alt = '') => `<img src="${up}i/${n}.webp" width="${s}" height="${s}" alt="${alt}">`;
const svg = {
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-5-4.5 5 5 5-5M5 20h14"/></svg>',
  find: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
  shut: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};
function layout({ title, desc, body, p = '', here = '', math = false, image = 'og.jpg', extra = '', index = true, cls = '' }) {
  const up = '../'.repeat(p.split('/').filter(Boolean).length) || './';
  const nav = [['', 'الرئيسية'], ...SECTIONS.map(s => [`${s.id}/`, s.t]), ['#app', 'التطبيق']];
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${index ? `<link rel="canonical" href="${SITE}${p}">` : '<meta name="robots" content="noindex">'}
<meta name="theme-color" content="#fbf6ea">
<link rel="icon" href="${up}icon-180.png"><link rel="apple-touch-icon" href="${up}icon-180.png">
<link rel="alternate" type="application/rss+xml" title="${NAME}" href="${up}rss.xml">
<meta property="og:type" content="${cls === 'post' ? 'article' : 'website'}"><meta property="og:locale" content="ar_DZ"><meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${p}"><meta property="og:image" content="${SITE}${image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="${up}f/arabswell.woff2" as="font" type="font/woff2" crossorigin>
${math ? `<link rel="stylesheet" href="${up}katex/katex.min.css">\n` : ''}<link rel="stylesheet" href="${up}style.css">${extra}
</head>
<body class="${cls}" data-up="${up}">
<a class="skip" href="#main">انتقل إلى المحتوى</a>
<header class="bar"><div class="wrap">
<a class="brand" href="${up}"><img src="${up}emblem.webp" width="52" height="52" alt=""><span>${NAME}</span></a>
<button class="find" id="find" aria-label="ابحث في الموقع">${svg.find}</button>
<nav aria-label="أقسام الموقع">${nav.map(([h, t]) => `<a href="${up}${h}"${h === here ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
</div></header>
<main id="main">
${body(up)}
</main>
<footer><div class="wrap">
<img src="${up}logo.webp" width="1200" height="501" alt="قوادري للرياضيات" loading="lazy">
<p>من إعداد ${TEACHER}، ثانوية الشيخ نعيم النعيمي بالجلفة.</p>
<p class="links"><a href="https://www.facebook.com/share/188XAU3Q8i/">فيسبوك</a><a href="https://youtube.com/channel/UCT9fXfyjOu1kSdBOljVjSug">يوتيوب</a><a href="${up}privacy.html">سياسة الخصوصية</a></p>
<p class="tiny">موقع مستقلّ، لا يتبع وزارة التربية الوطنية ولا يمثّلها.</p>
</div></footer>
<dialog id="seek" aria-label="البحث"><form method="dialog"><label for="q">ابحث في المقالات</label><div class="qrow"><input id="q" type="search" autocomplete="off" placeholder="مثال: الدوال الأسية"><button aria-label="إغلاق">${svg.shut}</button></div></form><div id="hits" role="status"></div></dialog>
<script src="${up}app.js" defer></script>
</body>
</html>
`;
}
const secOf = p => SECTIONS.find(s => s.id === p.s);
const thumb = (up, p) => p.cover ? `<img class="th" src="${up}${p.cover}" alt="" loading="lazy">` : `<span class="th none" style="--tint:${secOf(p).tint}">${ico(up, secOf(p).icon, 84)}</span>`;
const row = (up, p) => `<li data-year="${p.y}"><a href="${up}a/${p.n}/">${thumb(up, p)}<span class="tx"><b>${esc(p.t)}</b><span class="mt">${secOf(p).t}${p.y ? '، ' + YEARS[p.y] : ''}</span><time datetime="${p.at}">${day(p.at)}</time></span></a></li>`;

function home(posts) {
  const n = id => posts.filter(p => p.s === id).length;
  return layout({
    title: `${NAME}: دروس وتمارين وحلول للثانوي`, desc: 'موقع الأستاذ قوادري للرياضيات: ملخّصات وتمارين محلولة ومواضيع البكالوريا لتلاميذ الثانوي في الجزائر، وتطبيق مجاني لهواتف أندرويد.', cls: 'home',
    body: up => `<section class="hero"><div class="wrap">
<div class="sky" aria-hidden="true"><div class="ring">${['int', 'pi', 'exp', 'inf', 'sum', 'seq'].map((s, i) => `<i style="--a:${i * 60}deg"><img src="${up}i/s_${s}.webp" width="190" height="190" alt=""></i>`).join('')}</div><img class="star" src="${up}emblem.webp" width="640" height="640" alt=""></div>
<div class="say"><h1>${NAME}</h1>
<p>ملخّصات وتمارين محلولة ومواضيع البكالوريا، لتلاميذ الثانوي في الجزائر.</p>
<div class="note" id="inapp"><b>افتح الصفحة في Chrome أولًا.</b> المتصفّح الموجود داخل فيسبوك أو ماسنجر قد لا يحمّل التطبيقات.<a class="btn" href="intent://${SITE.replace('https://', '')}#Intent;scheme=https;package=com.android.chrome;end">افتح في Chrome</a></div>
<div class="note" id="ios"><b>التطبيق لهواتف أندرويد.</b> من هاتف آيفون يمكنك قراءة كل المقالات في هذا الموقع.</div>
<div class="cta"><a class="btn big" id="get" href="${APK}">${svg.down}<span>حمّل التطبيق مجانًا</span></a><a class="btn big ghost" href="#sections">تصفّح الأقسام</a></div>
<p class="meta"><span id="meta">لهواتف أندرويد 7 فما فوق</span><a href="#steps">كيف أثبّته؟</a></p></div>
</div></section>

<section id="sections"><div class="wrap"><h2>أقسام الموقع</h2>
<ul class="cards">${SECTIONS.map(s => `<li style="--tint:${s.tint}"><a href="${up}${s.id}/">${ico(up, s.icon, 132)}<b>${s.t}</b><span>${count(n(s.id))}</span></a></li>`).join('')}</ul></div></section>
${posts.length ? `
<section class="sheet"><div class="wrap"><h2>جديد الموقع</h2><ul class="rows">${posts.slice(0, 8).map(p => row(up, p)).join('')}</ul></div></section>` : ''}

<section id="app" class="sheet app"><div class="wrap">
<div class="phones"><img src="${up}i/app-home.webp" width="540" height="894" alt="الصفحة الرئيسية في التطبيق" loading="lazy"><img src="${up}i/app-quiz.webp" width="540" height="894" alt="سؤال من «اختبر نفسك»" loading="lazy"></div>
<div><h2>التطبيق في جيبك</h2>
<p>كل ملفات الأستاذ في هاتفك، تُفتح دون إنترنت ودون إعلانات.</p>
<ul class="ticks"><li><b>محاور شعبتك</b> في صفحة واحدة، بملخّصاتها وتمارينها.</li><li><b>حلول خطوة بخطوة</b> بجانب تمارين الشعب العلمية، بالترقيم نفسه.</li><li><b>238 سؤالًا</b> في «اختبر نفسك» بتصحيح فوري وشرح.</li><li><b>حاسبة المعدّل</b> بمعاملات شعبتك.</li><li><b>فضاء للأساتذة</b>: الأقسام والحضور والنقاط، في هاتف الأستاذ وحده.</li></ul>
<a class="btn" href="${APK}">${svg.down}<span>حمّل التطبيق</span></a></div>
</div></section>

<section id="steps"><div class="wrap"><h2>كيف تثبّت التطبيق؟</h2>
<ol class="steps">
<li><h3>حمّل الملف</h3><p>اضغط زر التحميل وانتظر حتى يكتمل. إن ظهر تنبيه، فاختر <span class="key">تنزيل على أي حال</span> أو <span class="key" lang="fr" dir="ltr">Télécharger quand même</span></p></li>
<li><h3>افتح الملف</h3><p>اضغط إشعار اكتمال التنزيل، أو افتح <span class="key" dir="ltr">manara.apk</span> من مجلّد التنزيلات.</p></li>
<li><h3>اسمح بالتثبيت، في المرة الأولى فقط</h3><p>اضغط <span class="key">الإعدادات</span> وفعّل <span class="key">السماح من هذا المصدر</span> أو <span class="key" lang="fr" dir="ltr">Autoriser cette source</span>، ثم ارجع.</p></li>
<li><h3>ثبّت التطبيق</h3><p>اضغط <span class="key">تثبيت</span> أو <span class="key" lang="fr" dir="ltr">Installer</span>، ثم افتحه واختر شعبتك.</p></li>
</ol>
<div class="faq">
<details><summary>هل يجمع التطبيق معلومات عني؟</summary><p>لا. لا يطلب حسابًا ولا يجمع أي بيانات، وتقدّمك يبقى في هاتفك. التفاصيل في <a href="${up}privacy.html">سياسة الخصوصية</a>.</p></details>
<details><summary>ظهرت لي عبارة «لم يتمّ تثبيت التطبيق»</summary><p>في هاتفك نسخة قديمة منه. احذفها ثم ثبّت هذه النسخة. إن كنت أستاذًا ولك أقسام محفوظة، فخذ أولًا نسخة احتياطية من فضاء الأساتذة، لأن حذف التطبيق يحذفها.</p></details>
<details><summary>كيف أحصل على التحديثات؟</summary><p>عد إلى هذه الصفحة وحمّل النسخة الجديدة، ثم ثبّتها فوق القديمة دون حذفها. يبقى تقدّمك محفوظًا.</p></details>
<details><summary>كيف أتأكّد أن الملف أصلي؟</summary><p>حمّله من هذه الصفحة فقط. ولمن يعرف التحقّق، بصمة الملف SHA-256:</p><p><code id="sha">تظهر هنا بعد لحظات</code></p><p>وبصمة شهادة التوقيع:</p><p><code id="cert">تظهر هنا بعد لحظات</code></p></details>
</div></div></section>

<section class="sheet"><div class="wrap duo">
<div class="who">${ico(up, 'about', 150)}<div><h2>عن الأستاذ</h2><p>${TEACHER}، أستاذ الرياضيات بثانوية الشيخ نعيم النعيمي بالجلفة. يؤلّف كتبًا وأدلّة في الرياضيات، ويضعها مجانًا بين أيدي التلاميذ.</p></div></div>
<div class="who"><img class="qr" src="${up}qr.png" width="600" height="600" alt="رمز QR يفتح هذا الموقع" loading="lazy"><div><h2>أرسله إلى زملائك</h2><p>يمسحون هذا الرمز بالكاميرا، أو ترسل إليهم الرابط.</p><button class="btn" data-share>شارك الرابط</button></div></div>
</div></section>`,
  });
}

function section(s, posts) {
  const list = posts.filter(p => p.s === s.id), years = [1, 2, 3].filter(y => list.some(p => p.y === y));
  return layout({
    title: `${s.t}: ${NAME}`, desc: s.d, p: `${s.id}/`, here: `${s.id}/`, cls: 'list',
    body: up => `<section class="head" style="--tint:${s.tint}"><div class="wrap">${ico(up, s.icon, 170)}<div><h1>${s.t}</h1><p>${s.d}</p></div></div></section>
<section><div class="wrap">${years.length > 1 ? `<div class="pick" role="group" aria-label="اختر السنة"><button aria-pressed="true" data-y="">الكل</button>${years.map(y => `<button aria-pressed="false" data-y="${y}">${YEARS[y]}</button>`).join('')}</div>` : ''}
${list.length ? `<ul class="rows">${list.map(p => row(up, p)).join('')}</ul>` : `<div class="empty"><p>أول مقال في هذا القسم في الطريق.</p><a class="btn" href="${up}#app">اكتشف التطبيق في انتظاره</a></div>`}</div></section>`,
  });
}

function article(p, posts) {
  const s = secOf(p), more = posts.filter(q => q.n !== p.n).sort((a, b) => (b.s === p.s) - (a.s === p.s) || (b.y === p.y) - (a.y === p.y)).slice(0, 3);
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: p.t, datePublished: p.at, dateModified: p.up, inLanguage: 'ar', image: SITE + (p.cover || 'og.jpg'), author: { '@type': 'Person', name: TEACHER }, mainEntityOfPage: `${SITE}a/${p.n}/` };
  return layout({
    title: p.t, desc: p.x || `${s.t}: ${p.t}`, p: `a/${p.n}/`, here: `${s.id}/`, math: p.math, image: p.cover || 'og.jpg', cls: 'post',
    extra: `\n<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
    body: up => `<article><header class="head" style="--tint:${s.tint}"><div class="wrap">${ico(up, s.icon, 120)}<div><h1>${esc(p.t)}</h1><p><a href="${up}${s.id}/">${s.t}</a>${p.y ? '، ' + YEARS[p.y] : ''}، <time datetime="${p.at}">${day(p.at)}</time></p></div></div></header>
<div class="wrap prose">${p.v ? `<button class="yt" data-yt="${p.v}" aria-label="شغّل الفيديو">${p.vt ? `<img src="${up}${p.vt.src}" width="${p.vt.w}" height="${p.vt.h}" alt="">` : ''}${ico(up, 'video', 110)}</button>` : ''}
${render(p.text, p.map, up, p.t)}
<div class="end"><button class="btn" data-share>شارك المقال</button><a class="btn ghost" href="${up}#app">حمّل التطبيق</a></div></div></article>
${more.length ? `<section class="sheet"><div class="wrap"><h2>اقرأ أيضًا</h2><ul class="rows">${more.map(q => row(up, q)).join('')}</ul></div></section>` : ''}`,
  });
}

function panel(posts) {
  return layout({
    title: 'النشر في الموقع', desc: 'صفحة الأستاذ لنشر المقالات.', p: 'nashr/', index: false, cls: 'panel',
    body: up => `<section class="head" style="--tint:#fbf1d6"><div class="wrap">${ico(up, 'write', 150)}<div><h1>انشر في موقعك</h1><p>هذه الصفحة لك وحدك. احفظها في المفضّلة.</p></div></div></section>
<section><div class="wrap narrow"><a class="btn big wide" href="${NEW}">اكتب مقالًا جديدًا</a>
<ol class="steps one"><li><h3>العنوان والقسم</h3><p>اكتب عنوانًا واضحًا في الخانة الأولى، ثم اختر القسم والسنة.</p></li>
<li><h3>النص والملفات</h3><p>اكتب النص. ولإضافة صورة أو ملف PDF اضغط علامة المشبك 📎 أسفل خانة النص، واختر الملف من هاتفك، وانتظر حتى يكتمل رفعه.</p></li>
<li><h3>انشر</h3><p>اضغط الزر الأخضر في الأسفل. يظهر مقالك في الموقع بعد دقيقتين.</p></li></ol>
<p>لكتابة معادلة ضعها بين علامتي دولار: <code dir="ltr">$f(x)=e^{x}-1$</code></p></div></section>
<section class="sheet"><div class="wrap narrow"><h2>مقالاتك</h2>${posts.length ? `<p>للتعديل: افتح المقال، ثم النقاط الثلاث أعلى النص، ثم <span class="key" dir="ltr">Edit</span>. وللحذف من الموقع: انزل إلى آخر الصفحة واضغط <span class="key" dir="ltr">Close issue</span></p><ul class="mine">${posts.map(p => `<li><b>${esc(p.t)}</b><a class="btn ghost" href="https://github.com/${REPO}/issues/${p.n}">عدّل أو احذف</a></li>`).join('')}</ul>` : '<p>لم تنشر شيئًا بعد. مقالك الأول يظهر هنا.</p>'}</div></section>`,
  });
}

/* ---------- البناء ---------- */
const raw = JSON.parse(fs.readFileSync(ISSUES, 'utf8')).filter(i => !i.pull_request && i.state !== 'closed');
const posts = [];
for (const i of raw) {
  const f = parse(i.body), s = SECTIONS.find(x => x.t === f.section);
  if (!s || !(f.text || f.video)) continue;
  const v = ytId(f.video), map = await media(i.number, f.text || '', v);
  const vt = Object.values(map).find(m => m.kind === 'yt'), pic = Object.values(map).find(m => m.kind === 'pdf') || Object.values(map).find(m => m.kind === 'image');
  const x = plain(f.text || '');
  posts.push({ n: i.number, t: i.title.trim(), s: s.id, y: Math.max(0, YEARS.indexOf(f.year)), at: i.created_at, up: i.updated_at, text: f.text || '', v, vt, map, x: x.length > 158 ? x.slice(0, 155).replace(/\s\S*$/, '') + '…' : x, full: x.slice(0, 1200), cover: pic ? pic.cover || pic.src : vt ? vt.src : '', math: /\$|\\\(|\\\[|```math/.test(f.text || '') });
}
posts.sort((a, b) => b.at.localeCompare(a.at));
for (const d of ['a', 'media']) for (const n of fs.existsSync(path.join(OUT, d)) ? fs.readdirSync(path.join(OUT, d)) : []) if (!posts.some(p => String(p.n) === n)) fs.rmSync(path.join(OUT, d, n), { recursive: true });
write('index.html', home(posts));
for (const s of SECTIONS) write(`${s.id}/index.html`, section(s, posts));
for (const p of posts) write(`a/${p.n}/index.html`, article(p, posts));
write('nashr/index.html', panel(posts));
write('privacy.html', layout({ title: `سياسة الخصوصية: ${NAME}`, desc: 'تطبيق «منارة الرياضيات» وموقعه لا يجمعان أي بيانات شخصية.', p: 'privacy.html', cls: 'post doc', body: () => `<div class="wrap prose">${fs.readFileSync(new URL('privacy.html', import.meta.url), 'utf8')}</div>` }).replaceAll('="../', '="./'));
write('404.html', layout({ title: 'الصفحة غير موجودة', desc: 'هذه الصفحة غير موجودة.', index: false, cls: 'lost', body: () => `<section class="empty"><h1>لا توجد صفحة هنا</h1><p>قد يكون الرابط ناقصًا، أو حُذف المقال.</p><a class="btn" href="${new URL(SITE).pathname}">عد إلى الصفحة الرئيسية</a></section>` }).replace(/(href|src|data-up)="\.\//g, `$1="${new URL(SITE).pathname}`));
write('posts.json', JSON.stringify(posts.map(({ n, t, s, y, at, full, cover }) => ({ n, t, s: SECTIONS.find(x => x.id === s).t, y: y ? YEARS[y] : '', d: day(at), x: full, c: cover }))));
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', ...SECTIONS.map(s => s.id + '/'), 'privacy.html'].map(u => `<url><loc>${SITE}${u}</loc></url>`).join('')}${posts.map(p => `<url><loc>${SITE}a/${p.n}/</loc><lastmod>${p.up.slice(0, 10)}</lastmod></url>`).join('')}</urlset>\n`);
write('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${NAME}</title><link>${SITE}</link><description>جديد موقع منارة الرياضيات</description><language>ar</language>${posts.slice(0, 30).map(p => `<item><title>${esc(p.t)}</title><link>${SITE}a/${p.n}/</link><guid>${SITE}a/${p.n}/</guid><pubDate>${new Date(p.at).toUTCString()}</pubDate><description>${esc(p.x)}</description></item>`).join('')}</channel></rss>\n`);
console.log(`بُني الموقع: ${posts.length} مقالات`);

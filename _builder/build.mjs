// يبني موقع «منارة الرياضيات» كاملًا من مقالات الأستاذ (Issues) ومن القوالب التي في هذا الملف.
// الاستعمال: node build.mjs issues.json مجلّد_الموقع [عنوان_الموقع]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import MarkdownIt from 'markdown-it';
import katex from 'katex';
import sharp from 'sharp';
import { SECTIONS, BACS, PLACES, STREAMS, ALL3, ALL3_UNITS, COLOR, norm, same, locate } from './tree.mjs';

const [, , ISSUES, OUT, SITE = 'https://abderrahmanekouadri17-spec.github.io/manara/'] = process.argv;
const REPO = process.env.GITHUB_REPOSITORY || 'abderrahmanekouadri17-spec/manara';
const NEW = where => `https://github.com/${REPO}/issues/new?template=article.yml&place=${encodeURIComponent(where)}`;
const APK = `https://github.com/${REPO}/releases/latest/download/manara.apk`;
const NAME = 'منارة الرياضيات';
const TEACHER = 'الأستاذ أحمد عبد الرحمان قوادري';

// بصمة التصميم في عنوان الملفات: تتغيّر حين يتغيّر التصميم وحده، فلا تبقى نسخة قديمة في ذاكرة المتصفّح
const VER = createHash('sha1').update(['style.css', 'app.js', 'gems.js'].map(f => fs.readFileSync(path.join(OUT, f))).join('')).digest('hex').slice(0, 8);
const MONTHS = ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = iso => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Algiers', day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(new Date(iso)).map(x => [x.type, x.value])); return `${+p.day} ${MONTHS[p.month - 1]} ${p.year}`; };
const count = n => n === 1 ? 'مقال واحد' : n === 2 ? 'مقالان' : n <= 10 ? `${n} مقالات` : `${n} مقالًا`;
const pagesOf = n => n === 1 ? 'صفحة واحدة' : n === 2 ? 'صفحتان' : n <= 10 ? `${n} صفحات` : `${n} صفحة`;
const size = b => b > 1e6 ? `${(b / 1e6).toFixed(1).replace('.0', '')} ميغابايت` : `${Math.max(1, Math.round(b / 1e3))} كيلوبايت`;
const tint = (g, k = .13) => { const h = COLOR[g] || '#b98a22'; return '#' + [1, 3, 5].map(i => Math.round(255 - (255 - parseInt(h.slice(i, i + 2), 16)) * k).toString(16).padStart(2, '0')).join(''); };
const write = (p, s) => { const f = path.join(OUT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };

/* ---------- قراءة المقالات ---------- */
const FIELD = { 'المكان في الموقع': 'place', 'القسم': 'place', 'نصّ المقال': 'text', 'صور أو ملفات PDF': 'files', 'رابط فيديو من يوتيوب': 'video' };
function parse(body) {
  const o = {}; let cur = null;
  for (const line of String(body || '').replace(/\r/g, '').split('\n')) {
    const k = FIELD[(line.match(/^### (.+?)\s*$/) || [])[1]];
    if (k && !(k in o)) { cur = k; o[k] = ''; } else if (cur) o[cur] += line + '\n';
  }
  for (const k in o) { o[k] = o[k].trim(); if (o[k] === '_No response_') o[k] = ''; }
  return o;
}
// ملفات خانة الرفع تُلحق بآخر النص، كلٌّ في سطر
const files = t => { const o = new Map(); for (const m of String(t || '').matchAll(/\[([^\]]*)\]\((https:\/\/github\.com\/[^)\s]+)\)/g)) o.set(m[2], m[1]); for (const u of String(t || '').match(ATT) || []) if (!o.has(u)) o.set(u, ''); return [...o].map(([u, n]) => `[${n || 'ملف'}](${u})`).join('\n\n'); };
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
const still = (up, id, s, cls = '') => `<img${cls ? ` class="${cls}"` : ''} src="${up}g/${id}.webp" width="${s}" height="${s}" alt="" loading="lazy">`;
const RING = new Set(['3se', '3m', '3tm', 'dz', 'ajnabi', 'muqtaraha', 'mock', 'bac', '2as', 'adilla', 'summary', 'solved', 'books', 'video', 'news', 'write', 'about']);
const gem = (up, id, lazy = true) => `<span class="gem${RING.has(id) ? ' disc' : ''}" data-g="${id}"><img src="${up}g/${id}.webp" width="360" height="360" alt=""${lazy ? ' loading="lazy"' : ' fetchpriority="high"'}></span>`;
const svg = {
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-5-4.5 5 5 5-5M5 20h14"/></svg>',
  find: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
  shut: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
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
${math ? `<link rel="stylesheet" href="${up}katex/katex.min.css">\n` : ''}<link rel="stylesheet" href="${up}style.css?${VER}">${extra}
</head>
<body class="${cls}" data-up="${up}">
<a class="skip" href="#main">انتقل إلى المحتوى</a>
<header class="bar"><div class="wrap">
<a class="brand" href="${up}"><img src="${up}emblem.webp" width="52" height="52" alt=""><span>${NAME}</span></a>
<button class="find" id="find" aria-label="ابحث في الموقع">${svg.find}</button>
<nav aria-label="أقسام الموقع">${nav.map(([h, t]) => `<a href="${up}${h}"${h === here ? ' aria-current="page"' : ''}>${t}</a>`).join('')}<a class="mine-only" href="${up}nashr/"${here === 'nashr/' ? ' aria-current="page"' : ''}>النشر</a></nav>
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
<dialog id="seek" aria-label="البحث"><form method="dialog"><label for="q">ابحث في الموقع</label><div class="qrow"><input id="q" type="search" autocomplete="off" placeholder="مثال: الدوال الأسية"><button aria-label="إغلاق">${svg.shut}</button></div></form><div id="hits" role="status"></div></dialog>
<script type="speculationrules">{"prefetch":[{"source":"document","where":{"href_matches":"${new URL(SITE).pathname}*"},"eagerness":"moderate"}]}</script>
<script src="${up}app.js?${VER}" defer></script><script src="${up}gems.js?${VER}" defer></script>
</body>
</html>
`;
}

/* ---------- المقالات في أماكنها ---------- */
const byId = Object.fromEntries([...SECTIONS, ...BACS].map(s => [s.id, s]));
const unitOf = x => byId[x.c].units?.find(u => u.slug === x.u);
const at = (posts, c, u) => posts.filter(p => p.in.some(x => x.c === c && (u === undefined || x.u === u)));
// في المواضيع الكاملة: ما نُشر للقسم كلّه يظهر في كل شعبة
const inUnit = (posts, c, u) => posts.filter(p => p.in.some(x => x.c === c.id && (x.u === u.slug || (c.full && !x.u))));
const under = (posts, id) => posts.filter(p => p.in.some(x => x.c === id || x.c.startsWith(id + '/')));
// ما يُنشر داخل وحدة يظهر أيضًا في الأقسام العامّة: الملخّصات والتمارين والكتب والفيديوهات
const listed = (posts, s) => posts.filter(p => p.in.some(x => x.c === s.id) || ({ mulakhasat: p.k === 's', tamarin: p.k === 'e', kutub: p.k === 'g', video: !!p.v }[s.id]));
const home1 = p => p.in[0] ? byId[p.in[0].c] : null;
const label = p => { const x = p.in[0]; if (!x) return 'جديد الموقع'; const w = unitOf(x), c = p.in.length > 1 ? (p.in.length === 3 ? ALL3 : 'رياضيات وتقني رياضي') : byId[x.c].t; return w ? `${c}، ${w.s}` : c; };
const icon = p => { const x = p.in[0], w = x && unitOf(x); return w ? w.gem : x ? byId[x.c].gem : 'summary'; };
const thumb = (up, p) => p.cover ? `<img class="th" src="${up}${p.cover}" alt="" loading="lazy">` : `<span class="th none" style="--tint:${tint(icon(p))}">${still(up, icon(p), 80)}</span>`;
const row = (up, p) => `<li><a href="${up}a/${p.n}/">${thumb(up, p)}<span class="tx"><b>${esc(p.t)}</b><span class="mt">${label(p)}</span><time datetime="${p.at}">${day(p.at)}</time></span></a></li>`;
const rows = (up, l) => `<ul class="rows">${l.map(p => row(up, p)).join('')}</ul>`;
const card = (up, href, g, t, n = 0, note = '') => `<li style="--tint:${tint(g)}"><a href="${up}${href}">${gem(up, g)}<b>${t}</b>${note ? `<span>${note}</span>` : ''}${n ? `<span>${count(n)}</span>` : ''}</a></li>`;
const head = (up, g, h, sub, trail = '') => `<section class="head" style="--tint:${tint(g, .16)}"><div class="wrap">${gem(up, g, false)}<div>${trail ? `<p class="path">${trail}</p>` : ''}<h1>${h}</h1>${sub ? `<p>${sub}</p>` : ''}</div></div></section>`;
const add = (...l) => `<div class="mine-only add">${l.map(([where, t], i) => `<a class="btn${i ? ' ghost' : ''}" href="${esc(NEW(where))}">${i ? '' : svg.plus}<span>${t}</span></a>`).join('')}</div>`;

function home(posts) {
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
<ul class="cards">${SECTIONS.map(s => card(up, `${s.id}/`, s.gem, s.t, s.places || s.units ? under(posts, s.id).length : listed(posts, s).length)).join('')}</ul></div></section>
${posts.length ? `
<section class="sheet"><div class="wrap"><h2>جديد الموقع</h2>${rows(up, posts.slice(0, 8))}</div></section>` : ''}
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
<div class="who">${gem(up, 'about')}<div><h2>عن الأستاذ</h2><p>${TEACHER}، أستاذ الرياضيات بثانوية الشيخ نعيم النعيمي بالجلفة. يؤلّف كتبًا وأدلّة في الرياضيات، ويضعها مجانًا بين أيدي التلاميذ.</p></div></div>
<div class="who"><img class="qr" src="${up}qr.png" width="600" height="600" alt="رمز QR يفتح هذا الموقع" loading="lazy"><div><h2>أرسله إلى زملائك</h2><p>يمسحون هذا الرمز بالكاميرا، أو ترسل إليهم الرابط.</p><button class="btn" data-share>شارك الرابط</button></div></div>
</div></section>`,
  });
}

// البكالوريا: ستّة أقسام، وفي كل قسم وحداته
function hub(s, posts) {
  const own = at(posts, s.id);
  return layout({
    title: `${s.t}: ${NAME}`, desc: `${s.places.map(p => p.t).join('، ')}.`, p: `${s.id}/`, here: `${s.id}/`, cls: 'list',
    body: up => `${head(up, s.gem, s.t, s.d)}
<section><div class="wrap"><ul class="cards places">${s.places.map(p => card(up, `${p.id}/`, p.gem, p.t, at(posts, p.id).length)).join('')}</ul></div></section>
${own.length ? `<section class="sheet"><div class="wrap"><h2>مقالات عن ${s.t}</h2>${rows(up, own)}</div></section>` : ''}
<div class="wrap">${add([s.t, `أضف مقالًا عامًّا في ${s.t}`])}</div>`,
  });
}
const trailOf = (up, c) => { const par = c.id.includes('/') ? byId[c.id.split('/')[0]] : null; return par ? `<a href="${up}${par.id}/">${par.t}</a>` : ''; };

// قسم بوحداته: أيقونة لكل وحدة
function units(c, posts) {
  const own = at(posts, c.id, '');
  return layout({
    title: `${c.t}: ${NAME}`, desc: `${c.d} ${c.units.map(u => u.s).join('، ')}.`, p: `${c.id}/`, here: `${c.id.split('/')[0]}/`, cls: 'list',
    body: up => `${head(up, c.gem, c.t, c.d, trailOf(up, c))}
<section><div class="wrap"><ul class="cards stars">${c.units.map(u => card(up, `${c.id}/${u.slug}/`, u.gem, u.s, inUnit(posts, c, u).length, u.note)).join('')}</ul>${STREAMS.includes(c.id) ? `<h3 class="kind">تدرّب على البكالوريا</h3><ul class="chips">${BACS.filter(p => !STREAMS.includes(p.id)).map(p => `<li><a href="${up}${p.id}/${p.full ? c.gem + '/' : ''}">${still(up, p.gem, 44)}<span>${p.t}</span></a></li>`).join('')}</ul>` : ''}</div></section>
${own.length ? `<section class="sheet"><div class="wrap"><h2>${c.full ? 'مواضيع للشعب الثلاث' : `مقالات في ${c.t}`}</h2>${rows(up, own)}</div></section>` : ''}
<div class="wrap">${add([c.t, c.full ? 'أضف موضوعًا للشعب الثلاث' : 'أضف مقالًا خارج الوحدات'])}</div>`,
  });
}

// صفحة الوحدة: مقالاتها، ثم الوحدة نفسها في الأقسام الأخرى، ثم باقي الوحدات
const KINDS = [['s', 'ملخّصات الدرس'], ['e', 'تمارين وحلول'], ['g', 'أدلّة وكتب'], ['v', 'فيديو'], ['o', 'مقالات أخرى']];
function unit(c, u, posts) {
  const l = inUnit(posts, c, u), kinds = KINDS.filter(([k]) => l.some(p => p.k === k)), i = c.units.indexOf(u);
  const twin = c.id === '2as' ? [] : PLACES.filter(p => p !== c && p.id !== '2as').map(p => [p, same(p, u.gem)]).filter(x => x[1]);
  const inApp = c.app.includes(u.gem), three = STREAMS.includes(c.id);
  const where = `${c.t} / ${u.t}`, wide = three && ALL3_UNITS.find(x => x.gem === u.gem);
  return layout({
    title: `${u.t}، ${c.t}: ${NAME}`, desc: c.full ? `${c.t} لشعبة ${u.t}، مع التصحيح.` : `${u.t} في قسم ${c.t}: ملخّصات وتمارين وحلول.`, p: `${c.id}/${u.slug}/`, here: `${c.id.split('/')[0]}/`, cls: 'list unit', index: l.length > 0,
    body: up => `${head(up, u.gem, u.t, u.note, [trailOf(up, c), `<a href="${up}${c.id}/">${c.t}</a>`].filter(Boolean).join('<i>‹</i>'))}
<section><div class="wrap">${add([where, c.full ? 'أضف موضوعًا هنا' : 'أضف مقالًا هنا'], ...(c.full ? [[c.t, 'أضفه للشعب الثلاث']] : wide ? [[`${ALL3} / ${wide.t}`, 'أضفه في الشعب الثلاث']] : []))}
${l.length ? (kinds.length > 1 ? kinds.map(([k, t]) => `<h3 class="kind">${t}</h3>${rows(up, l.filter(p => p.k === k))}`).join('') : rows(up, l)) : `<div class="empty"><p>${c.full ? 'في التطبيق الآن 21 موضوعًا تحضيريًّا مع التصحيح المفصّل، مجانًا ودون إنترنت.' : inApp ? 'ملفات هذه الوحدة موجودة الآن في التطبيق، مجانًا ودون إنترنت.' : 'أول مقال في هذه الوحدة في الطريق.'}</p>${inApp ? `<a class="btn" href="${up}#app">${svg.down}<span>حمّل التطبيق</span></a>` : `<a class="btn ghost" href="${up}${c.id}/">عد إلى باقي الوحدات</a>`}</div>`}
${twin.length ? `<h3 class="kind">الوحدة نفسها في أقسام أخرى</h3><ul class="chips">${twin.map(([p, w]) => { const n = at(posts, p.id, w.slug).length; return `<li><a href="${up}${p.id}/${w.slug}/">${still(up, p.gem, 44)}<span>${p.t}${n ? ` (${n})` : ''}</span></a></li>`; }).join('')}</ul>` : ''}</div></section>
<section class="sheet others"><div class="wrap"><h2>${c.full ? 'باقي الشعب' : 'باقي الوحدات'}</h2><ul class="rail">${[...c.units.slice(i + 1), ...c.units.slice(0, i)].map(w => `<li><a href="${up}${c.id}/${w.slug}/">${still(up, w.gem, 92)}<span>${w.s}</span></a></li>`).join('')}</ul></div></section>`,
  });
}

function section(s, posts) {
  const list = listed(posts, s);
  return layout({
    title: `${s.t}: ${NAME}`, desc: s.d, p: `${s.id}/`, here: `${s.id}/`, cls: 'list',
    body: up => `${head(up, s.gem, s.t, s.d)}
<section><div class="wrap">${add([s.t, `أضف مقالًا في ${s.t}`])}
${list.length ? rows(up, list) : `<div class="empty"><p>أول مقال في هذا القسم في الطريق.</p><a class="btn" href="${up}bac/">تصفّح وحدات البكالوريا</a></div>`}</div></section>`,
  });
}

function article(p, posts) {
  const c = home1(p), x = p.in[0], w = x && unitOf(x), near = q => p.in.some(a => q.in.some(b => a.c === b.c && a.u === b.u)) ? 2 : p.in.some(a => q.in.some(b => a.c === b.c)) ? 1 : 0;
  const more = posts.filter(q => q.n !== p.n).sort((a, b) => near(b) - near(a)).slice(0, 3);
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: p.t, datePublished: p.at, dateModified: p.up, inLanguage: 'ar', image: SITE + (p.cover || 'og.jpg'), author: { '@type': 'Person', name: TEACHER }, mainEntityOfPage: `${SITE}a/${p.n}/` };
  return layout({
    title: p.t, desc: p.x || `${label(p)}: ${p.t}`, p: `a/${p.n}/`, here: c ? `${c.id.split('/')[0]}/` : '', math: p.math, image: p.cover || 'og.jpg', cls: 'post',
    extra: `\n<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
    body: up => `<article>${head(up, icon(p), esc(p.t), `<time datetime="${p.at}">${day(p.at)}</time>`, c ? [`<a href="${up}${c.id}/">${c.t}</a>`, w && `<a href="${up}${c.id}/${w.slug}/">${w.s}</a>`].filter(Boolean).join('<i>‹</i>') : '')}
<div class="wrap prose">${p.v ? `<button class="yt" data-yt="${p.v}" aria-label="شغّل الفيديو">${p.vt ? `<img src="${up}${p.vt.src}" width="${p.vt.w}" height="${p.vt.h}" alt="">` : ''}${still(up, 'video', 110)}</button>` : ''}
${render(p.text, p.map, up, p.t)}
<div class="end"><button class="btn" data-share>شارك المقال</button><a class="btn ghost" href="${up}#app">حمّل التطبيق</a><a class="btn ghost mine-only" href="https://github.com/${REPO}/issues/${p.n}">عدّل أو احذف</a></div></div></article>
${more.length ? `<section class="sheet"><div class="wrap"><h2>اقرأ أيضًا</h2>${rows(up, more)}</div></section>` : ''}`,
  });
}

function panel(posts) {
  const pick = (up, g, t, l, all) => `<details><summary>${still(up, g, 58)}<span>${t}</span></summary><ul class="chips">${all ? `<li><a href="${esc(NEW(t))}">${still(up, 'bac', 44)}<span>${all}</span></a></li>` : ''}${l.map(u => `<li><a href="${esc(NEW(`${t} / ${u.t}`))}">${still(up, u.gem, 44)}<span>${u.s}</span></a></li>`).join('')}</ul></details>`;
  return layout({
    title: 'النشر في الموقع', desc: 'صفحة الأستاذ لنشر المقالات.', p: 'nashr/', here: 'nashr/', index: false, cls: 'panel',
    body: up => `${head(up, 'write', 'انشر في موقعك', 'من هنا تنشر مقالاتك. احفظ هذه الصفحة في المفضّلة.')}
<section><div class="wrap narrow"><h2>أين تنشر؟</h2>
<p class="lead">اضغط القسم، ثم اضغط الوحدة، فتُفتح لك استمارة المقال جاهزة.</p>
<div class="tree">${pick(up, 'bac', ALL3, ALL3_UNITS)}${PLACES.map(p => pick(up, p.gem, p.t, p.units, p.full && 'للشعب الثلاث معًا')).join('')}
${SECTIONS.filter(s => !s.units && !s.places).map(s => `<a href="${esc(NEW(s.t))}">${still(up, s.gem, 58)}<span>${s.t}</span></a>`).join('')}</div></div></section>
<section class="sheet"><div class="wrap narrow"><h2>في الاستمارة</h2>
<ol class="steps one"><li><h3>العنوان</h3><p>اكتبه في الخانة الأولى. خانة «المكان» مملوءة وحدها، فلا تغيّرها.</p></li>
<li><h3>النص والملفات</h3><p>اكتب النص إن شئت، ثم ارفع الصور أو ملفات PDF في خانتها، وانتظر حتى يكتمل الرفع.</p></li>
<li><h3>انشر</h3><p>اضغط الزر الأخضر في الأسفل. يظهر المقال في وحدته بعد دقيقتين.</p></li></ol>
<p>لكتابة معادلة ضعها بين علامتي دولار: <code dir="ltr">$f(x)=e^{x}-1$</code></p></div></section>
<section><div class="wrap narrow"><h2>مقالاتك</h2>${posts.length ? `<p class="lead">للتعديل: افتح المقال، ثم النقاط الثلاث أعلى النص، ثم <span class="key" dir="ltr">Edit</span>. وللحذف: انزل إلى آخر الصفحة واضغط <span class="key" dir="ltr">Close issue</span></p><ul class="mine">${posts.map(p => `<li><span><b>${esc(p.t)}</b><span class="mt">${label(p)}</span></span><a class="btn ghost" href="https://github.com/${REPO}/issues/${p.n}">عدّل أو احذف</a></li>`).join('')}</ul>` : '<p class="lead">لم تنشر شيئًا بعد. مقالك الأول يظهر هنا.</p>'}</div></section>`,
  });
}

/* ---------- البناء ---------- */
// نوع المقال يُعرف من عنوانه ومكانه، فلا يحتاج الأستاذ إلى اختياره
function kindOf(p) {
  const t = ` ${norm(p.t)} `;
  if (/ (ال)?(ملخص|ملخصات|درس|دروس|قوانين|خلاصه|بطاقه|بطاقات)/.test(t)) return 's';
  if (/ (ال)?(دليل|ادله|كتاب|كتب|كراسه)/.test(t) || p.in.some(x => x.c === 'adilla')) return 'g';
  if (/ (ال)?(تمرين|تمارين|سلسله|سلاسل|موضوع|مواضيع|حل|حلول|تصحيح|فرض|فروض|اختبار|مساله|مسائل|سؤال|اسئله|واجب)/.test(t) || p.in.some(x => ['bac/dz', 'bac/ajnabi', 'bac/muqtaraha', 'bac/mawadi'].includes(x.c))) return 'e';
  return p.v ? 'v' : 'o';
}
const raw = JSON.parse(fs.readFileSync(ISSUES, 'utf8')).filter(i => !i.pull_request && i.state !== 'closed');
const posts = [], NOTES = process.env.NOTES;
const note = (n, t) => { if (NOTES) { fs.mkdirSync(NOTES, { recursive: true }); fs.writeFileSync(path.join(NOTES, `${n}.md`), t); } };
for (const i of raw) {
  const f = parse(i.body), text = [f.text, files(f.files)].filter(Boolean).join('\n\n');
  if (!(text || f.video)) { note(i.number, 'لم يُنشر المقال، لأنه بلا نص ولا ملف. اضغط Edit وأكمله، فيُنشر وحده.'); continue; }
  const v = ytId(f.video), map = await media(i.number, text, v), all = Object.values(map);
  const vt = all.find(m => m.kind === 'yt'), pic = all.find(m => m.kind === 'pdf') || all.find(m => m.kind === 'image'), x = plain(text);
  const p = { n: i.number, t: i.title.trim(), in: locate(f.place), at: i.created_at, up: i.updated_at, text, v, vt, map, x: x.length > 158 ? x.slice(0, 155).replace(/\s\S*$/, '') + '…' : x, full: x.slice(0, 1200), cover: pic ? pic.cover || pic.src : vt ? vt.src : '', math: /\$|\\\(|\\\[|```math/.test(text) };
  p.k = kindOf(p); posts.push(p);
  note(i.number, p.in.length ? `نُشر مقالك ✅ في: ${label(p)}\n\nيظهر في الموقع بعد دقيقة: ${SITE}a/${p.n}/` : `نُشر مقالك ✅ في «جديد الموقع» وحده، لأن خانة «المكان في الموقع» فارغة أو غير معروفة. لوضعه في وحدته اضغط Edit واكتب فيها مثلًا: ثالثة رياضيات / المتتاليات العددية\n\n${SITE}a/${p.n}/`);
}
posts.sort((a, b) => b.at.localeCompare(a.at));
for (const d of ['a', 'media']) for (const n of fs.existsSync(path.join(OUT, d)) ? fs.readdirSync(path.join(OUT, d)) : []) if (!posts.some(p => String(p.n) === n)) fs.rmSync(path.join(OUT, d, n), { recursive: true });
const pages = [''];
write('index.html', home(posts));
for (const s of SECTIONS) { write(`${s.id}/index.html`, s.places ? hub(s, posts) : s.units ? units(s, posts) : section(s, posts)); pages.push(`${s.id}/`); }
for (const c of BACS) { write(`${c.id}/index.html`, units(c, posts)); pages.push(`${c.id}/`); }
for (const c of PLACES) for (const u of c.units) { write(`${c.id}/${u.slug}/index.html`, unit(c, u, posts)); if (inUnit(posts, c, u).length) pages.push(`${c.id}/${u.slug}/`); }
for (const p of posts) write(`a/${p.n}/index.html`, article(p, posts));
write('nashr/index.html', panel(posts));
write('privacy.html', layout({ title: `سياسة الخصوصية: ${NAME}`, desc: 'تطبيق «منارة الرياضيات» وموقعه لا يجمعان أي بيانات شخصية.', p: 'privacy.html', cls: 'post doc', body: () => `<div class="wrap prose">${fs.readFileSync(new URL('privacy.html', import.meta.url), 'utf8')}</div>` }).replaceAll('="../', '="./'));
write('404.html', layout({ title: 'الصفحة غير موجودة', desc: 'هذه الصفحة غير موجودة.', index: false, cls: 'lost', body: () => `<section class="empty"><h1>لا توجد صفحة هنا</h1><p>قد يكون الرابط ناقصًا، أو حُذف المقال.</p><a class="btn" href="${new URL(SITE).pathname}">عد إلى الصفحة الرئيسية</a></section>` }).replace(/(href|src|data-up)="\.\//g, `$1="${new URL(SITE).pathname}`));
write('posts.json', JSON.stringify([...posts.map(p => ({ h: `a/${p.n}/`, t: p.t, s: label(p), x: p.full, c: p.cover || `g/${icon(p)}.webp`, g: p.cover ? 0 : 1 })), ...PLACES.flatMap(c => c.units.map(u => ({ h: `${c.id}/${u.slug}/`, t: u.t, s: c.t, x: u.s, c: `g/${u.gem}.webp`, g: 1 }))), ...[...SECTIONS, ...BACS].map(s => ({ h: `${s.id}/`, t: s.t, s: 'قسم', x: s.d, c: `g/${s.gem}.webp`, g: 1 }))]));
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...pages, 'privacy.html'].map(u => `<url><loc>${SITE}${u}</loc></url>`).join('')}${posts.map(p => `<url><loc>${SITE}a/${p.n}/</loc><lastmod>${p.up.slice(0, 10)}</lastmod></url>`).join('')}</urlset>\n`);
write('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${NAME}</title><link>${SITE}</link><description>جديد موقع منارة الرياضيات</description><language>ar</language>${posts.slice(0, 30).map(p => `<item><title>${esc(p.t)}</title><link>${SITE}a/${p.n}/</link><guid>${SITE}a/${p.n}/</guid><pubDate>${new Date(p.at).toUTCString()}</pubDate><description>${esc(p.x)}</description></item>`).join('')}</channel></rss>\n`);
console.log(`بُني الموقع: ${posts.length} مقالات`);

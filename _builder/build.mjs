// يبني موقع «منارة الرياضيات» كاملًا من مقالات الأستاذ (Issues) ومن القوالب التي في هذا الملف.
// الاستعمال: node build.mjs issues.json مجلّد_الموقع [عنوان_الموقع]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import MarkdownIt from 'markdown-it';
import katex from 'katex';
import sharp from 'sharp';
import { seal, tag } from './seal.mjs';
import { SECTIONS, BACS, PLACES, STREAMS, ALL3, ALL3_UNITS, COLOR, norm, same, locate } from './tree.mjs';

const [, , ISSUES, OUT, SITE = 'https://abderrahmanekouadri17-spec.github.io/manara/'] = process.argv;
const REPO = process.env.GITHUB_REPOSITORY || 'abderrahmanekouadri17-spec/manara';
const NEW = where => `https://github.com/${REPO}/issues/new?template=article.yml&place=${encodeURIComponent(where)}`;
const APK = `https://github.com/${REPO}/releases/latest/download/manara.apk`;
const NAME = 'منارة الرياضيات';
const TEACHER = 'الأستاذ أحمد عبد الرحمان قوادري';

// بصمة التصميم في عنوان الملفات: تتغيّر حين يتغيّر التصميم وحده، فلا تبقى نسخة قديمة في ذاكرة المتصفّح
const VER = createHash('sha1').update(['style.css', 'app.js', 'gems.js', 'reader.js', 'reader.css', 'rafa.js', 'rafa.css', 'waqt.js', 'waqt.css'].map(f => fs.readFileSync(path.join(OUT, f))).join('')).digest('hex').slice(0, 8);
const MONTHS = ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = iso => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Algiers', day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(new Date(iso)).map(x => [x.type, x.value])); return `${+p.day} ${MONTHS[p.month - 1]} ${p.year}`; };
const count = n => n === 1 ? 'مقال واحد' : n === 2 ? 'مقالان' : n <= 10 ? `${n} مقالات` : `${n} مقالًا`;
const few = n => n % 100 > 2 && n % 100 < 11;      // من 3 إلى 10، ومن 103 إلى 110…
const filesOf = n => n === 1 ? 'ملف واحد' : n === 2 ? 'ملفان' : few(n) ? `${n} ملفات` : n % 100 > 10 ? `${n} ملفًا` : `${n} ملف`;
// «7 ملفات ومقالان»
const amount = l => { const f = l.filter(p => p.lib).length, a = l.length - f; return [f && filesOf(f), a && count(a)].filter(Boolean).join(' و'); };
const pagesOf = n => n === 1 ? 'صفحة واحدة' : n === 2 ? 'صفحتان' : few(n) ? `${n} صفحات` : `${n} صفحة`;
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
        const key = tag(u), src = `media/${n}/${key}.bin`, tmp = path.join(os.tmpdir(), key), pdf = `${tmp}.pdf`, box = seal(buf, key);
        fs.writeFileSync(path.join(OUT, src), box); fs.writeFileSync(pdf, buf);
        execFileSync('pdftoppm', ['-f', '1', '-l', '1', '-singlefile', '-scale-to-x', '720', '-scale-to-y', '-1', '-png', pdf, tmp]);
        const cover = `media/${n}/${id}.webp`;
        await sharp(`${tmp}.png`).webp({ quality: 82 }).toFile(path.join(OUT, cover)); fs.rmSync(`${tmp}.png`);
        const pages = +(execFileSync('pdfinfo', [pdf]).toString().match(/Pages:\s+(\d+)/) || [0, 0])[1];
        fs.rmSync(pdf); map[u] = { kind: 'pdf', src, cover, pages, bytes: box.length, name: name.replace(/-/g, ' ') };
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
function render(text, map, up, title, reads = []) {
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
    const i = reads.push({ s: m.src.replace(/\.bin$/, ''), b: m.bytes, n: m.pages, t: m.name, toc: [] }) - 1;
    return `<div class="pdf"><button class="cov" data-read="${i}" aria-label="اقرأ الملف">${bk(up, m.cover)}</button><div><h3>${esc(m.name)}</h3><p>${m.pages ? pagesOf(m.pages) : ''}</p><button class="btn" data-read="${i}"><span data-word>اقرأ الملف</span></button></div></div>`;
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
  book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5C10 5 7 4.6 3.5 5v13c3.500-.4 6.500 0 8.500 1.500 2-1.500 5-1.900 8.500-1.500V5C17 4.600 14 5 12 6.500Zm0 0V19"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
};
/* ---------- شريط الوقت في أعلى كل صفحة: الساعتان والتاريخ والكرونومتر والأجندة (waqt.js و waqt.css) ---------- */
const HSHIFT = (() => { try { return Math.max(-2, Math.min(2, +JSON.parse(fs.readFileSync(new URL('hijri.json', import.meta.url), 'utf8')).shift || 0)); } catch { return 0; } })();      // تصحيح يوم الهجري لكل الزوّار
const clock = up => `<span class="ck"><img src="${up}g/saa.webp" width="384" height="384" alt=""><svg viewBox="-100 -100 200 200" aria-hidden="true"><path class="hh" d="M0-45C6-32 7-12 4 10H-4C-7-12-6-32 0-45Z"/><path class="mh" d="M0-67C4.500-50 5.500-20 3 13H-3C-5.500-20-4.500-50 0-67Z"/><g class="sh"><path d="M0-71V21"/><circle cy="14" r="4.500"/></g><circle class="cap" r="6.500"/></svg></span>`;
const digits = n => `<span class="dg">${['0', '1', '2'].slice(0, n).map(u => `<i data-u="${u}">00</i>`).join('<s>:</s>')}</span>`;
const tools = up => `<button class="wb" data-w="chr" aria-label="الكرونومتر"><span class="ic"><img src="${up}g/chrono.webp" width="420" height="420" alt=""><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 59V35"/></svg></span><span class="lb">كرونومتر</span><span class="vl"></span></button><button class="wb" data-w="cal" aria-label="الأجندة"><span class="ic"><img src="${up}g/agenda.webp" width="200" height="200" alt=""><i data-d="n"></i></span><span class="lb">الأجندة</span><span class="vl"></span></button>`;
const waqt = up => `<div class="wq" id="wq" role="region" aria-label="الساعة والتاريخ" data-h="${HSHIFT}"><div class="wrap">${clock(up)}<span class="mid">${digits(3)}<button class="dt" data-w="cal"><b data-d="g"></b><em data-d="h"></em></button></span>${tools(up)}</div></div>
<script src="${up}waqt.js?${VER}"></script><noscript><style>.wq,.mini{display:none}</style></noscript>`;
const mini = up => `<div class="mini" inert>${clock(up)}${digits(2)}<button class="dt" data-w="cal"><b data-d="s"></b><em data-d="h"></em></button>${tools(up)}</div>`;
function layout({ title, desc, body, p = '', here = '', math = false, image = 'og.jpg', extra = '', index = true, cls = '', reads = null, js = '', at = '' }) {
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
<link rel="icon" href="${up}icon-180.png"><link rel="apple-touch-icon" href="${up}site-180.png"><link rel="manifest" href="${up}manifest.webmanifest"><meta name="apple-mobile-web-app-title" content="موقع المنارة">
<link rel="alternate" type="application/rss+xml" title="${NAME}" href="${up}rss.xml">
<meta property="og:type" content="${cls === 'post' ? 'article' : 'website'}"><meta property="og:locale" content="ar_DZ"><meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${p}"><meta property="og:image" content="${SITE}${image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="${up}f/arabswell.woff2" as="font" type="font/woff2" crossorigin>
${math ? `<link rel="stylesheet" href="${up}katex/katex.min.css">\n` : ''}<link rel="stylesheet" href="${up}style.css?${VER}"><link rel="stylesheet" href="${up}waqt.css?${VER}">${reads ? `<link rel="stylesheet" href="${up}reader.css?${VER}">` : ''}${extra}
</head>
<body class="${cls}" data-up="${up}">
<a class="skip" href="#main">انتقل إلى المحتوى</a>
<header class="bar"><div class="wrap">
<a class="brand" href="${up}"><img src="${up}emblem.webp" width="52" height="52" alt=""><span>${NAME}</span></a>
<button class="find" id="find" aria-label="ابحث في الموقع">${svg.find}</button>
<nav aria-label="أقسام الموقع">${nav.map(([h, t]) => `<a href="${up}${h}"${h === here ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
</div>
${mini(up)}</header>
${waqt(up)}
<main id="main">
${body(up)}
</main>
${here === 'nashr/' ? '' : `<a class="mine-only fab" href="${up}nashr/${at}">${svg.plus}<span>ارفع ملفًّا</span></a>
`}<footer><div class="wrap">
<img src="${up}logo.webp" width="1200" height="501" alt="قوادري للرياضيات" loading="lazy">
<p>من إعداد ${TEACHER}، ثانوية الشيخ نعيم النعيمي بالجلفة.</p>
<p class="links"><a href="${new URL(SITE).origin}/">منارة الرياضيات</a><a href="https://www.facebook.com/share/188XAU3Q8i/">فيسبوك</a><a href="https://youtube.com/channel/UCT9fXfyjOu1kSdBOljVjSug">يوتيوب</a><a href="${up}privacy.html">سياسة الخصوصية</a></p>
<p class="tiny">موقع مستقلّ، لا يتبع وزارة التربية الوطنية ولا يمثّلها.</p>
</div></footer>
<dialog id="seek" aria-label="البحث"><form method="dialog"><label for="q">ابحث في الموقع</label><div class="qrow"><input id="q" type="search" autocomplete="off" placeholder="مثال: الدوال الأسية"><button aria-label="إغلاق">${svg.shut}</button></div></form><div id="hits" role="status"></div></dialog>
<script type="speculationrules">{"prefetch":[{"source":"document","where":{"href_matches":"${new URL(SITE).pathname}*"},"eagerness":"moderate"}]}</script>
${reads ? `<script type="application/json" id="docs">${JSON.stringify(reads).replace(/</g, '\\u003c')}</script>
` : ''}<script src="${up}app.js?${VER}" defer></script><script src="${up}gems.js?${VER}" defer></script>${reads ? `<script src="${up}reader.js?${VER}" defer></script>` : ''}${js ? `<script src="${up}${js}?${VER}" defer></script>` : ''}
</body>
</html>
`;
}

/* ---------- المقالات في أماكنها ---------- */
const byId = Object.fromEntries([...SECTIONS, ...BACS].map(s => [s.id, s]));
const unitOf = x => byId[x.c].units?.find(u => u.slug === x.u);

/* ---------- المكتبة: ملفات الأستاذ، تُقرأ في الموقع ولا تُحمَّل. بياناتها في maktaba.json ---------- */
const KD = { s: '#17714f', g: '#7d5300', t: '#1d49b0', h: '#8a5e08', q: '#0b6b7d', k: '#0c2369', b: '#a11f3a', f: '#5b2b9c', m: '#96450f', x: '#1f5f8b' };       // لون كل نوع
const SHELVES = [['الدرس والتمارين', 'sgthqk'], ['التحضير للبكالوريا', 'bfm'], ['فروض ومواضيع كاملة', 'x']];
const rafa = JSON.parse(fs.readFileSync(new URL('rafa.json', import.meta.url), 'utf8')).filter(d => d.parts?.every(p => fs.existsSync(path.join(OUT, `${p.s}.bin`))));
const docs = [...JSON.parse(fs.readFileSync(new URL('maktaba.json', import.meta.url), 'utf8')), ...rafa].map(d => ({ ...d, lib: true, n: `k${d.id}`, h: `k/${d.id}/`, cover: d.parts[0].c, pages: d.parts.reduce((n, p) => n + p.n, 0),
  in: d.in.map(x => { const [, c, g, p, l] = x.match(/^(.*?):(\w*)(?:@(\d+)\|(.+))?$/) || [], w = g && byId[c]?.units && same(byId[c], g); return byId[c] && (!g || w) ? { c, u: g ? w.slug : '', p: +p || 0, l } : null; }).filter(Boolean) })).filter(d => d.in.length);
const order = d => 'sgthqkbfmx'.indexOf(d.k);
const y2 = d => d.in.some(x => x.c === '2as'), y3 = d => d.in.some(x => /^bac\/3/.test(x.c)), YEAR = y => y ? 'السنة الثانية ثانوي' : 'السنة الثالثة ثانوي';
const level = d => y2(d) && y3(d) ? 'السنتان الثانية والثالثة ثانوي' : YEAR(y2(d));
const streams = d => d.id === '40' ? 'تسيير واقتصاد' : d.id === '79' ? 'علوم تجريبية، رياضيات، تقني رياضي، تسيير واقتصاد' : y2(d) || STREAMS.every(s => d.in.some(x => x.c === s)) ? 'علوم تجريبية، رياضيات، تقني رياضي' : [['bac/3se', 'علوم تجريبية'], ['bac/3m', 'رياضيات'], ['bac/3tm', 'تقني رياضي']].filter(([c]) => d.in.some(x => x.c === c)).map(x => x[1]).join('، ');
const partsOf = n => n === 2 ? 'جزآن' : `${n} أجزاء`;
const bk = (up, c, lazy = true) => `<span class="bk"><img src="${up}${c}" width="560" height="792" alt=""${lazy ? ' loading="lazy"' : ''} draggable="false"></span>`;
// في صفحة الوحدة يفتح الدليل عند فصلها: at = [القسم، الوحدة]
const book = (up, d, at) => {
  const [t, ...e] = d.t.split(': '), x = at && d.in.find(a => a.c === at[0] && a.u === at[1] && a.p), em = x ? x.l : e.join(': ');
  return `<li><a href="${up}${d.h}${x ? `#p${x.p}` : ''}">${bk(up, d.cover)}<b>${esc(t)}</b>${em ? `<em style="color:${KD[d.k]}">${esc(em)}</em>` : ''}<span>${x ? `من الصفحة ${x.p}` : `${d.parts.length > 1 ? `${partsOf(d.parts.length)}، ` : ''}${pagesOf(d.pages)}`}</span></a></li>`;
};
const shelf = (up, l, cls = '', at) => `<ul class="shelf${cls}">${l.map(d => book(up, d, at)).join('')}</ul>`;
// صفّ كتب يتحرّك، وعلى جانبيه سهمان (app.js)
const lane = (up, l) => `<div class="lane"><button class="ar" data-ar="-1" aria-label="الكتب السابقة"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>${shelf(up, l, ' strip')}<button class="ar" data-ar="1" aria-label="الكتب التالية"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button></div>`;
const lib = l => l.filter(p => p.lib).sort((a, b) => order(a) - order(b)), own1 = l => l.filter(p => !p.lib);
const at = (posts, c, u) => posts.filter(p => p.in.some(x => x.c === c && (u === undefined || x.u === u)));
// في المواضيع الكاملة: ما نُشر للقسم كلّه يظهر في كل شعبة
const inUnit = (posts, c, u) => posts.filter(p => p.in.some(x => x.c === c.id && (x.u === u.slug || (c.full && !x.u))));
const under = (posts, id) => posts.filter(p => p.in.some(x => x.c === id || x.c.startsWith(id + '/')));
// ما يُنشر داخل وحدة يظهر أيضًا في الأقسام العامّة: الملخّصات والتمارين والكتب والفيديوهات
const listed = (posts, s) => posts.filter(p => p.in.some(x => x.c === s.id) || ({ mulakhasat: p.k === 's', tamarin: p.lib ? 'thqbfm'.includes(p.k) : p.k === 'e', kutub: p.lib ? 'kg'.includes(p.k) : p.k === 'g', video: !!p.v }[s.id]));
const home1 = p => p.in[0] ? byId[p.in[0].c] : null;
const label = p => { const x = p.in[0]; if (!x) return 'جديد الموقع'; const w = unitOf(x), c = p.in.length > 1 ? (p.in.length === 3 ? ALL3 : 'رياضيات وتقني رياضي') : byId[x.c].t; return w ? `${c}، ${w.s}` : c; };
const icon = p => { const x = p.in[0], w = x && unitOf(x); return w ? w.gem : x ? byId[x.c].gem : 'summary'; };
const thumb = (up, p) => p.cover ? `<img class="th" src="${up}${p.cover}" alt="" loading="lazy">` : `<span class="th none" style="--tint:${tint(icon(p))}">${still(up, icon(p), 80)}</span>`;
const row = (up, p) => `<li><a href="${up}a/${p.n}/">${thumb(up, p)}<span class="tx"><b>${esc(p.t)}</b><span class="mt">${label(p)}</span><time datetime="${p.at}">${day(p.at)}</time></span></a></li>`;
const rows = (up, l) => `<ul class="rows">${l.map(p => row(up, p)).join('')}</ul>`;
const card = (up, href, g, t, n = '', note = '') => `<li style="--tint:${tint(g)}"><a href="${up}${href}">${gem(up, g)}<b>${t}</b>${note ? `<span>${note}</span>` : ''}${n ? `<span>${n}</span>` : ''}</a></li>`;
const head = (up, g, h, sub, trail = '') => `<section class="head" style="--tint:${tint(g, .16)}"><div class="wrap">${gem(up, g, false)}<div>${trail ? `<p class="path">${trail}</p>` : ''}<h1>${h}</h1>${sub ? `<p>${sub}</p>` : ''}</div></div></section>`;
const spot = (c, gem = '') => `?c=${c}${gem ? `&u=${gem}` : ''}`;
const add = (...l) => `<div class="mine-only add">${l.map(([where, t]) => `<a class="btn ghost" href="${esc(NEW(where))}"><span>${t}</span></a>`).join('')}</div>`;

const SOLVED = 'hbfm', has = (D, k) => D.some(d => d.lib && k.includes(d.k));
const what = (D, many = false) => [has(D, 's') && (many ? 'ملخّصات' : 'ملخّص'), has(D, SOLVED) ? 'تمارين محلولة' : has(D, 'tq') && 'تمارين', has(D, 'x') && (many || !D.some(d => d.k !== 'x')) && 'فروض ومواضيع'].filter(Boolean).join(' و');
const years = D => D.some(y2) && D.some(y3) ? 'للسنتين الثانية والثالثة ثانوي' : D.some(y2) ? 'للسنة الثانية ثانوي' : 'للسنة الثالثة ثانوي';
const seo = (c, D) => ({
  '2as': `رياضيات السنة الثانية ثانوي: ${what(D, true)}`, bac: `رياضيات البكالوريا: ${what(D, true)}`, adilla: 'الأدلة الذهبية في الرياضيات للبكالوريا', kutub: `كتب ${TEACHER} في الرياضيات`,
  mulakhasat: `ملخّصات دروس الرياضيات ${years(D.filter(d => d.k === 's'))}`, tamarin: `تمارين محلولة في الرياضيات ${years(D)}`, 'bac/dz': 'تمارين البكالوريات الجزائرية في الرياضيات مع الحلول', 'bac/ajnabi': 'تمارين البكالوريات الأجنبية في الرياضيات مع الحلول', 'bac/muqtaraha': 'تمارين مقترحة في الرياضيات للبكالوريا مع الحلول', 'bac/mawadi': 'مواضيع تحضيرية مقترحة في الرياضيات للبكالوريا',
})[c.id] || (STREAMS.includes(c.id) ? `${c.t}: ${what(D, true)} في الرياضيات للبكالوريا` : `${c.t}: ${NAME}`);
const seoUnit = (c, u, D) => { const t = u.t.length > 34 || /[(:]/.test(u.t) ? u.s : u.t, w = what(D); return !D.length ? `${u.t}، ${c.t}: ${NAME}` : c.full ? `مواضيع تحضيرية للبكالوريا في الرياضيات، ${u.t}` : c.id === '2as' ? `${t}، رياضيات السنة الثانية ثانوي: ${w}` : c.id === 'bac/dz' ? `${t} في البكالوريات الجزائرية: تمارين محلولة` : c.id === 'bac/ajnabi' ? `${t} في البكالوريات الأجنبية: تمارين محلولة` : c.id === 'bac/muqtaraha' ? `${t}: تمارين مقترحة للبكالوريا مع الحلول` : c.id === 'adilla' ? `${t}: من الأدلة الذهبية للبكالوريا` : `${t}: ${w}، ${c.t}`; };
// رمز إثبات الملكية من جوجل، إن وُجد
const GOOGLE = fs.existsSync(new URL('google.txt', import.meta.url)) ? fs.readFileSync(new URL('google.txt', import.meta.url), 'utf8').trim() : '';

function home(all) {
  const posts = own1(all), fresh = docs.filter(d => d.at).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 18), pick = ['78', '79', '27', '01', '49', '18', '08', '20', '77', '28', '74', '42', '36', '54'].map(i => docs.find(d => d.id === i));
  return layout({
    title: `${NAME}: موقع ${TEACHER}`, desc: 'ملخّصات وتمارين محلولة ومواضيع البكالوريا في الرياضيات، لتلاميذ السنتين الثانية والثالثة ثانوي في الجزائر. تُقرأ مجانًا دون تسجيل، ومعها تطبيق مجاني لهواتف أندرويد.', cls: 'home',
    extra: `${GOOGLE ? `<meta name="google-site-verification" content="${esc(GOOGLE)}">` : ''}<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: NAME, alternateName: ['موقع منارة الرياضيات', 'الأستاذ عبد الرحمان للرياضيات'], url: SITE, inLanguage: 'ar', image: `${SITE}og.jpg`, publisher: { '@type': 'Person', name: 'أحمد عبد الرحمان قوادري', jobTitle: 'أستاذ الرياضيات', worksFor: { '@type': 'HighSchool', name: 'ثانوية الشيخ نعيم النعيمي', address: 'الجلفة، الجزائر' }, sameAs: ['https://youtube.com/channel/UCT9fXfyjOu1kSdBOljVjSug', 'https://www.facebook.com/share/188XAU3Q8i/'] } })}</script>`,
    body: up => `<section class="hero"><div class="wrap">
<div class="sky" aria-hidden="true"><div class="ring">${['int', 'pi', 'exp', 'inf', 'sum', 'seq'].map((s, i) => `<i style="--a:${i * 60}deg"><img src="${up}i/s_${s}.webp" width="190" height="190" alt=""></i>`).join('')}</div><img class="star" src="${up}emblem.webp" width="640" height="640" alt=""></div>
<div class="say"><h1>${NAME}</h1>
<p>ملخّصات وتمارين محلولة ومواضيع البكالوريا، لتلاميذ الثانوي في الجزائر.</p>
<div class="note" id="inapp"><b>افتح الصفحة في Chrome أولًا.</b> المتصفّح الموجود داخل فيسبوك أو ماسنجر قد لا يحمّل التطبيقات.<a class="btn" href="intent://${SITE.replace('https://', '')}#Intent;scheme=https;package=com.android.chrome;end">افتح في Chrome</a></div>
<div class="note" id="ios"><b>التطبيق لهواتف أندرويد.</b> من هاتف آيفون تقرأ كل الملفات في هذا الموقع مباشرة.</div>
<div class="cta"><a class="btn big" id="get" href="${APK}">${svg.down}<span>حمّل التطبيق مجانًا</span></a><a class="btn big ghost" href="#sections">تصفّح الأقسام</a></div>
<p class="meta"><span id="meta">لهواتف أندرويد 7 فما فوق</span><a href="#steps">كيف أثبّته؟</a></p></div>
</div></section>

<section id="sections"><div class="wrap"><h2>أقسام الموقع</h2>
<ul class="cards">${SECTIONS.map(s => card(up, `${s.id}/`, s.gem, s.t, amount(s.places || s.units ? under(all, s.id) : listed(all, s)))).join('')}</ul></div></section>
<section class="sheet lib"><div class="wrap"><h2>مكتبة الأستاذ</h2>
<p class="lead">${filesOf(docs.length)} فيها أكثر من ${Math.floor(docs.reduce((n, d) => n + d.pages, 0) / 100) * 100} صفحة من الملخّصات والتمارين والحلول المفصّلة، تقرؤها هنا مباشرة.</p>
${lane(up, pick)}</div></section>
${fresh.length ? `
<section><div class="wrap"><h2>جديد المكتبة</h2>${lane(up, fresh)}</div></section>` : ''}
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
  const own = own1(at(posts, s.id));
  return layout({
    title: seo(s, lib(under(posts, s.id))), desc: `الرياضيات للسنة الثالثة ثانوي: ${s.places.map(p => p.t).join('، ')}.`, p: `${s.id}/`, here: `${s.id}/`, cls: 'list',
    body: up => `${head(up, s.gem, s.t, s.d)}
<section><div class="wrap"><ul class="cards places">${s.places.map(p => card(up, `${p.id}/`, p.gem, p.t, amount(at(posts, p.id)))).join('')}</ul></div></section>
${own.length ? `<section class="sheet"><div class="wrap"><h2>مقالات عن ${s.t}</h2>${rows(up, own)}</div></section>` : ''}
<div class="wrap">${add([s.t, `أضف مقالًا عامًّا في ${s.t}`])}</div>`,
  });
}
const trailOf = (up, c) => { const par = c.id.includes('/') ? byId[c.id.split('/')[0]] : null; return par ? `<a href="${up}${par.id}/">${par.t}</a>` : ''; };

// قسم بوحداته: أيقونة لكل وحدة
function units(c, posts) {
  const own = own1(at(posts, c.id, ''));
  return layout({
    title: seo(c, lib(at(posts, c.id))), desc: `${c.d} ${c.units.map(u => u.s).join('، ')}.`, p: `${c.id}/`, here: `${c.id.split('/')[0]}/`, cls: 'list', index: at(posts, c.id).length > 0, at: spot(c.id),
    body: up => `${head(up, c.gem, c.t, c.d, trailOf(up, c))}
<section><div class="wrap">${c.id === 'adilla' ? `<h3 class="kind">الأدلة كاملة</h3>${shelf(up, docs.filter(d => d.k === 'g'))}<h3 class="kind">حسب الوحدة</h3>` : ''}<ul class="cards stars">${c.units.map(u => card(up, `${c.id}/${u.slug}/`, u.gem, u.s, amount(inUnit(posts, c, u)), u.note)).join('')}</ul>${STREAMS.includes(c.id) ? `<h3 class="kind">تدرّب على البكالوريا</h3><ul class="chips">${BACS.filter(p => !STREAMS.includes(p.id)).map(p => `<li><a href="${up}${p.id}/${p.full ? c.gem + '/' : ''}">${still(up, p.gem, 44)}<span>${p.t}</span></a></li>`).join('')}</ul>` : ''}</div></section>
${c.id !== 'adilla' && !c.full && lib(at(posts, c.id, '')).length ? `<section class="sheet"><div class="wrap"><h2>${lib(at(posts, c.id, '')).every(d => d.k === 'x') ? 'فروض واختبارات ومواضيع' : 'ملفات عامّة'}</h2>${shelf(up, lib(at(posts, c.id, '')))}</div></section>` : ''}
${own.length ? `<section class="sheet"><div class="wrap"><h2>${c.full ? 'مواضيع للشعب الثلاث' : `مقالات في ${c.t}`}</h2>${rows(up, own)}</div></section>` : ''}
<div class="wrap">${add([c.t, c.full ? 'أضف موضوعًا للشعب الثلاث' : 'أضف مقالًا خارج الوحدات'])}</div>`,
  });
}

// صفحة الوحدة: مقالاتها، ثم الوحدة نفسها في الأقسام الأخرى، ثم باقي الوحدات
const KINDS = [['s', 'ملخّصات الدرس'], ['e', 'تمارين وحلول'], ['g', 'أدلّة وكتب'], ['v', 'فيديو'], ['o', 'مقالات أخرى']];
function unit(c, u, posts) {
  const every = inUnit(posts, c, u), D = lib(every), l = own1(every), kinds = KINDS.filter(([k]) => l.some(p => p.k === k)), i = c.units.indexOf(u);
  const twin = c.id === '2as' ? [] : PLACES.filter(p => p !== c && p.id !== '2as').map(p => [p, same(p, u.gem)]).filter(x => x[1]);
  const inApp = c.app.includes(u.gem), three = STREAMS.includes(c.id);
  const where = `${c.t} / ${u.t}`, wide = three && ALL3_UNITS.find(x => x.gem === u.gem);
  return layout({
    title: seoUnit(c, u, D), desc: c.full ? `${c.t} لشعبة ${u.t}، مع التصحيح.` : D.length ? `${u.t} في الرياضيات، ${c.t}: ${filesOf(D.length)} ${D.length > 2 ? 'فيها' : D.length === 2 ? 'فيهما' : 'فيه'} ${c.id === 'adilla' ? 'الدرس والطرائق والأمثلة' : what(D) || 'الدرس والأمثلة'}، من إعداد ${TEACHER}. القراءة مجانية داخل الموقع.` : `${u.t} في قسم ${c.t}.`, p: `${c.id}/${u.slug}/`, here: `${c.id.split('/')[0]}/`, cls: 'list unit', index: every.length > 0, at: spot(c.id, u.gem),
    body: up => `${head(up, u.gem, u.t, u.note, [trailOf(up, c), `<a href="${up}${c.id}/">${c.t}</a>`].filter(Boolean).join('<i>‹</i>'))}
<section><div class="wrap">${add([where, c.full ? 'أضف موضوعًا هنا' : 'أضف مقالًا هنا'], ...(c.full ? [[c.t, 'أضفه للشعب الثلاث']] : wide ? [[`${ALL3} / ${wide.t}`, 'أضفه في الشعب الثلاث']] : []))}
${SHELVES.map(([t, k]) => [t, D.filter(d => k.includes(d.k))]).filter(x => x[1].length).map(([t, x], i, a) => `${a.length > 1 ? `<h3 class="kind">${t}</h3>` : ''}${shelf(up, x, '', [c.id, u.slug])}`).join('')}
${D.length && l.length && kinds.length < 2 ? '<h3 class="kind">مقالات</h3>' : ''}${l.length ? (kinds.length > 1 ? kinds.map(([k, t]) => `<h3 class="kind">${t}</h3>${rows(up, l.filter(p => p.k === k))}`).join('') : rows(up, l)) : D.length ? '' : `<div class="empty"><p>${c.full ? 'في التطبيق الآن 21 موضوعًا تحضيريًّا مع التصحيح المفصّل، مجانًا ودون إنترنت.' : inApp ? 'ملفات هذه الوحدة موجودة الآن في التطبيق، مجانًا ودون إنترنت.' : 'أول مقال في هذه الوحدة في الطريق.'}</p>${inApp ? `<a class="btn" href="${up}#app">${svg.down}<span>حمّل التطبيق</span></a>` : `<a class="btn ghost" href="${up}${c.id}/">عد إلى باقي الوحدات</a>`}</div>`}
${twin.length ? `<h3 class="kind">الوحدة نفسها في أقسام أخرى</h3><ul class="chips">${twin.map(([p, w]) => { const n = at(posts, p.id, w.slug).length; return `<li><a href="${up}${p.id}/${w.slug}/">${still(up, p.gem, 44)}<span>${p.t}${n ? ` (${n})` : ''}</span></a></li>`; }).join('')}</ul>` : ''}</div></section>
<section class="sheet others"><div class="wrap"><h2>${c.full ? 'باقي الشعب' : 'باقي الوحدات'}</h2><ul class="rail">${[...c.units.slice(i + 1), ...c.units.slice(0, i)].map(w => `<li><a href="${up}${c.id}/${w.slug}/">${still(up, w.gem, 92)}<span>${w.s}</span></a></li>`).join('')}</ul></div></section>`,
  });
}

function section(s, posts) {
  const every = listed(posts, s), D = every.filter(p => p.lib), list = own1(every), G = new Map();
  // الملخّصات حسب السنة، والتمارين حسب الوحدة
  for (const d of D) for (const y of y2(d) && y3(d) ? [true, false] : [y2(d)]) { const w = d.in.map(unitOf).find(Boolean), k = s.id === 'tamarin' ? `${y ? 2 : 3}-${w.gem}` : s.id === 'mulakhasat' ? `${y ? 2 : 3}` : ''; G.has(k) || G.set(k, { w, y, l: [] }); G.get(k).l.includes(d) || G.get(k).l.push(d); }
  for (const x of G.values()) if (x.l.some(d => y2(d) && y3(d))) x.l.sort((a, b) => order(a) - order(b));
  const g = [...G].map(([k, v]) => ({ id: `w${k}`, ...v, t: s.id === 'tamarin' ? (k === '3-lim' ? 'النهايات والاشتقاقية' : v.w.s) : YEAR(v.y) })), years = s.id === 'tamarin' ? [[false, 'السنة الثالثة ثانوي'], [true, 'السنة الثانية ثانوي']] : [];
  return layout({
    title: seo(s, D), desc: s.d, p: `${s.id}/`, here: `${s.id}/`, cls: 'list', index: every.length > 0,
    body: up => `${head(up, s.gem, s.t, s.d)}
<section${years.length || list.length || !D.length ? '' : ' class="mine-only bare"'}><div class="wrap">${add([s.t, `أضف مقالًا في ${s.t}`])}
${years.map(([y, t]) => `<h3 class="kind">${t}</h3><ul class="chips">${g.filter(x => x.y === y).map(x => `<li><a href="#${x.id}">${still(up, x.w.gem, 44)}<span>${x.t}</span></a></li>`).join('')}</ul>`).join('')}
${list.length ? rows(up, list) : D.length ? '' : `<div class="empty"><p>أول مقال في هذا القسم في الطريق.</p><a class="btn" href="${up}bac/">تصفّح وحدات البكالوريا</a></div>`}</div></section>
${g.map((x, i) => `<section class="group${i % 2 ? '' : ' sheet'}" id="${x.id}"><div class="wrap">${g.length > 1 ? `<h2>${x.t}</h2>${s.id === 'tamarin' ? `<p class="lead">${YEAR(x.y)}</p>` : ''}` : ''}${shelf(up, x.l)}</div></section>`).join('')}`,
  });
}

// صفحة الملف: غلافه ووصفه وفهرسه، ومنها يُفتح القارئ
function docPage(d) {
  const reads = d.parts.map(p => ({ s: p.s, b: p.b, n: p.n, ...(p.r ? { r: p.r } : {}), t: d.parts.length > 1 ? `${d.t.split(': ')[0]}، ${p.l}` : d.t, toc: p.toc })), one = d.parts.length === 1, w = d.in.map(unitOf).find(Boolean);
  const near = docs.filter(q => q !== d && q.in.some(a => d.in.some(b => a.u && a.c === b.c && a.u === b.u))).sort((a, b) => order(a) - order(b) || (a.t.split(': ')[0] === d.t.split(': ')[0] ? -1 : 1)).slice(0, 8);
  const top = p => p.toc.filter(x => x[0] <= (d.k === 'g' ? 1 : 0) && x[1] !== 'الغلاف'), item = (i, [v, t, n, sub]) => `<li${d.k === 'g' && !v ? ' class="part"' : ''}><button data-read="${i}" data-page="${n}"><span><b>${esc(t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><i>${n}</i></button></li>`;
  const toc = d.parts.map((p, i) => [p, i, top(p)]).filter(x => x[2].length > 1);
  const ld = { '@context': 'https://schema.org', '@type': 'LearningResource', name: d.t, description: d.d, inLanguage: 'ar', educationalLevel: level(d), image: SITE + d.cover, author: { '@type': 'Person', name: TEACHER }, isAccessibleForFree: true };
  return layout({
    title: `${d.t}، ${level(d)}`, desc: d.k === 'q' ? `${d.t}. ${d.d}` : d.d, p: d.h, here: y2(d) ? '2as/' : d.k === 'k' ? 'kutub/' : d.k === 'g' ? 'adilla/' : 'bac/', image: d.cover, cls: 'file', reads,
    extra: `\n<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
    body: up => `${head(up, w && !d.in.every(x => x.c === 'bac/mawadi') ? w.gem : byId[d.in[0].c].gem, esc(d.t), streams(d), d.k === 'g' ? `<a href="${up}adilla/">الأدلة الذهبية</a>` : y2(d) && y3(d) ? `<a href="${up}2as/">السنة الثانية</a> <a href="${up}bac/">والسنة الثالثة</a>` : `<a href="${up}${y2(d) ? '2as' : 'bac'}/">${level(d)}</a>`)}
<section><div class="wrap opened">
<${one ? 'button data-read="0" aria-label="اقرأ الملف"' : 'div'} class="cov">${bk(up, d.cover, false)}</${one ? 'button' : 'div'}>
<div class="inf"><p>${esc(d.d)}</p>${d.b.length ? `<ul class="ticks">${d.b.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
${one ? `<button class="btn big" data-read="0">${svg.book}<span data-word>اقرأ الملف</span></button><p class="meta">${pagesOf(d.pages)}، للقراءة في الموقع</p>` : `<ol class="parts">${d.parts.map((p, i) => `<li><button data-read="${i}">${bk(up, p.c)}<span><b>${esc(p.l)}</b><small>${pagesOf(p.n)}</small><em data-word>اقرأ</em></span></button></li>`).join('')}</ol>`}
<button class="btn ghost" data-share>شارك الملف</button></div></div></section>
${toc.length ? `<section class="sheet"><div class="wrap narrow"><h2>محتوى الملف</h2><div class="faq">${toc.map(([p, i, l]) => `<details${toc.length === 1 && l.length < 16 ? ' open' : ''}><summary>${one ? 'الفهرس' : esc(p.l)}</summary><ul class="toc">${l.map(x => item(i, x)).join('')}</ul></details>`).join('')}</div></div></section>` : ''}
${near.length ? `<section><div class="wrap"><h2>من الوحدة نفسها</h2>${shelf(up, near)}</div></section>` : ''}
<section class="sheet others"><div class="wrap"><h3 class="kind">تجده في</h3><ul class="chips">${[...new Set(d.in.map(x => x.c))].map(id => { const c = byId[id], l = d.in.filter(x => x.c === id), u = l.length < 3 && unitOf(l[0]); return `<li><a href="${up}${id}/${u ? `${u.slug}/` : ''}">${still(up, c.gem, 44)}<span>${c.t}</span></a></li>`; }).join('')}</ul></div></section>`,
  });
}

function article(p, posts) {
  const c = home1(p), x = p.in[0], w = x && unitOf(x), near = q => p.in.some(a => q.in.some(b => a.c === b.c && a.u === b.u)) ? 2 : p.in.some(a => q.in.some(b => a.c === b.c)) ? 1 : 0;
  const reads = [], text = render(p.text, p.map, '../../', p.t, reads), more = posts.filter(q => q.n !== p.n).sort((a, b) => near(b) - near(a)).slice(0, 3);
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: p.t, datePublished: p.at, dateModified: p.up, inLanguage: 'ar', image: SITE + (p.cover || 'og.jpg'), author: { '@type': 'Person', name: TEACHER }, mainEntityOfPage: `${SITE}a/${p.n}/` };
  return layout({
    title: p.t, desc: p.x || `${label(p)}: ${p.t}`, p: `a/${p.n}/`, here: c ? `${c.id.split('/')[0]}/` : '', math: p.math, image: p.cover || 'og.jpg', cls: 'post', reads: reads.length ? reads : null,
    extra: `\n<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
    body: up => `<article>${head(up, icon(p), esc(p.t), `<time datetime="${p.at}">${day(p.at)}</time>`, c ? [`<a href="${up}${c.id}/">${c.t}</a>`, w && `<a href="${up}${c.id}/${w.slug}/">${w.s}</a>`].filter(Boolean).join('<i>‹</i>') : '')}
<div class="wrap prose">${p.v ? `<button class="yt" data-yt="${p.v}" aria-label="شغّل الفيديو">${p.vt ? `<img src="${up}${p.vt.src}" width="${p.vt.w}" height="${p.vt.h}" alt="">` : ''}${still(up, 'video', 110)}</button>` : ''}
${text}
<div class="end"><button class="btn" data-share>شارك المقال</button><a class="btn ghost" href="${up}#app">حمّل التطبيق</a><a class="btn ghost mine-only" href="https://github.com/${REPO}/issues/${p.n}">عدّل أو احذف</a></div></div></article>
${more.length ? `<section class="sheet"><div class="wrap"><h2>اقرأ أيضًا</h2>${rows(up, more)}</div></section>` : ''}`,
  });
}

// صفحة الأستاذ: خانة الرفع (rafa.js) أوّلًا، ثم كتابة المقالات
const KINDS_UP = [['s', 'ملخّص الدرس'], ['t', 'تمارين'], ['h', 'تمارين محلولة'], ['b', 'تمارين بكالوريات جزائرية'], ['f', 'تمارين بكالوريات أجنبية'], ['m', 'تمارين مقترحة'], ['x', 'فرض أو اختبار أو موضوع كامل'], ['g', 'دليل ذهبي'], ['k', 'كتاب']];
const CSP = "default-src 'none'; script-src 'self' 'inline-speculation-rules'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self' data:; connect-src 'self' https://api.github.com; worker-src 'self' blob:; manifest-src 'self'; base-uri 'none'; form-action 'self'";
const TOKEN = `https://github.com/settings/personal-access-tokens/new?name=${encodeURIComponent('Manara upload')}&description=${encodeURIComponent('رفع الملفات إلى موقع منارة الرياضيات')}&expires_in=365&contents=write`;
function panel(posts) {
  const pick = (up, g, t, l, all) => `<details><summary>${still(up, g, 58)}<span>${t}</span></summary><ul class="chips">${all ? `<li><a href="${esc(NEW(t))}">${still(up, 'bac', 44)}<span>${all}</span></a></li>` : ''}${l.map(u => `<li><a href="${esc(NEW(`${t} / ${u.t}`))}">${still(up, u.gem, 44)}<span>${u.s}</span></a></li>`).join('')}</ul></details>`;
  const opt = (type, name, v, t) => `<label class="opt"><input type="${type}" name="${name}" value="${v}"><span>${t}</span></label>`, kb = t => `<span class="key" dir="ltr">${t}</span>`;
  const tree = { repo: REPO, kinds: Object.fromEntries(KINDS_UP), places: PLACES.map(p => ({ id: p.id, gem: p.gem, t: p.t, full: !!p.full, units: p.units.map(u => [u.gem, u.s, u.slug]) })) };
  return layout({
    title: 'ارفع ملفًّا إلى موقعك', desc: 'صفحة الأستاذ.', p: 'nashr/', here: 'nashr/', index: false, cls: 'panel', js: 'rafa.js', extra: `\n<meta http-equiv="Content-Security-Policy" content="${CSP}"><meta name="referrer" content="no-referrer"><link rel="stylesheet" href="../rafa.css?${VER}">`,
    body: up => `${head(up, 'write', 'ارفع ملفًّا', 'صفحة خاصّة بصاحب الموقع وحده.')}
<div id="rafa" data-state="wait">
<div class="wrap narrow" id="outer" hidden><div class="box"><b>أنت الآن داخل فيسبوك أو تطبيق آخر.</b> الأفضل أن تفتح خانتك في Chrome، فهذا المتصفّح قد لا يقبل اختيار الملفات.<br><a class="btn" href="intent://${SITE.replace('https://', '')}nashr/#Intent;scheme=https;package=com.android.chrome;end">افتح في Chrome</a></div></div>
<section class="st-login"><div class="wrap narrow"><h2>ادخل إلى خانتك</h2>
<p class="lead">بإيمايلك وكلمة السرّ التي اخترتها.</p>
<form id="lf" class="ask" novalidate><label class="fld">إيمايلك<input id="lm" type="email" name="email" dir="ltr" autocomplete="username" autocapitalize="off" spellcheck="false"></label>
<label class="fld">كلمة السرّ<input id="lp" type="password" name="password" dir="auto" autocomplete="current-password" autocapitalize="off" spellcheck="false"></label>
<label class="see"><input type="checkbox" data-see="lp">أظهر كلمة السرّ</label>
<button class="btn big wide">ادخل</button><p class="say" id="ls" role="status"></p></form>
<p class="other"><button type="button" class="btn ghost" id="first">أوّل مرّة، أو نسيت كلمة السرّ؟</button></p></div></section>

<section class="st-key"><div class="wrap narrow"><h2>فعّل خانتك</h2>
<p class="lead">مرّة واحدة فقط. بعدها تدخل من أيّ جهاز بإيمايلك وكلمة سرّ تختارها.</p>
<ol class="steps one"><li><h3>افتح صفحة المفتاح</h3><p>اضغط الزرّ، وادخل إلى GitHub بحسابك إن طلب منك ذلك.</p><p><a class="btn" href="${esc(TOKEN)}" target="_blank" rel="noopener noreferrer">افتح صفحة المفتاح</a></p></li>
<li><h3>اختر موقعك وحده</h3><p>انزل إلى ${kb('Repository access')}. انقل النقطة من ${kb('All repositories')} إلى ${kb('Only select repositories')}، ثم اضغط ${kb('Select repositories')} واختر ${kb('manara')} وحده.</p></li>
<li><h3>أنشئ المفتاح وانسخه</h3><p>انزل إلى آخر الصفحة واضغط ${kb('Generate token')}، ثم أكّد. سيظهر سطر يبدأ بـ ${kb('github_pat_')}: اضغط علامة النسخ بجانبه، فهو لا يظهر إلا مرّة واحدة.</p></li>
<li><h3>ألصقه هنا</h3><form id="kf" autocomplete="off"><input id="kv" type="text" name="k" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="المفتاح" placeholder="github_pat_…"><button class="btn">تابع</button></form><p class="say" id="ks" role="status"></p></li></ol>
<p class="box">المفتاح مثل مفتاح بيتك: <b>لا تصوّره ولا ترسله لأحد.</b></p>
<p class="other" id="havep" hidden><button type="button" class="btn ghost" id="have">عندي كلمة سرّ، أريد الدخول</button></p></div></section>

<section class="st-mail"><div class="wrap narrow"><h2>اختر دخولك</h2>
<p class="lead">لا تُفتح الخانة في أيّ جهاز إلا بهذا الإيمايل وهذه الكلمة معًا.</p>
<form id="mf" class="ask" novalidate><label class="fld">إيمايلك<input id="mm" type="email" name="email" dir="ltr" autocomplete="username" autocapitalize="off" spellcheck="false"></label>
<label class="fld">كلمة سرّ جديدة <small>12 حرفًا على الأقل</small><input id="mp" type="password" name="password" dir="auto" autocomplete="new-password" autocapitalize="off" spellcheck="false"></label>
<div class="row"><label class="see"><input type="checkbox" data-see="mp">أظهر كلمة السرّ</label><button type="button" class="btn ghost" id="sug">اقترح لي كلمة قوية</button></div>
<button class="btn big wide">احفظ دخولي</button><p class="say" id="ms" role="status"></p></form>
<p class="box">اكتب كلمة السرّ في ورقة عندك. <b>لا تصوّرها ولا ترسلها لأحد.</b> وإيمايلك لا يظهر في الموقع.</p>
<p class="other"><button type="button" class="btn ghost" id="later">لاحقًا</button></p></div></section>

<section class="st-form"><div class="wrap narrow"><h2 id="ft">ارفع ملفًّا</h2>
<p class="box" id="saved" hidden><b>حُفظ دخولك بهذا الإيمايل وحده:</b> <span class="em" id="sm" dir="ltr"></span> في أيّ جهاز آخر اكتبه مع كلمة السرّ، وتُفتح لك الخانة.</p>
<p class="box" id="wide" hidden>الخانة تعمل، لكنّ هذا المفتاح يفتح كل مستودعاتك في GitHub. الأفضل أن تحذفه من <a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener noreferrer">مفاتيحك</a>، ثم تنشئ غيره وتختار manara وحده.</p>
<form id="uf" novalidate>
<label class="drop" id="drop"><input type="file" id="file" accept=".pdf,application/pdf,image/*" multiple><span class="ph">${svg.plus}<b>اختر الملف</b><small>ملف PDF حتى 30 ميغابايت، أو صورة أو عدّة صور</small><small class="pc">أو اسحبه إلى هنا</small></span><span class="got" hidden><img alt="" width="96" height="136"><span><b id="fn" dir="auto"></b><small id="fi"></small><em>غيّر الملف</em></span></span></label>
<fieldset><legend>ما هذا الملف؟</legend><div class="opts">${KINDS_UP.map(([v, t]) => opt('radio', 'k', v, t)).join('')}</div></fieldset>
<fieldset id="who"><legend>لمن؟ <small>اختر واحدًا أو أكثر</small></legend><div class="opts">${[['2as', 'السنة الثانية'], ...BACS.slice(0, 3).map(b => [b.id, b.t])].map(([v, t]) => opt('checkbox', 'y', v, t)).join('')}</div></fieldset>
<label class="fld">الوحدة<select id="unit"></select><small id="un"></small></label>
<label class="fld">العنوان<input id="title" type="text" maxlength="110" autocomplete="off"><small>مثال: النهايات: 40 تمرينًا محلولًا</small></label>
<label class="fld">وصف قصير <small>إن شئت</small><textarea id="desc" rows="3" maxlength="400"></textarea></label>
<p class="say" id="us" role="status"></p>
<div class="go"><button class="btn big wide" id="send">ارفع إلى موقعي</button><button type="button" class="btn ghost" id="undo" hidden>ألغِ التعديل</button></div>
<p class="meta">يظهر الملف في موقعك للقراءة فقط، دون تحميل.</p></form></div></section>

<section class="st-work"><div class="wrap narrow"><div class="load"><span class="spin"><img src="${up}emblem.webp" width="120" height="120" alt=""></span><h2 id="wt"></h2><div class="track"><i id="wb"></i></div><p id="ws" role="status"></p><p class="meta" id="wm"></p><div class="go" id="wa" hidden><button class="btn" id="again">أعد المحاولة</button><button class="btn ghost" id="back">عد إلى الاستمارة</button></div></div></div></section>

<section class="st-done"><div class="wrap narrow"><div class="load"><img src="${up}g/solved.webp" width="150" height="150" alt=""><h2 id="dt"></h2><p id="ds"></p><div class="go"><a class="btn" id="see" href="${up}">افتح الملف</a><button class="btn ghost" id="more">ارفع ملفًّا آخر</button></div></div></div></section>

<section class="st-list sheet"><div class="wrap narrow"><h2>ملفاتك المرفوعة من هنا</h2><p class="lead" id="ln"></p><ul class="mine up" id="list"></ul></div></section>

<section class="st-list hj"><div class="wrap narrow"><h2>التاريخ الهجري</h2><p class="lead">يظهر اليوم في موقعك: <b data-d="h"></b></p><p class="lead">إذا أعلنت الجزائر يومًا مختلفًا، فصحّحه من هنا لكل الزوّار.</p><div class="go"><button type="button" class="btn ghost" data-hj="-1">أنقص يومًا</button><button type="button" class="btn ghost" data-hj="1">زد يومًا</button></div><p class="say" id="hs" role="status"></p></div></section>
</div>
<section class="writes"><div class="wrap narrow"><details><summary>${still(up, 'write', 58)}<span>أو اكتب مقالًا</span></summary>
<p>اضغط القسم، ثم اضغط الوحدة، فتُفتح لك استمارة المقال جاهزة في GitHub.</p>
<div class="tree">${pick(up, 'bac', ALL3, ALL3_UNITS)}${PLACES.map(p => pick(up, p.gem, p.t, p.units, p.full && 'للشعب الثلاث معًا')).join('')}
${SECTIONS.filter(s => !s.units && !s.places).map(s => `<a href="${esc(NEW(s.t))}">${still(up, s.gem, 58)}<span>${s.t}</span></a>`).join('')}</div>
<ol class="steps one"><li><h3>العنوان</h3><p>اكتبه في الخانة الأولى. خانة «المكان» مملوءة وحدها، فلا تغيّرها.</p></li>
<li><h3>النص والصور</h3><p>اكتب النص، وارفع الصور إن شئت. أمّا ملفات PDF فارفعها من الخانة التي في أعلى هذه الصفحة.</p></li>
<li><h3>انشر</h3><p>اضغط الزر الأخضر في الأسفل. يظهر المقال في وحدته بعد دقيقتين.</p></li></ol>
<p>لكتابة معادلة ضعها بين علامتي دولار: <code dir="ltr">$f(x)=e^{x}-1$</code></p>
${posts.length ? `<h3 class="kind">مقالاتك</h3><p class="lead">للتعديل: افتح المقال، ثم النقاط الثلاث أعلى النص، ثم ${kb('Edit')}. وللحذف: انزل إلى آخر الصفحة واضغط ${kb('Close issue')}</p><ul class="mine">${posts.map(p => `<li><span><b>${esc(p.t)}</b><span class="mt">${label(p)}</span></span><a class="btn ghost" href="https://github.com/${REPO}/issues/${p.n}">عدّل أو احذف</a></li>`).join('')}</ul>` : ''}</details></div></section>
<section class="st-off" hidden><div class="wrap narrow"><div class="go"><button class="btn ghost" id="off">اخرج من هذا الجهاز</button><button class="btn ghost" id="chg">غيّر كلمة السرّ</button></div><p class="meta">اخرج إن كان الجهاز لغيرك. ولإلغاء المفتاح نهائيًّا: <a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener noreferrer">مفاتيحك في GitHub</a></p></div></section>
<script type="application/json" id="tree">${JSON.stringify(tree).replace(/</g, '\\u003c')}</script>`,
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
const all = [...docs, ...posts];
for (const d of ['a', 'media']) for (const n of fs.existsSync(path.join(OUT, d)) ? fs.readdirSync(path.join(OUT, d)) : []) if (!posts.some(p => String(p.n) === n)) fs.rmSync(path.join(OUT, d, n), { recursive: true });
const pages = [''];
write('index.html', home(all));
for (const s of SECTIONS) { write(`${s.id}/index.html`, s.places ? hub(s, all) : s.units ? units(s, all) : section(s, all)); if ((s.places || s.units ? under(all, s.id) : listed(all, s)).length) pages.push(`${s.id}/`); }
for (const c of BACS) { write(`${c.id}/index.html`, units(c, all)); if (at(all, c.id).length) pages.push(`${c.id}/`); }
for (const c of PLACES) for (const u of c.units) { write(`${c.id}/${u.slug}/index.html`, unit(c, u, all)); if (inUnit(all, c, u).length) pages.push(`${c.id}/${u.slug}/`); }
for (const p of posts) write(`a/${p.n}/index.html`, article(p, posts));
for (const d of fs.existsSync(path.join(OUT, 'k')) ? fs.readdirSync(path.join(OUT, 'k')) : []) if (!['c', 'd'].includes(d) && !docs.some(x => x.id === d)) fs.rmSync(path.join(OUT, 'k', d), { recursive: true });
for (const d of docs) { write(`${d.h}index.html`, docPage(d)); pages.push(d.h); }
write('nashr/index.html', panel(posts));
write('privacy.html', layout({ title: `سياسة الخصوصية: ${NAME}`, desc: 'تطبيق «منارة الرياضيات» وموقعه لا يجمعان أي بيانات شخصية.', p: 'privacy.html', cls: 'post doc', body: () => `<div class="wrap prose">${fs.readFileSync(new URL('privacy.html', import.meta.url), 'utf8')}</div>` }).replaceAll('="../', '="./'));
write('404.html', layout({ title: 'الصفحة غير موجودة', desc: 'هذه الصفحة غير موجودة.', index: false, cls: 'lost', body: () => `<section class="empty"><h1>لا توجد صفحة هنا</h1><p>قد يكون الرابط ناقصًا، أو حُذف المقال.</p><a class="btn" href="${new URL(SITE).pathname}">عد إلى الصفحة الرئيسية</a></section>` }).replace(/(href|src|data-up)="\.\//g, `$1="${new URL(SITE).pathname}`));
write('posts.json', JSON.stringify([...docs.map(d => ({ h: d.h, t: d.t, s: `${level(d)}، ${streams(d)}`, x: `${d.b.join(' ')} ${d.d}`, c: d.cover, g: 0, ...(d.e ? { e: d.e } : {}) })), ...posts.map(p => ({ h: `a/${p.n}/`, t: p.t, s: label(p), x: p.full, c: p.cover || `g/${icon(p)}.webp`, g: p.cover ? 0 : 1 })), ...PLACES.flatMap(c => c.units.map(u => ({ h: `${c.id}/${u.slug}/`, t: u.t, s: c.t, x: u.s, c: `g/${u.gem}.webp`, g: 1 }))), ...[...SECTIONS, ...BACS].map(s => ({ h: `${s.id}/`, t: s.t, s: 'قسم', x: s.d, c: `g/${s.gem}.webp`, g: 1 }))]));
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...pages, 'privacy.html'].map(u => `<url><loc>${SITE}${u}</loc></url>`).join('')}${posts.map(p => `<url><loc>${SITE}a/${p.n}/</loc><lastmod>${p.up.slice(0, 10)}</lastmod></url>`).join('')}</urlset>\n`);
write('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${NAME}</title><link>${SITE}</link><description>جديد موقع منارة الرياضيات</description><language>ar</language>${posts.slice(0, 30).map(p => `<item><title>${esc(p.t)}</title><link>${SITE}a/${p.n}/</link><guid>${SITE}a/${p.n}/</guid><pubDate>${new Date(p.at).toUTCString()}</pubDate><description>${esc(p.x)}</description></item>`).join('')}</channel></rss>\n`);
console.log(`بُني الموقع: ${docs.length} ملفًا و${posts.length} مقالات`);

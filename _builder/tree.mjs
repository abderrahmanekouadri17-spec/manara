// خريطة الموقع: الأقسام، ووحدات البرنامج الرسمي كما في تطبيق «منارة الرياضيات»، ولون كل أيقونة.
export const COLOR = {
  sign: '#a8440f', deriv: '#a80f36', exp: '#5b23a6', lim: '#0a5fb4', func: '#1b37b4', seq: '#0a7a48', int: '#05716f', arith: '#4f6416', prob: '#a51e58', z: '#7d2683', ztr: '#73268c',
  transf: '#067e96', space: '#1a2850', angle: '#1f6e3c', dot: '#b03a22', bary: '#8a4a12', disc: '#86590a', last: '#0b5d76',
  '3se': '#0a6b62', '3m': '#17318f', '3tm': '#53298f', dz: '#0b6b38', ajnabi: '#0a5796', muqtaraha: '#8a1a35', mock: '#8f4610',
  bac: '#c2334d', '2as': '#2f62c9', adilla: '#c59a2c', summary: '#1f8a66', solved: '#2b5cc4', books: '#b98a22', video: '#7446c0', news: '#14809c',
};

// وحدة: العنوان في الرابط، الأيقونة، الاسم الرسمي، اسم قصير للبطاقة، ملاحظة
const u = (slug, gem, t, s = t, note = '') => ({ slug, gem, t, s, note });
const SIGN = u('sign', 'sign', 'مكتسبات قبلية: دراسة الإشارة', 'دراسة الإشارة');
const DERIV = u('derivability', 'deriv', 'الدوال العددية (الاشتقاقية والاستمرارية)', 'الاشتقاقية والاستمرارية');
const EXP = u('exp-ln', 'exp', 'الدالتان الأسية واللوغاريتمية', 'الأسية واللوغاريتمية');
const LIM = u('limits', 'lim', 'الدوال العددية (النهايات)', 'النهايات');
const FUNC = u('functions', 'func', 'التزايد المقارن ودراسة الدوال', 'دراسة الدوال');
const DISC = u('graphical-discussion', 'disc', 'المناقشة البيانية');
const LAST = u('function-last-part', 'last', 'الجزء الأخير من تمرين الدالة', 'الجزء الأخير من تمرين الدالة');
const SEQ = u('sequences', 'seq', 'المتتاليات العددية', 'المتتاليات');
const INT = u('integral', 'int', 'الدوال الأصلية والحساب التكاملي', 'الدوال الأصلية والتكامل');
const ARITH = u('arithmetic', 'arith', 'الأعداد والحساب');
const ARITH2 = { ...ARITH, note: 'لشعبتي رياضيات وتقني رياضي' };
const PROB = u('probability', 'prob', 'الاحتمالات');
const Z = u('complex', 'z', 'الأعداد المركبة');
const ZTR = u('complex-transformations', 'ztr', 'الأعداد المركبة والتحويلات النقطية', 'المركبة والتحويلات');
const TRANSF = u('transformations', 'transf', 'التحويلات النقطية');
const SPACE = u('space', 'space', 'الهندسة في الفضاء');

const SE = [SIGN, DERIV, EXP, LIM, FUNC, DISC, LAST, SEQ, INT, PROB, Z, TRANSF, SPACE];
const MT = [SIGN, DERIV, EXP, LIM, FUNC, DISC, LAST, SEQ, INT, ARITH, PROB, ZTR, SPACE];
const BAC = [DERIV, EXP, LIM, FUNC, SEQ, INT, ARITH2, PROB, Z, TRANSF, SPACE];
const S3 = [u('3se', '3se', 'ثالثة علوم تجريبية'), u('3m', '3m', 'ثالثة رياضيات'), u('3tm', '3tm', 'ثالثة تقني رياضي')];
const Y2 = [
  u('functions', 'func', 'الدوال'), u('derivation', 'deriv', 'الاشتقاقية'), PROB, u('barycenter', 'bary', 'المرجح'), u('limits', 'lim', 'النهايات'),
  u('angles', 'angle', 'الزوايا الموجهة'), TRANSF, u('dot-product', 'dot', 'الجداء السلمي'), u('sequences', 'seq', 'المتتاليات'), SPACE,
];

// قسم فيه وحدات. app: وحدات لها ملفات في التطبيق
const place = (id, gem, t, d, units, app) => ({ id, gem, t, d, units, app: app.split(' ') });
export const BACS = [
  place('bac/3se', '3se', 'ثالثة علوم تجريبية', 'برنامج الرياضيات لشعبة العلوم التجريبية، وحدة بعد وحدة.', SE, 'sign deriv exp lim func seq int prob'),
  place('bac/3m', '3m', 'ثالثة رياضيات', 'برنامج شعبة الرياضيات، وحدة بعد وحدة.', MT, 'sign deriv exp lim func seq int arith prob'),
  place('bac/3tm', '3tm', 'ثالثة تقني رياضي', 'برنامج الرياضيات لشعبة التقني رياضي، وحدة بعد وحدة.', MT, 'sign deriv exp lim func seq int arith prob'),
  place('bac/dz', 'dz', 'تمارين البكالوريات الجزائرية', 'تمارين من مواضيع البكالوريا الجزائرية، مرتّبة حسب الوحدات.', BAC, 'exp seq int arith prob'),
  place('bac/ajnabi', 'ajnabi', 'تمارين البكالوريات الأجنبية', 'تمارين من بكالوريات أجنبية، مرتّبة حسب الوحدات.', BAC, 'exp seq int arith'),
  place('bac/muqtaraha', 'muqtaraha', 'تمارين مقترحة', 'تمارين يقترحها الأستاذ للتحضير، مرتّبة حسب الوحدات.', [SIGN, ...BAC], 'exp seq arith'),
  // المواضيع الكاملة تُقسَّم حسب الشعب لا حسب الوحدات، وما يُنشر فيها عامًّا يظهر في الشعب الثلاث
  { ...place('bac/mawadi', 'mock', 'مواضيع تحضيرية مقترحة', 'مواضيع كاملة على نمط البكالوريا، يقترحها الأستاذ للتحضير.', S3, '3se 3m 3tm'), full: true },
];
export const STREAMS = ['bac/3se', 'bac/3m', 'bac/3tm'];
export const ALL3 = 'الشعب العلمية الثلاث';
export const ALL3_UNITS = [SIGN, DERIV, EXP, LIM, FUNC, DISC, LAST, SEQ, INT, ARITH2, PROB, Z, TRANSF, SPACE];

export const SECTIONS = [
  { id: 'bac', gem: 'bac', t: 'البكالوريا', d: 'اختر شعبتك، أو تدرّب على تمارين البكالوريات.', places: BACS },
  place('2as', '2as', 'السنة الثانية', 'برنامج الشعب العلمية: علوم تجريبية ورياضيات وتقني رياضي.', Y2, 'func deriv prob bary lim angle transf dot seq'),
  place('adilla', 'adilla', 'الأدلة الذهبية', 'أدلّة الأستاذ للبكالوريا، دليل لكل وحدة.', [SIGN, ...BAC], 'sign deriv exp lim func seq int arith prob'),
  { id: 'mulakhasat', gem: 'summary', t: 'ملخّصات', d: 'أهمّ ما في الدرس في صفحات قليلة، للمراجعة قبل الفرض.' },
  { id: 'tamarin', gem: 'solved', t: 'تمارين محلولة', d: 'تمارين مع حلولها المفصّلة، خطوة بعد خطوة.' },
  { id: 'kutub', gem: 'books', t: 'كتبي', d: 'مؤلّفات الأستاذ: كتب وأدلّة في الرياضيات.' },
  { id: 'video', gem: 'video', t: 'فيديوهات', d: 'شروح مصوّرة للدروس والتمارين.' },
  { id: 'akhbar', gem: 'news', t: 'إعلانات', d: 'مواعيد وأخبار تهمّ التلاميذ، وجديد التطبيق.' },
];
export const PLACES = [...BACS, ...SECTIONS.filter(s => s.units)];       // كل ما فيه وحدات

export const norm = t => String(t || '').normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().toLowerCase();

// الوحدة نفسها في قسم آخر: «المركبة والتحويلات» في الرياضيات تقابل وحدتين في العلوم التجريبية
export const same = (p, gem) => p.units.find(x => x.gem === gem) || (['z', 'transf'].includes(gem) ? p.units.find(x => x.gem === 'ztr') : gem === 'ztr' ? p.units.find(x => x.gem === 'z') : null);

// يقرأ خانة «المكان» كما تملؤها أزرار الموقع، ويقبلها مكتوبةً باليد أيضًا
export function locate(text) {
  const n = ` ${norm(text)} `, has = t => n.includes(` ${norm(t)} `);
  if (!n.trim()) return [];
  const best = (l, f) => l.filter(x => f(x).some(has)).sort((a, b) => Math.max(...f(b).filter(has).map(t => t.length)) - Math.max(...f(a).filter(has).map(t => t.length)))[0];
  if (has(ALL3)) {
    const w = best(ALL3_UNITS, x => [x.t, x.s]);
    return w ? STREAMS.map(id => { const p = PLACES.find(x => x.id === id), k = same(p, w.gem); return k && { c: id, u: k.slug }; }).filter(Boolean) : [];
  }
  const p = best(PLACES, x => [x.t]);
  if (p) { const w = best(p.units, x => [x.t, x.s]); return [{ c: p.id, u: w ? w.slug : '' }]; }
  const s = best(SECTIONS, x => [x.t]);
  return s ? [{ c: s.id, u: '' }] : [];
}

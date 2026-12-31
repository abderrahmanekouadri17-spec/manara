// الملفات تُعرض داخل الموقع ولا توضع فيه بصيغة PDF: تُحفظ بصيغة لا يقرؤها إلا قارئ الموقع (reader.js)
import { createCipheriv, createHash } from 'node:crypto';
const S = [1605, 1606, 1575, 1585, 1577, 124, 8750, 124, 1586].map(c => String.fromCharCode(c)).join('');
const h = (...a) => { const x = createHash('sha256'); a.forEach(v => x.update(v)); return x.digest(); };
export const tag = s => h(S, String(s)).toString('hex').slice(0, 14);
export function seal(buf, name) {
  const iv = h(buf).subarray(0, 12), c = createCipheriv('aes-128-gcm', h(S, name).subarray(0, 16), iv);
  return Buffer.concat([iv, c.update(buf), c.final(), c.getAuthTag()]);
}

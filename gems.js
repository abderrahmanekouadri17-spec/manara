// أيقونات «منارة الرياضيات» ثلاثية الأبعاد: محرّك صغير يرسم الذهب والميناء واللؤلؤ في بطاقة الهاتف الرسومية.
(() => {
  const VS = `attribute vec3 p;attribute vec3 q;attribute float a,m;uniform mat3 R;uniform vec4 C;varying vec3 P,N,W;varying float O,M;
void main(){P=p*3.2767;N=q;O=a;M=m;W=R*P;vec3 e=W;float d=C.w-e.z;gl_Position=vec4(e.x*C.x+C.y*d,e.y*C.x+C.z*d,(d-C.w)*.55*1.0,d);}`;
  const FS = `precision highp float;varying vec3 P,N,W;varying float O,M;uniform mat3 R;uniform vec4 C;uniform vec3 E,A,B,D;uniform sampler2D L;uniform float G,H;
float box(vec3 r,vec3 n,vec3 u,vec3 v,vec2 h,float s){float d=dot(r,n);if(d<.05)return 0.;vec2 p=abs(vec2(dot(r,u),dot(r,v))/d),q=1.-smoothstep(h-s*.5,h+s,p);return q.x*q.y*smoothstep(.05,.3,d)*(h.x*h.y)/((h.x+s*.35)*(h.y+s*.35));}
// الأستوديو: خلفية دافئة وأربعة أضواء مستطيلة
vec3 sky(vec3 r,float s){
 float y=r.y;vec3 c=mix(vec3(.060,.034,.016),vec3(.27,.185,.105),smoothstep(-1.,-.15,y));
 c=mix(c,vec3(.74,.60,.42),smoothstep(-.30-s*.4,.02+s*.3,y)*(1.-smoothstep(.02,.34+s,y))*.9);
 c=mix(c,vec3(1.02,.94,.80),smoothstep(.26-s*.5,.95,y));
 c+=vec3(6.6,6.3,5.8)*box(r,vec3(-.5264,.5106,.6799),vec3(.7907,0.,.6122),vec3(-.3126,-.8598,.4037)*-1.,vec2(.30,.15),s);
 c+=vec3(3.6,3.3,2.9)*box(r,vec3(.666,.333,.667),vec3(.707,0.,-.707),vec3(-.236,.943,-.236),vec2(.13,.56),s);
 c+=vec3(1.7,1.4,1.0)*box(r,vec3(0.,-.763,.646),vec3(1.,0.,0.),vec3(0.,.646,.763),vec2(.72,.13),s);
 c+=vec3(2.6,2.5,2.4)*box(r,vec3(-.90,.05,.43),vec3(.43,0.,.90),vec3(-.045,.998,.02),vec2(.10,.62),s);
 return c;}
vec3 amb(vec3 n){return mix(vec3(.30,.235,.17),vec3(.98,.95,.90),smoothstep(-.9,.9,n.y*.75+n.z*.40))+vec3(.95,.91,.84)*pow(max(dot(n,vec3(-.46,.58,.67)),0.),2.)*.95;}
vec3 film(vec3 x){x*=H;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec3 V=normalize(vec3(0.,0.,C.w)-W),n=normalize(N),c;float o=O;
 if(M>1.5&&M<2.5){                                  // الميناء الشفّاف فوق معدن منقوش
  vec3 w=normalize(R*n);float l=mix(1.,texture2D(L,P.xy*.5+.5).r,.98),r=length(P.xy)+1e-4,t=atan(P.y,P.x),v=max(dot(w,V),0.);vec3 q=reflect(-V,w);
  if(G<.5){                                         // خزف فاتح فيه ظلّ دائرة رفيعة
   float d=smoothstep(.022,.0,abs(r-.735))*.10;c=E*amb(w)*(l*l*.40+l*.60)*(1.-d)*mix(1.,.93,smoothstep(.2,.86,r))*1.22;c+=sky(q,.07)*(.040+.96*pow(1.-v,5.))*l;
  }else{
  float f=48.*t+2.6*sin(r*24.),g=sin(f);vec2 er=P.xy/r,et=vec2(-er.y,er.x);vec2 k=normalize(et*48./r+er*62.4*cos(r*24.))*g*.24*smoothstep(.04,.30,r);
  vec3 b=normalize(R*normalize(n+vec3(k,0.)));
  vec3 s=sky(reflect(-V,b),.34);float th=.70+.50*(1.-v)+.42*smoothstep(.20,.86,r);vec3 T=mix(pow(E,vec3(th)),E,.35);
  c=T*(s*.74+.16)*vec3(1.,.975,.93)+E*amb(w)*.40;c*=l*l*.6+l*.4;c+=sky(q,.05)*(.052+.948*pow(1.-v,5.))*(.25+.75*l);}
 }else{
  if(n.z>.985)n=normalize(n+vec3(P.xy*vec2(.42,.55),0.));else if(n.z<-.985)n=normalize(n+vec3(P.xy*vec2(.50,.62),0.));          // تحدّب خفيف يجعل الضوء ينساب على الوجه المستوي
  vec3 w=normalize(R*n);float v=max(dot(w,V),0.),fr=pow(1.-v,5.);vec3 q=reflect(-V,w),ql=q*R;                     // ql: الانعكاس في إحداثيات الأيقونة
  float in_=(1.-smoothstep(.0,.35,dot(n.xy,P.xy))*step(.70,length(P.xy)))*step(-.12,P.z)*step(-.5,n.z);                                         // الجدار الخارجيّ لا يرى الميناء
  if(M>5.5){vec3 z=normalize(n+(P-vec3(0.,-.03,.60))*1.1);w=normalize(R*z);v=max(dot(normalize(R*n),V),0.);q=reflect(-V,w);c=A*amb(w)*.42*mix(.4,1.,o)+sky(q,.10)*(.20+.80*pow(1.-v,4.))*mix(A,vec3(1.),.5);}
  else if(M<.5){                                                                                  // ذهب
   vec3 F0=vec3(1.,.70,.32),e=sky(q,.12)*.70+sky(q,.42)*.30;
   float pl=smoothstep(.10,-.60,ql.z)*in_;vec3 sh=E*1.15+vec3(.12,.075,.03);e=mix(e,sh*mix(.5,1.,o),pl*.72);
   c=e*mix(F0,vec3(1.,.94,.82),fr)*mix(.22,1.,o*o)+F0*vec3(.085,.062,.034)*amb(w)*o;
  }else{                                                                                     // لؤلؤ وخزف ملوّن
   vec3 k=M<1.5?vec3(.93,.895,.83):M<3.5?A:M<4.5?B:D;float u=M<1.5?.34:.09;
   vec3 bn=mix(vec3(1.),E*1.5+.35,smoothstep(.35,-.6,n.z)*.5*in_);
   c=k*amb(w)*mix(.34,1.,o)*bn*(M<1.5?.98:.86);c+=sky(q,u)*((M<1.5?.045:.075)+.93*fr)*mix(.3,1.,o);
  }}
 c=film(c);float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,1.03);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.4545)),1.);}`;
  const lin = h => [1, 3, 5].map(i => { const x = parseInt(h.slice(i, i + 2), 16) / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
  // النماذج محفوظة بالفروق: كل قيمة تُجمع إلى التي قبلها
  const raw = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
  const sum = (d, T, k = 1, mul = 1) => { const n = d.length / k, o = new T(d.length); for (let c = 0; c < k; c++) for (let i = 0, v = 0; i < n; i++) o[i * k + c] = (v += d[c * n + i]) * mul; return o; };
  class Studio {
    constructor(o = {}) {
      const c = this.c = document.createElement('canvas'); c.width = c.height = 16;
      const g = this.g = c.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: !!o.keep, powerPreference: 'low-power' });
      if (!g) throw new Error('webgl');
      const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x; };
      const p = this.p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS));
      ['p', 'q', 'a', 'm'].forEach((n, i) => g.bindAttribLocation(p, i, n)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p));
      g.useProgram(p); this.u = Object.fromEntries(['R', 'C', 'E', 'A', 'B', 'D', 'L', 'G', 'H'].map(n => [n, g.getUniformLocation(p, n)]));
      for (let i = 0; i < 4; i++) g.enableVertexAttribArray(i);
      g.enable(g.DEPTH_TEST); g.enable(g.CULL_FACE); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.clearColor(0, 0, 0, 0);
    }
    model(j) {
      const g = this.g, buf = (t, d) => { const b = g.createBuffer(); g.bindBuffer(t, b); g.bufferData(t, d, g.STATIC_DRAW); return b; };
      const m = { p: buf(g.ARRAY_BUFFER, sum(raw(j.p, Int16Array), Int16Array, 3)), q: buf(g.ARRAY_BUFFER, sum(raw(j.q, Int8Array), Int8Array, 3, 4)), a: buf(g.ARRAY_BUFFER, sum(raw(j.a, Int8Array), Uint8Array, 1, 6)), m: buf(g.ARRAY_BUFFER, sum(raw(j.m, Int8Array), Uint8Array)), i: buf(g.ELEMENT_ARRAY_BUFFER, sum(raw(j.i, Int16Array), Uint16Array)), n: j.t * 3, w: j.w, f: j.f, c: j.c && lin(j.c), A: lin(j.A || '#cfe3f7'), B: lin(j.B || '#7d1834'), D: lin(j.D || j.c || '#0c2369') };
      if (j.L) {
        const d = raw(j.L, Int8Array), n = Math.sqrt(d.length), t = new Uint8Array(d.length); for (let y = 0; y < n; y++) for (let x = 0, v = 0; x < n; x++) t[y * n + x] = (v += d[y * n + x]) * 4;
        m.L = g.createTexture(); g.bindTexture(g.TEXTURE_2D, m.L); g.texImage2D(g.TEXTURE_2D, 0, g.LUMINANCE, n, n, 0, g.LUMINANCE, g.UNSIGNED_BYTE, t);
        for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
      }
      return m;
    }
    // يرسم الأيقونة بزاويتين (بالراديان) في مربّع طوله n بكسل، ثم ينسخها إلى لوحة الصفحة
    draw(frame, m, rx, ry, n, to, o = {}) {
      const { g, u, c } = this; if (c.width < n || c.height < n) { c.width = c.height = n; }
      g.viewport(0, c.height - n, n, n); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      const a = Math.cos(rx), b = Math.sin(rx), d = Math.cos(ry), e = Math.sin(ry), D = 7.2, F = (o.zoom || .86) * D;
      g.uniformMatrix3fv(u.R, false, [d, b * e, -a * e, 0, a, b, e, -b * d, a * d]);
      g.uniform4f(u.C, F, 0, 0, D); g.uniform3fv(u.E, m.c); g.uniform3fv(u.A, m.A); g.uniform3fv(u.B, m.B); g.uniform3fv(u.D, m.D); g.uniform1f(u.G, m.w ? 0 : 1); g.uniform1f(u.H, o.exp || .92);
      g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, m.L); g.uniform1i(u.L, 0);
      for (const x of [frame, m]) {
        g.bindBuffer(g.ARRAY_BUFFER, x.p); g.vertexAttribPointer(0, 3, g.SHORT, true, 0, 0); g.bindBuffer(g.ARRAY_BUFFER, x.q); g.vertexAttribPointer(1, 3, g.BYTE, true, 0, 0);
        g.bindBuffer(g.ARRAY_BUFFER, x.a); g.vertexAttribPointer(2, 1, g.UNSIGNED_BYTE, true, 0, 0); g.bindBuffer(g.ARRAY_BUFFER, x.m); g.vertexAttribPointer(3, 1, g.UNSIGNED_BYTE, false, 0, 0);
        g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, x.i); g.drawElements(g.TRIANGLES, x.n, g.UNSIGNED_SHORT, 0);
      }
      if (to) { to.clearRect(0, 0, n, n); to.drawImage(c, 0, 0, n, n, 0, 0, n, n); }
    }
  }
  window.GemStudio = Studio;

  /* ---------- الحركة داخل الصفحة: تدور مع الإصبع، وتميل مع ميل الهاتف، وتبقى صورة ثابتة إن تعذّر الرسم ---------- */
  const els = [...document.querySelectorAll('.gem[data-g]')], net = navigator.connection || {};
  if (!els.length || matchMedia('(prefers-reduced-motion: reduce)').matches || net.saveData) return;
  const up = document.body.dataset.up || './', RX = .14, RY = -.26, TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let S, slow = 0, quality = 1, raf = 0, last = 0, tilt = [0, 0], live = true; const models = {}, gems = [];
  const model = id => models[id] || (models[id] = fetch(`${up}g/${id}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => S.model(j)));
  const wake = () => { if (!raf && live) { last = performance.now(); raf = requestAnimationFrame(loop); } };

  class Gem {
    constructor(el, i) {
      Object.assign(this, { el, i, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, spin: 0, wait: 0, on: false, dirty: true, drag: 0 });
      this.host = el.closest('a') || el; this.free = !el.closest('a');
      const h = this.host; let px, py, ox, id = null;
      const aim = e => { const b = el.getBoundingClientRect(); this.ty = clamp((e.clientX - b.left - b.width / 2) / b.width, -1, 1) * .8; this.tx = clamp((e.clientY - b.top - b.height / 2) / b.height, -1, 1) * .6; wake(); };
      h.addEventListener('pointerdown', e => { if (e.button) return; id = e.pointerId; px = e.clientX; py = e.clientY; ox = this.y; this.drag = 0; this.hold = true; el.classList.add('press'); aim(e); });
      h.addEventListener('pointermove', e => {
        if (id !== e.pointerId) { if (e.pointerType === 'mouse') aim(e); return; }
        const dx = e.clientX - px; if (Math.abs(dx) > 9 && !this.drag) { this.drag = 1; try { h.setPointerCapture(id); } catch {} }
        if (this.drag) { this.ty = ox + dx * (this.free ? .020 : .026); this.tx = clamp((e.clientY - py) * .010, -.9, .9); wake(); }
      });
      const drop = e => {
        if (id !== e.pointerId) return; id = null; this.hold = false; el.classList.remove('press'); this.tx = 0;
        this.ty = this.drag ? Math.round((this.y + this.vy * .22) / TAU) * TAU : 0; if (this.drag) setTimeout(() => { this.drag = 0; }, 60); wake();
      };
      h.addEventListener('pointerup', drop); h.addEventListener('pointercancel', drop);
      h.addEventListener('pointerleave', e => { if (id === null) { this.tx = this.ty = 0; wake(); } });
      h.addEventListener('dragstart', e => e.preventDefault());
      h.addEventListener('click', e => { if (this.drag) { e.preventDefault(); e.stopPropagation(); return; } this.turn(); }, true);
    }
    turn(delay = 0) { if (!this.spin) { this.spin = 1e-6; this.wait = delay; wake(); } }
    size() { const w = this.el.clientWidth; this.n = Math.round(w * Math.min(window.devicePixelRatio || 1, 3) * quality); if (this.cv.width !== this.n) { this.cv.width = this.cv.height = this.n; this.dirty = true; } }
    async start(first) {
      if (this.cv) return; this.cv = document.createElement('canvas'); this.cv.setAttribute('aria-hidden', 'true'); this.cx = this.cv.getContext('2d');
      try { this.m = await model(this.el.dataset.g); this.f = await model(this.m.f); } catch { this.dead = true; return; }
      this.size(); this.paint(0); this.el.append(this.cv); this.show(); if (first) this.turn(120 + (this.i % 12) * 95);
    }
    show() { const still = !this.spin && !this.hold && Math.abs(this.x) + Math.abs(this.y) < .004 && this.n < 384; this.el.classList.toggle('live', !still); }
    paint(s) { S.draw(this.f, this.m, RX + this.x, RY + this.y + s, this.n, this.cx); this.el.style.setProperty('--c', Math.max(.16, Math.abs(Math.cos(this.y + s))).toFixed(3)); this.dirty = false; }
    step(dt) {
      let s = 0;
      if (this.spin) { if (this.wait > 0) this.wait -= dt * 1000; else { this.spin += dt / 1.25; if (this.spin >= 1) this.spin = 0; else { const t = this.spin; s = TAU * (t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2); } } this.dirty = true; }
      const k = this.hold ? 170 : 52, d = this.hold ? 23 : 6.6, gx = this.hold ? 0 : tilt[0], gy = this.hold ? 0 : tilt[1];
      for (let i = 0, h = dt / 2; i < 2; i++) { this.vx += (k * (this.tx + gx - this.x) - d * this.vx) * h; this.vy += (k * (this.ty + gy - this.y) - d * this.vy) * h; this.x += this.vx * h; this.y += this.vy * h; }
      const far = Math.abs(this.tx + gx - this.x) + Math.abs(this.ty + gy - this.y) + (Math.abs(this.vx) + Math.abs(this.vy)) * .1;
      if (!this.hold && far < .002) { this.x = this.tx + gx; this.y = this.ty + gy; this.vx = this.vy = 0; if (Math.abs(this.ty) >= TAU - .01) { this.y -= this.ty; this.ty = 0; } }
      const busy = !!this.spin || far >= .002; if (busy || this.dirty || this.moving) { this.paint(s); this.show(); } this.moving = busy; return busy;
    }
  }
  function loop(now) {
    raf = 0; const gap = now - last;
    if (gap < 28 && !gems.some(g => g.on && (g.hold || g.spin || g.drag))) { raf = requestAnimationFrame(loop); return; }      // الميل الخفيف يكفيه 30 صورة في الثانية
    const dt = clamp(gap / 1000, .001, .05); last = now; let busy = false, n = 0;
    for (const g of gems) if (g.on && g.cv && g.m && g.f && !g.dead) { if (g.step(dt)) busy = true; n++; }
    // هاتف بطيء: تُخفَّض الدقّة، ثم تتوقّف الحركات الإضافية
    if (busy && n > 1 && gap < 400) { slow = slow * .92 + (gap > 48 ? .08 : 0); if (slow > .62 && quality > .5) { quality = quality > .8 ? .7 : .5; slow = .2; gems.forEach(g => g.cv && g.m && g.size()); } }
    if (busy) raf = requestAnimationFrame(loop);
  }
  function begin() {
    try { S = new Studio(); } catch { return; }
    S.c.addEventListener('webglcontextlost', () => { live = false; els.forEach(e => e.classList.remove('live')); });
    const seen = `g:${location.pathname}`; let first = true; try { first = !sessionStorage.getItem(seen); sessionStorage.setItem(seen, 1); } catch {}
    const io = new IntersectionObserver(es => { for (const e of es) { const g = e.target.gem; g.on = e.isIntersecting; if (g.on) { g.start(first); g.dirty = true; } } wake(); }, { rootMargin: '40px' });
    els.forEach((el, i) => { const g = el.gem = new Gem(el, i); gems.push(g); io.observe(el); });
    addEventListener('resize', () => { gems.forEach(g => g.cv && g.m && g.size()); wake(); });
    // تهتزّ قليلًا مع التمرير، وتميل مع ميل الهاتف
    let sy = scrollY; addEventListener('scroll', () => { const d = clamp(scrollY - sy, -60, 60); sy = scrollY; if (quality < 1) return; for (const g of gems) if (g.on && !g.hold) g.vx = clamp(g.vx - d * .020, -2.2, 2.2); wake(); }, { passive: true });
    let b0 = null, g0 = 0; addEventListener('deviceorientation', e => {
      if (e.beta === null || e.gamma === null || quality < .7) return; if (b0 === null) { b0 = e.beta; g0 = e.gamma; }
      b0 += (e.beta - b0) * .012; g0 += (e.gamma - g0) * .012; const x = clamp((e.beta - b0) * .013, -.34, .34), y = clamp((e.gamma - g0) * .016, -.42, .42);
      if (Math.abs(x - tilt[0]) + Math.abs(y - tilt[1]) > .022) { tilt = [x, y]; wake(); }
    });
    setInterval(() => { if (document.hidden || quality < 1) return; const v = gems.filter(g => g.on && g.m && !g.hold && !g.spin); if (v.length) { v[Math.floor(Math.random() * v.length)].vy += 2.6; wake(); } }, 4200);
  }
  const go = () => (window.requestIdleCallback || (f => setTimeout(f, 60)))(begin, { timeout: 900 });
  document.readyState === 'complete' ? go() : addEventListener('load', go);
})();

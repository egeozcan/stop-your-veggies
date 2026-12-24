// Renderer, camera rig, HDR post chain and image-based light.
import * as THREE from 'three';
import { tex, uni } from './kit.js';
import { clamp, lerp } from '../core/math.js';

export const Q = { // quality tiers
  low: { dpr: 1, msaa: 0, shadow: 1024, props: 0.4, parts: 900, bloom: 4, chunkRes: 1.5, clouds: 5 },
  mid: { dpr: 1.5, msaa: 2, shadow: 1536, props: 0.7, parts: 1700, bloom: 5, chunkRes: 1.1, clouds: 9 },
  high: { dpr: 2, msaa: 4, shadow: 2048, props: 1, parts: 2800, bloom: 6, chunkRes: 0.8, clouds: 14 },
};
export const TIMES = {
  //         sun direction, colour, power | sky, ground, hemi | fog col, density | exposure, sat, contrast, tint, vignette | cloud
  dawn:     { d: [-0.75, 0.6, -0.45], c: 0xffb070, p: 4.2, sky: 0x8fa8d8, gr: 0x5a4a30, h: 1.15, fog: 0xe8b890, f: 1.0, ex: 1.0, sat: 1.08, con: 1.05, tint: [1.04, 1.0, 0.95], cl: 0xffd8b8, ca: 0.5 },
  golden:   { d: [0.8, 0.5, -0.35], c: 0xffa848, p: 4.8, sky: 0x7a90c0, gr: 0x5a4020, h: 1.0, fog: 0xe0a060, f: 1.0, ex: 1.0, sat: 1.12, con: 1.08, tint: [1.06, 1.0, 0.9], cl: 0xffc890, ca: 0.4 },
  burning:  { d: [0.55, 0.62, -0.5], c: 0xffc890, p: 5.0, sky: 0x7a7aa8, gr: 0x6a4a34, h: 1.3, fog: 0xb8602c, f: 1.1, ex: 1.08, sat: 1.08, con: 1.08, tint: [1.06, 1.0, 0.93], cl: 0x8a4a30, ca: 0.5 },
  day:      { d: [-0.45, 0.85, -0.3], c: 0xfff0d8, p: 4.4, sky: 0x9cc0e8, gr: 0x586038, h: 1.25, fog: 0xc0d4e4, f: 0.9, ex: 0.95, sat: 1.12, con: 1.05, tint: [1, 1, 1], cl: 0xffffff, ca: 0.55 },
  noon:     { d: [0.25, 0.95, -0.3], c: 0xfff4dc, p: 5.0, sky: 0x90b8e8, gr: 0x8a6040, h: 1.2, fog: 0xecd0a8, f: 0.8, ex: 0.92, sat: 1.12, con: 1.08, tint: [1.02, 1, 0.97], cl: 0xffffff, ca: 0.25 },
  cold:     { d: [-0.65, 0.6, -0.5], c: 0xffe8d0, p: 3.6, sky: 0x90b4e8, gr: 0x7088a8, h: 1.2, fog: 0xc0d4f0, f: 1.4, ex: 0.86, sat: 1.0, con: 1.08, tint: [0.96, 1, 1.07], cl: 0xe8f0ff, ca: 0.7 },
  mist:     { d: [0.55, 0.75, -0.55], c: 0xffe0a0, p: 3.8, sky: 0x88a8a0, gr: 0x283820, h: 0.9, fog: 0x8fae9c, f: 2.2, ex: 1.02, sat: 1.05, con: 1.06, tint: [1, 1.02, 0.96], cl: 0xc8d8c8, ca: 0.8 },
  fallout:  { d: [-0.8, 0.42, -0.25], c: 0xffc498, p: 4.2, sky: 0x8878a8, gr: 0x786050, h: 1.0, fog: 0xc88868, f: 1.5, ex: 1.05, sat: 0.92, con: 1.1, tint: [1.03, 0.99, 0.97], cl: 0xd8a890, ca: 0.6 },
  dust:     { d: [0.6, 0.55, -0.5], c: 0xffcc90, p: 3.6, sky: 0xc09868, gr: 0x7a5030, h: 1.2, fog: 0xd8a868, f: 2.4, ex: 1.0, sat: 0.95, con: 1.1, tint: [1.06, 0.99, 0.88], cl: 0xe8b070, ca: 0.8 },
  humid:    { d: [-0.5, 0.8, -0.4], c: 0xf8f0a8, p: 3.8, sky: 0x88b890, gr: 0x283818, h: 1.05, fog: 0xa8c078, f: 1.8, ex: 1.0, sat: 1.1, con: 1.05, tint: [0.99, 1.04, 0.92], cl: 0xd8e0a8, ca: 0.6 },
  storm:    { d: [-0.35, 0.8, -0.5], c: 0xb8d0f0, p: 2.7, sky: 0x6888a8, gr: 0x203040, h: 1.3, fog: 0x4a6478, f: 2.0, ex: 1.08, sat: 0.98, con: 1.12, tint: [0.95, 1, 1.08], cl: 0x586878, ca: 0.95 },
  night:    { d: [0.5, 0.75, -0.4], c: 0x90a8ff, p: 2.7, sky: 0x4a5a98, gr: 0x102818, h: 1.0, fog: 0x142838, f: 1.8, ex: 1.35, sat: 1.12, con: 1.1, tint: [0.94, 1.0, 1.1], cl: 0x304058, ca: 0.6 },
  moon:     { d: [0.5, 0.75, -0.4], c: 0xb8ccff, p: 4.4, sky: 0x6c80c4, gr: 0x284834, h: 1.5, fog: 0x22485a, f: 1.4, ex: 1.42, sat: 1.12, con: 1.06, tint: [0.95, 1.0, 1.08], cl: 0x405878, ca: 0.45 },
  overcast: { d: [-0.5, 0.75, -0.35], c: 0xfff0dc, p: 3.6, sky: 0xa8b4b8, gr: 0x58544c, h: 1.7, fog: 0x9890a0, f: 1.9, ex: 1.0, sat: 1.0, con: 1.1, tint: [1.02, 0.98, 1.03], cl: 0xb8b0c0, ca: 0.85 },
  neon:     { d: [0.6, 0.7, -0.4], c: 0xccb8ff, p: 2.8, sky: 0x584a80, gr: 0x301828, h: 1.05, fog: 0x2a1440, f: 1.9, ex: 1.35, sat: 1.18, con: 1.12, tint: [1.05, 0.95, 1.1], cl: 0x40284a, ca: 0.6 },
  toxic:    { d: [-0.6, 0.7, -0.4], c: 0xf8ffd8, p: 4.4, sky: 0x8a9c94, gr: 0x4a4c34, h: 1.5, fog: 0x64803c, f: 1.7, ex: 1.24, sat: 1.08, con: 1.14, tint: [0.98, 1.06, 0.9], cl: 0x586a38, ca: 0.9 },
  pink:     { d: [-0.75, 0.55, -0.4], c: 0xffc0a0, p: 4.0, sky: 0xb0a0e0, gr: 0x806070, h: 1.2, fog: 0xf0b8c8, f: 1.3, ex: 0.95, sat: 1.1, con: 1.05, tint: [1.04, 0.98, 1.03], cl: 0xffd0d8, ca: 0.65 },
  glass:    { d: [-0.7, 0.62, -0.35], c: 0xfff4dc, p: 3.9, sky: 0x90b8d8, gr: 0x506068, h: 1.15, fog: 0xa8c8d8, f: 1.3, ex: 0.95, sat: 1.08, con: 1.1, tint: [0.97, 1.01, 1.05], cl: 0xe0f0f8, ca: 0.5 },
  sunset:   { d: [0.85, 0.42, -0.3], c: 0xffa468, p: 5.0, sky: 0x8070b8, gr: 0x603838, h: 1.05, fog: 0xe07858, f: 1.4, ex: 1.0, sat: 1.15, con: 1.1, tint: [1.08, 0.97, 0.95], cl: 0xff9878, ca: 0.6 },
  violet:   { d: [-0.6, 0.6, -0.5], c: 0xffd8b8, p: 5.0, sky: 0x9088d0, gr: 0x503850, h: 1.45, fog: 0x7a5088, f: 1.2, ex: 1.12, sat: 1.12, con: 1.08, tint: [1.03, 0.97, 1.06], cl: 0x8a6090, ca: 0.55 },
  deep:     { d: [0.3, 0.85, -0.5], c: 0xe0d0ff, p: 4.2, sky: 0x8070b0, gr: 0x583040, h: 1.35, fog: 0x2c1438, f: 1.5, ex: 1.35, sat: 1.15, con: 1.12, tint: [1.05, 0.95, 1.1], cl: 0x2a1438, ca: 0.4 },
  cradle:   { d: [-0.35, 0.8, -0.55], c: 0xffe6c4, p: 3.3, sky: 0x5a9aa0, gr: 0x1a3c42, h: 1.0, fog: 0x0c2e36, f: 1.9, ex: 1.1, sat: 1.0, con: 1.12, tint: [0.98, 1.01, 1.02], cl: 0x204850, ca: 0.4 },
  heart:    { d: [-0.3, 0.85, -0.5], c: 0xffd8c8, p: 3.5, sky: 0x806a80, gr: 0x601020, h: 1.0, fog: 0x380c1c, f: 2.0, ex: 1.15, sat: 0.95, con: 1.14, tint: [1.04, 0.97, 1.02], cl: 0x501828, ca: 0.5 },
  starry:   { d: [-0.5, 0.75, -0.45], c: 0xb0c8ff, p: 2.7, sky: 0x5070c0, gr: 0x405878, h: 1.15, fog: 0x283c68, f: 1.6, ex: 1.15, sat: 1.1, con: 1.08, tint: [0.96, 1, 1.1], cl: 0x506080, ca: 0.5 },
  studio:   { d: [-0.5, 0.75, 0.5], c: 0xffe8c8, p: 4.2, sky: 0xa8b8d8, gr: 0x504030, h: 1.0, fog: 0x203040, f: 0, ex: 1.0, sat: 1.08, con: 1.05, tint: [1, 1, 1], cl: 0xffffff, ca: 0 },
};
const FSQ = new THREE.BufferGeometry(); FSQ.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); FSQ.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
const vsFS = 'varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const pass = (fs, un) => new THREE.ShaderMaterial({ vertexShader: vsFS, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false });

export class Stage {
  constructor(canvas, quality) {
    this.q = { ...Q[quality] }; this.qName = quality; const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false })); r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    this.cam = new THREE.PerspectiveCamera(38, 1, 5, 260); this.scene = new THREE.Scene(); this.shake = 0; this.t = 0;
    this.sun = new THREE.DirectionalLight(0xffffff, 4); this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(this.q.shadow, this.q.shadow); s.camera.near = 1; s.camera.far = 150; s.bias = -0.0006; s.normalBias = 0.06; s.radius = 2.2; this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); this.scene.add(this.sun, this.sun.target, this.hemi); this.scene.fog = new THREE.Fog(0xffffff, 40, 150);
    this.fsScene = new THREE.Scene(); this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.fsMesh = new THREE.Mesh(FSQ, null); this.fsMesh.frustumCulled = false; this.fsScene.add(this.fsMesh);
    this.mThresh = pass(`varying vec2 u; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); float w=0.; for(int i=0;i<4;i++){ vec2 o=(vec2(i&1,i>>1)*2.-1.)*px; vec3 s=min(texture2D(t,u+o).rgb,vec3(24.)); float l=max(s.r,max(s.g,s.b)); float k=smoothstep(.95,2.1,l); float wt=1./(1.+l); c+=s*k*wt; w+=wt; } gl_FragColor=vec4(c/w,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.mDown = pass(`varying vec2 u; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture2D(t,u).rgb*4.; c+=texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u-vec2(px.x,-px.y)).rgb; gl_FragColor=vec4(c/8.,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.mUp = pass(`varying vec2 u; uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c=texture2D(t,u+vec2(-px.x*2.,0.)).rgb+texture2D(t,u+vec2(px.x*2.,0.)).rgb+texture2D(t,u+vec2(0.,px.y*2.)).rgb+texture2D(t,u+vec2(0.,-px.y*2.)).rgb; c+=(texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u-vec2(px.x,-px.y)).rgb)*2.; gl_FragColor=vec4(c/12.*k,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }); this.mUp.blending = THREE.AdditiveBlending; this.mUp.transparent = true;
    this.fin = { t: { value: null }, b: { value: null }, ex: { value: 1 }, sat: { value: 1 }, con: { value: 1 }, tint: { value: new THREE.Vector3(1, 1, 1) }, vig: { value: 0.22 }, bk: { value: 0.5 }, time: { value: 0 }, hurt: { value: 0 }, fade: { value: 0 }, flash: { value: 0 }, flashC: { value: new THREE.Color(1, 1, 1) }, ab: { value: 0 }, slow: { value: 0 }, asp: { value: 1 }, wv: { value: new THREE.Vector4(0, 0, 0, 0) } };
    this.mFin = pass(`varying vec2 u; uniform sampler2D t,b; uniform float ex,sat,con,vig,bk,time,hurt,fade,flash,ab,slow,asp; uniform vec3 tint,flashC; uniform vec4 wv;
      vec3 aces(vec3 x){ const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777); const mat3 o=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=a*x; vec3 p=x*(x+.0245786)-.000090537; vec3 q=x*(.983729*x+.432951)+.238081; return clamp(o*(p/q),0.,1.); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 c=u-.5; vec2 q=u; if(wv.w>0.){ vec2 d=(u-wv.xy)*vec2(asp,1.); float l=length(d); float g=smoothstep(.09,0.,abs(l-wv.z))*wv.w; q-=d/(l+.001)*g*.02; }
        float r=dot(c,c); vec3 col; float a=ab*(.4+r*3.); if(a>.0002){ col=vec3(texture2D(t,q+c*a).r,texture2D(t,q).g,texture2D(t,q-c*a).b); } else col=texture2D(t,q).rgb;
        col+=texture2D(b,q).rgb*bk; col*=ex*tint; col=aces(col*1.05); float l=dot(col,vec3(.2126,.7152,.0722)); col=mix(vec3(l),col,sat*(1.-slow*.55)); col=mix(col,col*vec3(.8,.92,1.25),slow*.6);
        col*=1.-vig*smoothstep(.12,.62,r*1.35); col=mix(col,vec3(.75,.05,.02),hurt*smoothstep(.08,.5,r)); col=mix(col,flashC,flash); col=pow(max(col,0.),vec3(1./2.2)); col=mix(col,col*col*(3.-2.*col),(con-1.)*2.4+.06); col+=(h(u*vec2(917.,613.)+fract(time)*7.)-.5)*.022; col*=1.-fade; gl_FragColor=vec4(col,1.); }`, this.fin);
    this.pmrem = new THREE.PMREMGenerator(r); this.setTime('day'); this.resize();
  }
  async loadTextures(names, onp) {
    const L = (this._tl = this._tl || new THREE.TextureLoader()); const base = import.meta.env.BASE_URL + 'tex/'; let n = 0; const aniso = Math.min(8, this.r.capabilities.getMaxAnisotropy());
    await Promise.all(names.filter((k) => !tex[k]).map((k) => new Promise((res) => L.load(base + k, (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.colorSpace = /_c\.|atlas|cloud/.test(k) ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (/atlas|cloud/.test(k)) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; } tex[k] = t; onp && onp(++n / names.length); res(); }, undefined, () => { console.warn('missing texture', k); tex[k] = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); tex[k].needsUpdate = true; res(); }))));
    uni.skinN.value = tex['skin_n.webp']; uni.barkN.value = tex['bark_n.webp']; uni.metalN.value = tex['metal_n.webp'];
  }
  setTime(name) {
    const T = (this.time = TIMES[name] || TIMES.day); this.timeName = name; this.sun.color.set(T.c); this.sun.intensity = T.p; this.sunDir = new THREE.Vector3(...T.d).normalize(); this.hemi.color.set(T.sky); this.hemi.groundColor.set(T.gr); this.hemi.intensity = T.h * 1.1; this.scene.fog.color.set(T.fog); this.scene.background = new THREE.Color(T.fog); this.fin.ex.value = T.ex; this.fin.sat.value = T.sat; this.fin.con.value = T.con; this.fin.tint.value.set(...T.tint); uni.rim.value.set(T.sky).lerp(new THREE.Color(T.c), 0.35).multiplyScalar(1.1);
    // sky dome -> PMREM, so metal and wet skin reflect the right time of day
    const s = new THREE.Scene(); const m = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(T.sky) }, b: { value: new THREE.Color(T.fog) }, g: { value: new THREE.Color(T.gr) }, sc: { value: new THREE.Color(T.c) }, sd: { value: this.sunDir } }, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; uniform vec3 a,b,g,sc,sd; void main(){ vec3 n=normalize(d); vec3 c=mix(b,a,smoothstep(0.,.7,n.y)); c=mix(c,g*.5,smoothstep(.02,-.25,n.y)); float s=max(dot(n,sd),0.); c+=sc*(pow(s,220.)*26.+pow(s,14.)*.7); float band=smoothstep(.25,.3,n.y)*smoothstep(.42,.36,n.y); c+=b*band*.35; gl_FragColor=vec4(c,1.); }' })); s.add(m);
    if (this.env) this.env.dispose(); this.env = this.pmrem.fromScene(s, 0.02); this.scene.environment = this.env.texture; this.scene.environmentIntensity = 0.55; m.geometry.dispose(); m.material.dispose();
  }
  setQuality(name) { if (!Q[name]) return; this.q = { ...Q[name] }; this.qName = name; this.scale = 1; const m = this.sun.shadow; m.mapSize.set(this.q.shadow, this.q.shadow); if (m.map) { m.map.dispose(); m.map = null; } this.resize(); }
  resize() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, this.q.dpr) * (this.scale || 1); this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); const W = Math.max(2, Math.round(w * dpr)), Hh = Math.max(2, Math.round(h * dpr)); this.W = W; this.H = Hh; if (this.rt) this.rt.dispose(); (this.bl || []).forEach((b) => b.dispose());
    this.rt = new THREE.WebGLRenderTarget(W, Hh, { type: THREE.HalfFloatType, samples: this.q.msaa, depthBuffer: true }); this.bl = []; let a = W >> 1, b = Hh >> 1; for (let i = 0; i < this.q.bloom; i++) { this.bl.push(new THREE.WebGLRenderTarget(Math.max(2, a), Math.max(2, b), { type: THREE.HalfFloatType, depthBuffer: false })); a >>= 1; b >>= 1; }
    this.cam.aspect = w / h; this.aspect = w / h; this.fin.asp.value = this.aspect; this.layout(); if (this.onresize) this.onresize();
  }
  /** choose the playfield for this screen: wide console look or tall phone look */
  layout() {
    const a = this.aspect, portrait = a < 0.95; const v = (this.view = {}); const f = (this.cam.fov = portrait ? 44 : 38); const tan = Math.tan((f * Math.PI) / 360);
    if (portrait) { const vis = 21.5; const D = vis / 2 / (tan * a); this.D = clamp(D, 40, 74); v.hw = 11.8; this.panK = 0.32; } else { this.D = 14.6 / tan; const halfVis = 14.6 * a; const hud = a < 1.25 ? 0 : clamp(halfVis - 16.6, 0, 9); const lim = (v.lim = innerHeight < 520 ? clamp(halfVis - 11, 16, 19.5) : clamp(halfVis - 8, 16, 18)); v.hw = Math.min(lim, halfVis - 1.2); if (hud < 1) v.hw = Math.min(v.hw, halfVis - 0.6); this.panK = 0.14; v.short = clamp(((halfVis - lim - 0.2) / halfVis) * innerWidth * 0.5, 0, 290) < 118 && innerHeight >= 520; v.hud = v.short ? 2.6 : 0; }
    this.portrait = portrait; this.tilt = portrait ? 0.24 : 0.36; this.lookY = portrait ? 1.5 : 0.5; this.cam.near = 4; this.cam.far = this.D + 120; this.cam.updateProjectionMatrix(); this.placeCam(0, 0, 0);
    // measure visible top/bottom of the flight plane
    this.cam.updateMatrixWorld(); const top = this.unproject(0, portrait ? 0.86 : 0.97).y, bot = this.unproject(0, portrait ? -0.72 : v.short ? -0.78 : -0.93).y; v.top = top; v.bot = bot; this.scene.fog.near = this.D + 3; this.scene.fog.far = this.D + 3 + 150 / Math.max(0.2, this.time?.f || 1);
  }
  placeCam(px, t, shake) { const D = this.D, cx = px * this.panK, sx = shake ? (Math.sin(t * 71) + Math.sin(t * 113) * 0.6) * shake * 0.42 : 0, sy = shake ? (Math.cos(t * 83) + Math.sin(t * 97) * 0.6) * shake * 0.42 : 0; this.cam.position.set(cx + sx, Math.cos(this.tilt) * D, Math.sin(this.tilt) * D - this.lookY + sy); this.cam.lookAt(cx + sx * 0.8, 0, -this.lookY + sy * 0.8); if (shake) this.cam.rotateZ(Math.sin(t * 59) * shake * 0.012); this.camSim = { x: cx, h: this.cam.position.y, y: -this.cam.position.z }; }
  /** ndc -> point on the flight plane, in sim coordinates */
  unproject(nx, ny) { const v = new THREE.Vector3(nx, ny, 0.5).unproject(this.cam).sub(this.cam.position); const k = -this.cam.position.y / v.y; return { x: this.cam.position.x + v.x * k, y: -(this.cam.position.z + v.z * k) }; }
  project(x, y, out = {}) { const v = this._pv || (this._pv = new THREE.Vector3()); v.set(x, 0, -y).project(this.cam); out.x = (v.x * 0.5 + 0.5) * innerWidth; out.y = (-v.y * 0.5 + 0.5) * innerHeight; return out; }
  updateSun(cx = 0, half = 38, cz = -4) { const s = this.sun, c = s.shadow.camera; s.target.position.set(cx, -8, cz); s.position.copy(this.sunDir).multiplyScalar(70).add(s.target.position); if (c.right !== half) { c.left = -half; c.right = half; c.top = half; c.bottom = -half; c.updateProjectionMatrix(); } }
  blit(m, target) { this.fsMesh.material = m; this.r.setRenderTarget(target); this.r.render(this.fsScene, this.fsCam); }
  render(scene = this.scene, cam = this.cam) {
    const r = this.r, B = this.bl; r.info.reset(); r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam); r.autoClear = false; const px = (m, w, h, k = 1) => m.uniforms.px.value.set(k / w, k / h);
    this.mThresh.uniforms.t.value = this.rt.texture; px(this.mThresh, this.W, this.H, 1); this.blit(this.mThresh, B[0]); for (let i = 1; i < B.length; i++) { this.mDown.uniforms.t.value = B[i - 1].texture; px(this.mDown, B[i - 1].width, B[i - 1].height); this.blit(this.mDown, B[i]); }
    for (let i = B.length - 1; i > 0; i--) { this.mUp.uniforms.t.value = B[i].texture; px(this.mUp, B[i].width, B[i].height, 0.5); this.mUp.uniforms.k.value = 0.85; this.blit(this.mUp, B[i - 1]); }
    this.fin.t.value = this.rt.texture; this.fin.b.value = B[0].texture; this.fin.time.value = this.t % 100; this.blit(this.mFin, null); r.autoClear = true;
  }
}

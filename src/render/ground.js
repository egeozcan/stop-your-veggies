// Scrolling terrain chunks, scenery instancing, clouds and weather.
import * as THREE from 'three';
import { tex, uni, plantMat } from './kit.js';
import { BIOMES, buildProp } from './props.js';
import { rng, sat, clamp } from '../core/math.js';

const GAIN = { grass: 2.3, soil: 1.9, forest: 1.9, swamp: 2.1, roots: 1.8, sand: 0.72, snow: 0.72, rock: 1.1, cracked: 0.85, gravel: 0.85, mycel: 1.1 };
const propCache = new Map();
export const texFor = (biome) => { const b = BIOMES[biome]; return [...new Set(b.tex.flatMap((t) => [t + '_c.webp', t + '_n.webp']))]; };
export const COMMON_TEX = ['skin_n.webp', 'bark_n.webp', 'metal_n.webp', 'water_n.webp', 'atlas.png', 'cloud.webp'];

export class Ground {
  constructor(stage, level, T) { this.bare = !!level.look.bare;
    this.st = stage; this.T = T; this.biome = level.look.biome; this.B = BIOMES[this.biome]; this.grp = new THREE.Group(); stage.scene.add(this.grp); this.seed = level.terrain.seed || 1; const q = stage.q; this.q = q;
    this.len = 30; const D = stage.D, back = 22; this.w = stage.portrait ? 30 : clamp(26 * stage.aspect + 6, 34, 62); this.zNear = -back; this.zFar = stage.portrait ? 74 : 62; this.nx = Math.round((this.w * 2) / q.chunkRes); this.ns = Math.round(this.len / q.chunkRes); this.chunks = new Map();
    this.mat = this.makeMat(); this.pmat = plantMat({ inst: true, rough: 0.8, ds: 0.6, tint: 0xd8d8e0, back: true, env: 1.9 }); this.inst = {}; this.dirty = true; this.scale = q.props;
    this.makeClouds(); this.update(0, true);
  }
  makeMat() {
    const B = this.B, T = this.T, t = this.st.time, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.7 });
    const U = (this.U = { a: { value: tex[B.tex[0] + '_c.webp'] }, an: { value: tex[B.tex[0] + '_n.webp'] }, b: { value: tex[B.tex[1] + '_c.webp'] }, bn: { value: tex[B.tex[1] + '_n.webp'] }, c: { value: tex[B.tex[2] + '_c.webp'] }, cn: { value: tex[B.tex[2] + '_n.webp'] }, wn: { value: tex['water_n.webp'] }, uScroll: { value: 0 }, uTime: uni.time, uUv: { value: 1 / (B.uv || 13) }, uWat: { value: T.waterY }, uWs: { value: new THREE.Color(B.water?.[0] || 0) }, uWd: { value: new THREE.Color(B.water?.[1] || 0) }, uCl: { value: t.ca }, uGlow: { value: new THREE.Color(B.glowC || 0xff5a18) }, uWk: { value: B.waveK || 1 }, uSk: { value: this.T.o.shape === 'garden' ? 0 : 1 }, uGk: { value: B.glowK ?? 2.4 }, uSoil: { value: new THREE.Vector3(...(B.tex[1] === 'soil' ? [0.82, 1.05, 1.12] : [1, 1, 1])) }, uFm: { value: B.foam ?? 0.8 }, uGn: { value: new THREE.Vector3(...B.tex.map((k) => GAIN[k] || 1)) } });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 sp; varying vec4 vSp; varying vec3 vP; uniform float uScroll; varying float vNy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSp=sp; vP=vec3(position.x,position.y,position.z-0.); vNy=normal.y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec4 vSp; varying vec3 vP; varying float vNy; uniform sampler2D a,an,b,bn,c,cn,wn; uniform float uTime,uUv,uWat,uCl,uWk,uSk; uniform vec3 uGn; uniform float uFm,uGk; uniform vec3 uSoil; uniform vec3 uWs,uWd,uGlow; vec3 gN; float gW,gR;`)
        .replace('#include <color_fragment>', `
        vec2 uv=vP.xz*uUv; vec2 uv2=uv*.37+vec2(.31,.17); float mac=texture2D(wn,vP.xz*.0045).b; float mac2=texture2D(wn,vP.zx*.013+.4).b;
        vec3 ca=texture2D(a,uv).rgb; vec3 na=texture2D(an,uv).xyz; vec3 cb=texture2D(b,uv).rgb; vec3 nb=texture2D(bn,uv).xyz; vec3 cc=texture2D(c,uv).rgb; vec3 nc=texture2D(cn,uv).xyz;
        ca=mix(ca,texture2D(a,uv2).rgb,.35);
        float wb=clamp(vSp.x*1.35+(nb.z-na.z)*.55*step(.02,vSp.x)-.12,0.,1.); wb=smoothstep(.3,.62,wb); float wc=smoothstep(.3,.6,clamp(vSp.y*1.4+(nc.z-na.z)*.5*step(.02,vSp.y)-.12,0.,1.));
        ca*=uGn.x; cb*=uGn.y*uSoil; cc*=uGn.z*uSoil; vec3 col=mix(mix(ca,cb,wb),cc,wc); col=mix(vec3(dot(col,vec3(.3,.6,.1))),col,.88); vec3 nn=mix(mix(na,nb,wb),nc,wc); gN=vec3(nn.xy*2.-1.,1.); col*=vColor.rgb*(.72+.36*mac+.24*mac2); gR=.93; gW=0.;
        float cs=texture2D(wn,(vP.xz+vec2(uTime*1.3,uTime*.9))*.0105).b*.6+texture2D(wn,(vP.xz+vec2(-uTime*.6,uTime*1.1))*.021).b*.4; float shade=mix(1.,smoothstep(.34,.62,cs)*.62+.42,uCl);
        float dep=uWat-vSp.z; if(uWat>-900.&&dep>-.25){ float n0=texture2D(wn,vP.xz*.05+uTime*.012).b; float sh=smoothstep(-.12,.05,dep+(n0-.5)*.12); vec3 n1=texture2D(wn,vP.xz*.07*uWk+vec2(uTime*.018,uTime*.026)).xyz*2.-1.; vec3 n2=texture2D(wn,vP.xz*.13*uWk-vec2(uTime*.03,uTime*.012)).xyz*2.-1.; vec3 wc2=mix(uWs,uWd,smoothstep(0.,2.6,dep)); wc2=mix(col*uWs*2.6,wc2,smoothstep(0.,.9,dep)); float foam=smoothstep(.55,.0,abs(dep-.12-.1*sin(uTime*1.1+n0*9.)))*smoothstep(.45,.75,n0+n1.x*.4)*uFm; foam+=smoothstep(.62,.95,n0*.6+n1.y*.5+n2.x*.4)*.35*step(1.3,uWk); wc2=mix(wc2,vec3(.85,.92,.9),clamp(foam,0.,1.)); col=mix(col*.6,wc2,sh); gN=mix(gN,vec3((n1.xy+n2.xy)*.42*min(uWk,1.2),1.),sh); gR=mix(.6,.2+foam*.6,sh); gW=sh; }
        diffuseColor.rgb=col*shade;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
        .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(gN.x,0.,-gN.y,0.)).xyz*mix(.85,.32,gW));')
        .replace('#include <emissivemap_fragment>', 'float gl=vSp.w*smoothstep(.55,.15,nn.z)*(.75+.35*sin(uTime*1.6+vP.x*.4+vP.z*.3)); totalEmissiveRadiance+=uGlow*gl*uGk*uSk;');
    };
    return m;
  }
  makeChunk(i) {
    const { T, nx, ns, w, len, B } = this, P = new Float32Array((nx + 1) * (ns + 1) * 3), N = new Float32Array(P.length), C = new Float32Array(P.length), S = new Float32Array((nx + 1) * (ns + 1) * 4), I = []; const c = new THREE.Color(), r = {}, H = new Float32Array((nx + 3) * (ns + 3)), dx = (w * 2) / nx, ds = len / ns; const wy = T.waterY;
    for (let j = -1; j <= ns + 1; j++) for (let k = -1; k <= nx + 1; k++) { const x = -w + k * dx, s = i * len + j * ds; T.sample(x, s, r); H[(j + 1) * (nx + 3) + k + 1] = r.h; if (j < 0 || k < 0 || j > ns || k > nx) continue; const n = j * (nx + 1) + k; P[n * 3] = x; P[n * 3 + 1] = Math.max(r.h, wy); P[n * 3 + 2] = -s; c.setRGB(1, 1, 1); B.tint && B.tint(r, x, s, c); C[n * 3] = c.r; C[n * 3 + 1] = c.g; C[n * 3 + 2] = c.b; S[n * 4] = r.b; S[n * 4 + 1] = r.c; S[n * 4 + 2] = r.h; S[n * 4 + 3] = r.glow; }
    for (let j = 0; j <= ns; j++) for (let k = 0; k <= nx; k++) { const n = j * (nx + 1) + k, q = (j + 1) * (nx + 3) + k + 1; const hw = Math.max; let gx = (hw(H[q + 1], wy) - hw(H[q - 1], wy)) / (2 * dx), gs = (hw(H[q + nx + 3], wy) - hw(H[q - nx - 3], wy)) / (2 * ds); const l = 1 / Math.hypot(gx, 1, gs); N[n * 3] = -gx * l; N[n * 3 + 1] = l; N[n * 3 + 2] = gs * l; if (B.rockSlope) { const rx = (H[q + 1] - H[q - 1]) / (2 * dx), rs = (H[q + nx + 3] - H[q - nx - 3]) / (2 * ds); const sl = Math.hypot(rx, rs); S[n * 4 + 1] = Math.max(S[n * 4 + 1], sat((sl - 0.55 * B.rockSlope) * 1.6)); } }
    for (let j = 0; j < ns; j++) for (let k = 0; k < nx; k++) { const a = j * (nx + 1) + k, b = a + nx + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('sp', new THREE.BufferAttribute(S, 4)); g.setIndex(I); const m = new THREE.Mesh(g, this.mat); m.receiveShadow = true; m.frustumCulled = false; this.grp.add(m);
    const props = {}, R = rng(this.seed * 131 + i * 977), M = new THREE.Matrix4(), qn = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(); const put = (k, x, y, s, ry, sz, tint) => { e.set(0, ry, 0); M.compose(v.set(x, y, -s), qn.setFromEuler(e), sc.set(sz, sz, sz)); const a = (props[k] = props[k] || { m: [], c: [] }); for (let z = 0; z < 16; z++) a.m.push(M.elements[z]); c.set(tint ?? 0xffffff); const f = 0.88 + 0.24 * R(); a.c.push(c.r * f, c.g * f, c.b * f); };
    if (!this.bare) B.place(put, T, R, i * len, (i + 1) * len, w - 1, this.scale); return { m, props };
  }
  update(scroll, all) {
    this.grp.position.z = scroll; this.U.uScroll.value = scroll; const a = Math.floor((scroll + this.zNear) / this.len), b = Math.floor((scroll + this.zFar) / this.len); let made = 0;
    for (const [i, c] of this.chunks) if (i < a) { this.grp.remove(c.m); c.m.geometry.dispose(); this.chunks.delete(i); this.dirty = true; }
    for (let i = a; i <= b + 1; i++) if (!this.chunks.has(i)) { if (!all && made && i <= b + 1) break; this.chunks.set(i, this.makeChunk(i)); made++; this.dirty = true; }
    if (this.dirty) this.rebuild(); for (const c of this.clouds) { c.position.z += (this.spd || 6) * this.dt * c.userData.k; c.position.x += this.dt * 0.25; if (c.position.z > 34) { c.position.z = -this.zFar - 6; c.position.x = (Math.random() * 2 - 1) * this.w * 0.8; } }
  }
  rebuild() {
    this.dirty = false; const cnt = {}; for (const c of this.chunks.values()) for (const k in c.props) cnt[k] = (cnt[k] || 0) + c.props[k].c.length / 3;
    for (const k of new Set([...Object.keys(cnt), ...Object.keys(this.inst)])) { const n = cnt[k] || 0; let im = this.inst[k]; if (!im || im.instanceMatrix.count < n) { if (im) { this.grp.remove(im); im.dispose(); } let g = propCache.get(k); if (!g) { g = buildProp(k); propCache.set(k, g); } const cap = Math.ceil(n * 1.35) + 8; im = new THREE.InstancedMesh(g, this.pmat, cap); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); im.frustumCulled = false; im.receiveShadow = true; im.castShadow = !/wheat|leafcrop|pads|sickcrop|weed|bed[RYVW]/.test(k) || this.st.qName === 'high'; this.inst[k] = im; this.grp.add(im); } im.count = n; let o = 0; for (const c of this.chunks.values()) { const p = c.props[k]; if (!p) continue; im.instanceMatrix.array.set(p.m, o * 16); im.instanceColor.array.set(p.c, o * 3); o += p.c.length / 3; } im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
  }
  makeClouds() { this.clouds = []; const t = this.st.time; if (!t.ca || ['heart', 'deep'].includes(this.st.timeName)) return; const n = this.q.clouds; for (let i = 0; i < n; i++) { const hi = i % 5 === 0; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex['cloud.webp'], color: new THREE.Color(t.cl).multiplyScalar(0.95), transparent: true, opacity: (hi ? 0.1 : 0.34) * (0.45 + t.ca), depthWrite: false, fog: false })); const s = hi ? 26 : 13 + Math.random() * 14; m.scale.set(s * 1.5, s, 1); m.rotation.set(-Math.PI / 2 + 0.15, 0, Math.random() * 6); m.position.set((Math.random() * 2 - 1) * this.w * 0.8, hi ? 3.5 : -3.4 - Math.random() * 1.6, -this.zFar + Math.random() * (this.zFar + 30)); m.userData.k = hi ? 2.2 : 1.35; m.renderOrder = hi ? 40 : 2; this.st.scene.add(m); this.clouds.push(m); } }
  dispose() { for (const c of this.chunks.values()) c.m.geometry.dispose(); for (const k in this.inst) this.inst[k].dispose(); this.st.scene.remove(this.grp); for (const c of this.clouds) { this.st.scene.remove(c); c.geometry.dispose(); c.material.dispose(); } this.mat.dispose(); this.pmat.dispose(); }
}

/** Weather: GPU-animated wrapped sprites. */
export const WEATHER = { snow: { n: 420, c: 0xffffff, s: 0.22, v: [2, -9, 6], w: 1.6, f: 0, a: 0.85 }, rain: { n: 520, c: 0xa8c8e8, s: 0.7, v: [-5, -60, 22], w: 0, f: 6, a: 0.4, st: 1 }, ash: { n: 260, c: 0xd8c8c0, s: 0.2, v: [3, -4, 5], w: 2, f: 0, a: 0.6 }, sand: { n: 420, c: 0xf0c890, s: 0.8, v: [38, -3, 14], w: 1, f: 6, a: 0.28, st: 2 }, petals: { n: 130, c: 0xffb0c8, s: 0.4, v: [3, -4, 7], w: 3, f: 11, a: 0.9 }, spores: { n: 220, c: 0xff80e0, s: 0.24, v: [1, 1.4, 6], w: 2.4, f: 0, a: 0.8, add: 1 }, fireflies: { n: 130, c: 0xe8ff70, s: 0.42, v: [0.5, 0.4, 6], w: 4, f: 0, a: 1, add: 1, bl: 1 }, embers: { n: 240, c: 0xff7030, s: 0.24, v: [2, 7, 8], w: 2.4, f: 0, a: 1, add: 1 }, motes: { n: 150, c: 0xf8f8c0, s: 0.2, v: [1, 0.4, 5], w: 2, f: 0, a: 0.6, add: 1 } };
export function makeWeather(stage, name) {
  const W = WEATHER[name]; if (!W) return null; const n = Math.round(W.n * (stage.q.props + 0.2)); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = Math.random(); g.setAttribute('sd', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: W.add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { t: uni.time, map: { value: tex['atlas.png'] }, c: { value: new THREE.Color(W.c).multiplyScalar(W.add ? 2.4 : 1) }, v: { value: new THREE.Vector3(...W.v) }, k: { value: new THREE.Vector4(W.s, W.w, W.f, W.a) }, st: { value: W.st || 0 }, bl: { value: W.bl || 0 } }, vertexShader: `attribute vec4 sd; uniform float t,st,bl; uniform vec3 v; uniform vec4 k; varying vec2 u; varying float al; void main(){ vec3 b=vec3(84.,17.,104.); vec3 p=mod(sd.xyz*b+v*t*(.7+.6*sd.w)+vec3(sin(t*1.3+sd.w*40.),0.,cos(t*1.1+sd.x*40.))*k.y*.5,b)-b*.5; p.y-=3.5; p.z-=12.; u=position.xy+.5; float s=k.x*(.6+.8*sd.w); vec4 mv=viewMatrix*vec4(p,1.); vec2 q=position.xy*s; if(st>.5){ q=vec2(position.x*s*.12,position.y*s*2.6); vec2 d=normalize((viewMatrix*vec4(v,0.)).xy+vec2(0.0001)); q=vec2(q.x*d.y+q.y*d.x,-q.x*d.x+q.y*d.y); } else { float a=t*(sd.x-.5)*4.+sd.y*6.; q=mat2(cos(a),sin(a),-sin(a),cos(a))*q; if(k.z>1.) q.x*=.35+.65*abs(sin(t*2.+sd.x*20.)); } mv.xy+=q; al=k.w*(bl>.5?pow(.5+.5*sin(t*2.4+sd.x*50.),3.):1.)*smoothstep(0.,.1,min(sd.w,1.)); gl_Position=projectionMatrix*mv; }`, fragmentShader: `uniform sampler2D map; uniform vec3 c; uniform vec4 k; varying vec2 u; varying float al; void main(){ float f=k.z; vec2 q=(vec2(mod(f,4.),3.-floor(f/4.))+u)/4.; vec4 s=texture2D(map,q); gl_FragColor=vec4(c*s.rgb,s.a*al); }` });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 30; stage.scene.add(me); return me;
}

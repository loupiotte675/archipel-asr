// Le socle commun de toutes les îles réalistes : mer, ciel, lumière, sol, plage, plantes, rochers, ponton, effets, photo, pause.
// Chaque île n'apporte que sa forme et ses objets : voir js/iles/decors/. Scans, matières et ciels : Poly Haven (CC0), dans nature/.
// Aucun personnage, aucun logo.
import { AdditiveBlending, ACESFilmicToneMapping, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CapsuleGeometry, CatmullRomCurve3, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DataTexture, DataUtils, DirectionalLight, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Fog, Group, HalfFloatType, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, LatheGeometry, LinearFilter, Matrix4, Mesh, MeshStandardMaterial, Object3D, PCFShadowMap, PMREMGenerator, Path, PerspectiveCamera, PlaneGeometry, PointLight, Raycaster, RedFormat, RepeatWrapping, RingGeometry, SRGBColorSpace, Scene, ShaderMaterial, Shape, ShapeGeometry, Sphere, SphereGeometry, Sprite, SpriteMaterial, TextureLoader, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer, GLTFLoader, MeshoptDecoder, RoundedBoxGeometry, EffectComposer, UnrealBloomPass, OutputPass, ShaderPass, SMAAPass, N8AOPass, mergeGeometries } from '../vendor/three-iles.js';
import { kit } from './kit.js';
var V3 = (x, y, z) => new Vector3(x, y, z);
var C = (c) => new Color(c);
var TAU = Math.PI * 2;
var va = (o, c, k) => o + (c - o) * k;
var graine = 7;
var al = () => (graine = graine * 1664525 + 1013904223 >>> 0) / 4294967296;
var entre = (a, b) => a + (b - a) * al();
var doux = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
var h2 = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function bruit(x, y) {
  const i = Math.floor(x), j = Math.floor(y);
  let f = x - i, g = y - j;
  f = f * f * (3 - 2 * f);
  g = g * g * (3 - 2 * g);
  return (h2(i, j) * (1 - f) + h2(i + 1, j) * f) * (1 - g) + (h2(i, j + 1) * (1 - f) + h2(i + 1, j + 1) * f) * g;
}
// ---------- La forme de l'île (une seule île à la fois : ces réglages sont remplacés à chaque ouverture) ----------
let rive, PLATS, CHEMIN, COLLINES, QUAI, CANAUX, LARGE;
function regler(d) {
  graine = d.graine || 7;
  const k = Array.from({ length: 8 }, () => al() * TAU), f = d.forme || 1; // forme : 0 = ronde, 1 = normale, 1,5 = découpée
  rive = d.rive || ((a) => 4.72 + f * (0.34 * Math.sin(2 * a + k[0]) + 0.2 * Math.sin(3 * a + k[1]) + 0.13 * Math.sin(5 * a + k[2]) + 0.06 * Math.sin(9 * a + k[3])));
  PLATS = d.plats || [];
  CANAUX = d.canaux || []; LARGE = d.canal || 0.45; // canaux : bras de mer creusés dans l'île, et leur demi-largeur
  COLLINES = d.collines || [[-0.3, -3, 0.55]];
  // Le ponton : dessiné vers le bas de l'écran, puis tourné et avancé jusqu'à la rive.
  const t = d.quai || 0, c = Math.cos(t), s = Math.sin(t), a0 = Math.atan2(4.6 * c + 0.55 * s, -0.55 * c + 4.6 * s), dz = rive(a0) - 4.75;
  QUAI = { t, dz, a: a0, pos: (x, z) => [x * c + (z + dz) * s, -x * s + (z + dz) * c] };
  CHEMIN = (d.chemins || []).map((l, i) => (i ? l : [QUAI.pos(-0.55, 4.6), QUAI.pos(-0.5, 3.4), ...l]));
  if (!CHEMIN.length) CHEMIN = [[QUAI.pos(-0.55, 4.6), QUAI.pos(-0.5, 3.2)]];
}
function haut(x, z) {
  const r = Math.hypot(x, z), d = r / rive(Math.atan2(z, x));
  if (d > 1) return -1.5 * (1 - Math.exp(-(d - 1) * 1.1)) - 0.12 * bruit(x * 0.7, z * 0.7) * Math.min(1, (d - 1) * 4);
  let y = 0.3 * doux(1, 0.76, d) ** 1.1 + 0.34 * doux(0.84, 0.66, d);
  let libre = 1;
  for (const [px2, pz2, pr3] of PLATS) libre *= doux(pr3 * 0.85, pr3 * 1.35, Math.hypot(x - px2, z - pz2));
  y += doux(0.82, 0.55, d) * libre * (0.16 * (bruit(x * 0.8 + 4, z * 0.8) - 0.4) + COLLINES.reduce((a, [cx, cz, h]) => a + h * Math.exp(-((x - cx) ** 2 * 0.22 + (z - cz) ** 2 * 1.1)), 0));
  y += 0.03 * bruit(x * 2.2, z * 2.2) * doux(1, 0.9, d);
  if (CANAUX.length) { const c = Math.min(...CANAUX.flatMap((l) => l.slice(1).map((p, i) => seg(x, z, l[i], p)))) + 0.12 * (bruit(x * 1.7, z * 1.7) - 0.5); y += (-0.6 - y) * doux(LARGE + 0.5, LARGE * 0.55, c); }
  return y;
}
var seg = (x, z, [ax, az], [bx, bz]) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};
var auChemin = (x, z) => Math.min(...CHEMIN.flatMap((l) => l.slice(1).map((p, i) => seg(x, z, l[i], p))));
function toile(w, h3, fn, rep) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h3;
  fn(c.getContext("2d"), w, h3);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  if (rep) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(...rep);
  }
  return t;
}
var planches = (base3, n, rep) => toile(512, 512, (g, w, h3) => {
  const e = h3 / n;
  for (let i = 0; i < n; i++) {
    g.fillStyle = `hsl(${base3[0] + entre(-3, 3)} ${base3[1]}% ${base3[2] + entre(-5, 5)}%)`;
    g.fillRect(0, i * e, w, e);
    for (let k = 0; k < 26; k++) {
      g.strokeStyle = `rgba(50,28,12,${entre(0.04, 0.17)})`;
      g.lineWidth = entre(0.6, 2);
      const y = i * e + al() * e;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(w * 0.3, y + entre(-5, 5), w * 0.6, y + entre(-5, 5), w, y);
      g.stroke();
    }
    if (al() < 0.6) {
      g.fillStyle = "rgba(60,32,14,.45)";
      g.beginPath();
      g.ellipse(al() * w, (i + 0.5) * e, 7, 4, 0, 0, TAU);
      g.fill();
    }
    const o = g.createLinearGradient(0, i * e, 0, (i + 1) * e);
    o.addColorStop(0, "rgba(255,240,210,.16)");
    o.addColorStop(0.12, "rgba(0,0,0,0)");
    o.addColorStop(0.9, "rgba(0,0,0,.05)");
    o.addColorStop(1, "rgba(20,8,0,.7)");
    g.fillStyle = o;
    g.fillRect(0, i * e, w, e);
  }
}, rep);
// Écorce : crevasses verticales (clair = relief).
var ecorceTex = (relief, rep) => toile(256, 512, (g, w, h3) => {
  g.fillStyle = relief ? "#999" : "#c4aa88"; g.fillRect(0, 0, w, h3);
  for (let i = 0; i < 420; i++) { const x = al() * w, y = al() * h3, l = entre(20, 110); g.strokeStyle = relief ? `rgba(${al() < 0.6 ? "0,0,0" : "255,255,255"},${entre(0.1, 0.5)})` : `rgba(${al() < 0.65 ? "72,52,34" : "235,215,185"},${entre(0.08, 0.38)})`; g.lineWidth = entre(1, 5); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + entre(-9, 9), y + l * 0.3, x + entre(-9, 9), y + l * 0.7, x + entre(-5, 5), y + l); g.stroke(); }
}, rep);
// Tronc de palmier : anneaux.
let faites = {}; // matières simples déjà créées, pour fusionner les objets de même couleur
const M = (color, roughness = 0.6, plus) => {
  if (plus) return new MeshStandardMaterial({ color, roughness, ...plus });
  const c = C(color); return (faites[c.getHexString() + roughness + c.r.toFixed(2)] ??= new MeshStandardMaterial({ color, roughness }));
};
var BRUIT_GLSL = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float br(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
vec3 bosse(vec3 N, vec3 P, float h){ vec3 sx=dFdx(P), sy=dFdy(P), r1=cross(sy,N), r2=cross(N,sx); float d=dot(sx,r1); return normalize(abs(d)*N-sign(d)*(dFdx(h)*r1+dFdy(h)*r2)); }
float vor(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 o=vec2(h21(i+g),h21(i+g+37.)); float d=length(g+o-f); if(d<a){b=a;a=d;} else if(d<b) b=d; } return b-a; }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*br(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }`;
var AMBIANCES = {
  jour: { soleil: [-0.62, 0.6, 0.38], cs: "#ffedd2", is: 3.6, env: 0.75, hz: "#b9dcf3", ze: "#2370c4", nu: "#ffffff", fond: "#06506f", lag: "#2fb8b4", nuit: 0, exp: 0.95 },
  soir: { soleil: [-0.78, 0.36, 0.4], cs: "#ffb27a", is: 3.0, env: 0.7, hz: "#ffc3a0", ze: "#6f6bc0", nu: "#ffb3b8", fond: "#1f4a7c", lag: "#45b8b2", nuit: 0.4, exp: 1.05 },
  nuit: { soleil: [0.5, 0.7, -0.2], cs: "#9db8ff", is: 2.4, env: 1.25, hz: "#22365c", ze: "#070d22", nu: "#3d5078", fond: "#051a33", lag: "#0f4657", nuit: 1, exp: 1.1 }
};
const SECOURS = { sable: '#7d6a4c', mouille: '#6b5a40', terre: '#6a6040', dalles: '#77716a', planches: '#5d4636', palmier: '#5d4a34', tuiles: '#8a4a34', pierre: '#8b8578', roche: '#3c3833', 'ciel-jour': '#5f7388', 'ciel-soir': '#6d6470' };
// creerIle(canvas, décor, { zones: [vrai si finie…], fond: () => pixels cachés en bas, pret, onPick, mesurer })
// → { charge, photo, ambiance('jour' | 'soir' | 'nuit'), fanions(zones), setActive(oui), cadrer(), triangles(), detruire() }
export function creerIle(canvas, decor, { zones = [], dossier = 'nature/', fond = () => 0, pret, onPick, mesurer = true, amb = 'jour', niveau = 0, auNiveau } = {}) {
  faites = {}; regler(decor);
  const R = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }), coupe = new AbortController();
  let mort = false;
  R.toneMapping = ACESFilmicToneMapping;
  R.shadowMap.enabled = true;
  R.shadowMap.type = PCFShadowMap;
  const S = new Scene(), cam = new PerspectiveCamera(36, 1, 0.5, 400), ile = new Group(); let mer;
  S.add(ile);
  S.fog = new Fog("#cfe6f2", 40, 190);
  const petit = Math.min(innerWidth, innerHeight) < 600, uJour = { value: 1 }, uT = { value: 0 }, uVent = { value: 1 };
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pose = (geo, mat, x = 0, y = 0, z = 0, p = ile) => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    p.add(m);
    return m;
  };
  // Boîte aux bords arrondis, posée sur y. Les petites pièces ont moins de facettes.
  const rb = (w, h3, d, r, mat, x, y, z, p) => { const t = Math.max(w, h3, d), g = new RoundedBoxGeometry(w, h3, d, t > 1.1 ? 4 : t > 0.3 ? 2 : 1, Math.min(r, w / 2.01, h3 / 2.01, d / 2.01)); if (mat.userData.lames) lames(g, mat.userData.lames); return pose(g, mat, x, y + h3 / 2, z, p); };
  const lames = (g, rx) => { const u = g.attributes.uv, o = Math.floor(al() * 8) / 8 + 0.01, a = al(); for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * rx + a, u.getY(i) * 0.105 + o); };
  // Bloc droit dont la matière garde la même échelle sur chaque face (mur de pierre, béton, tôle).
  const bloc = (w, h3, d, mat, x, y, z, p, ech = 1) => { const g = new BoxGeometry(w, h3, d), u = g.attributes.uv, D = [[d, h3], [d, h3], [w, d], [w, d], [w, h3], [w, h3]], a = al(), b = al(); for (let i = 0; i < 24; i++) { const [m, n] = D[i >> 2]; u.setXY(i, u.getX(i) * m / ech + a, u.getY(i) * n / ech + b); } return pose(g, mat, x, y + h3 / 2, z, p); };
  const cyl = (r0, r1, h3, mat, x, y, z, p, n = 24, ech) => { const g = new CylinderGeometry(r1, r0, h3, n); if (ech) { const u = g.attributes.uv, k = Math.max(1, Math.round(TAU * r0 / ech)); for (let i = 0; i < (n + 1) * 2; i++) u.setXY(i, u.getX(i) * k, u.getY(i) * h3 / ech); } return pose(g, mat, x, y + h3 / 2, z, p); };
  const groupe = (x, z, ry = 0, y = haut(x, z), s = 1) => {
    const g = new Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    g.scale.setScalar(s);
    ile.add(g);
    return g;
  };
  const tube = (pts, r0, r1, mat, p, n = 14, k = 9) => {
    const c = new CatmullRomCurve3(pts), g = new TubeGeometry(c, n, 1, k, false), q2 = g.attributes.position;
    for (let i = 0; i <= n; i++) {
      const o = c.getPointAt(i / n), r = r0 + (r1 - r0) * (i / n);
      for (let j = 0; j <= k; j++) {
        const a = i * (k + 1) + j;
        q2.setXYZ(a, o.x + (q2.getX(a) - o.x) * r, o.y + (q2.getY(a) - o.y) * r, o.z + (q2.getZ(a) - o.z) * r);
      }
    }
    return pose(g, mat, 0, 0, 0, p);
  };
  // ---------- photos de matières ----------
  const attente = [], images = new TextureLoader(), DS = new URL(dossier, document.baseURI).href, sources = {};
  // Une image n'est lue qu'une fois ; si elle manque (hors ligne, jamais ouverte), une couleur unie la remplace.
  const source = (n) => (sources[n] ??= (() => { const e = { copies: [] }; attente.push(new Promise((f) => { const fin = () => { e.la = true; for (const t of e.copies) t.needsUpdate = true; f(); }; e.t = images.load(DS + n + '.webp', fin, undefined, () => { const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = SECOURS[n] || (n.endsWith('-n') ? '#8080ff' : '#999'); g.fillRect(0, 0, 4, 4); e.t.image = c; fin(); }); })); return e; })());
  const photoTex = (n, rep, couleur = true) => { const e = source(n), t = e.t.clone(); t.version = 0; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8; if (couleur) t.colorSpace = SRGBColorSpace; if (rep) t.repeat.set(...rep); e.copies.push(t); if (e.la) t.needsUpdate = true; return t; };
  const cielTex = (n) => { const t = photoTex(n, null, false); return t; };
  const uC = { uW: { value: V3(1, 0, 0) }, tJour: { value: cielTex("ciel-jour") }, tSoir: { value: cielTex("ciel-soir") }, uRot: { value: new Vector2() }, uHz: { value: C("#fff") }, uZe: { value: C("#fff") }, uNu: { value: C("#fff") }, uSo: { value: V3(0, 1, 0) }, uCs: { value: C("#fff") }, uNuit: { value: 0 }, uT };
  const CIEL = BRUIT_GLSL + `uniform vec3 uHz,uZe,uNu,uSo,uCs; uniform float uNuit,uT;
  uniform vec3 uW; uniform sampler2D tJour,tSoir; uniform vec2 uRot;
  vec3 pc(sampler2D t,vec3 d,float o,float l){ vec2 u=vec2(atan(d.z,d.x)*.1591549+.5+o,asin(clamp(d.y,-1.,1.))*.3183099+.5); u.y=max(u.y,.503); return pow(textureLod(t,u,l).rgb,vec3(2.2))*6.; }
  vec3 cielN(vec3 d,float l){ float h=max(d.y,0.); vec3 n=mix(uHz,uZe,pow(h,.55)); float s=max(dot(d,uSo),0.); n+=uCs*(pow(s,8.)*.12+pow(s,900.)*1.5);
    return n*uW.z+pc(tJour,d,uRot.x,l)*mix(vec3(.72,1.04,1.42),vec3(1.),smoothstep(.0,.4,h))*uW.x*1.1+pc(tSoir,d,uRot.y,l)*uW.y*.5; }
  vec3 ciel(vec3 d){ return cielN(d,0.); }`;
  const matCiel = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    fog: false,
    uniforms: uC,
    vertexShader: "varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: CIEL + `varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=ciel(d);
      if(d.y>0.){ vec2 p=d.xz/(d.y+.18)*1.5+vec2(uT*.006,0.); float n=fbm(p), m=fbm(p+vec2(.12,.08)); float k=smoothstep(.48,.78,n)*smoothstep(0.,.16,d.y); c=mix(c,uNu*(1.05-.5*clamp((m-.45)*1.6,0.,.7)),k*.9*uW.z);
        vec2 q=floor(d.xz/(d.y+.4)*150.); c+=step(.9965,h21(q))*uNuit*uNuit*(1.-k)*.9; }
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  const dome = new Mesh(new SphereGeometry(300, 32, 20), matCiel);
  dome.frustumCulled = false;
  S.add(dome);
  const sEnv = new Scene();
  sEnv.add(new Mesh(new SphereGeometry(50, 32, 20), matCiel));
  const pm = new PMREMGenerator(R), envs = {};
  const soleil = new DirectionalLight("#fff", 3);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(petit ? 1536 : 4096, petit ? 1536 : 4096);
  Object.assign(soleil.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 5, far: 45 });
  soleil.shadow.bias = -4e-4;
  soleil.shadow.normalBias = 0.025;
  soleil.shadow.radius = 4;
  S.add(soleil, soleil.target);
  R.shadowMap.autoUpdate = false;
  {
    const N = petit ? 150 : 260, g = new PlaneGeometry(26, 26, N, N);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, ch = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), z = p.getZ(i);
      const k = 0.45 + 0.55 * Math.max(Math.abs(x), Math.abs(z)) / 13;
      x *= k;
      z *= k;
      const c = auChemin(x, z);
      ch[i] = c;
      p.setXYZ(i, x, haut(x, z) - 0.03 * doux(0.32, 0.1, c), z);
    }
    g.setAttribute("aCh", new BufferAttribute(ch, 1));
    g.computeVertexNormals();
    const sols = { tS: { value: photoTex("sable") }, tM: { value: photoTex("mouille") }, tT: { value: photoTex("terre") }, tD: { value: photoTex("dalles") }, tR: { value: photoTex("reliefs", null, false) } };
    const mat = M("#fff", 0.95);
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, sols, { uT, uJour, uNeige: { value: decor.neige ? 1 : 0 } });
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aCh; varying float vCh; varying vec3 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCh=aCh; vP=position;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vCh; varying vec3 vP; uniform float uT,uJour,uNeige; uniform sampler2D tS,tM,tT,tD,tR; float relief,mouille;" + BRUIT_GLSL).replace("#include <color_fragment>", `
        vec2 q=vP.xz, q2=mat2(.8,.6,-.6,.8)*q*.41+.37; float n=fbm(q*2.3), f=br(q*38.), mx=smoothstep(.3,.7,br(q*1.35+3.));
        vec3 r1=texture2D(tR,q*.6).rgb, r2=texture2D(tR,q2).rgb;
        vec3 sable=mix(texture2D(tS,q*.6).rgb,texture2D(tS,q2).rgb,mx)*vec3(2.35,2.45,2.75);
        vec3 humide=texture2D(tM,q*.7).rgb*vec3(1.75,1.65,1.5);
        vec3 herbe=mix(texture2D(tT,q*.8).rgb,texture2D(tT,q2*1.3).rgb,mx)*vec3(.62,.95,.42)*(.65+.6*fbm(q*1.3));
        vec3 dal=texture2D(tD,q*.62+.1).rgb*vec3(1.9,1.8,1.65); float hd=texture2D(tR,q*.62+.1).b;
        mouille=1.-smoothstep(.01,.13,vP.y+(n-.5)*.06);
        float g=smoothstep(.30,.43,vP.y+(n-.5)*.18+(r1.r-.5)*.05), ch=(1.-smoothstep(.22,.36,vCh+(n-.5)*.16-(hd-.5)*.10))*smoothstep(.27,.38,vP.y), sec=(1.-g)*(1.-ch);
        float rides=sin(q.x*20.+q.y*34.+fbm(q*2.1)*13.)*.5+.5;
        vec3 c=mix(sable*(.93+.1*rides),humide,mouille); c=mix(c,herbe,g); c=mix(c,dal,ch);
        relief=(mix(r1.r,r2.r,mx)*.022+rides*.005)*sec*(1.-mouille*.8)+mix(r1.g,r2.g,mx)*.03*g*(1.-ch)+hd*.055*ch;
        c=mix(c,vec3(.20,.145,.085)*(.6+.6*f),(1.-smoothstep(.02,.07,abs(vP.y-.155-(n-.5)*.09)))*smoothstep(.56,.72,fbm(q*6.))*.5*sec);
        if(uNeige>.5){ float nn=fbm(q*1.6), k=smoothstep(.07,.17,vP.y+(n-.5)*.07)*(1.-ch*.8); c=mix(c*vec3(.62,.68,.78),vec3(.80,.86,.94)*(.86+.2*nn),k); relief=mix(relief,nn*.09+r1.r*.006,k); }
        if(vP.y<.0){ vec2 k0=q*2.5+vec2(br(q*2.+uT*.35),br(q.yx*2.-uT*.3))*.8; float k1=1.-smoothstep(.0,.20,vor(k0+uT*.12)), k2=1.-smoothstep(.0,.24,vor(k0*1.35-uT*.1+7.)); c=mix(c,sable*.8,.6); c*=1.+(k1*k1*.42+k2*k2*.26)*uJour*smoothstep(.0,-.12,vP.y)*smoothstep(-1.5,-.35,vP.y); }
        diffuseColor.rgb=c;`).replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(roughness,.2,mouille*.8);").replace("#include <normal_fragment_maps>", "normal=bosse(normal,-vViewPosition,relief);");
    };
    const m = pose(g, mat);
    m.castShadow = false;
    m.name = "sol";
  }
  const eau = (() => {
    const n = 256, E2 = 20, d = new Uint16Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) d[j * n + i] = DataUtils.toHalfFloat(haut((i + 0.5) / n * E2 - E2 / 2, (j + 0.5) / n * E2 - E2 / 2));
    const t = new DataTexture(d, n, n, RedFormat, HalfFloatType);
    t.minFilter = t.magFilter = LinearFilter;
    t.needsUpdate = true;
    const mat = new ShaderMaterial({
      transparent: true,
      uniforms: { ...uC, uH: { value: t }, uFond: { value: C("#fff") }, uLag: { value: C("#fff") } },
      vertexShader: "varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: CIEL + `varying vec3 vP; uniform sampler2D uH; uniform vec3 uFond,uLag;
      float cr(vec2 p){ float v=br(p)*2.-1.; return 1.-abs(v); }
      float fin; float vag(vec2 p){ p+=vec2(br(p*.35+uT*.06),br(p.yx*.35-uT*.05))*1.6; float s=0.; s+=cr(p*vec2(.42,.62)+uT*vec2(.10,.16))*.46; p=mat2(.8,.6,-.6,.8)*p; s+=cr(p*vec2(1.1,1.5)-uT*vec2(.22,-.18))*.26; p=mat2(.7,-.71,.71,.7)*p; s+=br(p*3.1+uT*vec2(.4,.35))*.17*fin; s+=br(p*7.3-uT*vec2(.6,-.5))*.075*fin; return s+br(p*15.+uT*.9)*.035*fin; }
      void main(){ vec2 p=vP.xz; vec3 V=cameraPosition-vP; float L=length(V); V/=L; float e=.035,k=mix(.34,.045,smoothstep(10.,95.,L));
        fin=1.-smoothstep(14.,60.,L)*.92; float a=vag(p); vec3 N=normalize(vec3((a-vag(p+vec2(e,0.)))*k,e*1.6,(a-vag(p+vec2(0.,e)))*k));
        vec2 u=p/${E2.toFixed(1)}+.5; float b=all(lessThan(abs(u-.5),vec2(.5)))?texture2D(uH,u).r:-1.5; float bo=smoothstep(.36,.5,max(abs(u.x-.5),abs(u.y-.5))); b=mix(b,-1.5,bo);
        float prof=max(-b+(a-.5)*.05,0.); float opa=1.-exp(-prof*2.35);
        vec3 c=mix(uLag,uFond,smoothstep(.12,1.4,prof)); c=mix(c*1.12,c,smoothstep(.0,.5,prof)); c*=.8+.38*a; c+=uLag*.10*smoothstep(.62,.95,a)*(1.-uNuit*.8);
        float F=.02+.98*pow(1.-max(dot(N,V),0.),5.); vec3 r=reflect(-V,N); r.y=abs(r.y); vec3 ref=cielN(normalize(r),2.2); ref=min(ref,vec3(3.)); 
        c=mix(c,ref,clamp(F*.8+.02,0.,1.)); 
        float n=fbm(p*3.+uT*.12), ec=1.-smoothstep(.0,.075,prof+(n-.5)*.09);
        float ba=.055+.045*sin(uT*.55+fbm(p*.6)*7.), li=abs(prof-ba-(n-.5)*.05); ec=max(ec,(1.-smoothstep(.006,.022,li))*.95); ec=max(ec,(1.-smoothstep(.0,ba+.05,prof))*smoothstep(.10,.0,vor(p*5.+vec2(uT*.05,0.)+n))*.7);
        ec=max(ec,smoothstep(.80,.93,a)*smoothstep(.55,.72,fbm(p*.9+uT*.05))*smoothstep(1.,1.5,prof)*.35*(1.-smoothstep(20.,60.,L)));
        float ecl=pow(max(dot(reflect(-V,normalize(N+vec3((br(p*22.+uT*1.7)-.5)*.35,0.,(br(p*22.-uT*1.5+9.)-.5)*.35))),uSo),0.),420.); c+=uCs*ecl*mix(3.2,.8,uNuit);
        ec*=.6+.45*br(p*18.+uT*.3); vec3 bl=mix(vec3(.95,.98,1.),vec3(.28,.36,.5),uNuit*uNuit); c=mix(c,bl,clamp(ec,0.,1.));
        float br2=smoothstep(35.,170.,L); c=mix(c,cielN(normalize(vec3(-V.x,.012,-V.z)),4.),br2); gl_FragColor=vec4(c,max(max(opa*.97,clamp(ec,0.,1.)*.9),br2));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    });
    const g = new CircleGeometry(290, 64);
    g.rotateX(-Math.PI / 2);
    const m = new Mesh(g, mat);
    m.renderOrder = 1;
    S.add(m); mer = m;
    return mat;
  })();
  const O = new Object3D();
  const jets = { feuille: [], palme: [], herbe: [], petale: [] };
  function semer(geo, liste, rough, vent, ombre, plus = {}, degrade = "1.") {
    if (!liste.length) return;
    const mat = new MeshStandardMaterial({ roughness: 1, side: DoubleSide, envMapIntensity: 0.5, ...plus });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uT = uT; s.uniforms.uSo = uC.uSo; s.uniforms.uCs = uC.uCs; s.uniforms.uJour = uJour;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 iN; uniform float uT; varying vec3 vL;").replace("#include <fog_vertex>", "#include <fog_vertex>\n vL=position;").replace("#include <begin_vertex>", `#include <begin_vertex>
 vec3 o=instanceMatrix[3].xyz; float ra=sin(uT*1.6+o.x*1.1+o.z*.8)+.5*sin(uT*3.7+o.x*4.+o.z*3.); ${vent}`).replace("#include <defaultnormal_vertex>", "#include <defaultnormal_vertex>\n transformedNormal = normalMatrix * iN;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vL; uniform vec3 uSo,uCs; uniform float uJour;").replace("#include <color_fragment>", `#include <color_fragment>
 diffuseColor.rgb*=${degrade};`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
 { vec3 l=normalize((viewMatrix*vec4(uSo,0.)).xyz), v=normalize(vViewPosition); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.15,1.2,.5)*uCs*(.10+.9*pow(max(dot(-l,v),0.),3.))*uJour*.32; }`).replace("#include <normal_fragment_begin>", "float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;");
    };
    const m = new InstancedMesh(geo, mat, liste.length), n = new Float32Array(liste.length * 3);
    liste.forEach((e, i) => {
      m.setMatrixAt(i, e.m);
      m.setColorAt(i, e.c);
      n.set(e.n, i * 3);
    });
    geo.setAttribute("iN", new InstancedBufferAttribute(n, 3));
    m.castShadow = ombre;
    m.receiveShadow = true;
    m.frustumCulled = false;
    ile.add(m);
    return m;
  }
  const forme = (pts, idx) => {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pts, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const ajoute = (l, x, y, z, rx, ry, rz, sx, sy, sz, n, c) => {
    O.position.set(x, y, z);
    O.rotation.set(rx, ry, rz, "YXZ");
    O.scale.set(sx, sy, sz);
    O.updateMatrix();
    l.push({ m: O.matrix.clone(), n, c });
  };
  const ecorceP = M(C("#fff0dc").multiplyScalar(1.9), 0.92, { map: photoTex("palmier", [2, 5]), normalMap: photoTex("palmier-n", [2, 5], false) }), ecorce = M(C("#c9b299").multiplyScalar(1.3), 0.95, { map: photoTex("palmier", [1, 3]), normalMap: photoTex("palmier-n", [1, 3], false) });
  ecorceP.map.rotation = ecorceP.normalMap.rotation = Math.PI / 2;
  function palmier(x, z, s, dx, dz) {
    const y = haut(x, z) - 0.06, t = V3(x + dx, y + 2.15 * s, z + dz);
    tube([V3(x, y, z), V3(x + dx * 0.25, y + 0.8 * s, z + dz * 0.25), V3(x + dx * 0.7, y + 1.6 * s, z + dz * 0.7), t], 0.12 * s, 0.065 * s, ecorceP, ile, 26);
    for (let i = 0; i < 4; i++) pose(new SphereGeometry(0.075 * s, 12, 10), M("#5a3a20", 0.7), t.x + Math.cos(i * 1.7) * 0.1 * s, t.y - 0.09 * s, t.z + Math.sin(i * 1.7) * 0.1 * s);
    for (let f = 0; f < 13; f++) {
      const a = f / 13 * TAU + entre(-0.15, 0.15), L2 = entre(0.95, 1.2) * s, m = entre(0.12, 0.55) * s, P2 = (u) => V3(t.x + Math.cos(a) * L2 * u, t.y + m * Math.sin(u * 2.1) * 1.1 - 0.62 * s * u * u * u, t.z + Math.sin(a) * L2 * u);
      tube([P2(0), P2(0.35), P2(0.7), P2(1)], 0.018 * s, 5e-3 * s, M("#6f8a35", 0.8), ile, 8, 5);
      for (let k = 2; k < 26; k++) for (const c of [-1, 1]) {
        const u = k / 26, p = P2(u), l = 0.4 * s * Math.sin(Math.min(1, u * 1.15 + 0.12) * 2.75) + 0.05;
        ajoute(jets.palme, p.x, p.y, p.z, 0.45 + u * 0.35, -a + Math.PI / 2 + c * (1 - u * 0.45), 0, 1, 1, Math.max(0.08, l), [Math.cos(a) * 0.35, 0.9, Math.sin(a) * 0.35], C().setHSL(0.235 + entre(-0.03, 0.025), entre(0.42, 0.6), entre(0.13, 0.22)));
      }
    }
  }
  // Sapin : des étages d'aiguilles, avec de la neige dessus si l'île est enneigée.
  function sapin(x, z, s) {
    const y = haut(x, z) - 0.05, n = petit ? 11 : 17; cyl(0.07 * s, 0.015 * s, 2.3 * s, ecorce, x, y, z, ile, 10);
    for (let e = 0; e < n; e++) { const u = e / n, r = (1 - u) ** 0.85 * 0.78 * s + 0.06, h3 = y + (0.35 + 1.95 * u) * s, b = Math.round(9 - u * 4);
      for (let i = 0; i < b; i++) { const a = (i + e * 0.37) / b * TAU + entre(-0.15, 0.15), l = r * entre(0.85, 1.12), ca = Math.cos(a), sa = Math.sin(a);
        for (let k = 1; k < (petit ? 7 : 10); k++) { const v = k / (petit ? 7 : 10), px = x + ca * l * v, pz = z + sa * l * v, py = h3 - l * v * 0.42 + v * v * 0.1 * s;
          for (const c of [-1, 1]) ajoute(jets.palme, px, py, pz, 0.35, -a + Math.PI / 2 + c * 0.75, 0, 1.5, 1, 0.2 * s * (1.15 - v * 0.6), [ca * 0.5, 0.75, sa * 0.5], C().setHSL(0.36 + entre(-0.03, 0.03), entre(0.3, 0.42), entre(0.09, 0.16)));
          if (decor.neige && k % 2) ajoute(jets.palme, px, py + 0.02, pz, 0.3, -a + Math.PI / 2 + entre(-0.3, 0.3), 0, 3.2, 1, 0.16 * s, [0, 1, 0], C('#eef4fb').multiplyScalar(0.8)); } } }
  }
  const rocMat = M("#8b8680", 0.92);
  rocMat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vQ;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvQ=(modelMatrix*vec4(position,1.)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vQ; float relief;" + BRUIT_GLSL).replace("#include <color_fragment>", `float n=fbm(vQ.xz*5.+vQ.y*4.); diffuseColor.rgb*=.55+.8*n; diffuseColor.rgb=mix(diffuseColor.rgb,${decor.neige ? "vec3(.8,.86,.95)" : "vec3(.16,.2,.08)"},smoothstep(.55,.75,fbm(vQ.xz*3.+9.))*smoothstep(.2,.45,vQ.y)); diffuseColor.rgb*=mix(.42,1.,smoothstep(.02,.16,vQ.y)); relief=n*.09+br(vQ.xz*24.+vQ.y*17.)*.012+smoothstep(.0,.12,vor(vQ.xz*3.+vQ.y*2.))*.03;`).replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(.25,roughness,smoothstep(.02,.16,vQ.y));").replace("#include <normal_fragment_maps>", "normal=bosse(normal,-vViewPosition,relief);");
  };
  const rocher = (x, z, s, y, sy = 1) => {
    const p = new SphereGeometry(1, petit ? 32 : 48, petit ? 22 : 32), q2 = p.attributes.position, k = al() * 50;
    for (let i = 0; i < q2.count; i++) {
      const a = q2.getX(i), b = q2.getY(i), c = q2.getZ(i), n = 0.72 + 0.5 * bruit(a * 1.4 + k + b, c * 1.4 + b * 1.3 + k) + 0.12 * bruit(a * 5 + k, c * 5 + b * 5);
      q2.setXYZ(i, a * n, b * n * 0.72, c * n);
    }
    p.computeVertexNormals();
    const m = pose(p, rocMat, x, y ?? haut(x, z) + s * (haut(x, z) < -0.02 ? 0.62 : 0.12), z);
    m.scale.set(s, s * sy, s);
    m.rotation.y = al() * 6; return m;
  };
  {
    // Galets, coquillages, bois flotté, étoiles de mer et dalles du chemin.
    const poser = (geo, mat, n, fab) => { const m = new InstancedMesh(geo, mat, n); let i = 0; for (let e = 0; e < n * 30 && i < n; e++) { const p = fab(); if (!p) continue; O.position.set(p[0], p[1], p[2]); O.rotation.set(p[3], p[4], p[5]); O.scale.set(p[6], p[7], p[8]); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i++, p[9]); } m.count = i; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; ile.add(m); };
    const plage = (a0, a1) => { const a = al() * TAU, d = entre(a0, a1), x = Math.cos(a) * rive(a) * d, z = Math.sin(a) * rive(a) * d; return [x, haut(x, z), z]; };
    const galet = new SphereGeometry(1, 14, 10);
    poser(galet, M("#fff", 0.75), petit ? 260 : 620, () => { const [x, y, z] = plage(0.82, 1.07), s = entre(0.012, 0.045) * (al() < 0.1 ? 1.6 : 1); return bruit(x * 1.6, z * 1.6) < 0.45 ? null : [x, y + s * 0.15, z, entre(-0.2, 0.2), al() * TAU, 0, s, s * entre(0.4, 0.65), s * entre(0.7, 1.2), C().setHSL(entre(0.06, 0.12), entre(0.02, 0.16), entre(0.28, 0.72))]; });
    const coq = new SphereGeometry(1, 18, 10, 0, TAU, 0, Math.PI / 2), q3 = coq.attributes.position;
    for (let i = 0; i < q3.count; i++) { const a = Math.atan2(q3.getZ(i), q3.getX(i)), k = 1 + 0.07 * Math.sin(a * 16); q3.setXYZ(i, q3.getX(i) * k, q3.getY(i) * 0.45, (q3.getZ(i) + 0.25) * k); } coq.computeVertexNormals();
    poser(coq, M("#fff", 0.4, { side: DoubleSide }), 46, () => { const [x, y, z] = plage(0.84, 0.97), s = entre(0.025, 0.048); return [x, y + 0.004, z, entre(-0.3, 0.3), al() * TAU, entre(-0.3, 0.3), s, s, s, C(["#fff4e6", "#f6d3bf", "#e9b7a0", "#fdfaf2"][Math.floor(al() * 4)])]; });
    for (const [a, d, c] of [[1.02, 0.93, "#d9663b"], [2.35, 0.95, "#c94f3a"]]) { const f = new Shape(); for (let i = 0; i < 40; i++) { const t = i / 40 * TAU, k = 0.045 + 0.06 * Math.pow(0.5 + 0.5 * Math.cos(t * 5), 1.6); i ? f.lineTo(Math.cos(t) * k, Math.sin(t) * k) : f.moveTo(k, 0); } const x = Math.cos(a) * rive(a) * d, z = Math.sin(a) * rive(a) * d, m = pose(new ExtrudeGeometry(f, { depth: 0.008, bevelSize: 0.008, bevelThickness: 0.01, bevelSegments: 4 }), M(c, 0.8), x, haut(x, z) + 0.012, z); m.rotation.set(-Math.PI / 2, 0, al() * 6); }
  }
  // Là où l'herbe et les plantes ne poussent pas : [x, z, demi-largeur, demi-profondeur, angle] ou [x, z, rayon].
  const occupe = (x, z) => auChemin(x, z) < 0.27 || (decor.places || []).some(([cx, cz, a, b, t = 0]) => { const dx = x - cx, dz = z - cz; if (b === undefined) return Math.hypot(dx, dz) < a; const c = Math.cos(t), s = Math.sin(t); return Math.abs(dx * c - dz * s) < a && Math.abs(dx * s + dz * c) < b; });
  if (!decor.neige) for (let i = 0, nb = petit ? 12e3 : 44e3; i < nb; i++) {
    const a = al() * TAU, r = Math.sqrt(al()) * 4.2, x = Math.cos(a) * r, z = Math.sin(a) * r, y = haut(x, z);
    if (y < 0.36 + 0.12 * bruit(x * 3, z * 3) || occupe(x, z)) continue;
    const k = bruit(x * 1.3 + 3, z * 1.3), H2 = entre(0.035, 0.09) * (0.55 + 0.95 * k) * (al() < 0.06 ? 1.5 : 1);
    ajoute(jets.herbe, x, y - 0.01, z, entre(-0.35, 0.35), al() * TAU, 0, entre(0.8, 1.4), H2, H2, [entre(-0.25, 0.25), 0.95, entre(-0.25, 0.25)], al() < 0.07 ? C().setHSL(entre(0.12, 0.16), 0.42, entre(0.32, 0.46)) : C().setHSL(entre(0.18, 0.245), entre(0.34, 0.52), entre(0.13, 0.24) + k * 0.05));
    if (al() < (petit ? 0.007 : 0.0045)) {
      const c = C(["#ffffff", "#ffd54d", "#ff8fb0", "#c7a6ff", "#ff6b4a"][Math.floor(al() * 5)]);
      for (let f = 0; f < 6; f++) ajoute(jets.petale, x, y + H2 * 1.15, z, -0.35, f / 6 * TAU, 0, 1, 1, 1, [0, 1, 0], c);
      pose(new SphereGeometry(0.011, 8, 6), M("#e9a820"), x, y + H2 * 1.15 + 6e-3, z).castShadow = false;
    }
  }
  const bois = photoTex("planches", [1, 0.85]), boisN = photoTex("planches-n", [1, 0.85], false), lampes = [], dessus = {};
  const boisL = photoTex("planches"), boisLN = photoTex("planches-n", null, false);
  // Bois : chaque pièce prend une autre lame de la photo. rx = longueur de la lame.
  const planche = (color = "#fff", rx = 1) => { const c = C(color); if (typeof color === "string") c.multiplyScalar(2.3); return (dessus[c.r.toFixed(2) + c.g.toFixed(2) + c.b.toFixed(2) + rx] ??= (() => { const m = M(c, 0.85, { map: boisL, normalMap: boisLN }); m.userData.lames = rx * 0.5; return m; })()); };
  // Matière photo répétée : matiere('pierre' | 'roche' | 'beton' | 'conteneur' | 'metal' | 'tole' | 'planches' | 'tuiles', teinte, rugosité, { … })
  const matiere = (n, teinte = "#fff", rug = 0.9, plus = {}, rep) => M(teinte, rug, { map: photoTex(n, rep), normalMap: photoTex(n + "-n", rep, false), ...plus });
  const lum = (c, k = 1) => {
    const m = M(c, 0.4, { emissive: C(c), emissiveIntensity: 0 });
    lampes.push([m, k]);
    return m;
  };
  const feuille = () => {
    const f = new PlaneGeometry(0.24, 0.34, 6, 8), q2 = f.attributes.position;
    for (let i = 0; i < q2.count; i++) q2.setZ(i, 0.05 * Math.sin(q2.getX(i) * 9 + q2.getY(i) * 5) + 0.25 * q2.getY(i) ** 2);
    f.computeVertexNormals();
    return f;
  }, papier = M("#fff", 0.85, { side: DoubleSide });
  const lumieres = [], anims = [], modeles = [];
  // Une lampe qui s'allume la nuit.
  const lumiere = (x, y, z, force = 2.4, portee = 4, couleur = "#ffb866", p = ile) => { const q = new PointLight(couleur, 0, portee, 1.7); q.position.set(x, y, z); p.add(q); lumieres.push([q, force]); return q; };
  const lampadaires = decor.lampes || [];
  for (const [x, z] of lampadaires) { const g = groupe(x, z), v = pose(new SphereGeometry(0.022, 16, 12), lum("#ffdda0", 6), 0, 1.115, 0, g); v.castShadow = false; lumiere(0, 1.12, 0.05, 3.2, 5, "#ffb866", g); }
  const quai = new Group(); quai.rotation.y = QUAI.t; quai.position.set(Math.sin(QUAI.t) * QUAI.dz, 0, Math.cos(QUAI.t) * QUAI.dz); ile.add(quai);
  {
    const p = M("#a58d70", 0.95, { map: ecorceTex(false, [2, 1]), bumpMap: ecorceTex(true, [2, 1]), bumpScale: 3 }), co = M("#cdb68a", 0.95);
    for (let i = 0; i < 17; i++) {
      const m = rb(entre(0.8, 0.86), 0.045, 0.155, 0.012, planche(C().setHSL(0.09, 0.12, [0.8, 0.88, 0.97][i % 3]).multiplyScalar(1.45)), -0.55 + entre(-0.02, 0.02), 0.33, 4.15 + i * 0.172, quai);
      m.rotation.set(entre(-0.015, 0.015), entre(-0.025, 0.025), 0);
    }
    for (const x of [-0.92, -0.18]) {
      for (const [a, c] of [[4.4, 5.6], [5.6, 6.8]]) tube([V3(x, 0.55, a), V3(x, 0.42, a + 0.3), V3(x, 0.38, (a + c) / 2), V3(x, 0.42, c - 0.3), V3(x, 0.55, c)], 0.013, 0.013, co, quai, 24, 7);
      for (const z of [4.4, 5.6, 6.8]) for (let k = 0; k < 3; k++) { const m = pose(new TorusGeometry(0.063, 0.012, 8, 22), co, x, 0.525 + k * 0.022, z, quai); m.rotation.x = Math.PI / 2; }
      for (let i = 0; i < 17; i++) pose(new SphereGeometry(0.009, 8, 6), M("#4a4743", 0.5, { metalness: 0.7 }), x < -0.5 ? -0.89 : -0.21, 0.376, 4.15 + i * 0.172, quai).castShadow = false;
      rb(0.07, 0.07, 2.9, 0.02, p, x, 0.26, 5.5, quai);
      for (const z of [4.4, 5.6, 6.8]) {
        pose(new CylinderGeometry(0.058, 0.066, 1.75, 14), p, x, -0.25, z, quai);
        pose(new SphereGeometry(0.058, 14, 8), p, x, 0.625, z, quai).scale.y = 0.4;
      }
    }
  }
  const barque = new Group();
  {
    quai.add(barque); barque.userData.mobile = true;
    const nU = 30, nV = 14, pts = [], uv = [], id = [], L2 = 1.5;
    for (let i = 0; i <= nU; i++) for (let j = 0; j <= nV; j++) {
      const u = i / nU, a = (j / nV - 0.5) * Math.PI, w = 0.3 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.14)), 0.7) + 2e-3, f = 0.1 * (2 * u - 0.9) ** 2;
      pts.push(Math.sin(a) * w, 0.2 + f - Math.cos(a) * (0.25 * Math.min(1, w * 5) + f * 0.4), (u - 0.5) * L2);
      uv.push(u, j / nV);
      if (i < nU && j < nV) {
        const k = i * (nV + 1) + j;
        id.push(k, k + 1, k + nV + 1, k + 1, k + nV + 2, k + nV + 1);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pts, 3));
    g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    g.setIndex(id);
    g.computeVertexNormals();
    pose(g, M("#fff", 0.7, { map: planches([14, 50, 40], 7), side: DoubleSide }), 0, 0, 0, barque);
    {
      const pl = new Shape(), bd = [];
      for (let i = 1; i < nU; i++) { const u = i / nU; bd.push([0.9 * (0.3 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.14)), 0.7) + 2e-3), (u - 0.5) * L2]); }
      bd.forEach(([a, b], i) => i ? pl.lineTo(a, -b) : pl.moveTo(a, -b)); [...bd].reverse().forEach(([a, b]) => pl.lineTo(-a, -b));
      const sol2 = pose(new ShapeGeometry(pl), M("#fff", 0.85, { map: planches([30, 34, 46], 8, [1.6, 1.6]), side: DoubleSide }), 0, 0.075, 0, barque); sol2.rotation.x = -Math.PI / 2;
      const f = new Shape();
      for (let j = 0; j <= 14; j++) {
        const a = (j / 14 - 0.5) * Math.PI, x = Math.sin(a) * pts[14 * 3], y = pts[j * 3 + 1];
        j ? f.lineTo(x, y) : f.moveTo(x, y);
      }
      pose(new ShapeGeometry(f), M("#8a3f24", 0.7, { side: DoubleSide }), 0, 0, -L2 / 2 + 4e-3, barque);
    }
    for (const z of [-0.3, 0.12]) rb(0.52, 0.03, 0.15, 0.01, M("#b98a55", 0.8), 0, 0.13, z, barque);
    for (const s of [-1, 1]) {
      const r = tube([V3(s * 0.12, 0.2, 0.4), V3(s * 0.2, 0.22, -0.35)], 0.014, 0.014, M("#c79c66", 0.8), barque, 4, 8);
      r.castShadow = true;
    }
    {
      const bord = M("#c79a62", 0.55), li = [[], []];
      for (let i = 0; i <= nU; i++) { li[0].push(V3(pts[i * (nV + 1) * 3], pts[i * (nV + 1) * 3 + 1], pts[i * (nV + 1) * 3 + 2])); const k = (i * (nV + 1) + nV) * 3; li[1].push(V3(pts[k], pts[k + 1], pts[k + 2])); }
      for (const l of li) tube(l, 0.017, 0.017, bord, barque, 40, 8);
      const co = M("#cdb68a", 0.95); for (let k = 0; k < 4; k++) { const m = pose(new TorusGeometry(0.065 - k * 0.006, 0.011, 8, 26), co, 0.02, 0.05 + k * 0.018, 0.42, barque); m.rotation.x = Math.PI / 2; }
    }
    barque.traverse((m) => { m.castShadow = false; });
    barque.position.set(0.42, 0, 6.1);
    barque.rotation.y = 0.12;
  }
  const tache = toile(64, 64, (g) => {
    const o = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    o.addColorStop(0, "rgba(255,255,255,1)");
    o.addColorStop(0.4, "rgba(255,255,255,.45)");
    o.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = o;
    g.fillRect(0, 0, 64, 64);
  });
  // Fumée ou vapeur : un filet qui monte et se perd dans le vent.
  const fumee = (x, y, z, teinte = 1, taille0 = 1, n = 16) => { const F = Array.from({ length: n }, () => { const s = new Sprite(new SpriteMaterial({ map: tache, transparent: true, depthWrite: false })); s.renderOrder = 3; ile.add(s); return s; });
    anims.push((t) => F.forEach((f, i) => { const u = (t * 0.09 + i / n) % 1; f.position.set(x + u * u * 1.3 + Math.sin(t * 0.8 + i) * 0.07 * u, y + u * 1.7, z - u * 0.35); f.scale.setScalar((0.12 + u * 0.6) * taille0); f.material.opacity = Math.min(1, u * 7) * (1 - u) * 0.32; f.material.color.setScalar((1 - E.nuit * 0.65) * teinte); })); };
  const aile = (s) => {
    const g = new PlaneGeometry(0.62, 0.17, 10, 2), q2 = g.attributes.position;
    for (let i = 0; i < q2.count; i++) {
      const u = (q2.getX(i) + 0.31) / 0.62;
      q2.setXYZ(i, s * u * 0.62, 0.07 * Math.sin(u * 2.6), q2.getY(i) * (1 - u * 0.75) - 0.12 * u * u);
    }
    g.computeVertexNormals();
    return g;
  };
  const mouettes = Array.from({ length: 4 }, () => {
    const g = new Group(), b = M("#fbfbf8", 0.8, { side: DoubleSide }), c = pose(new SphereGeometry(0.06, 16, 12), b, 0, 0, 0, g);
    c.scale.set(0.75, 0.75, 2.5);
    pose(new SphereGeometry(0.036, 14, 10), b, 0, 0.025, 0.15, g);
    const be = pose(new ConeGeometry(0.012, 0.05, 10), M("#e89a2a"), 0, 0.02, 0.2, g);
    be.rotation.x = Math.PI / 2;
    const a = [-1, 1].map((s) => pose(aile(s), M("#dfe5e8", 0.8, { side: DoubleSide }), 0, 0.02, 0.03, g));
    S.add(g);
    return { g, a };
  });
  // Des groupes qui bougent : à part, pour ne pas être fusionnés avec le décor fixe.
  const mobile = (g) => { g.userData.mobile = true; return g; };
  const E = { nuit: 0 };
  const outils = { THREE: { AdditiveBlending, BoxGeometry, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, CircleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, LatheGeometry, Mesh, Path, PlaneGeometry, RingGeometry, Shape, ShapeGeometry, SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, Vector2 }, V3, C, M, TAU, al, entre, doux, bruit, haut, rive, petit, calme, uT, ile, scene: S, pose, rb, bloc, cyl, groupe, tube, toile, planches, photoTex, bois, boisN, matiere, planche, lum, lumiere, feuille, papier, tache, fumee, mobile, palmier, sapin, rocher, rocMat, ecorce, jets, ajoute, E,
    anime: (f) => anims.push(f), // f(temps, dt, nuit de 0 à 1)
    modele: (nom, L, regle, options) => modeles.push([nom, L, regle, options]), // L = [[x, z, taille, angle, teinte?, y?, inclinaison?]…]
    barque: (x, z, ry) => { const b = barque.clone(); b.userData.mobile = true; b.position.set(x, 0, z); b.rotation.y = ry; ile.add(b); const k = al() * 6; anims.push((t) => { b.position.y = -0.03 + Math.sin(t * 1.2 + k) * 0.025; b.rotation.z = Math.sin(t + k) * 0.045; }); return b; },
    avant: (a, d, y = 0) => { const x = Math.cos(a) * rive(a) * d, z = Math.sin(a) * rive(a) * d; return V3(x, haut(x, z) + y, z); } };
  Object.assign(outils, kit(outils));
  for (const [x, z, s = 1, dx = 0.3, dz = 0.2] of decor.palmiers || []) palmier(x, z, s, dx, dz);
  for (const [x, z, s = 1] of decor.sapins || []) sapin(x, z, s);
  decor.construire?.(outils);
  semer(forme([-0.022, 0, 0, 0.022, 0, 0, -0.016, -0.06, 0.55, 0.016, -0.06, 0.55, 0, -0.26, 1], [0, 1, 2, 1, 3, 2, 2, 3, 4]), jets.palme, 0.6, "transformed.y+=.07*ra*position.z;", true, {}, "(1.25-.45*vL.z)");
  semer(forme([-75e-4, 0, 0, 75e-4, 0, 0, -5e-3, 0.55, 0.07, 5e-3, 0.55, 0.07, 0, 1, 0.3], [0, 1, 2, 1, 3, 2, 2, 3, 4]), jets.herbe, 0.8, "transformed.z+=.22*ra*position.y*position.y; transformed.x+=.012*ra*position.y;", false, {}, "(.34+1.05*vL.y)");
  semer(forme([0, 0, 0, -0.013, 4e-3, 0.022, 0.013, 4e-3, 0.022, 0, 0, 0.04], [0, 1, 2, 1, 3, 2]), jets.petale, 0.7, "", false);
  const halos = lumieres.map(([p]) => {
    const s = new Sprite(new SpriteMaterial({ map: tache, color: "#ffb45e", transparent: true, blending: AdditiveBlending, depthWrite: false }));
    s.scale.setScalar(1.3);
    s.renderOrder = 4;
    p.add(s);
    return s;
  });
  let drap = [];
  // Un drapeau par zone, quel que soit leur nombre, sur la plage de devant, sans gêner le ponton.
  function fanions(etat) {
    let avantD = 0;
    drap.forEach((d) => { ile.remove(d.g); d.g.traverse((m) => m.geometry?.dispose()); });
    const A = 0.36, B = 2.8, a0 = Math.max(A, Math.min(B, QUAI.a)), trou = 0.24, n = etat.length, long = B - A - 2 * trou;
    drap = etat.map((ok, i) => {
      let a = A + (n > 1 ? i / (n - 1) : 0.2) * long; if (a > a0 - trou) a += 2 * trou;
      for (let k = 0; k < 12 && CANAUX.length && haut(Math.cos(a) * rive(a) * 0.87, Math.sin(a) * rive(a) * 0.87) < 0.08; k++) a += 0.05; // pas dans un bras de mer
      if (CANAUX.length) { a = Math.max(a, avantD + 0.12); avantD = a; }
      const r = rive(a) * 0.87, x = Math.cos(a) * r, z = Math.sin(a) * r, g = mobile(groupe(x, z));
      pose(new CylinderGeometry(0.014, 0.018, 0.72, 10), M("#c9a676", 0.8), 0, 0.34, 0, g);
      pose(new SphereGeometry(0.024, 12, 10), M("#e0b54a", 0.31), 0, 0.71, 0, g);
      const t = pose(new PlaneGeometry(0.36, 0.22, 14, 4), M(ok ? "#2f9e4f" : "#c9502f", 0.9, { side: DoubleSide, emissive: ok ? "#2f9e4f" : "#c9502f", emissiveIntensity: 0 }), 0, 0.57, 0, g);
      return { g, t, o: Float32Array.from(t.geometry.attributes.position.array), i };
    });
    R.shadowMap.needsUpdate = true;
  }
  const gris = (k, bas = 0, cl = 1) => (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vH;").replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 w=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n w=instanceMatrix*w;\n#endif\n vH=w.y; }"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vH;").replace("#include <map_fragment>", `#include <map_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15))),${k.toFixed(2)})*${cl.toFixed(2)};${bas ? " diffuseColor.rgb*=mix(.38,1.,smoothstep(.01,.15,vH));" : ""}`).replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>${bas ? "\n roughnessFactor*=mix(.35,1.,smoothstep(.01,.15,vH));" : ""}`); };
  const feuillage = (force, haut0) => (s) => { Object.assign(s.uniforms, { uT, uSo: uC.uSo, uCs: uC.uCs, uJour }); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <project_vertex>", `vec4 mvPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
 mvPosition=instanceMatrix*mvPosition; vec3 o=instanceMatrix[3].xyz;
#else
 vec3 o=vec3(0.);
#endif
 { float h=max(mvPosition.y-o.y-${haut0.toFixed(2)},0.)*${force.toFixed(3)}; mvPosition.x+=h*(sin(uT*1.3+o.x*2.+o.z)+.35*sin(uT*3.9+mvPosition.x*7.+mvPosition.z*5.)); mvPosition.z+=h*.5*sin(uT*1.7+o.z*2.+mvPosition.x*3.); mvPosition.y+=h*.25*sin(uT*4.6+mvPosition.x*11.+mvPosition.z*9.); }
 mvPosition=modelViewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;`); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uSo,uCs; uniform float uJour;").replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
 { vec3 l=normalize((viewMatrix*vec4(uSo,0.)).xyz), v=normalize(vViewPosition); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,1.15,.45)*uCs*(.22+.8*pow(max(dot(-l,v),0.),3.))*uJour*.5; }`); };
  const touffes = [];
  let allege = false;
  const alleger = () => { if (allege) return; allege = true; for (const m of touffes) m.count = Math.ceil(m.count * 0.4); };
  async function nature() {
    const G = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).register((p) => { p.textureLoader = new TextureLoader(p.options.manager); return { name: "images-simples" }; }), lire = (n) => G.loadAsync(DS + n + ".glb").then((g) => { g.scene.updateMatrixWorld(true); return g.scene; }).catch(() => null);
    const N = ["island_tree_01", "tree_small_02", "searsia_lucida", "grass_medium_01", "flower_gazania", "namaqualand_boulder_02", "namaqualand_boulder_04", "namaqualand_boulder_05", "dead_tree_trunk_02", "street_lamp_01", "lifebuoy"].filter((n) => !decor.neige || !/^(grass|flower|searsia|island|tree_small)/.test(n)).concat(modeles.map((m) => m[0])).filter((n, i, L) => L.indexOf(n) === i), F = Object.fromEntries((await Promise.all(N.map(lire))).map((g, i) => [N[i], g])); if (mort) return;
    // Poser n copies d'un modèle : L = [x, z, taille, angle, teinte?, y?, inclinaison?]
    const planter = (g, L, regle, { filtre, ombre = true, dense } = {}) => { if (!g || !L.length) return; g.traverse((m) => { if (!m.isMesh || (filtre && !filtre(m))) return; const mat = m.material.clone(); regle?.(mat, m); const im = new InstancedMesh(m.geometry, mat, L.length); L.forEach(([x, z, t, a, c, y, inc = 0], i) => { O.position.set(x, y ?? haut(x, z), z); O.rotation.set(inc, a, 0, "YXZ"); O.scale.setScalar(t); O.updateMatrix(); im.setMatrixAt(i, O.matrix.clone().multiply(m.matrixWorld)); im.setColorAt(i, c ? C(c) : C("#fff")); }); im.castShadow = ombre; im.receiveShadow = true; im.frustumCulled = false; ile.add(im); if (dense) touffes.push(im); }); };
    const vert = (teinte, f, h0, cl = 1) => (m) => { m.color.set(teinte); if (m.alphaTest > 0) m.color.multiplyScalar(cl); else m.color.set("#fff").multiplyScalar(1.5); m.envMapIntensity = 0.6; if (m.alphaTest > 0) { m.onBeforeCompile = feuillage(f, h0); m.customProgramCacheKey = () => "f" + f + h0; } };
    const roc = (k) => (m) => { m.color.set("#c3cbd2"); m.onBeforeCompile = gris(k, 1, 2.1); m.customProgramCacheKey = () => "roc" + k; };
    const pt = (l) => (petit ? l.slice(0, Math.ceil(l.length / 2)) : l);
    planter(F.island_tree_01, pt(decor.grands || []), vert("#f0ffc8", 0.012, 0.5, 1.75));
    planter(F.tree_small_02, pt(decor.petits || []), vert("#eaffcf", 0.018, 0.5, 1.3));
    const b = [[], [], []]; (decor.buissons || []).slice(0, petit ? 7 : 14).forEach(([x, z, t = 0.3], i) => b[i % 3].push([x, z, t, al() * TAU]));
    ["_b", "_c", "_d"].forEach((k, i) => planter(F.searsia_lucida, b[i], vert("#eaffcf", 0.03, 0.05, 1.25), { filtre: (m) => { let o = m; while (o) { if (o.name.includes("lucida" + k)) return true; o = o.parent; } return false; } }));
    if (!decor.neige) {
    const libre = (e) => { for (let k = 0; k < 60; k++) { const a = al() * TAU, d = Math.sqrt(al()) * 4.2, x = Math.cos(a) * d, z = Math.sin(a) * d; if (haut(x, z) > e && !occupe(x, z)) return [x, z]; } return [0, -2]; };
    const H3 = {}; for (let i = 0; i < (petit ? 140 : 1000); i++) { const k = ["mid_a", "mid_b", "mid_c", "tall_a", "tall_b", "tall_c", "small_a", "small_b", "tall_a", "tall_b"][i % 10], [x, z] = libre(0.4); (H3[k] ??= []).push([x, z, entre(0.5, 0.95) * (0.7 + 0.6 * bruit(x * 1.3 + 3, z * 1.3)), al() * TAU, C().setHSL(entre(0.17, 0.25), entre(0.2, 0.5), entre(0.72, 0.92))]); }
    for (const k in H3) planter(F.grass_medium_01, H3[k], vert("#f0ffd0", 0.09, 0), { ombre: false, dense: true, filtre: (m) => { let o = m; while (o) { if (o.name.includes(k + "_")) return true; o = o.parent; } return false; } });
    const V = {}; for (let i = 0; i < (petit ? 24 : 54); i++) { const k = "abcdef"[i % 6], [x, z] = libre(0.42); (V[k] ??= []).push([x, z, entre(0.8, 1.3), al() * TAU]); }
    for (const k in V) planter(F.flower_gazania, V[k], (m) => { m.color.set("#fff"); m.onBeforeCompile = feuillage(0.05, 0); m.customProgramCacheKey = () => "fl"; }, { ombre: false, filtre: (m) => { let o = m; while (o) { if (o.name.includes("gazania_" + k + "_")) return true; o = o.parent; } return false; } });
    }
    const P2 = (a, d, t, r2, e = 0.06) => { const x = Math.cos(a) * rive(a) * d, z = Math.sin(a) * rive(a) * d; return [x, z, t, r2, null, haut(x, z) - e * t]; }, v = decor.rochers || 0; // rochers : angle de départ des groupes
    const loin = (l) => l.filter(([x, z]) => { const [qx, qz] = QUAI.pos(-0.4, 5); return Math.hypot(x - qx, z - qz) > 1.15; });
    planter(F.namaqualand_boulder_02, loin([P2(0.16 + v, 0.97, 0.36, 0.5), P2(3.92 + v, 0.95, 0.42, 2), P2(2.78 + v, 0.98, 0.33, 3.6)]), roc(0.72));
    planter(F.namaqualand_boulder_04, loin([P2(0.29 + v, 1.03, 0.13, 1), P2(4.08 + v, 1.03, 0.2, 4), P2(5.3 + v, 0.96, 0.17, 2.2), P2(2.92 + v, 1.03, 0.15, 5, 0.4)]), roc(0.8));
    planter(F.namaqualand_boulder_05, loin([P2(0.05 + v, 1.06, 0.4, 1, -0.1), P2(1.15 + v, 1.04, 0.42, 3, 0), P2(2.2 + v, 1.04, 0.42, 5, 0), P2(5.42 + v, 1.01, 0.5, 0.4), P2(4.6 + v, 0.97, 0.45, 2.5), P2(0.7 + v, 0.8, 0.2, 2), P2(2.55 + v, 0.8, 0.22, 4)]), roc(0.6));
    planter(F.dead_tree_trunk_02, loin([P2(0.98 + v / 2, 0.9, 0.27, 0.35, -0.12), P2(2.5 + v / 2, 0.9, 0.2, 2.5, -0.12)]), (m) => { m.color.set("#fff4e4"); m.onBeforeCompile = gris(0.45, 0, 2.3); m.customProgramCacheKey = () => "flot"; });
    planter(F.street_lamp_01, lampadaires.map(([x, z]) => [x, z, 0.34, 0.4]), (m) => { if (m.transparent) m.opacity = 0.25; });
    { const [bx, bz] = QUAI.pos(-0.92, 7.0); planter(F.lifebuoy, [[bx, bz, 0.36, 0.1 + QUAI.t, null, 0.3]], null); }
    for (const [nom, l, regle, options] of modeles) planter(F[nom], l, regle && ((m) => regle(m, { gris })), options);
  }
  // Réunit les objets fixes de même matière : beaucoup moins d'ordres de dessin.
  function fusionner(racine) {
    racine.updateMatrixWorld(true); const inv = new Matrix4().copy(racine.matrixWorld).invert(), lots = new Map(), dedans = [];
    const voir = (o) => { for (const e of o.children) { if (e.userData.mobile) { dedans.push(e); continue; } voir(e); if (!e.isMesh || e.isInstancedMesh || e.name === "sol" || e.renderOrder || Array.isArray(e.material)) continue; const k = e.material.uuid + e.castShadow + e.receiveShadow; (lots.get(k) || lots.set(k, []).get(k)).push(e); } };
    voir(racine);
    for (const l of lots.values()) { if (l.length < 2) continue;
      const G = l.map((e) => { const g = new BufferGeometry(), s = e.geometry; for (const a of ["position", "normal", "uv"]) g.setAttribute(a, s.attributes[a] ? s.attributes[a].clone() : new Float32BufferAttribute(new Float32Array(s.attributes.position.count * 2), 2)); const n = s.attributes.position.count; g.setIndex(s.index ? Array.from(s.index.array) : Array.from({ length: n }, (_, i) => i)); g.applyMatrix4(new Matrix4().multiplyMatrices(inv, e.matrixWorld)); return g; });
      const m = new Mesh(mergeGeometries(G), l[0].material); m.castShadow = l[0].castShadow; m.receiveShadow = l[0].receiveShadow; for (const e of l) { e.geometry.dispose(); e.parent.remove(e); if (e.children.length) racine.add(...e.children); } racine.add(m); }
    dedans.forEach(fusionner);
  }
  fusionner(ile); fanions(zones);
  const charge = Promise.all([nature().catch((e) => console.warn("nature", e)), ...attente]).then(() => { if (mort) return; if (niveau >= 2) alleger(); for (const k in envs) delete envs[k]; neuf = true; ambiance2(nomAmb); R.shadowMap.needsUpdate = true; pret?.(); });
  // Ombres de contact, halo des lumières, couleurs et léger vignettage.
  const compo = new EffectComposer(R), ao = new N8AOPass(S, cam, 1, 1), halo = new UnrealBloomPass(new Vector2(1, 1), 0.12, 0.5, 0.95);
  Object.assign(ao.configuration, { aoRadius: 0.5, distanceFalloff: 0.5, intensity: 1.9, gammaCorrection: false, halfRes: petit, transparencyAware: false });
  ao.configuration.color = C("#0a1420"); ao.setQualityMode(petit ? "Performance" : "Medium");
  const etalon = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uN: uC.uNuit }, vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uN; void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.10); c=mix(c,c*c*(3.-2.*c),.22); c*=mix(vec3(.97,1.,1.05),vec3(1.04,1.01,.96),smoothstep(.15,.8,l)); float d=length((vUv-.5)*vec2(1.05,.95)); c*=1.-.26*smoothstep(.42,.86,d); gl_FragColor=vec4(c,1.); }` });
  const lissage = new SMAAPass(1, 1);
  compo.addPass(ao); compo.addPass(halo); compo.addPass(new OutputPass()); compo.addPass(etalon); compo.addPass(lissage);
  let leger = niveau >= 3; // vrai si l'appareil est lent : rendu direct, sans post-traitement
  const POIDS = { jour: [1, 0, 0], soir: [0, 1, 0], nuit: [0, 0, 1] };
  { const az = (n) => Math.atan2(AMBIANCES[n].soleil[2], AMBIANCES[n].soleil[0]) / TAU + 0.5; uC.uRot.value.set(0.5947 - az("jour"), 0.6045 - az("soir")); }
  let but = { ...AMBIANCES.jour, w: POIDS.jour }, neuf = true, nomAmb = "jour";
  function ambiance2(nom) {
    nomAmb = nom;
    but = { ...AMBIANCES[nom], w: POIDS[nom] };
    ambiance2.t = neuf ? 99 : 0;
    neuf = false;
  }
  function fondre(dt) {
    if (ambiance2.t > 3) {
      if (ambiance2.t !== 99) return;
    }
    const k = ambiance2.t === 99 ? 1 : Math.min(1, dt * 2.6), fin = ambiance2.t === 99 || ambiance2.t + dt > 3;
    ambiance2.t = ambiance2.t === 99 ? 100 : ambiance2.t + dt;
    const kk = fin ? 1 : k, B = but;
    uC.uW.value.lerp(V3(...B.w), kk);
    uC.uHz.value.lerp(C(B.hz), kk);
    uC.uZe.value.lerp(C(B.ze), kk);
    uC.uNu.value.lerp(C(B.nu), kk);
    uC.uCs.value.lerp(C(B.cs), kk);
    uC.uSo.value.lerp(V3(...B.soleil), kk).normalize();
    eau.uniforms.uFond.value.lerp(C(B.fond), kk);
    eau.uniforms.uLag.value.lerp(C(B.lag), kk);
    uC.uNuit.value = E.nuit = va(E.nuit, B.nuit, kk); drap.forEach((d) => { d.t.material.emissiveIntensity = E.nuit * 0.22; }); // drapeaux lisibles la nuit
    uJour.value = Math.max(0, 1 - E.nuit * 1.05);
    halo.strength = 0.12 + E.nuit * 0.2;
    soleil.color.lerp(C(B.cs), kk);
    soleil.intensity = va(soleil.intensity, B.is, kk);
    S.environmentIntensity = va(S.environmentIntensity, B.env, kk);
    R.toneMappingExposure = va(R.toneMappingExposure, B.exp, kk);
    S.fog.color.copy(uC.uHz.value);
    soleil.position.copy(uC.uSo.value).multiplyScalar(22);
    R.shadowMap.needsUpdate = true;
    for (const [m, i] of lampes) m.emissiveIntensity = E.nuit * i;
    for (const [p, i] of lumieres) p.intensity = E.nuit * i;
    halos.forEach((h3) => {
      h3.material.opacity = E.nuit * 0.3;
    });
    if (fin) {
      envs[B.hz]?.dispose?.();
      if (!envs[B.hz]) envs[B.hz] = pm.fromScene(sEnv, 0.02).texture;
      S.environment = envs[B.hz];
    }
  }
  const vue = { large: 5.35, haut: 5, y: 0.55, inc: 0.32, ...decor.vue }; // cadrage : demi-largeur, demi-hauteur, hauteur visée, plongée
  // Téléphone tenu droit : on s'approche et on regarde de plus haut, pour que l'île remplisse l'écran.
  if (innerWidth < innerHeight * 0.8) { vue.large = Math.min(vue.large, 5.35) * 0.8; vue.inc = Math.max(vue.inc, 0.5); vue.y -= 0.35; }
  let yaw = 0.12, yawB = 0.12, inc = vue.inc, incB = vue.inc, zoom = 1, W9 = 1, H = 1, bas = 0, down = null, dernier2 = -99, actif = true, raf = 0, last2 = 0, ratio = Math.min(devicePixelRatio || 1, niveau ? 1.25 : 2), lent = 0, vus = 0;
  const taille = () => {
    W9 = canvas.clientWidth || innerWidth;
    H = canvas.clientHeight || innerHeight;
    bas = fond();
    R.setPixelRatio(ratio);
    R.setSize(W9, H, false);
    compo.setPixelRatio(ratio);
    compo.setSize(W9, H);
    cam.aspect = W9 / H;
    cam.setViewOffset(W9, H, 0, bas * 0.45, W9, H);
    cam.updateProjectionMatrix();
  };
  addEventListener("resize", () => { if (actif) taille(); }, { signal: coupe.signal });
  // Deux doigts : s'approcher ou s'éloigner.
  const doigts = new Map(), ecart = () => { const [a, b] = [...doigts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }; let pince = null;
  canvas.addEventListener("pointerdown", (e) => {
    doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (doigts.size === 2) { pince = { d: ecart(), zoom }; down = null; canvas.setPointerCapture?.(e.pointerId); return; }
    if (doigts.size > 2) return;
    down = { x: e.clientX, y: e.clientY, yaw: yawB, inc: incB, id: e.pointerId, b: false };
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (doigts.has(e.pointerId)) doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pince && doigts.size === 2) { zoom = Math.max(0.55, Math.min(1.35, pince.zoom * pince.d / Math.max(30, ecart()))); return; }
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (Math.hypot(dx, dy) > 8) down.b = true;
    if (down.b) {
      yawB = down.yaw - dx * 7e-3;
      incB = Math.max(0.12, Math.min(1.15, down.inc + dy * 5e-3));
      dernier2 = uT.value;
    }
  });
  const rayon = new Raycaster();
  canvas.addEventListener("pointerup", (e) => {
    doigts.delete(e.pointerId); if (pince) { if (!doigts.size) pince = null; down = null; return; }
    const d = down;
    down = null;
    if (!d || d.b) return;
    rayon.setFromCamera(new Vector2(e.clientX / W9 * 2 - 1, 1 - e.clientY / H * 2), cam);
    const p = new Vector3();
    if (rayon.ray.intersectSphere(new Sphere(V3(0, -1.2, 0), 4.9), p)) onPick?.();
  });
  canvas.addEventListener("pointercancel", (e) => {
    doigts.delete(e.pointerId); if (!doigts.size) pince = null;
    down = null;
  });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    zoom = Math.max(0.55, Math.min(1.35, zoom + e.deltaY * (e.deltaMode ? 0.03 : 8e-4)));
  }, { passive: false });
  charge.then(() => { vus = 0; lent = 0; });

  function image(ms) {
    if (!actif) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(image);
    const s = ms / 1e3, brut2 = last2 ? s - last2 : 0, dt = Math.min(0.05, brut2);
    last2 = s;
    uT.value += dt;
    const t = uT.value;
    if (W9 !== (canvas.clientWidth || innerWidth) || H !== (canvas.clientHeight || innerHeight)) taille();
    if (++vus > 20 && vus < 600 && mesurer) {
      lent += brut2 > 0.03 ? 1 : -0.4;
      if (lent > 40 && (!leger || ratio > 0.8)) {
        if (ratio > 1.3) ratio = 1.25; else if (!allege) alleger(); else if (!leger) leger = true; else ratio = Math.max(0.75, ratio * 0.75);
        auNiveau?.(leger ? 3 : allege ? 2 : 1);
        lent = 0;
        taille();
      }
    }
    if (!calme && !down && t - dernier2 > 6) yawB += Math.cos(t / 7) * dt * 0.035;
    yaw = va(yaw, yawB, Math.min(1, dt * 6));
    inc = va(inc, incB, Math.min(1, dt * 6));
    const tg = Math.tan(cam.fov * Math.PI / 360), D = Math.max(vue.large / (tg * cam.aspect), vue.haut / tg) * zoom, ci = V3(0, vue.y, 0.35);
    cam.position.set(ci.x + Math.sin(yaw) * Math.cos(inc) * D, ci.y + Math.sin(inc) * D, ci.z + Math.cos(yaw) * Math.cos(inc) * D);
    cam.lookAt(ci);
    dome.position.copy(cam.position);
    fondre(dt);
    barque.position.y = -0.03 + Math.sin(t * 1.3) * 0.025;
    barque.rotation.z = Math.sin(t * 1.05) * 0.045;
    barque.rotation.x = Math.sin(t * 0.8) * 0.02;
    for (const f of anims) f(t, dt, E.nuit);
    mouettes.forEach((o, i) => {
      const a = t * 0.2 + i * 1.65, r = 5.4 + i * 0.8;
      o.g.position.set(Math.cos(a) * r, 3.4 + i * 0.35 + Math.sin(t * 0.6 + i) * 0.3, Math.sin(a) * r - 1);
      o.g.rotation.set(0, -a, 0);
      o.g.rotation.z = 0.22;
      const b = Math.sin(t * 5.2 + i) * 0.42 * (0.45 + 0.55 * Math.max(0, Math.sin(t * 0.55 + i * 2))) + 0.1;
      o.a[0].rotation.z = -b;
      o.a[1].rotation.z = b;
    });
    drap.forEach((d) => {
      const p = d.t.geometry.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const x = d.o[k * 3] + 0.18;
        p.setXYZ(k, x, d.o[k * 3 + 1] - x * 0.1, Math.sin(x * 15 - t * 6 + d.i) * 0.11 * x);
      }
      p.needsUpdate = true;
      d.t.geometry.computeVertexNormals();
    });
    if (!petit && !allege && ratio >= 1 && vus % 3 === 0) R.shadowMap.needsUpdate = true;
    if (leger) R.render(S, cam); else compo.render(dt);
  }
  taille();
  ambiance2(amb);
  neuf = true;
  raf = requestAnimationFrame(image);
  // Une photo de l'île (JPEG) : sert de fond aux missions.
  function photo() {
    try {
      if (!vus) { fondre(0); taille(); }
      const g = yaw + 0.3, i = 0.2, D = Math.max(3.9 / (Math.tan(cam.fov * Math.PI / 360) * cam.aspect), (vue.haut - 0.6) / Math.tan(cam.fov * Math.PI / 360)), c = V3(0, vue.y + 0.2, 0);
      cam.clearViewOffset(); cam.position.set(c.x + Math.sin(g) * Math.cos(i) * D, c.y + Math.sin(i) * D, c.z + Math.cos(g) * Math.cos(i) * D); cam.lookAt(c); dome.position.copy(cam.position);
      R.shadowMap.needsUpdate = true;
      if (leger) R.render(S, cam); else compo.render(0);
      const im = canvas.toDataURL("image/jpeg", 0.88); taille(); return im;
    } catch { return null; }
  }
  // Triangles dessinés pour une vue (sans compter les ombres).
  function triangles() { let n = 0, d = 0; S.traverse((m) => { if (!m.isMesh || !m.visible) return; const g = m.geometry; d++; n += (g.index ? g.index.count : g.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); }); return { triangles: Math.round(n), objets: d }; }
  // Tout libérer en quittant l'île : formes, matières, textures, puis le contexte 3D.
  function detruire() {
    mort = true; actif = false; cancelAnimationFrame(raf); raf = 0; coupe.abort(); const T = new Set(), F = new Set();
    for (const s of [S, sEnv]) s.traverse((m) => { if (m.geometry) F.add(m.geometry); for (const q of [m.material || []].flat()) { for (const v of Object.values(q)) if (v?.isTexture) T.add(v); for (const u of Object.values(q.uniforms || {})) if (u.value?.isTexture) T.add(u.value); q.dispose(); } if (m.isInstancedMesh || m.isLight) m.dispose(); });
    for (const e of Object.values(sources)) { T.add(e.t); e.copies.forEach((t) => T.add(t)); } for (const t of [...T, ...F, ...Object.values(envs)]) t.dispose?.();
    pm.dispose(); for (const p of compo.passes) p.dispose?.(); compo.dispose(); R.dispose(); R.forceContextLoss(); faites = {};
  }
  // Une seule image, tout de suite (pour les contrôles) : l'ambiance est posée sans fondu.
  function dessiner(nom) { if (nom) { neuf = true; ambiance2(nom); neuf = false; } const a = actif; actif = true; image(performance.now()); cancelAnimationFrame(raf); raf = 0; actif = a; }
  return { interne: { R, S, cam, compo, dome, mer, mouettes }, charge, photo, triangles, dessiner, detruire, fanions, ambiance: ambiance2, cadrer: taille, setActive(on) {
    if (mort) return; actif = on;
    if (on) { taille(); if (!raf) { last2 = 0; vus = 0; raf = requestAnimationFrame(image); } }
  } };
}

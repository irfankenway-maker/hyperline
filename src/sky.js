import * as THREE from 'three';

// One palette per kind of sky, in sRGB: horizon/low/mid away from and towards the sun, then zenith.
// The palette number travels in the red channel of the fog colour, so every fogged material follows along.
export const SKIES = [
  // 0 coast, sunset
  { sun: [.55, .085, -.8], light: [.6, .48, -.62], cols: [[.66,.44,.56],[1,.74,.40],[.56,.38,.60],[.98,.50,.36],[.34,.29,.56],[.66,.31,.50],[.14,.15,.38]], cloud: [[.62,.22,.36],[1,.55,.28]], glow: [1,.5,.18], stars: .5, size: .055,
    sunL: ['#ffbf85', 3.0], hemi: ['#a99ae0', '#b8705a', 1.8], fog: .00085, bake: [[1.85, 1.16, .70], [.48, .40, .64], [.28, .15, .13]], dark: 0 },
  // 1 coast, noon
  { sun: [-.45, .55, -1], light: [-.5, .8, -.4], cols: [[.72,.88,.90],[.98,.96,.86],[.52,.79,.88],[.68,.86,.90],[.25,.58,.82],[.34,.64,.84],[.08,.32,.66]], cloud: [[.95,.97,1],[1,.97,.90]], glow: [1,.85,.55], stars: 0, size: .034,
    sunL: ['#fff2d4', 3.2], hemi: ['#9fd4f2', '#8f9a80', 1.9], fog: .00062, bake: [[1.5, 1.34, 1.02], [.40, .55, .68], [.18, .2, .16]], dark: 0 },
  // 2 city, night
  { sun: [-.4, .30, -1], light: [-.5, .8, -.5], cols: [[.30,.17,.36],[.62,.26,.40],[.17,.13,.32],[.34,.17,.38],[.07,.08,.24],[.11,.09,.27],[.02,.03,.11]], cloud: [[.20,.12,.30],[.46,.24,.44]], glow: [.30,.34,.55], stars: 1.2, size: .026,
    sunL: ['#9fb4ff', 1.5], hemi: ['#7a6cc0', '#6a3a68', 1.5], fog: .00095, bake: [[.34, .40, .66], [.17, .16, .36], [.16, .08, .16]], dark: 1 },
  // 3 mountain, early morning
  { sun: [.5, .13, -1], light: [.62, .52, -.58], cols: [[.62,.72,.86],[1,.85,.72],[.55,.62,.85],[.96,.72,.70],[.34,.46,.76],[.56,.54,.78],[.12,.22,.50]], cloud: [[.70,.68,.88],[1,.76,.68]], glow: [1,.66,.42], stars: .2, size: .046,
    sunL: ['#ffdcb8', 3.0], hemi: ['#a9c0f0', '#9a8a90', 1.9], fog: .00075, bake: [[1.42, 1.06, .80], [.40, .48, .76], [.18, .16, .2]], dark: 0 },
  // 4 mountain, violet dusk
  { sun: [-.5, .055, -1], light: [-.55, .5, -.65], cols: [[.36,.26,.48],[1,.52,.40],[.26,.20,.44],[.78,.30,.46],[.13,.12,.32],[.34,.17,.42],[.04,.05,.17]], cloud: [[.30,.14,.34],[.98,.40,.36]], glow: [1,.38,.25], stars: 1, size: .055,
    sunL: ['#ff9a78', 2.3], hemi: ['#7a78d0', '#7a3f70', 1.8], fog: .00085, bake: [[1.15, .58, .52], [.30, .27, .54], [.16, .09, .16]], dark: .6 },
  // 5 city, last light
  { sun: [.5, .05, -1], light: [.55, .5, -.65], cols: [[.50,.32,.52],[1,.56,.34],[.38,.25,.50],[.92,.36,.40],[.20,.16,.42],[.46,.21,.46],[.06,.07,.24]], cloud: [[.44,.18,.38],[1,.46,.30]], glow: [1,.42,.2], stars: .8, size: .055,
    sunL: ['#ffa070', 2.2], hemi: ['#8a80d8', '#8a4a70', 1.8], fog: .0008, bake: [[1.05, .56, .44], [.32, .27, .54], [.2, .10, .16]], dark: .75 },
  // 6 Tokyo, deep night with the city glowing from below
  { sun: [.3, .42, -1], light: [.45, .8, -.5], cols: [[.36,.14,.40],[.52,.18,.44],[.15,.11,.34],[.22,.12,.40],[.05,.06,.24],[.07,.07,.28],[.01,.02,.10]], cloud: [[.24,.10,.34],[.44,.16,.46]], glow: [.45,.40,.62], stars: .8, size: .03,
    sunL: ['#a8b0ff', 1.6], hemi: ['#8a62d8', '#8a2f78', 1.7], fog: .0009, bake: [[.30, .34, .66], [.20, .14, .42], [.24, .07, .22]], dark: 1 },
  // 7 Tokyo, dusk
  { sun: [.62, .07, -1], light: [.6, .5, -.6], cols: [[.58,.34,.56],[1,.60,.44],[.40,.27,.56],[.98,.42,.46],[.18,.18,.48],[.48,.24,.54],[.05,.08,.30]], cloud: [[.50,.20,.44],[1,.52,.42]], glow: [1,.44,.3], stars: .6, size: .06,
    sunL: ['#ffa088', 2.3], hemi: ['#9484e0', '#94487c', 1.8], fog: .0008, bake: [[1.05, .56, .50], [.34, .28, .58], [.22, .10, .20]], dark: .7 },
  // 8 Fuji, clear spring morning
  { sun: [-.75, .34, -.8], light: [-.58, .66, .30], cols: [[.80,.88,.94],[1,.93,.88],[.62,.80,.93],[.90,.86,.92],[.34,.60,.88],[.48,.66,.90],[.12,.34,.70]], cloud: [[.96,.96,1],[1,.94,.94]], glow: [1,.82,.70], stars: 0, size: .036,
    sunL: ['#fff0dc', 3.1], hemi: ['#b4d4f6', '#a89a90', 2], fog: .0006, bake: [[1.44, 1.28, 1.06], [.42, .52, .68], [.2, .2, .17]], dark: 0 },
  // 9 Fuji, red evening
  { sun: [-.62, .075, -.9], light: [-.56, .5, .35], cols: [[.62,.42,.58],[1,.66,.44],[.48,.34,.60],[1,.46,.42],[.26,.22,.52],[.62,.28,.52],[.09,.11,.36]], cloud: [[.62,.24,.42],[1,.52,.38]], glow: [1,.46,.24], stars: .5, size: .06,
    sunL: ['#ffae84', 2.9], hemi: ['#a496e4', '#b0687a', 1.8], fog: .0007, bake: [[1.6, .88, .66], [.42, .34, .62], [.24, .13, .16]], dark: .2 },
  // 10 Haruna, golden autumn afternoon
  { sun: [.7, .20, -.9], light: [.64, .50, -.5], cols: [[.82,.76,.72],[1,.88,.62],[.64,.68,.78],[1,.80,.58],[.38,.52,.78],[.62,.62,.74],[.14,.28,.58]], cloud: [[.86,.80,.84],[1,.86,.66]], glow: [1,.74,.36], stars: 0, size: .046,
    sunL: ['#ffdca4', 3.2], hemi: ['#b8c4ea', '#a0785a', 1.8], fog: .00075, bake: [[1.6, 1.12, .70], [.38, .42, .58], [.24, .16, .12]], dark: 0 },
  // 11 Haruna, full moon
  { sun: [-.35, .26, -1], light: [-.5, .62, -.55], cols: [[.16,.22,.40],[.34,.38,.58],[.10,.14,.32],[.20,.24,.46],[.04,.07,.22],[.08,.11,.30],[.01,.02,.10]], cloud: [[.14,.17,.34],[.36,.40,.62]], glow: [.42,.48,.66], stars: 1.4, size: .062,
    sunL: ['#b4c8ff', 2.0], hemi: ['#6a7cc8', '#3a3a5a', 1.6], fog: .00085, bake: [[.52, .62, .98], [.15, .18, .38], [.10, .08, .12]], dark: .85 },
];
for (const s of SKIES) { s.SUN = new THREE.Vector3(...s.sun).normalize(); s.LIGHT = new THREE.Vector3(...s.light).normalize(); }
// three converts the fog colour to sRGB on its way to the shader, so the number is stored the other way round
export const setFogSky = (fog, i) => { fog.color.r = ((i + .5 + .055) / 1.055) ** 2.4; fog.density = SKIES[i].fog; };

const g3 = (a) => `vec3(${a.map((x) => x.toFixed(4)).join(',')})`;
const pick = (type, f) => SKIES.map((s, i) => (i < SKIES.length - 1 ? `P < ${i + 1}.0 ? ${f(s)} : ` : f(s))).join('');
export const SKY_GLSL = /* glsl */ `
vec3 saSun(float P){ return ${pick('vec3', (s) => g3(s.SUN.toArray()))}; }
vec3 saSkyBase(vec3 d, float P){
  float h = clamp(d.y, 0.0, 1.0);
  float az = dot(normalize(d.xz + 1e-5), normalize(saSun(P).xz)) * 0.5 + 0.5;
  float a2 = az * az;
  vec3 h0, h1, l0, l1, m0, m1, top;
  ${SKIES.map((s, i) => `${i ? 'else ' : ''}${i < SKIES.length - 1 ? `if (P < ${i + 1}.0) ` : ''}{ h0=${g3(s.cols[0])}; h1=${g3(s.cols[1])}; l0=${g3(s.cols[2])}; l1=${g3(s.cols[3])}; m0=${g3(s.cols[4])}; m1=${g3(s.cols[5])}; top=${g3(s.cols[6])}; }`).join('\n  ')}
  vec3 c = mix(mix(h0, h1, a2), mix(l0, l1, a2), smoothstep(0.0, 0.13, h));
  c = mix(c, mix(m0, m1, a2), smoothstep(0.08, 0.36, h));
  c = mix(c, top, smoothstep(0.26, 0.85, h));
  return pow(c, vec3(2.2));
}
`;

// Fog takes the colour of the sky behind it, so terrain melts into the sunset in every direction.
export function installFog() {
  THREE.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG
    varying vec3 vFogDir;
  #endif`;
  THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG
    vFogDir = transpose(mat3(viewMatrix)) * mvPosition.xyz;
  #endif`;
  THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
    varying vec3 vFogDir;
    uniform vec3 fogColor;
    uniform float fogDensity;
    ${SKY_GLSL}
  #endif`;
  THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
    float fogD = length(vFogDir);
    float fogK = fogD * fogDensity;
    float fogFactor = 1.0 - exp(-fogK * fogK);
    vec3 fd = vFogDir / max(fogD, 0.001);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, saSkyBase(vec3(fd.x, max(fd.y, 0.0), fd.z), fogColor.r), fogFactor);
  #endif`;
}

export function makeSky() {
  const geo = new THREE.IcosahedronGeometry(1, 4);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { t: { value: 0 }, P: { value: .5 }, cA: { value: new THREE.Vector3() }, cB: { value: new THREE.Vector3() }, gl: { value: new THREE.Vector3() }, st: { value: 1 }, sz: { value: .05 } },
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `
      varying vec3 vD; uniform float t, P, st, sz; uniform vec3 cA, cB, gl;
      ${SKY_GLSL}
      float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
      float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ return ns(p)*0.55 + ns(p*2.1+7.0)*0.28 + ns(p*4.3+3.0)*0.17; }
      void main(){
        vec3 d = normalize(vD);
        vec3 c = saSkyBase(d, P);
        vec3 S = saSun(P);
        float sd = dot(d, S);
        float ang = acos(clamp(sd, -1.0, 1.0));
        // painted cirrus, lit from beneath by the sun
        vec2 uv = d.xz / (max(d.y, 0.0) + 0.16);
        float cl = fbm(uv * vec2(0.9, 2.6) + vec2(t*0.004, 0.0));
        float band = smoothstep(0.50, 0.74, cl) * smoothstep(0.02, 0.14, d.y) * (1.0 - smoothstep(0.45, 0.9, d.y));
        vec3 lit = mix(cA, cB, smoothstep(-0.4, 1.0, sd));
        c = mix(c, lit, band * 0.6);
        // stars
        vec2 su = d.xz / (d.y + 0.35) * 60.0;
        float str = step(0.985, hash(floor(su))) * (1.0 - smoothstep(0.05, 0.3, length(fract(su)-0.5)));
        c += str * smoothstep(0.42 - st*0.2, 0.85, d.y) * (1.0 - band) * st;
        // sun: disc and layered glow
        c += gl * exp(-ang*5.0) * 0.55;
        c += (gl*0.8+vec3(0.2,0.2,0.1)) * exp(-ang*17.0) * 0.8;
        c = mix(c, vec3(1.0,0.93,0.72), 1.0 - smoothstep(sz, sz*1.08, ang));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.setSky = (i) => { const s = SKIES[i], u = mat.uniforms; u.P.value = i + .5; u.cA.value.set(...s.cloud[0]); u.cB.value.set(...s.cloud[1]); u.gl.value.set(...s.glow); u.st.value = s.stars; u.sz.value = s.size; };
  m.frustumCulled = false; m.renderOrder = -10;
  return m;
}

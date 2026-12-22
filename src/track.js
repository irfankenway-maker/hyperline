// The road: a closed smooth curve sampled every few metres, with the fast line and safe speeds worked out in advance.
import * as THREE from 'three';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export const ROUTES = {
  city: { half: 8, pts: [[0,300,0],[0,150,0],[0,-50,0],[0,-240,0],[24,-335,0],[110,-384,0],[250,-388,0],[352,-352,0],[396,-262,1],[392,-150,4],[430,-56,8],[520,-28,11.5],[610,-20,13],[690,30,13],[708,120,12],[640,192,10],[548,172,7],[514,84,3],[512,-20,1],[542,-128,0],[630,-172,0],[726,-136,0],[776,-30,0],[778,90,0],[738,206,1],[640,276,4],[520,290,7],[420,268,10],[300,250,12],[150,232,12.5],[0,222,12.5],[-110,240,11],[-176,322,8],[-164,424,4],[-84,488,1],[-14,440,0]] },
  coast: { half: 7.5, pts: [[-600,20,11],[-450,44,10],[-300,4,12],[-170,-16,14],[-60,40,16],[60,92,15],[200,62,11],[320,-10,12],[450,0,17],[580,62,22],[704,46,26],[780,-44,31],[758,-150,37],[660,-206,43],[540,-198,49],[430,-256,53],[320,-338,55],[180,-330,52],[60,-258,48],[-60,-250,45],[-150,-180,41],[-176,-60,36],[-170,70,31],[-220,170,28],[-330,186,26],[-404,104,24],[-420,-20,23],[-436,-140,22],[-500,-240,20],[-600,-280,18],[-700,-250,16],[-748,-150,13],[-708,-36,11]], over: [[-176,-40],[-420,-10]] },
  pass: { half: 7, pts: [[0,400,20],[0,250,22],[20,100,29],[80,-20,38],[180,-84,45],[300,-72,53],[380,10,61],[372,118,68],[424,212,75],[530,222,83],[592,130,90],[572,10,96],[604,-110,102],[560,-232,104],[440,-282,102],[300,-258,99],[180,-292,95],[60,-362,91],[-80,-350,86],[-180,-262,80],[-296,-226,75],[-392,-160,71],[-392,-46,66.5],[-300,8,62.5],[-206,-46,58.5],[-208,-156,54.5],[-300,-206,50.5],[-388,-150,46.5],[-386,-40,42.5],[-344,80,37],[-262,170,31],[-200,272,26],[-222,382,23],[-162,482,20],[-60,490,19]] },
  // Japan: up from the streets of Shibuya onto the expressway and over the bay; round the lake below Fuji; up and down Mount Haruna
  tokyo: { half: 8, pts: [[0,300,0],[0,150,0],[0,0,0],[4,-130,2],[50,-240,7],[160,-296,12],[290,-284,15],[390,-222,17],[490,-196,18],[600,-216,19],[710,-190,20],[776,-90,20],[766,30,18.5],[676,96,16.5],[576,60,14.5],[556,-40,12],[636,-104,10],[722,-50,8],[730,90,7],[664,196,8],[540,226,10],[400,226,12],[250,236,13],[110,236,13],[0,232,13],[-116,250,11],[-176,340,7],[-150,436,3],[-66,478,0],[-10,420,0]] },
  fuji: { half: 7.5, pts: [[0,400,9],[0,250,9],[0,100,9],[-34,-50,8],[-24,-176,7],[66,-262,6],[190,-284,6],[320,-256,7],[440,-284,8],[560,-262,10],[636,-170,13],[602,-60,17],[494,-40,21],[442,-126,24.5],[506,-206,27],[620,-206,29],[736,-190,31],[790,-90,33],[750,30,35],[640,90,37],[572,184,38],[556,292,38],[456,340,36],[356,296,31],[286,196,30],[186,164,30.5],[90,176,31],[0,186,31],[-100,206,29.5],[-176,290,24.5],[-170,400,17],[-94,480,11],[-14,466,9.6]] },
  haruna: { half: 7, pts: [[0,430,20],[0,290,22],[0,150,26],[36,30,33],[136,-24,40],[240,14,46],[332,-44,52],[306,-146,58],[190,-160,63],[96,-232,69],[150,-326,75],[282,-306,81],[400,-262,87],[506,-318,92],[612,-276,97],[626,-160,101],[536,-78,102],[488,30,98],[566,132,91],[542,240,83],[430,262,75],[330,196,68],[232,252,60],[116,236,52],[0,224,46],[-110,230,41],[-196,300,36],[-184,396,31],[-150,486,26],[-70,530,22],[-8,496,20.5]], over: [[90,234],[-90,227]] },
  // brand-new country: a valley of dinosaurs under a volcano, and a red canyon with a road on every level
  dino: { half: 8, pts: [[0,360,12],[0,220,12],[0,80,13],[-30,-60,15],[-120,-160,17],[-250,-190,19],[-370,-130,22],[-420,-10,26],[-380,110,30],[-270,160,34],[-150,130,37],[0,96,39],[130,60,41],[250,-10,44],[330,-120,48],[440,-190,52],[570,-180,54],[660,-90,52],[668,40,47],[590,130,42],[476,120,38],[410,20,34],[414,-110,30],[360,-236,26],[240,-300,22],[110,-290,20],[60,-190,19],[130,-90,20],[220,20,22],[290,140,23],[400,240,23],[420,360,21],[330,450,18],[190,470,15],[70,470,13]], over: [[-80,122],[80,76]] },
  canyon: { half: 8, pts: [[0,420,60],[0,280,60],[0,130,60],[0,-20,59],[40,-150,56],[150,-220,52],[280,-200,47],[380,-110,41],[400,20,34],[330,130,27],[210,170,20],[90,130,14],[-30,60,10],[-160,40,8],[-280,90,8],[-400,60,10],[-470,-50,14],[-440,-180,20],[-320,-250,26],[-190,-240,31],[-90,-320,36],[40,-390,41],[200,-400,46],[350,-370,51],[490,-300,56],[570,-190,60],[576,-50,63],[490,50,65],[360,70,66],[230,60,66],[130,120,66],[96,240,65],[104,400,63],[98,520,61.5],[48,576,61],[4,520,60]], over: [[0,170],[0,-10],[500,40],[118,140]] },
};

export function buildTrack(id, reverse = false) {
  const R = ROUTES[id], P = R.pts.map(([x, z, y]) => new THREE.Vector3(x, y, z)); if (reverse) P.reverse();
  const c = new THREE.CatmullRomCurve3(P, true, 'centripetal'); c.arcLengthDivisions = 2400; const len = c.getLength(), n = Math.round(len / 5), step = len / n, half = R.half;
  const T = { id, reverse, n, step, len, half, wall: half + 1.3, pos: [], tan: [], right: [], y: new Float32Array(n), k: new Float32Array(n) };
  const u0 = reverse ? 0 : 0; for (let i = 0; i < n; i++) { const u = (u0 + i / n) % 1; T.pos.push(c.getPointAt(u)); }
  for (let r = 0; r < 6; r++) { const y = T.pos.map((p) => p.y); T.pos.forEach((p, i) => (p.y = (y[(i + n - 1) % n] + y[i] * 2 + y[(i + 1) % n]) / 4)); }
  for (let i = 0; i < n; i++) { const a = T.pos[(i + n - 1) % n], b = T.pos[(i + 1) % n], t = b.clone().sub(a).normalize(); T.tan.push(t); T.right.push(new THREE.Vector3(-t.z, 0, t.x).normalize()); T.y[i] = T.pos[i].y; }
  const head = T.tan.map((t) => Math.atan2(t.x, -t.z)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)); T.head = head;
  const k0 = head.map((h, i) => wrap(head[(i + 1) % n] - head[(i + n - 1) % n]) / (2 * step)); for (let i = 0; i < n; i++) { let s = 0; for (let j = -2; j <= 2; j++) s += k0[(i + j + n) % n]; T.k[i] = s / 5; }   // + bends right
  // the fast line: an elastic band pulled tight between the kerbs
  const o = new Float32Array(n), lim = half - 1.9; for (const [st, it] of [[6, 220], [3, 160], [1, 120]]) for (let q = 0; q < it; q++) for (let i = 0; i < n; i++) { const a = (i + n - st) % n, b = (i + st) % n, pa = T.pos[a], pb = T.pos[b], p = T.pos[i], r = T.right[i]; const mx = (pa.x + T.right[a].x * o[a] + pb.x + T.right[b].x * o[b]) / 2 - p.x, mz = (pa.z + T.right[a].z * o[a] + pb.z + T.right[b].z * o[b]) / 2 - p.z; o[i] += ((mx * r.x + mz * r.z) - o[i]) * .8; o[i] = clamp(o[i], -lim, lim); }
  T.line = o; const L = T.pos.map((p, i) => [p.x + T.right[i].x * o[i], p.z + T.right[i].z * o[i]]), rad = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = L[(i + n - 3) % n], b = L[i], d = L[(i + 3) % n], h1 = Math.atan2(b[0] - a[0], -(b[1] - a[1])), h2 = Math.atan2(d[0] - b[0], -(d[1] - b[1])), ds = (Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(d[0] - b[0], d[1] - b[1])) / 2; rad[i] = Math.abs(wrap(h2 - h1)) / ds; }
  T.curv = rad.map((_, i) => { let m = 0; for (let j = -1; j <= 1; j++) m += rad[(i + j + n) % n]; return m / 3; });
  // safe speed for a given grip, braking included
  T.safe = (lat, brake, top) => { const v = new Float32Array(n); for (let i = 0; i < n; i++) v[i] = Math.min(top, Math.sqrt(lat / Math.max(1e-4, T.curv[i]))); for (let q = 0; q < 2; q++) for (let i = n - 1; i >= 0; i--) { const w = v[(i + 1) % n]; v[i] = Math.min(v[i], Math.sqrt(w * w + 2 * brake * step)); } return v; };
  // where the road runs over itself (or over a gap): there it is a deck on legs, and the ground belongs to whatever is below
  T.deck = new Uint8Array(n); T.under = new Uint8Array(n); const D0 = new Uint8Array(n), wide = (half * 2 + 13) ** 2; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const g = Math.abs(i - j); if (Math.min(g, n - g) < 14) continue; const h = T.y[i] - T.y[j]; if (h > 5 && (T.pos[i].x - T.pos[j].x) ** 2 + (T.pos[i].z - T.pos[j].z) ** 2 < wide) { D0[i] = 1; T.under[j] = 1; } }
  T.nearest = (x, z, ground = false) => { let b = 0, m = 1e9; for (let i = 0; i < n; i++) { if (ground && T.deck[i]) continue; const d = (T.pos[i].x - x) ** 2 + (T.pos[i].z - z) ** 2; if (d < m) { m = d; b = i; } } return [b, Math.sqrt(m)]; };
  for (let k = 0; k + 1 < (R.over?.length ?? 0); k += 2) { let a = T.nearest(...R.over[k])[0], b = T.nearest(...R.over[k + 1])[0]; if (reverse) [a, b] = [b, a]; for (let i = a; i !== b; i = (i + 1) % n) D0[i] = 1; }
  for (let i = 0; i < n; i++) if (D0[i]) for (let j = -6; j <= 6; j++) T.deck[(i + j + n) % n] = 1; T.decks = T.deck.some((q) => q);
  T.shade = new Uint8Array(n); for (let i = 0; i < n; i++) if (T.under[i]) for (let j = 0; j < n; j++) if (T.deck[j] && T.y[j] - T.y[i] > 5 && (T.pos[i].x - T.pos[j].x) ** 2 + (T.pos[i].z - T.pos[j].z) ** 2 < (half + 2) ** 2) { T.shade[i] = 1; break; }
  { const U = T.under.slice(); for (let i = 0; i < n; i++) if (U[i]) for (let j = -3; j <= 3; j++) T.under[(i + j + n) % n] = 1; }
  const v = new THREE.Vector3();
  // Where is (x, z) on the road? hint = last known index. Returns distance along, sideways offset and height.
  T.locate = (x, z, hint, out) => {
    let i = hint, b = 1e9, bi = hint; for (let j = -8; j <= 8; j++) { const q = (hint + j + n) % n, d = (T.pos[q].x - x) ** 2 + (T.pos[q].z - z) ** 2; if (d < b) { b = d; bi = q; } } i = bi;
    let f = ((x - T.pos[i].x) * T.tan[i].x + (z - T.pos[i].z) * T.tan[i].z) / step; if (f < 0) { i = (i + n - 1) % n; f = clamp(1 + f, 0, 1); } f = clamp(f, 0, 1); const j = (i + 1) % n;
    const px = T.pos[i].x + (T.pos[j].x - T.pos[i].x) * f, pz = T.pos[i].z + (T.pos[j].z - T.pos[i].z) * f, rx = T.right[i].x + (T.right[j].x - T.right[i].x) * f, rz = T.right[i].z + (T.right[j].z - T.right[i].z) * f;
    out.i = bi; out.s = (i + f) * step; out.lat = (x - px) * rx + (z - pz) * rz; out.y = T.y[i] + (T.y[j] - T.y[i]) * f; out.slope = (T.y[j] - T.y[i]) / step; out.head = head[i] + wrap(head[j] - head[i]) * f; out.k = T.k[i] + (T.k[j] - T.k[i]) * f; return out;
  };
  T.at = (s, lat, out = v) => { s = ((s % len) + len) % len; const q = s / step, i = Math.floor(q) % n, f = q - Math.floor(q), j = (i + 1) % n, a = T.pos[i], b = T.pos[j], ra = T.right[i], rb = T.right[j]; out.set(a.x + (b.x - a.x) * f + (ra.x + (rb.x - ra.x) * f) * lat, T.y[i] + (T.y[j] - T.y[i]) * f, a.z + (b.z - a.z) * f + (ra.z + (rb.z - ra.z) * f) * lat); return out; };
  T.val = (arr, s) => { s = ((s % len) + len) % len; const q = s / step, i = Math.floor(q) % n, f = q - Math.floor(q); return arr[i] + (arr[(i + 1) % n] - arr[i]) * f; };
  T.headAt = (s) => { s = ((s % len) + len) % len; const q = s / step, i = Math.floor(q) % n, f = q - Math.floor(q); return head[i] + wrap(head[(i + 1) % n] - head[i]) * f; };
  return T;
}

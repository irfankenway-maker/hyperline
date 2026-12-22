// The road: a closed smooth curve sampled every few metres, with the fast line and safe speeds worked out in advance.
import * as THREE from 'three';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export const ROUTES = {
  city: { half: 8, pts: [[0,300,0],[0,150,0],[0,-50,0],[0,-240,0],[24,-335,0],[110,-384,0],[250,-388,0],[352,-352,0],[396,-262,0],[392,-150,2],[430,-50,6],[530,-4,10],[640,-14,8],[722,44,3],[736,160,0],[684,258,0],[565,296,0],[440,288,0],[345,330,0],[300,425,0],[208,496,0],[92,492,0],[20,420,0]] },
  coast: { half: 7.5, pts: [[-600,20,11],[-450,44,10],[-300,4,12],[-170,-16,15],[-60,40,17],[60,92,15],[200,62,11],[320,-10,12],[450,0,17],[580,62,22],[704,46,26],[780,-44,31],[758,-150,37],[660,-206,43],[540,-198,49],[430,-256,53],[320,-338,55],[180,-330,50],[60,-258,45],[-70,-266,43],[-190,-340,41],[-330,-352,34],[-450,-290,27],[-560,-298,22],[-680,-258,17],[-744,-150,13],[-708,-36,11]] },
  pass: { half: 7, pts: [[0,400,20],[0,250,22],[20,100,29],[80,-20,38],[180,-84,45],[300,-72,53],[380,10,61],[372,118,68],[424,212,75],[530,222,83],[592,130,90],[572,10,96],[604,-110,102],[560,-232,104],[440,-282,100],[300,-258,93],[180,-292,85],[60,-362,77],[-80,-362,69],[-182,-290,61],[-196,-170,54],[-282,-88,47],[-362,4,40],[-340,122,34],[-232,172,30],[-190,272,26],[-222,382,23],[-162,482,20],[-60,490,19]] },
  // Japan: up from the streets of Shibuya onto the expressway and over the bay; round the lake below Fuji; up and down Mount Haruna
  tokyo: { half: 8, pts: [[0,300,0],[0,150,0],[0,0,0],[4,-130,2],[50,-240,7],[160,-296,11],[290,-284,13],[390,-222,14],[490,-196,14],[600,-216,14],[700,-184,14],[744,-84,14],[708,20,14],[612,78,13],[500,92,12],[424,156,10],[434,256,6],[500,336,3],[474,436,0],[370,474,0],[240,446,0],[130,456,0],[34,410,0]] },
  fuji: { half: 7.5, pts: [[0,400,9],[0,250,9],[0,100,9],[-34,-50,8],[-24,-176,7],[66,-262,6],[190,-284,6],[320,-256,7],[440,-284,7],[560,-268,9],[634,-180,13],[612,-70,19],[524,-4,25],[502,92,31],[570,184,36],[556,292,38],[456,340,36],[356,296,31],[286,196,26],[186,178,22],[132,274,19],[174,390,16],[136,488,12],[40,500,10]] },
  haruna: { half: 7, pts: [[0,430,20],[0,290,22],[0,150,26],[36,30,33],[136,-24,40],[240,14,46],[332,-44,52],[306,-146,58],[190,-160,63],[96,-232,69],[150,-326,75],[282,-306,81],[400,-262,87],[506,-318,92],[612,-276,97],[626,-160,101],[536,-78,102],[488,30,98],[566,132,91],[542,240,83],[430,262,75],[330,196,67],[232,252,58],[290,372,49],[250,484,38],[140,522,29],[44,512,23]] },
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
  const v = new THREE.Vector3();
  T.nearest = (x, z) => { let b = 0, m = 1e9; for (let i = 0; i < n; i++) { const d = (T.pos[i].x - x) ** 2 + (T.pos[i].z - z) ** 2; if (d < m) { m = d; b = i; } } return [b, Math.sqrt(m)]; };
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

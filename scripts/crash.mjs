// Forces awkward contacts and measures how long you stay caught. node scripts/crash.mjs   (needs npm run dev or preview)
import { launch, URL_, BOT } from './pw.mjs'; const b = await launch(), p = await b.newPage({ viewport: { width: 416, height: 192 } }), errs = []; p.on('pageerror', (e) => errs.push(e.stack.slice(0, 500)));
await p.goto(URL_ + '/?debug'); await p.waitForFunction(() => window.hl, null, { timeout: 60000 }); await p.evaluate(BOT);
const r = await p.evaluate(async () => {
  const S = hl.save, out = {}; S.car = 'supra'; const g = hl.game, I = hl.input;
  // touching: footprints closer than 15 cm, seen from outside so any solver can be judged
  const touch = (a, c) => { const T = hl.world.track; let ds = c.s - a.s; if (ds > T.len / 2) ds -= T.len; if (ds < -T.len / 2) ds += T.len; return Math.abs(ds) < (a.u.L + c.u.L) / 2 + .1 && Math.abs(c.lat - a.lat) < (a.u.W + c.u.W) / 2 + .1 && Math.abs(a.h - c.h) < 1.1; };
  const deep = (a, c) => { const T = hl.world.track; let ds = c.s - a.s; if (ds > T.len / 2) ds -= T.len; if (ds < -T.len / 2) ds += T.len; return Math.min((a.u.L + c.u.L) / 2 - Math.abs(ds), (a.u.W + c.u.W) / 2 - Math.abs(c.lat - a.lat)); };
  const run = async (name, set, ctl, secs = 6, id = 'c1') => { await hl.race(hl.EVENTS.find((e) => e.id === id)); g.count = 0; g.time = 5; const me = g.me, f = g.cars.filter((c) => c.ai), T = hl.world.track; g.arcade.on = false; const put = (c, s, lat, v) => { c.s = (s + T.len) % T.len; c.lat = lat; g.place(c); c.prog = s; c.v = v; c.vl = 0; c.slip = 0; c.nitro = 0; }; I.gas = true; I.x = 0; I.brake = I.nitro = I.item = false; set(put, me, f, T); let run = 0, long = 0, tot = 0, min = 1e9, pen = 0, s0 = me.prog; for (let i = 0; i < secs * 60; i++) { ctl(me, f, i, T); g.step(1 / 60); const t = f.some((c) => !c.out && touch(me, c)); for (const c of f) if (!c.out && touch(me, c)) pen = Math.max(pen, deep(me, c)); if (t) { run++; tot++; long = Math.max(long, run); min = Math.min(min, me.v); } else run = 0; } out[name] = `longest ${(long / 60).toFixed(2)}s  total ${(tot / 60).toFixed(2)}s  slowest in contact ${min > 1e8 ? '-' : min.toFixed(1)}  end speed ${me.v.toFixed(1)}  went ${(me.prog - s0).toFixed(0)} m  overlap ${pen.toFixed(2)}`; };
  const away = (put, f, from = 0) => f.slice(from).forEach((c, i) => put(c, 500 + i * 30, 0, 40)), hold = (n, v) => (me, f) => { for (let i = 0; i < n; i++) f[i].v = Math.min(f[i].v, v); };
  const slow = (c, k) => { for (let i = 0; i < c.safe.length; i++) c.safe[i] = Math.min(c.safe[i], k); };
  await run('behind a slow car, full gas', (put, me, f) => { put(me, 20, 0, 40); put(f[0], 32, .2, 20); slow(f[0], 20); away(put, f, 1); }, () => {});
  await run('behind, half a car across', (put, me, f) => { put(me, 20, 0, 40); put(f[0], 32, 1.2, 20); slow(f[0], 20); away(put, f, 1); }, () => {});
  await run('leaning on a car beside', (put, me, f) => { put(me, 20, 0, 40); put(f[0], 21, 2.4, 40); away(put, f, 1); }, () => { I.x = .4; });
  await run('car between you and the wall', (put, me, f) => { put(me, 20, 4, 40); put(f[0], 20, 6.4, 40); away(put, f, 1); }, () => { I.x = .5; });
  await run('you between a car and the wall', (put, me, f) => { put(me, 20, 7.8, 40); put(f[0], 20, 5.6, 40); away(put, f, 1); }, () => {});
  await run('boxed in by three', (put, me, f) => { put(me, 20, 0, 34); put(f[0], 25.5, 0, 30); put(f[1], 20, 2.3, 32); put(f[2], 20, -2.3, 32); for (const k of [0, 1, 2]) slow(f[k], 30); away(put, f, 3); }, () => {});
  await run('pushed from behind', (put, me, f) => { put(me, 40, 0, 18); put(f[0], 25, 0, 45); away(put, f, 1); }, () => { I.gas = false; });
  await run('you standing still in the way', (put, me, f) => { put(me, 60, 0, 0); f.forEach((c, i) => put(c, 45 - i * 8, (i % 2 ? 1 : -1) * .8, 20)); }, (me) => { me.v = 0; }, 8); const T = hl.world.track; out['   ...rivals past you'] = g.cars.filter((c) => c.ai && c.prog > 70).length + ' of 5';
  // whole races driven badly: never braking for others, always aiming at the nearest one
  for (const id of ['c1', 't1', 'h1']) { let seed = 7; await run(`rammer, a minute in ${id}`, () => {}, (me, f, i, T) => { bot({ drift: false, arcade: false }); let m = 1e9, o = null; for (const c of f) { const d = c.prog - me.prog; if (d > -3 && d < 25 && Math.abs(d) < m) { m = Math.abs(d); o = c; } } if (o) { I.x = Math.max(-1, Math.min(1, I.x + (o.lat - me.lat) * .25)); I.brake = false; } }, 60, id); }
  return out; });
for (const k in r) console.log(k.padEnd(34), r[k]); if (errs.length) { console.log('ERRORS', errs.slice(0, 3)); process.exitCode = 1; } await b.close();

// The moving side of each place: what flies over, runs beside you, jumps out of the water or goes off in the sky.
import * as THREE from 'three';
import { KIND, jet, chopper, quad, flyer, creature, balloon, kaiju, skyDragon } from './life.js';
const { sin, cos, PI } = Math;

export const spectacle = {
  city: ({ life, S }) => {
    life.flypast(jet('#c9cfdc', '#ff2f4a'), 5, { v: 170, y: 40, trail: 260, dur: 8 }).flypast(chopper('#1f2430', '#ffb21f'), 2, { v: 52, y: 17, gap: 24, dur: 10, bob: 2 });
    life.fireworks([[205, 90, -40], [180, 105, -160], [230, 85, 90], [120, 120, -20], [300, 110, -230]], { r: 58 });
    void S;
  },
  tokyo: ({ life, stage: S, G, anim }) => {
    life.flypast(chopper('#20242e', '#ff3f9a'), 3, { v: 55, y: 18, gap: 22, dur: 10, bob: 2 }).flypast(jet('#eef1f6', '#ff3f6a'), 3, { v: 165, y: 42, trail: 230, dur: 8, tc: ['#ff5fb0', '#ffffff', '#5fd8ff'] });
    life.fireworks([[575, 95, -420], [470, 110, -470], [690, 100, -440]], { r: 62 }); kaiju({ life, S, G, anim }, 300, 30, 1); skyDragon({ life, S, G }, { x: 300, y: 66, z: 60, r: 215, c: '#ff3f5a', c2: '#ffc83a', v: 34 });
  },
  coast: ({ life, shore }) => {
    const dol = quad.fish('#5f7f98', '#e6eef2', 3), wh = quad.fish('#34526e', '#dfe8ee', 13); life.leap(dol, [...Array(9)].map((_, k) => ({ x: -560 + k * 13 + (k % 3) * 6, z: 250 + (k % 3) * 9, yaw: PI / 2 })), { h: 5, len: 15, every: 5 }); life.leap(dol, [...Array(7)].map((_, k) => { const x = 120 + k * 14; return { x, z: shore(x) + 62 + (k % 3) * 9, yaw: -PI / 2 }; }), { h: 5, len: 15, every: 4.6 });
    life.leap(wh, [{ x: -120, z: 330, yaw: 1.2 }, { x: 420, z: 300, yaw: -1.4 }], { h: 15, len: 30, every: 13, dur: 3.4 });
    life.flypast(jet('#f4f1ea', '#1c7fc4'), 5, { v: 160, y: 36, trail: 260, dur: 8, tc: ['#ff6a3a', '#ffd23f', '#ffffff', '#3fc8ff', '#ff5fa0'] }).flypast(chopper('#ffcf3a', '#1c7fc4'), 1, { v: 48, y: 13, dur: 11, bob: 2 }); life.fireworks([[-300, 95, 330], [60, 105, 340], [520, 110, 300]], { r: 60, every: 7 });
  },
  pass: ({ life, S }) => {
    const eagle = flyer({ span: 5.4, chord: 1.3, L: 1.9, r: .3, c: '#5a3a28', c2: '#3a261c', beak: .3, flap: [.3, 2.4] }); life.flypast(eagle, 5, { v: 47, y: 7, gap: 8, dur: 12, bob: 2, s: 1.5 }).flypast(jet('#77808f', '#ffb21f'), 3, { v: 180, y: 32, trail: 240, dur: 8, tc: ['#ffffff'] }).flypast(chopper(), 1, { v: 50, y: 14, dur: 10, bob: 2 });
    life.flock(eagle, 8, -300, 128, -100, 90, 16, 2); life.chase(KIND.deer(), 9, 330, 900, 13.4, 19, 6, 1.35); life.loop(KIND.deer(), 12, -300, -100, 34, 38, 7, .4, 1.3, 14);
    const b = [['#ff6b4a', '#ffd23f'], ['#3fa8ff', '#ffffff'], ['#c44aff', '#ffd23f']]; b.forEach((c, k) => life.herd(balloon(...c), 2, (i, t, o) => { o.x = [120, -120, 400][k] + i * 170 + sin(t * .05 + k) * 30; o.z = [160, -40, -60][k] - i * 90; o.y = 150 + k * 18 + i * 22 + sin(t * .3 + i + k) * 5; o.yaw = t * .06; o.s = 1.1; })); void S;
  },
  fuji: ({ life, lake }) => {
    const crane = flyer({ span: 4.6, chord: 1, L: 2.4, r: .24, c: '#ffffff', c2: '#22222c', beak: .5, flap: [.45, 3.4] }); life.flypast(crane, 9, { v: 44, y: 7, gap: 6, dur: 13, bob: 1.5, s: 1.5 }).flypast(jet('#f4f4f8', '#e0527e'), 5, { v: 165, y: 38, trail: 260, dur: 8, tc: ['#ff9ac8', '#ffffff'] });
    life.leap(quad.fish('#ff5a2a', '#fff6ea', 6), [...Array(8)].map((_, k) => { const x = 60 + k * 62; return { x, z: lake(x) - 22 - (k % 2) * 14, yaw: k % 2 ? PI / 2 : -PI / 2, s: .8 + (k % 3) * .3 }; }), { h: 8, len: 18, every: 4.4, dur: 1.9 });
    life.chase(KIND.deer(), 8, 420, 900, 13.5, 18, 6, 1.35); life.loop(KIND.deer(), 14, 350, 60, 60, 46, 6, .4, 1.3, 16); [['#ffb7d2', '#e0527e'], ['#ffffff', '#ffc83a'], ['#7ad0ff', '#ffffff']].forEach((c, k) => life.herd(balloon(...c), 3, (i, t, o) => { o.x = [240, 420, 60][k] + i * 140; o.z = [60, -120, 260][k] + i * 60 - 60; o.y = 82 + k * 14 + i * 20 + sin(t * .3 + i * 2 + k) * 5; o.yaw = t * .05; })); life.fireworks([[180, 115, -520], [330, 125, -560], [480, 112, -520], [30, 118, -540]], { r: 66, every: 6 });
  },
  haruna: ({ life, S: sky, stage: S, G, anim, ground, T }) => {
    skyDragon({ life, S, G }, { x: 330, y: 165, z: 20, r: 260, c: '#1fae7a', c2: '#ffd23f', v: 30 }); life.chase(quad.fox(), 7, 300, 760, 12.5, 20, 6, 1.7); life.loop(KIND.deer(), 12, 30, 330, 44, 60, 7, .4, 1.3, 14);
    const L = [...Array(46)].map(() => [T.pos[life.R() * T.n | 0], life.R(), life.R(), life.R()]); life.herd(creature([S.paint(new THREE.CylinderGeometry(.95, .7, 1.7, 8), '#ff9a3a'), S.cyl(.5, .5, .2, 8, 0, -.86, 0, '#fff2b0')]), 46, (k, t, o) => { const [p, a, b, c] = L[k], u = (t * .035 + c) % 1; o.x = p.x + (a - .5) * 90 + sin(t * .4 + k) * 4; o.z = p.z + (b - .5) * 90; o.y = p.y + 9 + u * 85; o.yaw = t * .3 + k; o.s = 1.3 * Math.min(1, u * 12, (1 - u) * 6); }, S.glowing);
    life.flypast(chopper('#e8e4dc', '#d8351f'), 2, { v: 50, y: 15, gap: 20, dur: 10, bob: 2 }); if (sky.dark > .1) life.fireworks([[250, 190, 80], [420, 205, -40], [60, 170, 60]], { r: 60 }); void anim; void ground;
  },
};

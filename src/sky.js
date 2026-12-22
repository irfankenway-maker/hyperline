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
  // 12 Marina Bay, sunrise over the water
  { sun: [.62, .10, -.9], light: [.6, .5, -.6], cols: [[.72,.74,.86],[1,.86,.68],[.62,.68,.86],[1,.74,.62],[.40,.54,.82],[.66,.60,.78],[.16,.30,.60]], cloud: [[.82,.72,.84],[1,.80,.66]], glow: [1,.70,.40], stars: 0, size: .05,
    sunL: ['#ffd8ae', 3.0], hemi: ['#b0c2f0', '#a8907e', 1.9], fog: .0008, bake: [[1.42, 1.04, .74], [.42, .49, .74], [.22, .19, .2]], dark: 0 },
  // 13 Marina Bay, tropical midday
  { sun: [-.4, .72, -.8], light: [-.45, .85, -.35], cols: [[.78,.90,.94],[.96,.96,.90],[.58,.82,.93],[.70,.87,.93],[.26,.60,.88],[.34,.65,.88],[.07,.33,.72]], cloud: [[.96,.98,1],[1,.98,.94]], glow: [1,.90,.66], stars: 0, size: .032,
    sunL: ['#fff6e2', 3.2], hemi: ['#a8d6f6', '#9a968c', 1.95], fog: .00066, bake: [[1.36, 1.26, 1.04], [.44, .55, .70], [.22, .22, .2]], dark: 0 },
  // 14 Coral Coast, pink sunrise
  { sun: [.7, .09, -.75], light: [.66, .46, -.55], cols: [[.72,.70,.86],[1,.84,.74],[.62,.62,.86],[1,.70,.70],[.40,.50,.82],[.72,.56,.80],[.16,.27,.60]], cloud: [[.84,.66,.84],[1,.76,.72]], glow: [1,.66,.50], stars: .1, size: .05,
    sunL: ['#ffd0b4', 3.0], hemi: ['#b4bcf4', '#b88c84', 1.9], fog: .0008, bake: [[1.5, 1.0, .82], [.44, .47, .76], [.24, .17, .18]], dark: 0 },
  // 15 Coral Coast, moon over the sea
  { sun: [.35, .30, -1], light: [.45, .62, -.6], cols: [[.16,.28,.44],[.38,.48,.62],[.10,.19,.38],[.22,.32,.52],[.04,.10,.27],[.08,.16,.36],[.01,.03,.13]], cloud: [[.14,.21,.38],[.40,.48,.66]], glow: [.44,.54,.68], stars: 1.4, size: .058,
    sunL: ['#b8d4ff', 2.0], hemi: ['#6488c8', '#3e4258', 1.6], fog: .0008, bake: [[.52, .68, .98], [.15, .21, .40], [.10, .10, .13]], dark: .85 },
  // 16 Falcon Pass, crisp midday
  { sun: [.4, .62, -.9], light: [.5, .78, -.42], cols: [[.80,.89,.96],[.95,.95,.94],[.58,.78,.94],[.70,.84,.94],[.24,.52,.86],[.32,.58,.86],[.06,.25,.62]], cloud: [[.97,.98,1],[1,.98,.95]], glow: [1,.90,.68], stars: 0, size: .032,
    sunL: ['#fff4de', 3.3], hemi: ['#a6ccf8', '#94907c', 1.9], fog: .00056, bake: [[1.44, 1.30, 1.04], [.38, .50, .70], [.19, .19, .17]], dark: 0 },
  // 17 Falcon Pass, starlight and a green glow in the north
  { sun: [-.5, .34, -1], light: [-.52, .66, -.5], cols: [[.13,.34,.40],[.28,.52,.52],[.10,.28,.38],[.18,.44,.46],[.05,.14,.28],[.08,.24,.34],[.01,.03,.12]], cloud: [[.12,.36,.36],[.26,.62,.50]], glow: [.40,.56,.62], stars: 1.6, size: .05,
    sunL: ['#b0d8ff', 2.0], hemi: ['#5c90b8', '#343c54', 1.6], fog: .00075, bake: [[.48, .70, .92], [.14, .22, .36], [.09, .10, .12]], dark: .85 },
  // 18 Tokyo, hazy first light
  { sun: [-.6, .10, -.9], light: [-.58, .5, -.6], cols: [[.80,.74,.84],[1,.86,.76],[.68,.68,.86],[1,.76,.70],[.46,.56,.84],[.72,.64,.82],[.20,.34,.66]], cloud: [[.88,.76,.86],[1,.82,.76]], glow: [1,.72,.52], stars: 0, size: .052,
    sunL: ['#ffd6b8', 2.9], hemi: ['#bcc4f2', '#a88e8c', 1.9], fog: .0009, bake: [[1.38, 1.02, .82], [.44, .48, .72], [.23, .19, .2]], dark: 0 },
  // 19 Tokyo, clear spring midday
  { sun: [.45, .62, -.9], light: [.5, .8, -.4], cols: [[.82,.91,.96],[.98,.95,.92],[.62,.82,.95],[.74,.86,.95],[.30,.60,.90],[.38,.64,.90],[.10,.35,.74]], cloud: [[.97,.98,1],[1,.97,.95]], glow: [1,.90,.72], stars: 0, size: .032,
    sunL: ['#fff5e6', 3.1], hemi: ['#b0d4f8', '#9c969a', 1.95], fog: .0007, bake: [[1.34, 1.24, 1.06], [.45, .54, .70], [.22, .22, .21]], dark: 0 },
  // 20 Fuji, pink dawn
  { sun: [.66, .08, -.9], light: [.6, .46, .3], cols: [[.70,.66,.84],[1,.82,.76],[.58,.58,.84],[1,.68,.72],[.36,.44,.78],[.66,.52,.80],[.14,.22,.56]], cloud: [[.80,.64,.84],[1,.74,.76]], glow: [1,.62,.50], stars: .2, size: .052,
    sunL: ['#ffccb8', 2.9], hemi: ['#b0b8f4', '#a88a94', 1.9], fog: .0008, bake: [[1.46, .98, .86], [.42, .45, .76], [.22, .17, .19]], dark: 0 },
  // 21 Fuji, moonlit blossom
  { sun: [-.5, .36, -.9], light: [-.52, .64, .35], cols: [[.22,.24,.46],[.44,.42,.64],[.14,.16,.38],[.28,.27,.54],[.06,.08,.27],[.12,.13,.36],[.01,.02,.12]], cloud: [[.20,.19,.42],[.46,.42,.66]], glow: [.52,.50,.68], stars: 1.4, size: .06,
    sunL: ['#c4ccff', 2.0], hemi: ['#7a80d0', '#4a3e5e', 1.65], fog: .00075, bake: [[.58, .64, .98], [.18, .20, .42], [.12, .09, .14]], dark: .85 },
  // 22 Haruna, misty morning
  { sun: [-.6, .16, -.9], light: [-.58, .52, -.5], cols: [[.82,.84,.86],[1,.93,.80],[.74,.79,.86],[.98,.88,.78],[.50,.63,.80],[.72,.72,.80],[.24,.40,.64]], cloud: [[.88,.88,.90],[1,.92,.82]], glow: [1,.80,.54], stars: 0, size: .046,
    sunL: ['#ffe8c4', 2.9], hemi: ['#c0d0ea', '#9c8872', 1.95], fog: .0013, bake: [[1.36, 1.06, .78], [.42, .48, .60], [.22, .18, .15]], dark: 0 },
  // 23 Haruna, burning dusk
  { sun: [.6, .06, -.9], light: [.58, .48, -.55], cols: [[.52,.32,.44],[1,.58,.30],[.40,.26,.44],[.96,.38,.30],[.21,.17,.40],[.50,.22,.40],[.07,.07,.24]], cloud: [[.48,.18,.30],[1,.48,.24]], glow: [1,.44,.16], stars: .7, size: .06,
    sunL: ['#ffa468', 2.5], hemi: ['#9088d4', '#94503e', 1.8], fog: .0008, bake: [[1.36, .70, .42], [.33, .29, .52], [.22, .11, .11]], dark: .55 },
  // 24 Lost Valley, steaming jungle morning
  { sun: [.62, .13, -.9], light: [.6, .54, -.5], cols: [[.72,.80,.74],[1,.90,.66],[.62,.76,.74],[.98,.82,.58],[.36,.58,.66],[.66,.68,.62],[.12,.32,.46]], cloud: [[.80,.86,.80],[1,.90,.68]], glow: [1,.80,.44], stars: 0, size: .05,
    sunL: ['#ffe6b0', 3.0], hemi: ['#b4d8c8', '#8a8a5a', 1.9], fog: .0011, bake: [[1.42, 1.12, .72], [.38, .52, .54], [.20, .20, .12]], dark: 0 },
  // 25 Lost Valley, midday
  { sun: [-.42, .66, -.85], light: [-.48, .82, -.36], cols: [[.78,.90,.86],[.96,.97,.86],[.56,.83,.86],[.70,.88,.86],[.22,.62,.80],[.30,.66,.80],[.05,.34,.62]], cloud: [[.96,1,.98],[1,.99,.92]], glow: [1,.92,.66], stars: 0, size: .032,
    sunL: ['#fff6da', 3.2], hemi: ['#a8e0e0', '#8f9a62', 1.95], fog: .0007, bake: [[1.42, 1.32, 1.0], [.40, .55, .62], [.20, .22, .14]], dark: 0 },
  // 26 Lost Valley, ash and embers at sunset
  { sun: [-.6, .08, -.9], light: [-.58, .5, -.55], cols: [[.56,.30,.36],[1,.52,.22],[.44,.24,.38],[.98,.36,.20],[.24,.15,.32],[.54,.20,.26],[.08,.06,.18]], cloud: [[.46,.16,.24],[1,.44,.18]], glow: [1,.42,.12], stars: .4, size: .066,
    sunL: ['#ff9c58', 2.8], hemi: ['#a07ac0', '#a8482c', 1.8], fog: .0009, bake: [[1.55, .76, .40], [.38, .28, .46], [.28, .12, .08]], dark: .45 },
  // 27 Lost Valley, night under a glowing mountain
  { sun: [.4, .32, -1], light: [.5, .66, -.5], cols: [[.34,.14,.16],[.50,.22,.18],[.16,.10,.20],[.26,.14,.24],[.04,.07,.17],[.07,.09,.21],[.01,.02,.08]], cloud: [[.28,.11,.14],[.50,.24,.20]], glow: [.46,.48,.56], stars: 1.3, size: .055,
    sunL: ['#a8c4ff', 1.9], hemi: ['#5a7ab8', '#7a3028', 1.65], fog: .0009, bake: [[.44, .60, .88], [.17, .17, .32], [.24, .09, .06]], dark: .9 },
  // 28 Red Mesa, first light
  { sun: [.7, .09, -.8], light: [.66, .46, -.52], cols: [[.74,.62,.76],[1,.82,.62],[.64,.56,.78],[1,.68,.56],[.40,.44,.76],[.74,.54,.70],[.15,.23,.55]], cloud: [[.82,.60,.76],[1,.72,.58]], glow: [1,.64,.38], stars: .2, size: .052,
    sunL: ['#ffcfa0', 3.1], hemi: ['#b4b4f0', '#c07a52', 1.9], fog: .00062, bake: [[1.5, 1.0, .70], [.42, .44, .72], [.30, .16, .12]], dark: 0 },
  // 29 Red Mesa, the whole sky on fire
  { sun: [-.68, .07, -.8], light: [-.64, .46, -.5], cols: [[.64,.34,.46],[1,.62,.26],[.50,.27,.50],[1,.42,.26],[.27,.18,.46],[.66,.24,.38],[.09,.08,.29]], cloud: [[.62,.18,.34],[1,.50,.20]], glow: [1,.48,.14], stars: .5, size: .068,
    sunL: ['#ffa65e', 3.0], hemi: ['#a88ade', '#c0562e', 1.8], fog: .00065, bake: [[1.7, .86, .48], [.42, .30, .56], [.32, .13, .10]], dark: .2 },
  // 30 Red Mesa, desert stars
  { sun: [.36, .34, -1], light: [.46, .66, -.5], cols: [[.22,.24,.44],[.44,.38,.52],[.13,.16,.38],[.26,.24,.46],[.04,.07,.25],[.09,.11,.31],[.01,.02,.10]], cloud: [[.18,.18,.40],[.42,.36,.56]], glow: [.52,.50,.62], stars: 1.8, size: .058,
    sunL: ['#c0d0ff', 2.1], hemi: ['#6a7ad0', '#5a3a44', 1.65], fog: .0006, bake: [[.60, .66, .96], [.16, .18, .40], [.14, .08, .10]], dark: .85 },
  // 31 Aurora Bay, pink and gold on the snow
  { sun: [.6, .085, -.9], light: [.6, .46, -.5], cols: [[.72,.72,.88],[1,.84,.74],[.60,.64,.88],[1,.70,.72],[.38,.52,.84],[.70,.58,.82],[.12,.28,.62]], cloud: [[.80,.68,.86],[1,.78,.74]], glow: [1,.66,.46], stars: .2, size: .05,
    sunL: ['#ffd4b4', 3.0], hemi: ['#b4c8f8', '#a4a0b8', 1.9], fog: .00075, bake: [[1.3, .92, .74], [.36, .46, .76], [.18, .18, .26]], dark: 0 },
  // 32 Aurora Bay, midday, blue and white
  { sun: [-.5, .42, -.9], light: [-.52, .66, -.42], cols: [[.80,.91,.97],[.98,.97,.94],[.58,.81,.95],[.72,.87,.95],[.20,.54,.87],[.30,.61,.87],[.04,.26,.62]], cloud: [[.97,.99,1],[1,.99,.96]], glow: [1,.92,.72], stars: 0, size: .036,
    sunL: ['#fff6e6', 3.1], hemi: ['#a8d4fa', '#a0acb8', 1.9], fog: .0006, bake: [[1.12, 1.04, .90], [.32, .46, .66], [.16, .2, .24]], dark: 0 },
  // 33 Aurora Bay, the sun that will not set, first green in the sky
  { sun: [-.6, .06, -.9], light: [-.58, .46, -.5], cols: [[.50,.38,.60],[1,.62,.44],[.36,.32,.62],[.98,.44,.46],[.16,.22,.52],[.42,.26,.56],[.04,.10,.32]], cloud: [[.50,.26,.50],[1,.52,.42]], glow: [1,.46,.26], stars: .7, size: .062, au: .45,
    sunL: ['#ffae88', 2.6], hemi: ['#94a0ea', '#8a6a90', 1.8], fog: .00075, bake: [[1.25, .72, .56], [.32, .34, .66], [.18, .13, .22]], dark: .45 },
  // 34 Aurora Bay, the northern lights
  { sun: [.45, .36, -1], light: [.5, .66, -.5], cols: [[.12,.30,.40],[.24,.44,.50],[.08,.20,.36],[.14,.32,.44],[.03,.09,.26],[.05,.15,.32],[.01,.03,.13]], cloud: [[.10,.26,.36],[.22,.46,.48]], glow: [.42,.56,.62], stars: 1.6, size: .05, au: 1.15, cover: .4,
    sunL: ['#aee8e0', 2.0], hemi: ['#5cb0b8', '#3c4a78', 1.65], fog: .0007, bake: [[.24, .46, .56], [.10, .19, .34], [.08, .09, .17]], dark: .9 },
  // 35 Moon base, sun just over the crater wall
  { sun: [.62, .16, -.9], light: [.62, .44, -.5], cols: [[.20,.14,.30],[.44,.28,.38],[.10,.08,.22],[.20,.13,.28],[.03,.03,.12],[.06,.05,.16],[.01,.01,.05]], cloud: [[.10,.08,.2],[.3,.2,.3]], glow: [.75,.6,.5], stars: 1.9, size: .034, mw: .8, cover: 0,
    sunL: ['#fff0d8', 3.2], hemi: ['#8a86c8', '#6a5a78', 1.5], fog: .00045, bake: [[1.7, 1.42, 1.14], [.20, .19, .36], [.14, .11, .18]], dark: .3 },
  // 36 Moon base, high sun, black sky
  { sun: [-.42, .60, -.9], light: [-.5, .78, -.4], cols: [[.13,.16,.30],[.24,.28,.42],[.06,.08,.2],[.10,.13,.26],[.02,.03,.10],[.03,.05,.13],[.004,.008,.04]], cloud: [[.1,.1,.2],[.2,.2,.3]], glow: [.42,.44,.52], stars: 1.6, size: .032, mw: .7, cover: 0,
    sunL: ['#ffffff', 3.4], hemi: ['#90a0d0', '#74707e', 1.6], fog: .0004, bake: [[1.6, 1.52, 1.44], [.15, .17, .31], [.12, .11, .16]], dark: .25 },
  // 37 Moon base, long red shadows
  { sun: [-.62, .09, -.9], light: [-.6, .40, -.5], cols: [[.36,.12,.26],[.66,.28,.28],[.18,.07,.24],[.34,.12,.28],[.05,.03,.15],[.11,.05,.19],[.01,.01,.06]], cloud: [[.2,.08,.2],[.4,.2,.3]], glow: [1,.56,.34], stars: 1.9, size: .036, mw: 1, cover: 0,
    sunL: ['#ffb48c', 3.0], hemi: ['#8a74d0', '#7a3a58', 1.6], fog: .0005, bake: [[1.75, .98, .72], [.24, .18, .42], [.2, .09, .18]], dark: .45 },
  // 38 Moon base, night lit by the Earth
  { sun: [.4, .42, -1], light: [.48, .68, -.5], cols: [[.08,.18,.36],[.14,.28,.48],[.05,.09,.26],[.07,.15,.34],[.02,.03,.15],[.03,.06,.2],[.004,.01,.06]], cloud: [[.06,.1,.22],[.14,.24,.4]], glow: [.3,.44,.62], stars: 2, size: .001, mw: 1.4, cover: 0,
    sunL: ['#9cc4ff', 2.1], hemi: ['#5a78d8', '#4a3a78', 1.6], fog: .0005, bake: [[.42, .62, 1.0], [.13, .16, .40], [.12, .09, .2]], dark: .9 },
];
// Every place at four times of day: morning, midday, sunset, night
export const HOURS = { city: [12, 13, 5, 2], coast: [14, 1, 0, 15], pass: [3, 16, 4, 17], tokyo: [18, 19, 7, 6], fuji: [20, 8, 9, 21], haruna: [22, 10, 23, 11], dino: [24, 25, 26, 27], canyon: [28, 16, 29, 30], aurora: [31, 32, 33, 34], moon: [35, 36, 37, 38] }, HOUR = ['Morning', 'Midday', 'Sunset', 'Night'];
{ const deep = { 0: '#1d4a6e', 1: '#0f6f92', 2: '#0b1030', 5: '#221c48', 6: '#0b1230', 7: '#2a2450', 8: '#2b6f92', 9: '#4a3358', 12: '#2c5f86', 13: '#12789a', 14: '#2c6a90', 15: '#0a2140', 18: '#34608a', 19: '#1f7298', 20: '#3a5a8a', 21: '#141a44', 24: '#3f7a6a', 25: '#1f8f8a', 26: '#4a2c3a', 27: '#0f1c30', 28: '#3a7a88', 16: '#1f9a96', 29: '#5a3a4a', 30: '#0e2440', 31: '#2c5f8a', 32: '#1580a8', 33: '#2c3a6a', 34: '#0a2c44' };   // what the water looks like underneath
  const puff = { 0: '#ffc9b0', 1: '#ffffff', 3: '#ffe6dc', 4: '#a878a8', 5: '#c98aa0', 7: '#c98aa0', 8: '#ffffff', 9: '#ff9a86', 10: '#ffdcb0', 12: '#ffdcd0', 13: '#ffffff', 14: '#ffd0d0', 15: '#3c5074', 16: '#ffffff', 17: '#2c5560', 18: '#ffdcd8', 19: '#ffffff', 20: '#ffc8d0', 21: '#4a4a7c', 22: '#fff0dc', 23: '#e08468', 24: '#fff2d0', 25: '#ffffff', 26: '#c8604a', 27: '#4a2c38', 28: '#ffd0c0', 29: '#ff8a60', 30: '#40406c', 31: '#ffd4d8', 32: '#ffffff', 33: '#e0889a' };
  SKIES.forEach((s, i) => { s.deep = deep[i] ?? '#000'; s.puff = puff[i]; }); for (const a in HOURS) HOURS[a].forEach((p, h) => (SKIES[p].hour = h)); }
for (const s of SKIES) { s.SUN = new THREE.Vector3(...s.sun).normalize(); s.LIGHT = new THREE.Vector3(...s.light).normalize(); }
// three converts the fog colour to sRGB on its way to the shader, so the number is stored the other way round
export const setFogSky = (fog, i) => { fog.color.r = ((i + .5 + .055) / 1.055) ** 2.4; fog.density = SKIES[i].fog; };

const g3 = (a) => `vec3(${a.map((x) => x.toFixed(4)).join(',')})`;
// a balanced search, so two dozen skies cost five comparisons
const tree = (f, a = 0, b = SKIES.length) => { if (b - a === 1) return f(SKIES[a]); const m = (a + b) >> 1; return `if (P < ${m}.0) { ${tree(f, a, m)} } else { ${tree(f, m, b)} }`; };
export const SKY_GLSL = /* glsl */ `
vec3 saSun(float P){ vec3 r; ${tree((s) => `r=${g3(s.SUN.toArray())};`)} return r; }
vec3 saSkyBase(vec3 d, float P){
  float h = clamp(d.y, 0.0, 1.0);
  float az = dot(normalize(d.xz + 1e-5), normalize(saSun(P).xz)) * 0.5 + 0.5;
  float a2 = az * az;
  vec3 h0, h1, l0, l1, m0, m1, top;
${tree((s) => ['h0', 'h1', 'l0', 'l1', 'm0', 'm1', 'top'].map((v, k) => `${v}=${g3(s.cols[k])};`).join(' '))}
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
    uniforms: { t: { value: 0 }, P: { value: .5 }, cA: { value: new THREE.Vector3() }, cB: { value: new THREE.Vector3() }, gl: { value: new THREE.Vector3() }, st: { value: 1 }, sz: { value: .05 }, au: { value: 0 }, mw: { value: 0 }, cv: { value: 1 } },
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `
      varying vec3 vD; uniform float t, P, st, sz, au, mw, cv; uniform vec3 cA, cB, gl;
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
        float band = smoothstep(0.50, 0.74, cl) * smoothstep(0.02, 0.14, d.y) * (1.0 - smoothstep(0.45, 0.9, d.y)) * cv;
        vec3 lit = mix(cA, cB, smoothstep(-0.4, 1.0, sd));
        c = mix(c, lit, band * 0.6);
        // stars
        vec2 su = d.xz / (d.y + 0.35) * 60.0;
        float str = step(0.985, hash(floor(su))) * (1.0 - smoothstep(0.05, 0.3, length(fract(su)-0.5)));
        if (mw > 0.0) { float m = dot(d, vec3(0.62, 0.42, 0.66)); float w = exp(-m*m*22.0), k = fbm(su*0.09 + 3.0), k2 = fbm(su*0.24); c += mix(vec3(0.16,0.10,0.34), vec3(0.42,0.34,0.40), k) * w * smoothstep(0.25, 0.8, k*0.7 + k2*0.5) * mw * smoothstep(0.0, 0.25, d.y); }
        // curtains of light over the far north
        if (au > 0.0 && d.y > 0.02) { vec2 q = d.xz / (d.y + 0.28); vec3 A = vec3(0.0); for (int i = 0; i < 2; i++) { float f = float(i); float x = q.y*0.9 + f*1.7 + ns(q*vec2(0.8,0.5) + vec2(t*0.05, f*9.0))*2.4 + sin(q.x*0.9 + t*0.11 + f*2.0)*0.55; float fold = pow(1.0 - abs(sin(x*1.35)), 3.2); float ray = 0.55 + 0.45*ns(vec2(q.x*9.0 + x*2.0, t*0.55 + f*5.0)); A += mix(vec3(0.05,0.95,0.42), vec3(0.55,0.16,0.85), smoothstep(0.18, 0.62, d.y + fold*0.12 + f*0.12)) * fold * ray * (0.75 - f*0.25); } c += A * au * smoothstep(0.03, 0.2, d.y) * (1.0 - smoothstep(0.62, 0.95, d.y)); }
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
  m.setSky = (i) => { const s = SKIES[i], u = mat.uniforms; u.P.value = i + .5; u.cA.value.set(...s.cloud[0]); u.cB.value.set(...s.cloud[1]); u.gl.value.set(...s.glow); u.st.value = s.stars; u.sz.value = s.size; u.au.value = s.au ?? 0; u.mw.value = s.mw ?? 0; u.cv.value = s.cover ?? 1; };
  m.frustumCulled = false; m.renderOrder = -10;
  return m;
}

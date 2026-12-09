// Proof shots of the Serengeti: node ser-shot.mjs [--mobile] [--out dir] [name ...]
// Each shot sets the camera (island metres), the time of day, weather and season, lets the scene run, then saves a PNG.
import path from "node:path";
import fs from "node:fs";
import {serve, open, sleep} from "./ser-lib.mjs";

const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const argv = process.argv.slice(2);
// --iphone: the user's own phone (430 x 932 at 3x), a phone like --mobile; --ih N: its page height (744 is Safari with both bars); --w/--h: a desktop window of that size
const iphone = argv.includes("--iphone"), mobile = iphone || argv.includes("--mobile");
const wi = argv.indexOf("--w"), hi = argv.indexOf("--h"), W = wi >= 0 ? +argv[wi + 1] : 1280, H = hi >= 0 ? +argv[hi + 1] : 720;
// --lv N: every model-drawn animal held at that level (0 LOD0 … 3 LOD2), to compare a level against the one it would pick
const li = argv.indexOf("--lv"), LV = li >= 0 ? +argv[li + 1] : null;
const oi = argv.indexOf("--out");
const OUT = oi >= 0 ? argv[oi + 1] : "/tmp/sershots";
const want = argv.filter((a, i) => !a.startsWith("--") && !["--out", "--lv", "--w", "--h", "--ih"].includes(argv[i - 1]));
fs.mkdirSync(OUT, {recursive: true});

// cam: [eye x,y,z, target x,y,z] in island metres, or null for the default orbit view
export const SHOTS = {
  front: {cam: null, tod: "sunset"},
  // the ocean reference shots' rule (sea-shot.mjs): a fraction k of the default orbit distance, az/el offsets, aimed at the island centre
  mid: {rel: [.45, .5, .28], tod: "sunset"},
  near: {rel: [.2, .8, .18], tod: "sunset"},
  // the distant herd and woodland: from the orbit's own heights at two thirds and half its distance, and a low far view
  farday: {rel: [.66, .35, .3], tod: "day"},
  halfday: {rel: [.5, -.5, .25], tod: "day"},
  farlow: {rel: [.42, .2, .09], tod: "day"},
  side: {cam: [-46, 9, 4, 0, -1, 0], tod: "sunset"},
  back: {cam: [8, 10, -50, 0, -1, 0], tod: "sunset"},
  top: {cam: [0.5, 66, 6, 0, 0, 0], tod: "day"},
  under: {cam: [-30, -16, 30, 0, -4, 0], tod: "sunset"},
  pond: {cam: [-4, 3.2, 15, 2, 0, 4], tod: "sunset"},
  // the mirror by day, the herd on the far bank in it
  // the pond view by day: the herd on the far bank and its reflection
  pondday: {cam: [-4, 3.2, 15, 2, 0, 4], tod: "day"},
  // the air at the ends of the day: mist over the lawn at dawn, shafts through the crowns toward a low sun
  mistdawn: {tod: "sunrise"},
  mistlow: {cam: [-3, 1.1, 13, 4, .4, 0], tod: "sunrise"},
  shaftdusk: {cam: [-21, 1.5, -.5, -12, 3.5, -2], tod: "sunset", solo: [99]},
  shaftdawn: {cam: [-1.4, 1.4, -8.1, 6, 3.2, -14.5], tod: "sunrise", solo: [99]},
  // deadwood and termite mound in the woodland
  wood: {cam: [-6, 4.5, 3, -13, 0, -4], solo: [99], tod: "day"},
  // the big umbrella thorn and the baobab from close by: bark, leaf cards against the sky
  acacia: {cam: [-7.5, 2.2, 3.5, -14, 4.2, -1.2], solo: [99], tod: "day"},
  baobab: {cam: [5.5, 3, -4.5, 12.6, 5.5, -10.8], solo: [99], tod: "day"},
  baotrunk: {cam: [8.4, 2.2, -6.6, 12.6, 2.6, -10.8], solo: [99], tod: "day"},
  baobark: {cam: [10.1, 1.7, -8.4, 12.6, 1.9, -10.8], solo: [99], tod: "day"},
  baobarkz: {cam: [10.6, 1.5, -9.0, 12.4, 1.5, -10.6], solo: [99], tod: "day"},
  // the ground: the trampled north bank after the herds have drunk, a game trail down to it, bare soil and pebbles, red-oat grass
  shore: {cam: [-1.2, 1.5, -.6, 1.6, 0, 2.4], herd: 40, tod: "day"},
  trail: {cam: [3.6, 2.2, -7.5, 1.8, 0, -1], solo: [99], tod: "day"},
  soil: {cam: [-4.4, .8, -2.6, -5.2, 0, -1.2], solo: [99], tod: "day"},
  seed: {cam: [-2, 1.5, -13.5, -.5, .9, -18], solo: [99], tod: "day"},
  // what lies on the ground: the termite mound, the old kill, the litter under an acacia, a shrub, the sedges and cattails, a trunk's foot
  mound: {cam: [-1.4, 2, -3.4, -4.6, .9, -6.4], solo: [99], tod: "day"},
  moundz: {cam: [-2.9, 1.3, -5.0, -4.6, 1.1, -6.4], solo: [99], tod: "day"},
  carcass: {cam: [-.9, 1.7, -3.1, .6, .05, -4.75], solo: [99], tod: "day"},
  litter: {cam: [-11.6, 1.4, .6, -13.6, 0, -1.4], solo: [99], tod: "day"},
  shrub: {cam: [-8.3, 1.5, -1.4, -10.5, .45, -3.2], solo: [99], tod: "day"},
  reeds: {cam: [-4.4, 1.1, 3.2, -4.4, .35, 6.6], solo: [99], tod: "day"},
  dung: {cam: [7.2, .75, -3.9, 6.27, .05, -4.67], solo: [99], tod: "day"},
  dungz: {cam: [.25, .42, .32, -.19, .03, -.05], solo: [99], tod: "day"},
  dungtop: {cam: [-.1, 1.5, 1.35, -.1, 0, .55], solo: [99], tod: "day"},
  rocks: {cam: [14.9, 1.1, -.5, 13.2, .1, -2.3], solo: [99], tod: "day"},
  rocks2: {cam: [-10.3, 1.2, 2.5, -12, .1, .6], solo: [99], tod: "day"},
  burn: {cam: [-6.4, 2.2, 15.6, -9.2, 0, 12.2], solo: [99], tod: "day"},
  burn2: {cam: [8.8, 2.4, -7.2, 6.2, 0, -10.2], solo: [99], tod: "day"},
  burrow: {cam: [-11.5, 1.25, 7.1, -12.5, .05, 5.9], solo: [99], tod: "day"},
  burrowz: {cam: [-11.75, .62, 6.55, -12.4, .05, 5.8], solo: [99], tod: "day"},
  flowers: {cam: [-2, 1.1, 13.2, -3, .15, 9.6], solo: [99], tod: "day", season: 0},
  flowers2: {cam: [15.6, .8, -1.2, 14.2, .2, -3.6], solo: [99], tod: "day", season: 0},
  mid: {cam: [0, 6, 21, 0, 0, 4], solo: [99], tod: "day"},
  treebase: {cam: [-6.9, 1.1, -8.1, -8.4, .3, -9.6], solo: [99], tod: "day"},
  // the big umbrella thorn and the baobab from about 11, 30 and 65 m (near, mid, far), and the acacia against the sun
  trnear: {cam: [-5, 3.2, 6, -14.2, 4.8, -1.2], solo: [99], tod: "day"},
  trmid: {cam: [10, 7, 17, -10, 4, -4], solo: [99], tod: "day"},
  trfar: {cam: [32, 16, 46, -6, 3, -5], solo: [99], tod: "day"},
  baonear: {cam: [3, 3.5, -2, 12.6, 6.5, -10.8], solo: [99], tod: "day"},
  trback: {cam: [-24, 3, -10, -14.2, 5, -1.2], solo: [99], tod: "day"},
  dusk: {cam: null, tod: "sunset", hour: 18.6},
  // the user's own phone shots (--iphone): the pride from a low orbit some 60 m out, the pond to the left and the baobab
  // behind (the lions some 70-150 px tall on the 3x screen), and the same pride from close by on the kopje
  ufar: {cam: [29, 3.4, 28, 14, 1.8, 1], tod: "day"},
  unear: {cam: [18.6, 2.7, 8.6, 15, 1.7, 1.8], tod: "day"},
  // the blue hour: the sun gone, the sunset blend half way to night
  blue: {cam: null, tod: "sunset", hour: 19.55},
  day: {cam: null, tod: "day"},
  // the user's phone framing of 2026-12-08 (--iphone --ih 744): the island from some 90 m out over the pond, the baobab behind it, the kopje right
  userip: {cam: [-40, 50, 76, 5, 0, -2], tod: "day"},
  // the user's phone shots of 2026-12-09 (--iphone): down onto the pride rock from the east, the pond to the left; and from
  // just under the south rim up past the cliff to the baobab, the pride rock to the right
  usrlion: {cam: [34, 15, 5, 8, 0, 1.5], tod: "day"},
  usrtree: {cam: [8, 1, 32, 11, 1.5, -8], tod: "day"},
  // the pride at rest on the rock; the baobab from some 25 m; the cliff and underside from off the south rim
  lionbed: {cam: [21, 4.5, 6, 15.5, 1.8, 1.6], tod: "day"},
  lionrest: {cam: [21, 4.5, 6, 15.5, 1.8, 1.6], rest: [13, 14], sim: 30, tod: "day"},
  usrlionrest: {cam: [34, 15, 5, 8, 0, 1.5], rest: [13, 14], sim: 30, tod: "day"},
  baomid: {cam: [34, 8, 6, 12.6, 5, -10.8], solo: [99], tod: "day"},
  cliff: {cam: [-6, -4, 38, 2, -3, 10], tod: "day"},
  // the same view in each of the four seasons (the site's season buttons: short rains, long rains, dry, late dry)
  userip0: {cam: [-40, 50, 76, 5, 0, -2], tod: "day", season: 0},
  userip1: {cam: [-40, 50, 76, 5, 0, -2], tod: "day", season: 1},
  userip2: {cam: [-40, 50, 76, 5, 0, -2], tod: "day", season: 2},
  userip3: {cam: [-40, 50, 76, 5, 0, -2], tod: "day", season: 3},
  night: {cam: null, tod: "night"},
  rain: {cam: null, tod: "day", weather: "hrain", season: 1},
  dry: {cam: null, tod: "day", season: 3},
  mist: {cam: null, tod: "sunrise", weather: "fog"},
  // solo: only these animals drawn (portraits; the herds crowd the pond)
  // an: [animal index, distance, eye height, angle from its heading, look-at height]; act: a behaviour to start first, run for sim seconds
  eletop: {cam: [-6, 12, 1.8, -6, 0, 1.72], an0: 0, solo: [0, 1], act: "drink", sim: 4, tod: "day"},
  ele: {an: [0, 10, 3.2, -.8, 1.8], solo: [0, 1], tod: "sunset"},
  eledrink: {an: [0, 7, 2.2, 1.35, 1.1], solo: [0, 1], act: "drink", sim: 4, tod: "sunset"},
  zebside: {an: [3, 4.5, 1.5, 1.57, .8], solo: [3], tod: "sunset"},
  gir: {an: [2, 13, 4, .8, 3], solo: [2], tod: "sunset"},
  girbrowse: {an: [2, 11, 4.5, 1.5, 3.8], solo: [2], act: "browse", sim: 3, tod: "sunset"},
  zeb: {an: [3, 5, 1.6, .9, .9], solo: [3, 4, 5], tod: "sunset"},
  // the buffalo (6, 7 the bulls, 8-11 the cows, 12 the calf at cow 9's flank): the herd wide, a bull close, cow and calf
  buf: {an: [6, 5.2, 1.7, .9, .9], solo: [6, 7, 8, 9, 10, 11, 12], tod: "sunset"},
  bufwide: {an: [8, 13, 4, .6, .8], tod: "day"},
  bufside: {an: [6, 5.5, 1.1, 1.57, .8], act: "stand", solo: [6], tod: "day"},
  bufcowside: {an: [9, 5, 1.0, 1.57, .7], act: "stand", solo: [9, 12], tod: "day"},
  bufbull: {an: [6, 4.6, 1.5, 1.1, .95], hy: 1, act: "stand", solo: [6], tod: "day"},
  bufcow: {an: [9, 5, 1.4, 1.2, .7], solo: [9, 12], act: "graze", sim: 4, tod: "day"},
  bufwalk: {an: [7, 5.5, 1.5, 1.57, .8], solo: [7], act: "wander", go: 1, sim: 2.5, tod: "day"},
  bufgraze: {an: [8, 4.6, 1.3, 1.3, .5], solo: [8], act: "graze", sim: 3, tod: "day"},
  bufdrink: {an: [10, 4.6, 1.4, 1.45, .45], solo: [10], act: "drink", sim: 1.2, pond: 1, tod: "day"},
  bufwet: {an: [10, 4.4, 1.2, 1.5, .4], solo: [10], act: "drink", sim: 1.2, wet: .5, tod: "day"},
  // the whole herd at the waterhole (multi: behaviours to start, then sim), and from the far view
  bufpond: {cam: [5.5, 3.4, 13.5, 2.6, .3, 4.6], multi: [[6, "drink"], [7, "drink"], [8, "drink"], [9, "drink"], [10, "graze"], [11, "drink"]], sim: 25, tod: "day"},
  bufrest: {an: [11, 6, 2, 1, .4], solo: [6, 7, 8, 9, 10, 11, 12], multi: [[6, "rest"], [7, "rest"], [8, "rest"], [9, "rest"], [10, "rest"], [11, "rest"]], sim: 12, tod: "sunset"},
  lion: {an: [13, 4.5, 1.6, 1.2, .5], solo: [13, 14], tod: "sunset"},
  lioness: {an: [14, 4, 1.4, 1, .5], solo: [14], tod: "sunset"},
  // fb: [flying-bird index, distance, height above it, angle]
  roller: {fb: [2, 1.3, -.2, 1.2], tod: "day"},
  vulture: {fb: [0, 7, 1.5, 1.6], tod: "sunset"},
  vulperch: {fb: [0, 5, .8, 1.4], perch: 1, tod: "sunset"},
  herd: {an: [3, 14, 4, .5, 1], tod: "sunset"},
  // head portraits: ear set, eyes, brow and the joins between head and neck
  // hd: [animal index, distance, height above the head, angle from its heading], aimed at the head bone itself
  elehead: {hq: [0, 4.6, -.62, .5], an0: 0, act: "stand", solo: [0], tod: "sunset"},
  lionhead: {hd: [13, 1.2, .1, .7], solo: [13], tod: "sunset"},
  lionesshead: {hd: [14, 1.1, .1, .7], solo: [14], tod: "sunset"},
  // the grazers and the elephant: made to stand with the head up, framed from the front three-quarters of where it points
  zebhead: {hq: [3, 1.5, .62, .18], an0: 3, act: "stand", solo: [3], tod: "sunset"},
  bufhead: {hq: [6, 1.9, .62, .2], an0: 6, act: "stand", solo: [6], tod: "sunset"},
  bufh34: {hq: [6, 2.2, 1.05, .12], an0: 6, act: "stand", solo: [6], tod: "day"},
  bufneck: {hq: [6, 1.7, 1.65, .25], an0: 6, act: "stand", solo: [6], tod: "day"},
  bufleg: {an: [6, 2.2, .7, 1.4, .45], act: "stand", solo: [6], tod: "day"},
  girhead: {hq: [2, 2.6, .62, .3], an0: 2, act: "stand", solo: [2], tod: "sunset"},
  // dusk portraits (the low sun and the grade at their warmest) and the grazing stances
  girdusk: {an: [2, 13, 4, .8, 3], solo: [2], tod: "sunset", hour: 18.6},
  zebdusk: {an: [3, 5, 1.6, .9, .9], solo: [3, 4, 5], tod: "sunset", hour: 18.6},
  zebgraze: {an: [3, 4.2, 1.3, 1.2, .5], solo: [3], act: "graze", sim: 3, tod: "sunset"},
  girdrink: {an: [2, 10, 3, 1.3, 1.6], solo: [2], act: "drink", sim: 4, tod: "sunset"},
  // the pride (13 the male, 14 the lioness): resting on the kopje, the male's head, his roar, a lioness on patrol and
  // on a rush at the herd (go: start the behaviour and shoot it under way, not once it has arrived)
  pride: {an: [13, 6.5, 2.6, 1.25, .5], solo: [13, 14], tod: "day"},
  pridez: {cam: [12.2, 1.7, -.6, 14.7, 1.2, 1.39], solo: [13, 14], tod: "day"},
  lmhead: {hq: [13, 1.7, .62, .22], an0: 13, act: "stand", solo: [13], tod: "sunset"},
  lmroar: {hq: [13, 1.5, .35, .12], an0: 13, act: "roar", go: 1, sim: 1.7, solo: [13], tod: "sunset"},
  lfwalk: {an: [14, 4.2, 1.3, 1.45, .55], solo: [14], act: "patrol", go: 1, sim: 8, tod: "sunset"},
  lfhunt: {an: [14, 8, 2.2, 1.6, .6], act: "hunt", go: 1, sim: 5, tod: "sunset"},
  lfsit: {an: [14, 4, 1.3, 1, .6], solo: [14], act: "alert", go: 1, sim: 1.5, tod: "sunset"},
  pridedusk: {an: [13, 14, 4.5, 1.2, .8], tod: "sunset", hour: 18.6},
  // the kopje as a whole by day with the pride on it, and the sward close up and across the plain
  kopje: {cam: [6.5, 4.2, 10.5, 15.2, .9, 1.8], tod: "day"},
  // the pride rock: whole from the plain, low under its tip with the male out on the end against the sky, and its strata close
  prwide: {cam: [1.5, 6.5, 17, 14, 2.4, 1.6], tod: "day"},
  prposter: {cam: [2.6, 1.5, 12.6, 10.8, 4.9, 2.2], an0: 13, act: "stand", yaw: -1.05, tod: "sunset"},
  prclose: {cam: [12.6, 2.3, 6.6, 15.6, 2.4, 1.2], solo: [99], tod: "day"},
  prtip: {cam: [10.2, 3.1, 4.8, 14.2, 1.9, 1.3], tod: "day"},
  // the rock alone: close up on the tip and the overhang, from the plain some 10 m off, and from behind across its beds
  prnear: {cam: [11.2, 1.5, 4.9, 15.2, 1.1, 1.2], solo: [99], tod: "day", season: 0},
  prmid: {cam: [7.2, 2.4, 10.2, 15.6, 1, 1.2], solo: [99], tod: "day", season: 0},
  prback: {cam: [21.5, 2.3, 4.8, 15.5, .9, .9], solo: [99], tod: "day", season: 0},
  // the rock beside the male standing out on its tip, for scale
  prscale: {cam: [7.5, 2.6, 11.5, 17, 1, .6], an0: 13, act: "stand", yaw: -1.05, tod: "day", season: 0},
  kopwide: {cam: [5, 9, 15, 14.5, 0, 1.5], solo: [99], tod: "day"},
  koptop: {cam: [14.9, 19, 8.5, 14.9, 0, 1.8], solo: [99], tod: "day"},
  kopside: {cam: [8.6, 1.7, -3.2, 15, 1.1, 1.6], solo: [99], tod: "day"},
  kopback: {cam: [21.5, 2.2, 5.5, 15.4, .9, 1.2], solo: [99], tod: "day"},
  kopz: {cam: [12.0, 1.25, -1.3, 13.5, .55, .4], solo: [99], tod: "day"},
  kopzz: {cam: [13.9, 1.1, -1.25, 14.5, .75, -.2], solo: [99], tod: "day"},
  kopdusk: {cam: [8.6, 1.7, -3.2, 15, 1.1, 1.6], solo: [99], tod: "sunset"},
  kopbackdusk: {cam: [24, 3.5, 4, 15.4, .9, 1.2], solo: [13, 14], tod: "sunset"},
  // from low in the sward across the plain to the big rocks, in the long rains and in the season the scene opens on
  plainlow: {cam: [4.2, 1.35, -3.2, 16, 2.6, 1.2], solo: [99], tod: "day", season: 1},
  plainlow2: {cam: [4.2, 1.35, -3.2, 16, 2.6, 1.2], solo: [99], tod: "day"},
  plainfar: {cam: [1.2, 1.4, -17.6, 6.4, 1.1, -16.2], solo: [99], tod: "day", season: 1},
  // the lioness walking through the sward: how much of her legs it hides
  lfgrass: {an: [14, 5, 1.0, 1.5, .5], solo: [14], act: "patrol", go: 1, sim: 10, tod: "day"},
  bufgrass: {an: [8, 6, 1.1, 1.4, .6], act: "graze", sim: 3, tod: "day"},
  fieldrock: {cam: [-18.9, 1.5, -7.2, -20.6, .3, -8.6], solo: [99], tod: "day"},
  grass: {cam: [-7, 1.5, 13, -5, .2, 2], solo: [-1], tod: "day"},
  grassmid: {cam: [-1, 5.5, 21, -6, 0, 0], solo: [-1], tod: "day"},
  // feet and drinking: a zebra in flight from a lioness's rush (pre: [lion, prey], the lion set on that prey from 8 m, run until it flees), the lioness getting
  // up off her bed (rest until lying, then: [behaviour, seconds]), and each species at the waterhole; the calf beside its mother
  zebflee: {an: [3, 6, 1.5, 1.57, .5], pre: [14, 3], sim: .4, go: 1, tod: "sunset"},
  // the dust the flight kicks up, from further off and by day
  dust: {an: [3, 12, 2.4, 2.2, .6], pre: [14, 3], sim: 2.6, go: 1, tod: "day"},
  lgetup0: {an: [14, 3.6, 1, 1.45, .45], solo: [14], act: "rest", then: ["hunt", 0], tod: "sunset"},
  lgetup1: {an: [14, 3.6, 1, 1.45, .45], solo: [14], act: "rest", then: ["hunt", .5], tod: "sunset"},
  lgetup2: {an: [14, 3.6, 1, 1.45, .45], solo: [14], act: "rest", then: ["hunt", 1], tod: "sunset"},
  lgetup3: {an: [14, 3.6, 1, 1.45, .45], solo: [14], act: "rest", then: ["hunt", 1.5], tod: "sunset"},
  bufflee: {an: [12, 7, 1.8, 1.57, .5], pre: [14, 12], sim: .6, go: 1, tod: "sunset"},
  zebdrink: {an: [3, 4.2, 1.3, 1.57, .4], solo: [3], act: "drink", sim: 1.2, tod: "sunset"},
  liondrink: {an: [14, 3.4, 1.6, 1.1, .25], solo: [14], act: "drink", sim: 1.2, tod: "sunset"},
  girdrink2: {an: [2, 8, 2.2, 1.45, 1.3], solo: [2], act: "drink", sim: 1.2, pond: 1, tod: "sunset"},
  eledrink2: {an: [0, 6.5, 2, 1.3, 1.2], solo: [0, 1], act: "drink", sim: 1.2, pond: 1, tod: "sunset"},
  // wet from the waterhole by day: a zebra's muzzle and hooves, the elephant's trunk and feet
  zebwet: {an: [3, 4.2, 1.1, 1.57, .35], solo: [3], act: "drink", sim: 1.2, wet: .45, tod: "day"},
  zebdry: {an: [3, 4.2, 1.1, 1.57, .35], solo: [3], act: "drink", sim: 1.2, wet: .45, dry: 40, tod: "day"},
  zebdrinkd: {an: [3, 4.2, 1.1, 1.57, .35], solo: [3], act: "drink", sim: 1.2, tod: "day"},
  elewet: {an: [0, 6, 1.4, 1.3, .8], solo: [0, 1], act: "drink", sim: 3, pond: 1, tod: "day"},
  calf: {hq: [1, 2.6, -.5, .35], an0: 1, act: "follow", solo: [1], tod: "sunset"},
  calfm: {hq: [1, 1.2, -1.1, .05], an0: 1, act: "follow", solo: [1], tod: "day"},
  calfm2: {hq: [1, 1.2, 1.1, .05], an0: 1, act: "follow", solo: [1], tod: "day"},
  // the quelea flock (mur: [phase, seconds on]; mc: the eye relative to the flock's centre): sitting in the acacias, going up,
  // wheeling over the plain, a dusk silhouette from the grass, and the far view of the cloud
  qperch: {cam: [-8.2, 8.7, .6, -12, 7.7, -2.6], mur: ["perch", 0], tod: "day"},
  qtrees: {cam: [-1, 7, 11, -13, 6.6, -2.5], mur: ["perch", 0], tod: "day"},
  qtake: {cam: [-1, 6, 12, -12, 8, -2], mur: ["take", 2.2], tod: "day"},
  qmur: {mur: ["mur", 14], mc: [8, -7, 30], tod: "day"},
  qdusk: {mur: ["mur", 22], mc: [-6, -10, 26], tod: "sunset", hour: 18.55},
  qfar: {mur: ["mur", 9], tod: "sunset"},
  qland: {cam: [-1, 6, 12, -12, 8, -2], mur: ["land", 2.6], tod: "sunset"},
  qland2: {cam: [-1, 6, 12, -12, 8, -2], mur: ["land", 2.9], tod: "day"},
  qpond: {cam: [1.2, 2.5, 12, 1.2, -.1, 5.5], mur: ["mur", 6], mset: [-5, 7, -5], tod: "sunset", solo: [0]},
  qpondx: {cam: [1.2, 2.5, 12, 1.2, -.1, 5.5], mur: ["mur", 6], mset: [-5, 7, -5], tod: "sunset", solo: [0], nopts: 1},
};
// front three-quarter portraits of each species, standing with the head up: q_ is the whole animal, h_ the head, framed
// from where the head itself points (hq: [animal index, distance, angle from the head's facing, height above it])
const POR = {ele: [0, 9.5, 2.3, 1.7, 4.2, -.75], gir: [2, 11, 3.4, 2.9, -1.8], zeb: [3, 4.4, 1.35, .95, 1.4], buf: [6, 5, 1.5, 1, 1.7],
  bufcow: [9, 4.6, 1.4, .9, 1.6], lion: [13, 4, 1.05, .7, 1.1], lioness: [14, 3.6, 1, .65, 1]};
for (const [k, [i, d, h, th, hd, ang = .75]] of Object.entries(POR)) {
  SHOTS["q_" + k] = {an: [i, d, h * 1.15, ang, th], hy: 1, act: "stand", solo: [i], tod: "day"};
  SHOTS["h_" + k] = {hq: [i, Math.abs(hd), Math.sign(hd) * .62, Math.abs(hd) * .12], an0: i, act: "stand", solo: [i], tod: "day"};
}
// each species standing some 100 px tall on the user's 3x phone screen (the size main drew at its mid or far level), from a
// low orbit: ip_ shots, [animal index, distance]; the same camera on a desktop window draws it a third the size
for (const [k, [i, d]] of Object.entries({lion: [13, 66], lioness: [14, 56], zeb: [3, 80], buf: [6, 68], ele: [0, 135], gir: [2, 210]}))
  SHOTS["ip_" + k] = {an: [i, d, d * .09, .75, 1], hy: 1, act: "stand", tod: "day"};
// the waterhole's wet look on a standing portrait: soaked, and the same some way into drying
for (const k of ["zeb", "ele"]) {SHOTS["w_" + k] = {...SHOTS["q_" + k], wet: k === "ele" ? .9 : .45};SHOTS["d_" + k] = {...SHOTS["w_" + k], dry: 30}}

const srv = await serve(ROOT);
const {browser, page, msgs} = await open(`${srv.url}/serengeti/?debug=1`, {mobile, iphone, w: W, h: H, noglb: argv.includes("--noglb"), ih: argv.includes("--ih") ? +argv[argv.indexOf("--ih") + 1] : 0});
const t0 = Date.now();
await Promise.race([page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 1200000, polling: 500}),
  new Promise((_, no) => {const iv = globalThis.__errIv = setInterval(() => {const e = msgs.find(m => /pageerror/.test(m));if (e) {clearInterval(iv);no(new Error(e))}}, 500)})]);
const err = await page.evaluate(() => window.__serErr || null);
if (err) console.log("serErr:", err);
clearInterval(globalThis.__errIv);
console.log(`ready in ${((Date.now() - t0) / 1000).toFixed(1)} s`, JSON.stringify(await page.evaluate(() => window.__serQA && window.__serQA().count())));
await page.evaluate(() => {document.body.classList.add("col", "snc");const s = document.createElement("style");s.textContent = ".p,#snd,#fab,#hd,header,.brand,#info,body>.t{display:none!important}";document.head.appendChild(s)});
// frames actually drawn to the canvas (the app skips rAFs while the GPU is behind), so a shot waits for the scene to catch up
await page.evaluate(() => {const gl = document.querySelector("canvas").getContext("webgl2");let cur = null, drew = false;window.__fr = 0;
  const bf = gl.bindFramebuffer.bind(gl), da = gl.drawArrays.bind(gl), de = gl.drawElements.bind(gl);
  gl.bindFramebuffer = (a, b) => {cur = b;return bf(a, b)};gl.drawArrays = (...a) => {if (cur === null) drew = true;return da(...a)};gl.drawElements = (...a) => {if (cur === null) drew = true;return de(...a)};
  const t = () => {if (drew) {window.__fr++;drew = false}requestAnimationFrame(t)};requestAnimationFrame(t)});
const frames = async n => {const f0 = await page.evaluate(() => window.__fr);await page.waitForFunction(f => window.__fr >= f, {timeout: 600000, polling: 200}, f0 + n)};
await sleep(1500);
// the default far view, put back for every shot without a camera of its own
await page.evaluate(() => {const Q = window.__serQA();window.__cam0 = {p: Q.De.position.clone(), t: Q.Ce ? Q.Ce.target.clone() : null, md: Q.Ce && Q.Ce.minDistance}});
const names = want.length ? want : Object.keys(SHOTS);
for (const n of names) {
  const s = SHOTS[n];
  if (!s) { console.log("no shot", n); continue; }
  await page.evaluate(s => {
    const Q = window.__serQA(), C = window.__cy || null;Q.freeze(false);Q.lvCap = s.LV;
    window.__set && window.__set({weather: s.weather || "sun", ct: "scattered"});
    Q.tod(s.tod || null);Q.hour(s.hour == null ? null : s.hour);
    if (s.act) {const i = s.an ? s.an[0] : s.an0;Q.act(i, s.act);const a = Q.AG[i];a.thr = a.hun = 1;if (a.act) a.act.dur = 90}
    Q.solo(s.solo || null);
    if (s.act && !s.go) {const a = Q.AG[s.an ? s.an[0] : s.an0];for (let i = 0; i < 120 && a.act && a.act.k === s.act && a.path; i++) Q.step(15, 1 / 30)}
    // turned to face a given way where it stands (the male out over the plain from the pride rock's tip)
    if (s.yaw != null) {const a = Q.AG[s.an0];a.yaw = a.fy = s.yaw;Q.step(30, 1 / 30)}
    // drinking: until the pose has settled (the head or trunk at the water)
    if (s.act === "drink") {const i = s.an[0], a = Q.AG[i];
      for (let n = 0; n < 400 && !(!a.path && a.act && a.act.k === "drink" && a.want && (a.want.mode === 1 || a.want.tr > 0)); n++) {
        if (!a.act || a.act.k !== "drink") {Q.act(i, "drink");a.thr = 1;if (a.act) a.act.dur = 90}Q.step(3, 1 / 30)}}
    if (s.pre) {const [i, j] = s.pre, L = Q.AG[i], b = Q.AG[j];L.x = b.x + 8;L.z = b.z + 1;L.down = 0;Q.act(i, "hunt");L.act.prey = b;
      for (let n = 0; n < 300 && !(b.act && b.act.k === "flee" && b.v > 1.5); n++) Q.step(1, 1 / 30)}
    if (s.then) {const i = s.an ? s.an[0] : s.an0, a = Q.AG[i];for (let n = 0; n < 40 && a.down < .97; n++) Q.step(15, 1 / 30);
      Q.step(60, 1 / 30);Q.act(i, s.then[0]);Q.step(Math.round(s.then[1] * 30), 1 / 30);Q.freeze(true)}
    if (s.multi) for (const [i, k] of s.multi) {Q.act(i, k);const a = Q.AG[i];a.thr = a.hun = 1;if (a.act) a.act.dur = 90}
    if (s.herd) {for (let i = 0; i < 13; i++) {Q.act(i, "drink");const a = Q.AG[i];a.thr = 1;if (a.act) a.act.dur = 90}Q.step(Math.round(s.herd * 30), 1 / 30)}
    // rest: animals sent to lie up as they would by themselves (the lions to their beds on the rock)
    if (s.rest) for (const i of s.rest) Q.act(i, "rest");
    if (s.sim) Q.step(Math.round(s.sim * 30), 1 / 30);
    // soaked to a given height (the waterhole's wet look), then dried for s.dry seconds
    if (s.wet != null && Q.wet) {Q.wet(s.an ? s.an[0] : s.an0, s.wet);if (s.dry) Q.step(Math.round(s.dry * 30), 1 / 30)}
    if (s.mur) {Q.mur(s.mur[0]);Q.step(Math.round(s.mur[1] * 30), 1 / 30)}
    // the flock held over a given spot (the pond, for its reflection)
    if (s.mset) for (let i = 0; i < 90; i++) {Q.MU.C.set(...s.mset);Q.MU.Cv.set(0, 0, 0);Q.step(1, 1 / 30)}
    if (Q.MU && Q.MU.pts) Q.MU.pts.visible = !s.nopts;
    // the orbit target sits inside the island: close views aim at the ground between the pond and the herd instead, as the
    // ocean's aim at its galleon, from the same fraction of the orbit distance
    if (s.rel) {const c = window.__cam0, [k, az, el] = s.rel, t = Q.toW(0, Q.gH(0, 1) + 1.2, 1), d = c.p.distanceTo(c.t) * k, a0 = Math.atan2(c.p.x - t.x, c.p.z - t.z) + az;
      Q.De.position.set(t.x + Math.sin(a0) * Math.cos(el) * d, t.y + Math.sin(el) * d, t.z + Math.cos(a0) * Math.cos(el) * d);
      if (Q.Ce) {Q.Ce.minDistance = .02;Q.Ce.target.copy(t);Q.Ce.update()}Q.De.lookAt(t)}
    if (s.cam) Q.lookAt(...s.cam);
    else if (!s.an && !s.fb && !s.hd && !s.rel) {const c = window.__cam0;Q.De.position.copy(c.p);if (Q.Ce) {Q.Ce.target.copy(c.t);Q.Ce.minDistance = c.md;Q.Ce.update()}Q.De.lookAt(c.t)}
    if (s.an) {const a = Q.AG[s.an[0]], [, d, h, ang, th] = s.an, y = Q.gH(a.x, a.z);
      // pond: look back at the animal from over the water, so nothing on the bank is in the way
      // portraits: framed off the way the body actually faces once the pose has settled (root to head), not the walk heading
      const hY = () => {const M = Q.mdHead && Q.mdHead(s.an[0]);if (M) return Math.atan2(M.H.x - a.x, M.H.z - a.z);const H = a.P.H[a.M.head], r = a.P.H[0];return Math.atan2(H.x - r.x, H.z - r.z)};
      const ya0 = s.pond ? Math.atan2(Q.POND.x - a.x, Q.POND.z - a.z) + .5 : (s.hy ? hY() : a.yaw) + ang;
      // the nearest angle to the asked one whose sight line passes no other animal
      const yA = y, blocked = y => Q.AG.some(b => {if (b === a || !b.m.visible) return false;const ex = a.x + Math.sin(y) * d, ez = a.z + Math.cos(y) * d, dx = a.x - ex, dz = a.z - ez, L = dx * dx + dz * dz;
        const t = Math.max(0, Math.min(1, ((b.x - ex) * dx + (b.z - ez) * dz) / L));return Math.hypot(ex + dx * t - b.x, ez + dz * t - b.z) < (b.sp && b.sp.gr || 1) * (b.s || 1) + .5})
        // or the eye or its sight line is under the ground or inside a boulder (the lions rest on the kopje)
        || (() => {const ex = a.x + Math.sin(y) * d, ez = a.z + Math.cos(y) * d;
          for (let k = 0; k <= 16; k++) {const t = k / 16, px = ex + (a.x - ex) * t, pz = ez + (a.z - ez) * t, py = (yA + h) + (th - h) * t;
            if (t < .85 && py < Q.gH(px, pz) + .25) return true;
            const gp = Q.gH(px, pz);
            if (t < .85 && (Q.TREES || []).some(tr => Math.hypot(px - tr.x, pz - tr.z) < (tr.k === "baobab" ? 2.7 : .8) && py < gp + tr.h * .8 || Math.hypot(px - tr.x, pz - tr.z) < tr.r * .95 && py > gp + tr.h * .4 && py < gp + tr.h * 1.15)) return true;
            if (t < .85 && (Q.SHRUBS || []).some(([sx, sz, sr]) => Math.hypot(px - sx, pz - sz) < sr + .4 && py < gp + 1.7)) return true;
            if (t < .85 && (Q.TERMITE || []).some(([mx, mz, mr]) => Math.hypot(px - mx, pz - mz) < mr * .8 && py < gp + mr * 1.9)) return true;
            if (t < .85 && (Q.BOULD || []).some(([bx, bz, rx, ry, rz]) => {const by = Q.gH(bx, bz) + ry * .42;return ((px - bx) / (rx * 1.45)) ** 2 + ((py - by) / (ry * 1.45)) ** 2 + ((pz - bz) / (rz * 1.45)) ** 2 < 1})) return true}
          return false})();
      let ya = ya0;for (let k = 0; k <= 24; k++) {const c = ya0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .26;if (!blocked(c)) {ya = c;break}}
      Q.lookAt(a.x + Math.sin(ya) * d, y + h, a.z + Math.cos(ya) * d, a.x, y + th, a.z);}
    if (s.hd) {const a = Q.AG[s.hd[0]], [, d, h, ang] = s.hd, M = Q.mdHead && Q.mdHead(s.hd[0]), hp = M ? M.tip : a.P.tip(a.M.head), ya = a.yaw + ang;
      Q.lookAt(hp.x + Math.sin(ya) * d, hp.y + h, hp.z + Math.cos(ya) * d, hp.x, hp.y - .05 * d, hp.z)}
    // an animal drawn from a rigged model is framed on that model's head bone, not the procedural pose running underneath
    if (s.hq) {const a = Q.AG[s.hq[0]], [, d, ang, h] = s.hq, M = Q.mdHead && Q.mdHead(s.hq[0]), H = M ? M.H : a.P.H[a.M.head], tp = M ? M.tip : a.P.tip(a.M.head), c = H.clone().lerp(tp, .55),
        ya = Math.atan2(tp.x - H.x, tp.z - H.z) + ang;
      Q.lookAt(c.x + Math.sin(ya) * d, c.y + h, c.z + Math.cos(ya) * d, c.x, c.y, c.z)}
    if (s.fb) {const b = Q.FB[s.fb[0]];
      if (s.perch && b.mode !== "perch") {for (let i = 0; i < 400 && b.mode !== "perch"; i++) {if (b.mode === "soar") b.t = -1;Q.step(15, 1 / 30)}}
      const [, d, h, ang] = s.fb, ya = b.yaw + ang;Q.lookAt(b.pos.x + Math.sin(ya) * d, b.pos.y + h, b.pos.z + Math.cos(ya) * d, b.pos.x, b.pos.y, b.pos.z)}
    if (s.mc) {const c = Q.MU.C, m = s.mc;Q.lookAt(c.x + m[0], c.y + m[1], c.z + m[2], c.x, c.y, c.z)}
    if (s.season != null) Q.season && Q.season(s.season);
    Q.settle && Q.settle();Q.lod && Q.lod();
    if (s.mur) Q.murSync();
    // a bird in flight moves on between the slow software frames: hold the scene still for it
    if (s.fb || s.hd || s.hq || s.go || s.mur) Q.freeze(true);
  }, {...s, LV});
  await frames(s.frames || 3);
  console.log("  eye", JSON.stringify(await page.evaluate(() => window.__serQA().eye())), JSON.stringify(await page.evaluate(i => {if (i == null) return null;const a = window.__serQA().AG[i];return {x: +a.x.toFixed(2), z: +a.z.toFixed(2), yaw: +a.yaw.toFixed(2), k: a.act && a.act.k, lv: a.md ? a.md.lv : null, px: a.px != null ? +a.px.toFixed(0) : null, sy: a.act && a.act.spot && +a.act.spot.yaw.toFixed(2)}}, s.an ? s.an[0] : s.an0 == null ? null : s.an0)));
  const f = path.join(OUT, `${n}${iphone ? "_ip" : mobile ? "_m" : ""}${argv.includes("--noglb") ? "_noglb" : ""}.png`);
  await page.screenshot({path: f});
  console.log("shot", f);
}
const bad = msgs.filter(m => /error|warn/i.test(m));
if (bad.length) console.log("console:", bad.slice(0, 20));
clearInterval(globalThis.__errIv);
await browser.close();srv.close();

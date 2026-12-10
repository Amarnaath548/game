/**
 * Vegetation kit: tree and prop builders for arena themes.
 * Re-exports builders split across vegTrees.js, vegProps.js, and vegScatter.js.
 */

export { banyans, pines, palms, cacti } from './vegTrees.js';
export { peepalNeem, gulmohars, bananas, bamboos } from './vegVariety.js';
export {
  rocks,
  agaves,
  pots,
  tufts,
  makeAgaveGeometry,
  makePotGeometry
} from './vegProps.js';
export { leafPiles, pebbles, ringWalls, flowers } from './vegScatter.js';

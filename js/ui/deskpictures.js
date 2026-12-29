import { makeResidentFigure, figureKey } from '../core/figure.js';
import { FESTIVE_RESIDENTS, FESTIVE_MODULES } from '../config.js';
import { pieceVariant } from '../core/owned.js';
import { meshKey } from '../core/amenityfit.js';
import { cardPortraitOf } from './portrait.js';
import { makeThumb } from './collection.js';

// Pictures for the desk's magazine and contact sheet, drawn once each from the game's own models (Run FL2)
const PICTURE_SEED = 26; // look seed of the pictured pieces
const LARGE_PX = 300; // magazine picture
const SMALL_PX = 120; // contact print

export function createDeskPictures(moduleView) {
  const made = new Map();
  // One build at a time: the module workers are shared with the scene
  let queue = Promise.resolve();
  function module(fv, large = false) {
    const key = `${fv}:${large}`;
    if (!made.has(key)) {
      const own = FESTIVE_MODULES[fv];
      const variant = pieceVariant({ family: own.family, fp: own.fp, seed: PICTURE_SEED, fv });
      const picture = queue.then(async () => {
        await moduleView.prepare([variant]);
        const part = moduleView.partOf(meshKey(variant));
        return part ? makeThumb(part, variant, large ? LARGE_PX : SMALL_PX) : null;
      }).catch(() => null);
      queue = picture;
      made.set(key, picture);
    }
    return made.get(key);
  }
  function resident(festive) {
    const record = { looks: `desk-${festive}`, rarity: FESTIVE_RESIDENTS[festive].rarities[0], festive };
    return cardPortraitOf(figureKey(record), makeResidentFigure(record));
  }
  return { module, resident };
}

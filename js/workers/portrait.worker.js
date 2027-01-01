import { makeResidentFigure } from '../core/figure.js';
import { figurePortrait } from '../core/figuremesh.js';

// Draws a resident's portrait off the main thread; the pixels go back without a copy
self.onmessage = (event) => {
  const { id, record, width, height, frame } = event.data;
  try {
    const result = figurePortrait(makeResidentFigure(record), { width, height, frame });
    self.postMessage({ id, done: true, result }, [result.buffer]);
  } catch (error) {
    self.postMessage({ id, error: String(error && error.message ? error.message : error) });
  }
};

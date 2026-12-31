import { snowScene, snowSheets } from '../core/snowfield.js';

// Works out the lying snow away from the page
self.onmessage = (event) => {
  const { id, radius, placed, clear } = event.data;
  try {
    const { ground, roofs, props } = snowSheets(snowScene(radius, placed, clear));
    const part = ({ positions, lifts, index }) => ({ positions, lifts, index });
    self.postMessage({ id, ground: part(ground), roofs: part(roofs), props }, [ground, roofs].flatMap(({ positions, lifts, index }) => [positions.buffer, lifts.buffer, index.buffer]));
    self.postMessage({ id, done: true });
  } catch (error) {
    self.postMessage({ id, error: String(error && error.message ? error.message : error) });
  }
};

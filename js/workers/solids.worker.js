import Module from '../../vendor/manifold/manifold.js';
import { loadManifold, createSolids } from '../core/solids.js';
import { meshKey } from '../core/amenityfit.js';
import { checkPrintability } from '../core/printability.js';

const ready = loadManifold(Module, {
  locateFile: (name) => new URL('../../vendor/manifold/' + name, import.meta.url).href,
}).then(createSolids);

// Waiting jobs; one marked first goes before the rest, between two pieces
const jobs = [];
let working = false;
self.onmessage = (event) => {
  if (event.data.first) jobs.unshift(event.data);
  else jobs.push(event.data);
  if (!working) work();
};

async function work() {
  working = true;
  while (jobs.length > 0) {
    const job = jobs[0];
    await buildNext(job);
    if (job.ended) jobs.splice(jobs.indexOf(job), 1);
    // Lets a new message in before the next piece
    await new Promise((done) => setTimeout(done));
  }
  working = false;
}

// One piece of a job, or its end
async function buildNext(job) {
  const { id, variants, clearance } = job;
  try {
    const solids = await ready;
    job.at = job.at || 0;
    if (job.at < variants.length) {
      const variant = variants[job.at++];
      const built = solids.buildVariant(variant, { clearance, connectors: true });
      const print = checkPrintability(built.solid, { pieces: built.parts });
      const part = { id, key: meshKey(variant), render: built.render, edges: built.edges, anchors: built.anchors, print, sockets: built.sockets };
      self.postMessage(part, [
        built.render.positions.buffer,
        built.render.colors.buffer,
        built.render.meta.buffer,
        built.render.index.buffer,
        built.edges.buffer,
      ]);
    }
    if (job.at < variants.length) return;
    job.ended = true;
    self.postMessage({ id, done: true });
  } catch (error) {
    job.ended = true;
    self.postMessage({ id, error: String(error && error.message ? error.message : error) });
  }
}

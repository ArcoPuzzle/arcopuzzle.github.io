import { spawn, execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { inflateSync } from 'node:zlib';

// Frost Line lineup: every festive figure and piece rendered alone through the Collection showroom
// node tools/lineup.js [--out screenshots/lineup] [--no-zip] [--only mallsanta,milk] [--gpu]
const ROOT = fileURLToPath(new URL('..', import.meta.url)); // repo root
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'; // headless browser
const SITE_PORT = 8093; // local server for this run only
const DEBUG_PORT = 9341; // browser debugging port
const PAGE_DIR = resolve(ROOT, 'screenshots', '.lineup-page'); // scratch page, removed after
const FIGURE_PX = 600; // resident shot size
const MODULE_PX = 800; // module shot size
const MODULE_STAGE_PX = 1600; // module page size before the crop
const CROP_MARGIN = 1.12; // crop square past the drawn piece and plinth
const PLINTH_LIP_MM = 8; // small plinth past the piece's footprint
const ROLLS_PER_KIND = 3; // random rolls per resident category
const SINGLE_KINDS = ['humbug', 'santa']; // one figure each
const SETTLE_MS = 400; // render frames before a shot
const BACKGROUND = '#e8e6e1'; // plain neutral backdrop
const MIN_INK_SHARE = 0.01; // a shot needs this share of pixels off the backdrop
const MAX_INK_SHARE = 0.97; // a crashed page has no backdrop left
const SHOTS_A_BROWSER = 20; // a fresh browser after this many shots
const LOOKS_A_SHOT = 12; // looks at a page before calling it blank
const SHOT_TRIES = 3; // tries per shot when the page crashes
const ANSWER_MS = 45000; // longest wait for one browser answer
const BACKDROP_RGB = [0xe8, 0xe6, 0xe1]; // backdrop colour for the pixel check
const BACKDROP_TOLERANCE = 6; // colour distance still counted as backdrop
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// The page: showroom, geometry worker and figure code, driven from here
const PAGE_HTML = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:${BACKGROUND};overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style></head>
<body><canvas id="stage"></canvas><script type="module" src="lineup-page.js"></script></body></html>`;
const PAGE_JS = `import * as THREE from '../../vendor/three/three.module.min.js';
import { createShowroom } from '../../js/render/showroom.js';
import { createModuleView } from '../../js/render/modules.js';
import { createWorkerClient } from '../../js/workers/client.js';
import { CONNECTOR_CLEARANCE_MM, FESTIVE_MODULES, FESTIVE_RESIDENTS, CELL_MM } from '../../js/config.js';
import { footprintSize } from '../../js/core/grid.js';
import { SHOWROOM_RADIUS_MM } from '../../js/render/showroom.js';
import { meshKey } from '../../js/core/amenityfit.js';
import { pieceVariant } from '../../js/core/owned.js';
import { rollFestiveResident } from '../../js/core/festiveresidents.js';
import { makeResidentFigure } from '../../js/core/figure.js';
import { figureMesh } from '../../js/render/figure.js';

const canvas = document.getElementById('stage');
const showroom = createShowroom(canvas, true);
const view = { scene: new THREE.Scene(), requestRender() {}, keepBusy() {}, now: () => performance.now(), onFrame: () => () => {} };
const solids = createWorkerClient(new URL('../../js/workers/solids.worker.js', import.meta.url));
const modules = createModuleView(view, (variants, onPart) => solids.call({ variants, clearance: CONNECTOR_CLEARANCE_MM }, onPart));
showroom.setActive(true);
const plinth = showroom.scene.children.find((child) => child.isMesh && !child.isInstancedMesh && child.geometry.type === 'CylinderGeometry');
const shown = () => showroom.scene.children.find((child) => child.isInstancedMesh || (child.isGroup && child.userData.dispose));

// Rolls of one category, first seeds that land on it
function rollsOf(kind, count) {
  const found = [];
  for (let seed = 1; found.length < count && seed < 200000; seed++) {
    const record = rollFestiveResident(seed, 'lineup-' + seed);
    if (record.festive === kind) found.push(record);
  }
  return found;
}

window.lineup = {
  kinds: () => ({ residents: Object.keys(FESTIVE_RESIDENTS), modules: Object.keys(FESTIVE_MODULES) }),
  rolls: (kind, count) => rollsOf(kind, count).map((record) => ({ name: record.name, rarity: record.rarity, looks: record.looks })),
  figure(kind, index, back) {
    const record = rollsOf(kind, index + 1)[index];
    plinth.visible = false;
    showroom.stage(null);
    const figure = makeResidentFigure(record);
    const mesh = figureMesh(figure);
    showroom.showFigure(mesh, figure.heightMm);
    mesh.rotation.z = back ? Math.PI : 0;
    return { name: record.name, rarity: record.rarity };
  },
  async module(fv, back) {
    const spec = FESTIVE_MODULES[fv];
    const variant = pieceVariant({ family: spec.family, fp: spec.fp, seed: 1, fv });
    await modules.prepare([variant]);
    const part = modules.partOf(meshKey(variant));
    if (!part) return { error: 'no geometry' };
    plinth.visible = true;
    const radius = Math.hypot(...footprintSize(spec.fp, 0)) * CELL_MM / 2 + ${PLINTH_LIP_MM};
    plinth.scale.set(radius / SHOWROOM_RADIUS_MM, radius / SHOWROOM_RADIUS_MM, 1);
    showroom.stage({ zoom: 10, spin: 0, headroom: 20 });
    showroom.show(part, variant);
    const mesh = shown();
    const offset = showroom.pieceFrame().offset;
    mesh.setMatrixAt(0, new THREE.Matrix4().makeRotationZ(back ? Math.PI : 0).multiply(new THREE.Matrix4().makeTranslation(offset[0], offset[1], 0)));
    mesh.instanceMatrix.needsUpdate = true;
    return { vertices: part.geometry.getAttribute('position').count };
  },
};
window.lineupReady = true;
`;

// Minimal CDP session over the browser's debugging socket
async function openBrowser(profile, gpu = false) {
  mkdirSync(profile, { recursive: true });
  const proc = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--disable-component-update', '--disable-sync', ...(gpu ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), 'about:blank'], { stdio: 'ignore' });
  let targets = null;
  for (let tries = 0; tries < 80 && !targets; tries++) {
    await sleep(250);
    try {
      targets = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
    } catch {
      targets = null;
    }
  }
  if (!targets) throw new Error('browser did not start');
  const socket = new WebSocket(targets.find((target) => target.type === 'page').webSocketDebuggerUrl);
  await new Promise((done) => socket.addEventListener('open', done, { once: true }));
  let next = 0;
  const waiting = new Map();
  const errors = [];
  let crashed = false;
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id && waiting.has(message.id)) {
      waiting.get(message.id)(message);
      waiting.delete(message.id);
    } else if (message.method === 'Inspector.targetCrashed') {
      crashed = true;
      for (const done of waiting.values()) done({ error: { message: 'page crashed' } });
      waiting.clear();
    } else if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  });
  const send = async (method, params = {}) => {
    const id = ++next;
    let timer = null;
    const answer = await new Promise((done) => {
      if (crashed && method !== 'Browser.close') return done({ error: { message: 'page crashed' } });
      timer = setTimeout(() => done({ error: { message: `${method} gave no answer` } }), ANSWER_MS);
      waiting.set(id, done);
      socket.send(JSON.stringify({ id, method, params }));
    });
    clearTimeout(timer);
    if (answer.error) throw new Error(answer.error.message);
    return answer;
  };
  await send('Inspector.enable');
  await send('Runtime.enable');
  await send('Page.enable');
  const evaluate = async (expression) => {
    const answer = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (answer.result.exceptionDetails) throw new Error(answer.result.exceptionDetails.exception?.description || answer.result.exceptionDetails.text);
    return answer.result.result.value;
  };
  return {
    send, evaluate, errors,
    raw: async () => Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'),
    size: (px) => send('Emulation.setDeviceMetricsOverride', { width: px, height: px, deviceScaleFactor: 1, mobile: false }),
    async shot(file, clip = null) {
      const answer = await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip } : {}) });
      writeFileSync(file, Buffer.from(answer.result.data, 'base64'));
    },
    async close() {
      try {
        await send('Browser.close');
      } catch {
        // already gone
      }
      socket.close();
      await sleep(800);
      try {
        proc.kill();
      } catch {
        // already gone
      }
    },
  };
}

// PNG pixels as RGB rows (8 bit, RGB or RGBA, not interlaced)
export function decodePng(png) {
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  const channels = { 2: 3, 6: 4 }[png[25]];
  if (png[24] !== 8 || !channels || png[28] !== 0) throw new Error('unexpected PNG format');
  const chunks = [];
  for (let at = 8; at < png.length;) {
    const length = png.readUInt32BE(at);
    if (png.toString('ascii', at + 4, at + 8) === 'IDAT') chunks.push(png.subarray(at + 8, at + 8 + length));
    at += length + 12;
  }
  const raw = inflateSync(Buffer.concat(chunks));
  const stride = width * channels;
  const rgb = new Uint8Array(width * height * 3);
  let above = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const row = new Uint8Array(stride);
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? row[x - channels] : 0;
      const up = above[x];
      const corner = x >= channels ? above[x - channels] : 0;
      const guess = left + up - corner;
      const [toLeft, toUp, toCorner] = [Math.abs(guess - left), Math.abs(guess - up), Math.abs(guess - corner)];
      const paeth = toLeft <= toUp && toLeft <= toCorner ? left : toUp <= toCorner ? up : corner;
      row[x] = (raw[y * (stride + 1) + 1 + x] + [0, left, up, (left + up) >> 1, paeth][filter]) & 255;
    }
    for (let x = 0; x < width; x++) for (let k = 0; k < 3; k++) rgb[(y * width + x) * 3 + k] = row[x * channels + k];
    above = row;
  }
  return { width, height, rgb };
}

const inked = (rgb, at, backdrop, tolerance) => Math.abs(rgb[at] - backdrop[0]) + Math.abs(rgb[at + 1] - backdrop[1]) + Math.abs(rgb[at + 2] - backdrop[2]) > tolerance;

// Share of pixels that differ from the backdrop
export function inkShare(png, backdrop = BACKDROP_RGB, tolerance = BACKDROP_TOLERANCE) {
  const { width, height, rgb } = decodePng(png);
  let count = 0;
  for (let at = 0; at < rgb.length; at += 3) if (inked(rgb, at, backdrop, tolerance)) count++;
  return count / (width * height);
}

// Box round everything drawn, in pixels, or null
export function inkBox(png, backdrop = BACKDROP_RGB, tolerance = BACKDROP_TOLERANCE) {
  const { width, height, rgb } = decodePng(png);
  let box = null;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!inked(rgb, (y * width + x) * 3, backdrop, tolerance)) continue;
      if (!box) box = { left: x, top: y, right: x, bottom: y };
      box.left = Math.min(box.left, x);
      box.right = Math.max(box.right, x);
      box.top = Math.min(box.top, y);
      box.bottom = Math.max(box.bottom, y);
    }
  }
  return box;
}

// Square crop round a box, kept inside the page, scaled to the shot size
export function cropAround(box, page, shot, margin = CROP_MARGIN) {
  const side = Math.min(page, Math.ceil(Math.max(box.right - box.left, box.bottom - box.top) * margin));
  const clamp = (centre) => Math.max(0, Math.min(page - side, Math.round(centre - side / 2)));
  return { x: clamp((box.left + box.right) / 2), y: clamp((box.top + box.bottom) / 2), width: side, height: side, scale: shot / side };
}

async function run() {
  const args = process.argv.slice(2);
  const outArg = args.includes('--out') ? args[args.indexOf('--out') + 1] : 'screenshots/lineup';
  const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
  const gpu = args.includes('--gpu');
  const out = resolve(ROOT, outArg);
  const fresh = `${out}-new`;
  rmSync(fresh, { recursive: true, force: true });
  mkdirSync(fresh, { recursive: true });
  mkdirSync(PAGE_DIR, { recursive: true });
  writeFileSync(join(PAGE_DIR, 'index.html'), PAGE_HTML);
  writeFileSync(join(PAGE_DIR, 'lineup-page.js'), PAGE_JS);
  const server = spawn(process.execPath, [resolve(ROOT, 'tools/serve.js')], { env: { ...process.env, PORT: String(SITE_PORT) }, stdio: 'ignore' });
  const profiles = [];
  const saved = [];
  const problems = [];
  let browser = null;
  let taken = 0;
  const closeBrowser = async () => {
    if (browser) await browser.close();
    browser = null;
  };
  const readyBrowser = async (px) => {
    if (browser && taken >= SHOTS_A_BROWSER) await closeBrowser();
    if (!browser) {
      profiles.push(resolve(tmpdir(), `edgeprof-lineup-${process.pid}-${profiles.length}`));
      browser = await openBrowser(profiles.at(-1), gpu);
      taken = 0;
      await browser.send('Page.navigate', { url: `http://127.0.0.1:${SITE_PORT}/screenshots/.lineup-page/index.html` });
      for (let tries = 0; tries < 100 && !(await browser.evaluate('!!window.lineupReady').catch(() => false)); tries++) await sleep(200);
    }
    await browser.size(px);
  };
  // One shot, tried again in a fresh browser after a crash
  const take = async (name, px, stage, crop = false) => {
    for (let tries = 1; ; tries++) {
      try {
        await readyBrowser(px);
        const answer = await browser.evaluate(stage);
        if (answer.error) throw new Error(answer.error);
        const file = join(fresh, name);
        let share = 0;
        // A cold browser can need several looks before its first frame
        for (let looks = 0; looks < LOOKS_A_SHOT && (share < MIN_INK_SHARE || share > MAX_INK_SHARE); looks++) {
          await sleep(SETTLE_MS);
          const box = crop ? inkBox(await browser.raw()) : null;
          if (crop && !box) continue;
          await browser.shot(file, box ? cropAround(box, MODULE_STAGE_PX, MODULE_PX) : null);
          share = inkShare(readFileSync(file));
        }
        if (share < MIN_INK_SHARE || share > MAX_INK_SHARE) throw new Error(`looks blank (${(share * 100).toFixed(2)}% drawn)`);
        if (browser.errors.length > 0) throw new Error(`page error: ${browser.errors[0]}`);
        taken++;
        saved.push(name);
        return;
      } catch (error) {
        await closeBrowser();
        if (tries >= SHOT_TRIES) {
          problems.push(`${name}: ${error.message}`);
          return;
        }
        console.log(`${name}: ${error.message}, trying again.`);
      }
    }
  };
  try {
    await sleep(800);
    await readyBrowser(FIGURE_PX);
    const kinds = await browser.evaluate('window.lineup.kinds()');
    if (only) for (const list of Object.keys(kinds)) kinds[list] = kinds[list].filter((name) => only.includes(name));
    // Residents: three rolls per category, one Humbug and one Santa
    for (const kind of kinds.residents) {
      const count = SINGLE_KINDS.includes(kind) ? 1 : ROLLS_PER_KIND;
      for (let index = 0; index < count; index++) {
        for (const back of [false, true]) {
          await take(`resident-${kind}${count > 1 ? `-${index + 1}` : ''}-${back ? 'back' : 'front'}.png`, FIGURE_PX, `window.lineup.figure(${JSON.stringify(kind)}, ${index}, ${back})`);
        }
      }
    }
    // Modules: every festive and special piece and the Snow machine
    for (const fv of kinds.modules) {
      for (const back of [false, true]) await take(`module-${fv}-${back ? 'back' : 'front'}.png`, MODULE_STAGE_PX, `window.lineup.module(${JSON.stringify(fv)}, ${back})`, true);
    }
  } finally {
    await closeBrowser();
    server.kill();
    rmSync(PAGE_DIR, { recursive: true, force: true });
    // Browser helpers can hold a profile for a moment after closing
    for (const profile of profiles) {
      try {
        rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 500 });
      } catch {
        console.log(`Could not delete ${profile}; delete it by hand.`);
      }
    }
  }
  console.log(`Drew ${saved.length} images.`);
  for (const problem of problems) console.log(`Problem: ${problem}`);
  process.exitCode = problems.length > 0 ? 1 : 0;
  // The old lineup stays until a whole run is good
  if (problems.length > 0) {
    console.log(`Left ${outArg} as it was; the good images are in ${outArg}-new.`);
    return;
  }
  if (!only) rmSync(out, { recursive: true, force: true });
  cpSync(fresh, out, { recursive: true });
  rmSync(fresh, { recursive: true, force: true });
  console.log(`Saved to ${outArg}.`);
  if (!args.includes('--no-zip')) {
    const zip = `${out}.zip`;
    rmSync(zip, { force: true });
    execFileSync('tar', ['-a', '-c', '-f', zip, '-C', resolve(out, '..'), readdirSync(resolve(out, '..')).find((name) => resolve(out, '..', name) === out)]);
    if (existsSync(zip)) console.log(`Zipped to ${outArg}.zip (${Math.round(statSync(zip).size / 1024)} KB).`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) run();

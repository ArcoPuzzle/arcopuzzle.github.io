import * as THREE from '../../vendor/three/three.module.min.js';
import { isTouch } from '../ui/inputmode.js';

const CLICK_SLOP_PX = 5; // pointer travel still counted as a click
const TOUCH_SLOP_PX = 12; // the same for a fingertip
const HOLD_MS = 500; // a still finger this long stands in for a right click
const DOUBLE_TAP_MS = 350; // two taps this close together are a double click
const DOUBLE_TAP_PX = 28; // and this near each other
const INSIDE_MM = 1; // step past a hit face into the module

// Handlers: onPick(id or null, shiftKey, event), onDouble(id or null), onHold({clientX, clientY})
export function createPicker(canvas, rig, moduleView, handlers) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pressed = null;

  function aim(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((event.clientY - rect.top) / rect.height) * 2);
    rig.camera.updateMatrixWorld();
    raycaster.setFromCamera(pointer, rig.camera);
  }

  function pickAt(event) {
    aim(event);
    return moduleView.pick(raycaster);
  }

  // Point in mm on a module or the plinth plane
  function targetAt(event) {
    aim(event);
    const { origin, direction } = raycaster.ray;
    const hit = moduleView.pickPoint(raycaster);
    if (hit) return { x: hit.point.x + direction.x * INSIDE_MM, y: hit.point.y + direction.y * INSIDE_MM };
    if (direction.z >= 0) return null;
    const reach = -origin.z / direction.z;
    return { x: origin.x + direction.x * reach, y: origin.y + direction.y * reach };
  }

  // Pointer ray in mm and the height of the surface it meets first
  function rayAt(event) {
    aim(event);
    const { origin, direction } = raycaster.ray;
    const hit = moduleView.pickPoint(raycaster);
    return { origin: origin.toArray(), direction: direction.toArray(), floor: hit ? hit.point.z : 0 };
  }

  // Point in mm just outside the surface under the pointer, plinth top included
  function pointAt(event, back = 0) {
    aim(event);
    const { origin, direction } = raycaster.ray;
    const hit = moduleView.pickPoint(raycaster);
    if (hit) return [hit.point.x - direction.x * back, hit.point.y - direction.y * back, hit.point.z - direction.z * back];
    if (direction.z >= 0) return null;
    const reach = -origin.z / direction.z;
    return [origin.x + direction.x * reach, origin.y + direction.y * reach, 0];
  }

  // Surface under the pointer: point, outward normal and module id, plinth top included
  function surfaceAt(event) {
    aim(event);
    const { origin, direction } = raycaster.ray;
    const hit = moduleView.pickPoint(raycaster);
    if (hit) {
      const normal = hit.normal && hit.normal[0] * direction.x + hit.normal[1] * direction.y + hit.normal[2] * direction.z < 0 ? hit.normal : direction.toArray().map((value) => -value);
      return { point: hit.point.toArray(), normal, module: hit.id };
    }
    if (direction.z >= 0) return null;
    const reach = -origin.z / direction.z;
    return { point: [origin.x + direction.x * reach, origin.y + direction.y * reach, 0], normal: [0, 0, 1], module: null };
  }

  // Every surface under the pointer, nearest first, plinth top last
  function surfacesAt(event) {
    aim(event);
    const { origin, direction } = raycaster.ray;
    const facing = (normal) => (normal && normal[0] * direction.x + normal[1] * direction.y + normal[2] * direction.z < 0 ? normal : direction.toArray().map((value) => -value));
    const out = moduleView.pickPoints(raycaster).map((hit) => ({ point: hit.point.toArray(), normal: facing(hit.normal), module: hit.id }));
    if (direction.z < 0) {
      const reach = -origin.z / direction.z;
      out.push({ point: [origin.x + direction.x * reach, origin.y + direction.y * reach, 0], normal: [0, 0, 1], module: null });
    }
    return out;
  }

  const slopOf = (event) => (isTouch(event) ? TOUCH_SLOP_PX : CLICK_SLOP_PX);
  let holdTimer = 0;
  let lastTap = null;
  let doubledAt = -Infinity;
  // A second finger or a drag is the camera's, never a tap or a hold
  const drop = () => {
    pressed = null;
    clearTimeout(holdTimer);
  };
  canvas.addEventListener('pointerdown', (event) => {
    drop();
    if (event.isPrimary === false || event.button !== 0) return;
    pressed = [event.clientX, event.clientY];
    if (!isTouch(event) || !handlers.onHold) return;
    const { clientX, clientY } = event;
    holdTimer = setTimeout(() => {
      if (!pressed) return;
      pressed = null;
      handlers.onHold({ clientX, clientY });
    }, HOLD_MS);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (pressed && Math.hypot(event.clientX - pressed[0], event.clientY - pressed[1]) > slopOf(event)) clearTimeout(holdTimer);
  });
  canvas.addEventListener('pointercancel', drop);
  // Holding a finger down is handled above, so the browser's own menu event is dropped
  let fingerLast = false;
  window.addEventListener('pointerdown', (event) => {
    fingerLast = isTouch(event) && event.button === 0;
  }, true);
  window.addEventListener('contextmenu', (event) => {
    if (!event.isTrusted || !fingerLast || event.target !== canvas) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  // Touch browsers do not all send a double click
  function doubleTap(event) {
    const now = performance.now();
    const again = lastTap && now - lastTap.time <= DOUBLE_TAP_MS && Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) <= DOUBLE_TAP_PX;
    lastTap = again ? null : { x: event.clientX, y: event.clientY, time: now };
    if (!again) return;
    doubledAt = now;
    handlers.onDouble(pickAt(event));
  }
  canvas.addEventListener('pointerup', (event) => {
    if (!pressed || event.button !== 0) return;
    const travel = Math.hypot(event.clientX - pressed[0], event.clientY - pressed[1]);
    drop();
    if (travel > slopOf(event)) return;
    handlers.onPick(pickAt(event), event.shiftKey, event);
    if (isTouch(event)) doubleTap(event);
  });
  canvas.addEventListener('dblclick', (event) => {
    if (performance.now() - doubledAt > DOUBLE_TAP_MS) handlers.onDouble(pickAt(event));
  });
  return { targetAt, pointAt, rayAt, surfaceAt, surfacesAt, idAt: pickAt };
}

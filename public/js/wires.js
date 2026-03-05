import { components, wires, wireDrawing } from './state.js';
import { getPinPosition, findPinAt } from './pins.js';
import { clientToWorkspace } from './workspace.js';

/**
 * @typedef {Object} WireObject
 * @property {string} id
 * @property {string} fromComponentId
 * @property {number} fromOutputIndex
 * @property {string} toComponentId
 * @property {number} toInputIndex
 * @property {SVGPathElement} element
 */

const wireLayer = document.getElementById('wire-layer');
const workspace = document.getElementById('workspace');

// Callbacks injected from main.js
let onWireComplete = null;
let onWireDeleted  = null;

export function setWireCallback(onComplete, onDelete) {
  onWireComplete = onComplete;
  onWireDeleted  = onDelete;
}

/** Bezier wire path string */
function wirePath(x1, y1, x2, y2) {
  const cpOffset = Math.max(Math.abs(x2 - x1) * 0.5, 60);
  return `M ${x1} ${y1} C ${x1 + cpOffset} ${y1}, ${x2 - cpOffset} ${y2}, ${x2} ${y2}`;
}

/** Create an SVG <path> for a wire */
function makePathEl(cls = 'wire-path') {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.classList.add(cls);
  return path;
}

/**
 * Start drawing a wire from an output pin.
 * @param {import('./components.js').ComponentObject} comp
 * @param {number} outputIndex
 */
export function startWire(comp, outputIndex) {
  // Already drawing
  if (wireDrawing.active) cancelWire();

  wireDrawing.active          = true;
  wireDrawing.fromComponentId = comp.id;
  wireDrawing.fromOutputIndex = outputIndex;

  const preview = makePathEl();
  preview.classList.add('wire-preview');
  wireLayer.appendChild(preview);
  wireDrawing.previewEl = preview;
}

/**
 * Update the preview wire to follow the mouse.
 */
export function updateWirePreview(clientX, clientY) {
  if (!wireDrawing.active || !wireDrawing.previewEl) return;

  const from = components.get(wireDrawing.fromComponentId);
  if (!from) return;

  const start = getPinPosition(from, 'output', wireDrawing.fromOutputIndex);
  const ws    = clientToWorkspace(clientX, clientY);

  wireDrawing.previewEl.setAttribute('d', wirePath(start.x, start.y, ws.x, ws.y));
}

/**
 * Attempt to complete the wire at the given mouse position.
 * Returns true if a wire was created.
 */
export function finishWire(clientX, clientY) {
  if (!wireDrawing.active) return false;

  const ws = clientToWorkspace(clientX, clientY);
  const hit = findPinAt(ws.x, ws.y, 'input');

  if (!hit) {
    cancelWire();
    return false;
  }

  const { comp: toComp, index: toInputIndex } = hit;
  const fromComp = components.get(wireDrawing.fromComponentId);

  // Validation
  if (!fromComp || !toComp) { cancelWire(); return false; }
  if (fromComp.id === toComp.id) { cancelWire(); return false; } // no self-loops

  // Check no existing wire on this input
  const inputOccupied = wires.find(
    w => w.toComponentId === toComp.id && w.toInputIndex === toInputIndex
  );
  if (inputOccupied) { cancelWire(); return false; }

  // Create wire
  const start = getPinPosition(fromComp, 'output', wireDrawing.fromOutputIndex);
  const end   = getPinPosition(toComp,   'input',  toInputIndex);

  const path = makePathEl('wire-path');
  path.setAttribute('d', wirePath(start.x, start.y, end.x, end.y));
  wireLayer.appendChild(path);

  const wire = {
    id: `wire_${crypto.randomUUID()}`,
    fromComponentId:  fromComp.id,
    fromOutputIndex:  wireDrawing.fromOutputIndex,
    toComponentId:    toComp.id,
    toInputIndex,
    element: path,
  };

  attachDeleteHandler(wire);
  wires.push(wire);
  cleanupPreview();
  onWireComplete?.();
  return true;
}

/** Cancel in-progress wire draw */
export function cancelWire() {
  cleanupPreview();
}

/** Attach a click handler that deletes the wire when clicked. */
function attachDeleteHandler(wire) {
  wire.element.addEventListener('click', e => {
    // Don't interfere if a wire draw is in progress
    if (wireDrawing.active) return;
    e.stopPropagation();
    removeWireById(wire.id);
    onWireDeleted?.();
  });
}

function cleanupPreview() {
  if (wireDrawing.previewEl) {
    wireDrawing.previewEl.remove();
    wireDrawing.previewEl = null;
  }
  wireDrawing.active          = false;
  wireDrawing.fromComponentId = null;
  wireDrawing.fromOutputIndex = null;
}

/**
 * Remove all wires connected to a component (by id).
 */
export function removeWiresForComponent(compId) {
  for (let i = wires.length - 1; i >= 0; i--) {
    const w = wires[i];
    if (w.fromComponentId === compId || w.toComponentId === compId) {
      w.element.remove();
      wires.splice(i, 1);
    }
  }
}

/**
 * Redraw all wire paths (call after any component moves).
 */
export function redrawAllWires() {
  for (const w of wires) {
    const from = components.get(w.fromComponentId);
    const to   = components.get(w.toComponentId);
    if (!from || !to) continue;
    const start = getPinPosition(from, 'output', w.fromOutputIndex);
    const end   = getPinPosition(to,   'input',  w.toInputIndex);
    w.element.setAttribute('d', wirePath(start.x, start.y, end.x, end.y));
  }
}

/**
 * Update wire stroke colors based on signal values.
 */
export function updateWireColors() {
  for (const w of wires) {
    const from = components.get(w.fromComponentId);
    if (!from) continue;
    const signal = from.outputValues[w.fromOutputIndex] ?? 0;
    w.element.classList.toggle('signal-on', !!signal);
  }
}

/**
 * Remove a specific wire by id.
 */
export function removeWireById(wireId) {
  const idx = wires.findIndex(w => w.id === wireId);
  if (idx === -1) return;
  wires[idx].element.remove();
  wires.splice(idx, 1);
}

/**
 * Clear all wires from the canvas.
 */
export function clearAllWires() {
  for (const w of wires) w.element.remove();
  wires.length = 0;
}

/**
 * Restore a wire from saved data (for load).
 */
export function restoreWire(wireData) {
  const from = components.get(wireData.fromComponentId);
  const to   = components.get(wireData.toComponentId);
  if (!from || !to) return null;

  const start = getPinPosition(from, 'output', wireData.fromOutputIndex);
  const end   = getPinPosition(to,   'input',  wireData.toInputIndex);

  const path = makePathEl('wire-path');
  path.setAttribute('d', wirePath(start.x, start.y, end.x, end.y));
  wireLayer.appendChild(path);

  const wire = {
    id: wireData.id ?? `wire_${crypto.randomUUID()}`,
    fromComponentId:  wireData.fromComponentId,
    fromOutputIndex:  wireData.fromOutputIndex,
    toComponentId:    wireData.toComponentId,
    toInputIndex:     wireData.toInputIndex,
    element: path,
  };
  attachDeleteHandler(wire);
  wires.push(wire);
  return wire;
}

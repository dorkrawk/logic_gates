import { PIN_PROTRUDE } from './constants.js';
import { components } from './state.js';

/**
 * Get the workspace-relative center coordinates of a pin.
 * Gates use custom offsets stored on the component; I/O uses generic calculation.
 */
export function getPinPosition(comp, side, index) {
  // Gate-shaped components have explicit pin offset arrays
  if (side === 'input' && comp.inputPinOffsets) {
    const off = comp.inputPinOffsets[index];
    return { x: comp.x + off.x, y: comp.y + off.y };
  }
  if (side === 'output' && comp.outputPinOffsets) {
    const off = comp.outputPinOffsets[index];
    return { x: comp.x + off.x, y: comp.y + off.y };
  }

  // Generic: evenly distribute pins along the left (inputs) or right (outputs) side
  const count = side === 'input' ? comp.inputCount : comp.outputCount;
  const step  = comp.height / (count + 1);
  const y     = comp.y + step * (index + 1);

  return side === 'input'
    ? { x: comp.x - PIN_PROTRUDE, y }
    : { x: comp.x + comp.width + PIN_PROTRUDE, y };
}

/**
 * Render pin dots onto a component element.
 */
export function renderPins(comp, onOutputPinMousedown, onInputPinMousedown) {
  comp.element.querySelectorAll('.pin').forEach(p => p.remove());

  for (let i = 0; i < comp.inputCount; i++) {
    const pin = makePinEl('input', i);
    positionPinEl(pin, comp, 'input', i);
    pin.addEventListener('mousedown', e => { e.stopPropagation(); onInputPinMousedown(comp, i, e); });
    comp.element.appendChild(pin);
  }

  for (let i = 0; i < comp.outputCount; i++) {
    const pin = makePinEl('output', i);
    positionPinEl(pin, comp, 'output', i);
    pin.addEventListener('mousedown', e => { e.stopPropagation(); onOutputPinMousedown(comp, i, e); });
    comp.element.appendChild(pin);
  }
}

function makePinEl(side, index) {
  const pin = document.createElement('div');
  pin.className = `pin ${side}-pin`;
  pin.dataset.pinType  = side;
  pin.dataset.pinIndex = index;
  return pin;
}

function positionPinEl(pin, comp, side, index) {
  // Gates: use custom offsets (pin dot centered at offset position)
  const offsets = side === 'input' ? comp.inputPinOffsets : comp.outputPinOffsets;
  if (offsets) {
    const off = offsets[index];
    pin.style.left = `${off.x - 6}px`;
    pin.style.top  = `${off.y - 6}px`;
    return;
  }

  // Generic: distribute along the edge
  const count = side === 'input' ? comp.inputCount : comp.outputCount;
  const step  = comp.height / (count + 1);
  const relY  = step * (index + 1) - 6;

  pin.style.left = side === 'input'
    ? `-${PIN_PROTRUDE + 3}px`
    : `${comp.width + PIN_PROTRUDE - 3}px`;
  pin.style.top = `${relY}px`;
}

export function updatePinVisuals(comp) {
  comp.element.querySelectorAll('.pin').forEach(pin => {
    const idx    = parseInt(pin.dataset.pinIndex);
    const side   = pin.dataset.pinType;
    const signal = side === 'input'
      ? (comp.inputValues[idx]  ?? 0)
      : (comp.outputValues[idx] ?? 0);
    pin.classList.toggle('signal-on', !!signal);
  });
}

/**
 * Hit-test: find the nearest pin within radius of workspace coords (wx, wy).
 */
export function findPinAt(wx, wy, kind = 'any', radius = 16) {
  let best = null;
  let bestDist = radius;

  for (const comp of components.values()) {
    const sides = kind === 'any' ? ['input', 'output'] : [kind];
    for (const side of sides) {
      const count = side === 'input' ? comp.inputCount : comp.outputCount;
      for (let i = 0; i < count; i++) {
        const pos  = getPinPosition(comp, side, i);
        const dist = Math.hypot(pos.x - wx, pos.y - wy);
        if (dist < bestDist) { bestDist = dist; best = { comp, side, index: i }; }
      }
    }
  }
  return best;
}

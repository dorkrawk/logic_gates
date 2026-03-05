import {
  COMPONENT_WIDTH, COMPONENT_HEIGHT,
  GATE_WIDTH, GATE_HEIGHT, GATE_TYPES,
  TALL_HEIGHT, TALL_TYPES,
  BIG_HEIGHT, BIG_TYPES,
  TYPE_CONFIG,
} from './constants.js';
import { components } from './state.js';
import { makeGateSVG, GATE_PIN_OFFSETS } from './gateShapes.js';

/**
 * @typedef {Object} ComponentObject
 * @property {string} id
 * @property {string} type
 * @property {number} x
 * @property {number} y
 * @property {number} inputCount
 * @property {number} outputCount
 * @property {number[]} inputValues
 * @property {number[]} outputValues
 * @property {number|null} userValue
 * @property {HTMLElement} element
 * @property {number} width
 * @property {number} height
 * @property {Array<{x,y}>|null} inputPinOffsets   - custom pin positions (gates only)
 * @property {Array<{x,y}>|null} outputPinOffsets
 */

let onDeleteComponent = null;
let onUserValueChange = null;

export function setComponentCallbacks(onDelete, onValueChange) {
  onDeleteComponent = onDelete;
  onUserValueChange = onValueChange;
}

/**
 * Create and register a new component.
 */
export function createComponent(type, x, y, options = {}) {
  const cfg = TYPE_CONFIG[type];
  if (!cfg) throw new Error(`Unknown component type: ${type}`);

  const id     = options.id ?? `comp_${crypto.randomUUID()}`;
  const isGate = GATE_TYPES.has(type);
  const width  = isGate ? GATE_WIDTH  : COMPONENT_WIDTH;
  const height = isGate ? GATE_HEIGHT
               : BIG_TYPES.has(type)  ? BIG_HEIGHT
               : TALL_TYPES.has(type) ? TALL_HEIGHT
               : COMPONENT_HEIGHT;

  const comp = {
    id, type, x, y, width, height,
    inputCount:   cfg.inputs,
    outputCount:  cfg.outputs,
    inputValues:  Array(cfg.inputs).fill(0),
    outputValues: Array(cfg.outputs).fill(0),
    userValue: options.userValue ?? (
      type === 'BINARY_INPUT'  ? 0    :
      type === 'DECIMAL_INPUT' ? 0    :
      type === 'TEXT_LABEL'    ? 'Label' : null
    ),
    // Custom pin positions for gate shapes (null = use generic calculation)
    inputPinOffsets:  isGate ? GATE_PIN_OFFSETS[type].inputs  : null,
    outputPinOffsets: isGate ? GATE_PIN_OFFSETS[type].outputs : null,
    element: null,
  };

  comp.element = buildElement(comp);
  components.set(id, comp);
  return comp;
}

function buildElement(comp) {
  const el = document.createElement('div');
  el.className = 'component';
  if (GATE_TYPES.has(comp.type)) el.classList.add('gate-shape');
  el.dataset.id   = comp.id;
  el.dataset.type = comp.type;
  el.style.left   = `${comp.x}px`;
  el.style.top    = `${comp.y}px`;
  // TEXT_LABEL sizes itself to its content via CSS
  if (comp.type !== 'TEXT_LABEL') {
    el.style.width  = `${comp.width}px`;
    el.style.height = `${comp.height}px`;
  }

  // Apply background/border inline so they work regardless of CSS caching
  const BG = {
    BINARY_INPUT:      ['#fff176', '#f9a825'],
    BINARY_OUTPUT:     ['#f8bbd0', '#880e4f'],
    DECIMAL_INPUT:     ['#ffcc80', '#e65100'],
    DECIMAL_DISPLAY:   ['#80cbc4', '#00695c'],
    BIG_NUMBER_OUTPUT: ['#b39ddb', '#512da8'],
  };
  if (BG[comp.type]) {
    el.style.background  = BG[comp.type][0];
    el.style.borderColor = BG[comp.type][1];
  }

  // Delete button (shown on hover via CSS)
  const delBtn = document.createElement('button');
  delBtn.className = 'delete-btn';
  delBtn.textContent = '×';
  delBtn.title = 'Delete';
  delBtn.addEventListener('mousedown', e => {
    e.stopPropagation();
    onDeleteComponent?.(comp.id);
  });
  el.appendChild(delBtn);

  if (GATE_TYPES.has(comp.type)) {
    // SVG gate symbol fills the component div
    el.appendChild(makeGateSVG(comp.type));
  } else if (comp.type === 'TEXT_LABEL') {
    const text = document.createElement('div');
    text.className = 'label-text';
    text.textContent = comp.userValue || 'Label';

    // Double-click enters edit mode
    text.addEventListener('dblclick', e => {
      e.stopPropagation();
      text.contentEditable = 'true';
      text.focus();
      // Select all so typing immediately replaces
      const range = document.createRange();
      range.selectNodeContents(text);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    });

    text.addEventListener('blur', () => {
      text.contentEditable = 'false';
      comp.userValue = text.textContent.trim() || 'Label';
      text.textContent = comp.userValue;
    });

    text.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); text.blur(); }
      if (e.key === 'Escape') { text.textContent = comp.userValue; text.blur(); }
      e.stopPropagation();
    });

    // Block drag while editing
    text.addEventListener('mousedown', e => {
      if (text.contentEditable === 'true') e.stopPropagation();
    });

    el.appendChild(text);
    comp._labelText = text;
  } else {
    // Styled box with label + interactive controls
    const label = document.createElement('div');
    label.className = 'component-label';
    label.textContent = TYPE_CONFIG[comp.type].label;
    el.appendChild(label);

    if (comp.type === 'BINARY_INPUT') {
      const btn = document.createElement('div');
      btn.className = 'binary-toggle' + (comp.userValue ? ' on' : '');
      btn.textContent = comp.userValue ? '1' : '0';
      btn.addEventListener('mousedown', e => {
        e.stopPropagation();
        comp.userValue = comp.userValue ? 0 : 1;
        btn.textContent = comp.userValue ? '1' : '0';
        btn.classList.toggle('on', !!comp.userValue);
        onUserValueChange?.();
      });
      el.appendChild(btn);
      comp._toggleBtn = btn;
    }

    if (comp.type === 'DECIMAL_INPUT') {
      const controls = document.createElement('div');
      controls.className = 'decimal-input-controls';

      const decBtn      = document.createElement('button');
      decBtn.textContent = '−';
      const valueDisplay = document.createElement('div');
      valueDisplay.className  = 'decimal-value-display';
      valueDisplay.textContent = comp.userValue ?? 0;
      const incBtn      = document.createElement('button');
      incBtn.textContent = '+';

      const update = () => { valueDisplay.textContent = comp.userValue; onUserValueChange?.(); };

      decBtn.addEventListener('mousedown', e => { e.stopPropagation(); if (comp.userValue > 0)  { comp.userValue--; update(); } });
      incBtn.addEventListener('mousedown', e => { e.stopPropagation(); if (comp.userValue < 15) { comp.userValue++; update(); } });

      controls.append(decBtn, valueDisplay, incBtn);
      el.appendChild(controls);
      comp._decimalDisplay = valueDisplay;
    }

    if (comp.type === 'BINARY_OUTPUT') {
      const led = document.createElement('div');
      led.className = 'binary-led';
      led.textContent = '0';
      el.appendChild(led);
      comp._led = led;
    }

    if (comp.type === 'DECIMAL_DISPLAY') {
      const readout = document.createElement('div');
      readout.className   = 'decimal-readout';
      readout.textContent = '0';
      el.appendChild(readout);
      comp._readout = readout;
    }

    if (comp.type === 'BIG_NUMBER_OUTPUT') {
      const readout = document.createElement('div');
      readout.className   = 'big-number-readout';
      readout.textContent = '0';
      el.appendChild(readout);
      comp._bigReadout = readout;
    }
  }

  return el;
}

export function updateBinaryOutput(comp) {
  if (!comp._led) return;
  const on = !!comp.inputValues[0];
  comp._led.classList.toggle('on', on);
  comp._led.textContent = on ? '1' : '0';
}

export function updateBigNumberOutput(comp) {
  if (!comp._bigReadout) return;
  const val = comp.inputValues.reduce((acc, bit, i) => acc | (bit << (comp.inputCount - 1 - i)), 0);
  comp._bigReadout.textContent = val;
}

export function updateDecimalDisplay(comp) {
  if (!comp._readout) return;
  const val = comp.inputValues.reduce((acc, bit, i) => acc | (bit << (comp.inputCount - 1 - i)), 0);
  comp._readout.textContent = val;
}

export function syncBinaryToggle(comp) {
  if (!comp._toggleBtn) return;
  comp._toggleBtn.textContent = comp.userValue ? '1' : '0';
  comp._toggleBtn.classList.toggle('on', !!comp.userValue);
}

export function syncDecimalInput(comp) {
  if (!comp._decimalDisplay) return;
  comp._decimalDisplay.textContent = comp.userValue;
}

export function syncLabelText(comp) {
  if (!comp._labelText) return;
  comp._labelText.textContent = comp.userValue || 'Label';
}

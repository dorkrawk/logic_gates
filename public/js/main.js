import { components, wires, selectedIds } from './state.js';
import {
  createComponent,
  setComponentCallbacks,
  syncBinaryToggle,
  syncDecimalInput,
  syncLabelText,
} from './components.js';
import { renderPins } from './pins.js';
import {
  mountComponent,
  unmountComponent,
  enableDragMove,
  initMarquee,
  snapToGrid,
} from './workspace.js';
import { initPalette } from './palette.js';
import {
  startWire,
  updateWirePreview,
  finishWire,
  cancelWire,
  removeWiresForComponent,
  redrawAllWires,
  clearAllWires,
  restoreWire,
  setWireCallback,
} from './wires.js';
import { evaluate } from './evaluator.js';
import { saveCircuit, loadCircuitFromFile } from './persistence.js';

// ── Callbacks ──────────────────────────────────────────────────────────────

setComponentCallbacks(deleteComponent, () => evaluate());
setWireCallback(() => evaluate(), () => evaluate());

// ── Component lifecycle ────────────────────────────────────────────────────

function addComponent(type, x, y, options = {}) {
  const comp = createComponent(type, x, y, options);

  renderPins(
    comp,
    (c, idx, e) => startWire(c, idx),          // output pin mousedown → start wire
    (c, idx, e) => { /* input pins: used as wire targets, no action here */ }
  );

  mountComponent(comp);
  enableDragMove(comp, onComponentMoved);
  evaluate();
  return comp;
}

function deleteComponent(compId) {
  const comp = components.get(compId);
  if (!comp) return;
  selectedIds.delete(compId);
  removeWiresForComponent(compId);
  unmountComponent(comp);
  components.delete(compId);
  evaluate();
}

function onComponentMoved(comp) {
  redrawAllWires();
}

// ── Selection visuals ──────────────────────────────────────────────────────

function updateSelectionVisuals(newSelectedIds) {
  for (const comp of components.values()) {
    comp.element.classList.toggle('selected', newSelectedIds.has(comp.id));
  }
}

initMarquee(updateSelectionVisuals);

// ── Palette drag-drop ──────────────────────────────────────────────────────

initPalette((type, x, y) => addComponent(type, x, y));

// ── Wire drawing (workspace mouse events) ─────────────────────────────────

const workspace = document.getElementById('workspace');

workspace.addEventListener('mousemove', e => {
  updateWirePreview(e.clientX, e.clientY);
});

workspace.addEventListener('mouseup', e => {
  if (e.button !== 0) return;
  finishWire(e.clientX, e.clientY);
});

workspace.addEventListener('mouseleave', () => {
  cancelWire();
});

// Right-click anywhere to cancel wire drawing
workspace.addEventListener('contextmenu', e => {
  e.preventDefault();
  cancelWire();
});

// ── Toolbar buttons ────────────────────────────────────────────────────────

document.getElementById('btn-clear').addEventListener('click', () => {
  if (!confirm('Clear the entire circuit?')) return;
  clearAllWires();
  for (const comp of components.values()) unmountComponent(comp);
  components.clear();
  selectedIds.clear();
  evaluate();
});

document.getElementById('btn-save').addEventListener('click', saveCircuit);

// ── Examples menu ───────────────────────────────────────────────────────────

function fileToName(filename) {
  return filename
    .replace(/\.json$/, '')
    .split('_')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

(async function initExamplesMenu() {
  const btn      = document.getElementById('examples-btn');
  const dropdown = document.getElementById('examples-dropdown');

  // Fetch file list from server
  let files = [];
  try {
    const res = await fetch('/examples');
    files = await res.json();
  } catch (e) {
    console.warn('Could not load examples list', e);
    return;
  }

  // Build menu items
  for (const filename of files) {
    const item = document.createElement('button');
    item.className   = 'example-item';
    item.textContent = fileToName(filename);
    item.addEventListener('click', async () => {
      dropdown.classList.remove('open');
      try {
        const res  = await fetch(`/examples/${filename}`);
        const data = await res.json();
        loadCircuit(data);
      } catch (e) {
        alert('Failed to load example: ' + e.message);
      }
    });
    dropdown.appendChild(item);
  }

  // Toggle dropdown
  btn.addEventListener('click', e => {
    e.stopPropagation();
    dropdown.classList.toggle('open');
  });

  // Close when clicking outside
  document.addEventListener('click', () => dropdown.classList.remove('open'));
})();

document.getElementById('btn-load').addEventListener('click', async () => {
  try {
    const data = await loadCircuitFromFile();
    loadCircuit(data);
  } catch (err) {
    console.error('Load failed:', err);
    alert('Failed to load circuit: ' + err.message);
  }
});

// ── Load circuit from data ─────────────────────────────────────────────────

function loadCircuit(data) {
  // Clear existing
  clearAllWires();
  for (const comp of components.values()) unmountComponent(comp);
  components.clear();

  // Restore components
  for (const cd of data.components) {
    addComponent(cd.type, cd.x, cd.y, { id: cd.id, userValue: cd.userValue });
    const comp = components.get(cd.id);
    if (!comp) continue;
    if (cd.userValue !== undefined && cd.userValue !== null) {
      comp.userValue = cd.userValue;
    }
    syncBinaryToggle(comp);
    syncDecimalInput(comp);
    syncLabelText(comp);
  }

  // Restore wires
  for (const wd of data.wires) {
    restoreWire(wd);
  }

  evaluate();
}

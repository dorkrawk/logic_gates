import { GRID_SIZE } from './constants.js';
import { components, selectedIds, wireDrawing } from './state.js';

const workspace = document.getElementById('workspace');

export function snapToGrid(v) {
  return Math.round(v / GRID_SIZE) * GRID_SIZE;
}

export function clientToWorkspace(clientX, clientY) {
  const rect = workspace.getBoundingClientRect();
  return {
    x: clientX - rect.left + workspace.scrollLeft,
    y: clientY - rect.top  + workspace.scrollTop,
  };
}

export function mountComponent(comp) {
  comp.element.style.left = `${comp.x}px`;
  comp.element.style.top  = `${comp.y}px`;
  workspace.appendChild(comp.element);
}

export function unmountComponent(comp) {
  comp.element.remove();
}

// Shared callback set by initMarquee; also used by enableDragMove for click-select
let onSelectionChange = null;

/**
 * Initialize marquee (rubber-band) selection on the workspace background.
 * @param {Function} cb - called with new Set<string> of selected component IDs
 */
export function initMarquee(cb) {
  onSelectionChange = cb;

  const selRect = document.getElementById('selection-rect');

  workspace.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    if (e.target !== workspace) return; // only fire on empty background
    if (wireDrawing.active) return;

    e.preventDefault();

    // Background click always clears selection
    selectedIds.clear();
    onSelectionChange(new Set());

    const start = clientToWorkspace(e.clientX, e.clientY);
    let dragging = false;

    function onMove(e2) {
      const cur = clientToWorkspace(e2.clientX, e2.clientY);
      const dx  = cur.x - start.x;
      const dy  = cur.y - start.y;

      if (!dragging && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
        dragging = true;
        selRect.style.display = 'block';
      }
      if (!dragging) return;

      selRect.setAttribute('x', Math.min(cur.x, start.x));
      selRect.setAttribute('y', Math.min(cur.y, start.y));
      selRect.setAttribute('width',  Math.abs(dx));
      selRect.setAttribute('height', Math.abs(dy));
    }

    function onUp(e2) {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup',   onUp);
      selRect.style.display = 'none';

      if (!dragging) return;

      const cur = clientToWorkspace(e2.clientX, e2.clientY);
      const rx  = Math.min(cur.x, start.x);
      const ry  = Math.min(cur.y, start.y);
      const rw  = Math.abs(cur.x - start.x);
      const rh  = Math.abs(cur.y - start.y);

      selectedIds.clear();
      for (const comp of components.values()) {
        if (comp.x < rx + rw && comp.x + comp.width  > rx &&
            comp.y < ry + rh && comp.y + comp.height > ry) {
          selectedIds.add(comp.id);
        }
      }
      onSelectionChange(new Set(selectedIds));
    }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup',   onUp);
  });
}

/**
 * Set up drag-to-move on a component.
 * - Dragging a selected component moves the whole selection.
 * - Dragging an unselected component moves just that one.
 * - A plain click selects only that component; shift-click toggles it.
 */
export function enableDragMove(comp, onMoved) {
  comp.element.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    if (e.target.closest('.pin, .binary-toggle, .decimal-input-controls, .delete-btn')) return;

    e.preventDefault();
    e.stopPropagation(); // don't let workspace marquee handler fire

    const startWS  = clientToWorkspace(e.clientX, e.clientY);
    const isSelected = selectedIds.has(comp.id);
    let hasMoved   = false;

    // Move either the whole selection or just this component
    const toMove = isSelected
      ? [...selectedIds].map(id => components.get(id)).filter(Boolean)
      : [comp];

    // Snapshot positions at drag start so we can apply a clean delta
    const origPos = new Map(toMove.map(c => [c.id, { x: c.x, y: c.y }]));

    function onMouseMove(e2) {
      const ws    = clientToWorkspace(e2.clientX, e2.clientY);
      const rawDx = ws.x - startWS.x;
      const rawDy = ws.y - startWS.y;

      if (!hasMoved && (Math.abs(rawDx) > 4 || Math.abs(rawDy) > 4)) hasMoved = true;

      const dx = snapToGrid(rawDx);
      const dy = snapToGrid(rawDy);

      for (const c of toMove) {
        const orig = origPos.get(c.id);
        c.x = orig.x + dx;
        c.y = orig.y + dy;
        c.element.style.left = `${c.x}px`;
        c.element.style.top  = `${c.y}px`;
      }
      onMoved(comp);
    }

    function onMouseUp() {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup',   onMouseUp);

      if (!hasMoved) {
        // Plain click → select only this; shift-click → toggle
        if (e.shiftKey) {
          if (selectedIds.has(comp.id)) selectedIds.delete(comp.id);
          else selectedIds.add(comp.id);
        } else {
          selectedIds.clear();
          selectedIds.add(comp.id);
        }
        onSelectionChange?.(new Set(selectedIds));
      }
    }

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup',   onMouseUp);
  });
}

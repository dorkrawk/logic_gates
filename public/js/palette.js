import { GATE_TYPES } from './constants.js';
import { makeGateSVG } from './gateShapes.js';
import { clientToWorkspace, snapToGrid } from './workspace.js';

const paletteItems = document.querySelectorAll('.palette-item');

/**
 * Replace text content of gate-type palette items with SVG symbols,
 * and wire up drag-drop behavior for all palette items.
 * @param {Function} onDrop - called with (type, x, y) when dropped on workspace
 */
export function initPalette(onDrop) {
  paletteItems.forEach(item => {
    const type = item.dataset.type;

    // Swap in SVG for gate types
    if (GATE_TYPES.has(type)) {
      item.textContent = '';
      // Display at 108×72 (90% of the 120×80 viewBox) to fit the sidebar
      item.appendChild(makeGateSVG(type, 108, 72));
      item.style.padding = '4px 6px';
    }

    item.addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      e.preventDefault();

      // Ghost follows cursor while dragging
      const ghost = item.cloneNode(true);
      ghost.style.position      = 'fixed';
      ghost.style.zIndex        = '9999';
      ghost.style.opacity       = '0.8';
      ghost.style.pointerEvents = 'none';
      ghost.style.width         = item.offsetWidth  + 'px';
      ghost.style.height        = item.offsetHeight + 'px';
      document.body.appendChild(ghost);

      const moveGhost = e2 => {
        ghost.style.left = `${e2.clientX - item.offsetWidth / 2}px`;
        ghost.style.top  = `${e2.clientY - item.offsetHeight / 2}px`;
      };
      moveGhost(e);
      document.addEventListener('mousemove', moveGhost);

      document.addEventListener('mouseup', function drop(e2) {
        document.removeEventListener('mousemove', moveGhost);
        document.removeEventListener('mouseup', drop);
        ghost.remove();

        const workspace = document.getElementById('workspace');
        const rect = workspace.getBoundingClientRect();
        if (
          e2.clientX >= rect.left && e2.clientX <= rect.right &&
          e2.clientY >= rect.top  && e2.clientY <= rect.bottom
        ) {
          const ws = clientToWorkspace(e2.clientX, e2.clientY);
          onDrop(type, snapToGrid(ws.x - 60), snapToGrid(ws.y - 40));
        }
      });
    });
  });
}

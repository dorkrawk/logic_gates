// Shared mutable application state.
// Import this module everywhere you need to read/write global state.

/** @type {Map<string, import('./components.js').ComponentObject>} */
export const components = new Map();

/** @type {Array<import('./wires.js').WireObject>} */
export const wires = [];

/** IDs of currently selected components. */
export const selectedIds = new Set();

// Wire-drawing state machine
export const wireDrawing = {
  active: false,
  fromComponentId: null,
  fromOutputIndex: null,
  previewEl: null,   // <path> element for in-progress wire
};

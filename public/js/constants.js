export const GRID_SIZE = 40;

export const COMPONENT_WIDTH  = 100;
export const COMPONENT_HEIGHT = 80;

// Gate-shaped components (AND, OR, NOT, XOR) use these dimensions
export const GATE_WIDTH  = 120;
export const GATE_HEIGHT = 80;
export const GATE_TYPES  = new Set(['AND', 'OR', 'NOT', 'XOR']);

// How far a pin dot protrudes from the component edge (for non-gate I/O components)
export const PIN_PROTRUDE = 8;

// Per-type config
export const TYPE_CONFIG = {
  AND:             { inputs: 2, outputs: 1, label: "AND" },
  OR:              { inputs: 2, outputs: 1, label: "OR" },
  NOT:             { inputs: 1, outputs: 1, label: "NOT" },
  XOR:             { inputs: 2, outputs: 1, label: "XOR" },
  BINARY_INPUT:    { inputs: 0, outputs: 1, label: "Binary Input" },
  BINARY_OUTPUT:   { inputs: 1, outputs: 0, label: "Binary Output" },
  TEXT_LABEL:      { inputs: 0, outputs: 0, label: "Text Label" },
  DECIMAL_INPUT:      { inputs: 0, outputs: 4, label: "Number Input" },
  DECIMAL_DISPLAY:    { inputs: 4, outputs: 0, label: "Number Output" },
  BIG_NUMBER_OUTPUT:  { inputs: 8, outputs: 0, label: "Big Number Output" },
};

// Height overrides for multi-pin components
export const TALL_HEIGHT = 120;
export const TALL_TYPES  = new Set(["DECIMAL_INPUT", "DECIMAL_DISPLAY"]);

export const BIG_HEIGHT = 240;
export const BIG_TYPES  = new Set(["BIG_NUMBER_OUTPUT"]);

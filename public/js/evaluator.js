import { components, wires } from './state.js';
import { updatePinVisuals } from './pins.js';
import { updateWireColors } from './wires.js';
import { updateDecimalDisplay, updateBinaryOutput, updateBigNumberOutput } from './components.js';

/**
 * Compute a gate's output values from its current inputValues.
 * @param {import('./components.js').ComponentObject} comp
 */
function computeOutputs(comp) {
  const [a, b] = comp.inputValues;
  switch (comp.type) {
    case 'AND':   comp.outputValues[0] = a & b;  break;
    case 'OR':    comp.outputValues[0] = a | b;  break;
    case 'NOT':   comp.outputValues[0] = a ? 0 : 1; break;
    case 'XOR':   comp.outputValues[0] = a ^ b;  break;

    case 'BINARY_INPUT':
      comp.outputValues[0] = comp.userValue ?? 0;
      break;

    case 'DECIMAL_INPUT': {
      const v = comp.userValue ?? 0;
      for (let i = 0; i < 4; i++) {
        // MSB first: bit 3 → output 0, bit 0 → output 3
        comp.outputValues[i] = (v >> (3 - i)) & 1;
      }
      break;
    }

    case 'BINARY_OUTPUT':
    case 'DECIMAL_DISPLAY':
    case 'BIG_NUMBER_OUTPUT':
      // No outputs; display updated in post-evaluation visual pass
      break;
  }
}

/**
 * Run a full Kahn's topological sort + signal propagation.
 * Updates all component input/output values and visual states.
 */
export function evaluate() {
  // Build adjacency + in-degree maps (in terms of component IDs)
  // inDegree: how many *other components* feed into this one via wires
  const inDegree = new Map();
  const adj      = new Map(); // fromId → [{ toId, fromOutputIndex, toInputIndex }]

  for (const id of components.keys()) {
    inDegree.set(id, 0);
    adj.set(id, []);
  }

  for (const w of wires) {
    adj.get(w.fromComponentId)?.push({
      toId:            w.toComponentId,
      fromOutputIndex: w.fromOutputIndex,
      toInputIndex:    w.toInputIndex,
    });
    inDegree.set(w.toComponentId, (inDegree.get(w.toComponentId) ?? 0) + 1);
  }

  // Reset all inputs to 0 before propagation
  for (const comp of components.values()) {
    comp.inputValues.fill(0);
  }

  // Queue components with inDegree = 0
  const queue  = [];
  const order  = [];

  for (const [id, deg] of inDegree) {
    if (deg === 0) queue.push(id);
  }

  while (queue.length > 0) {
    const id   = queue.shift();
    const comp = components.get(id);
    if (!comp) continue;

    order.push(id);
    computeOutputs(comp);

    // Propagate outputs to connected inputs
    for (const edge of adj.get(id) ?? []) {
      const neighbor = components.get(edge.toId);
      if (!neighbor) continue;
      neighbor.inputValues[edge.toInputIndex] = comp.outputValues[edge.fromOutputIndex] ?? 0;

      const newDeg = inDegree.get(edge.toId) - 1;
      inDegree.set(edge.toId, newDeg);
      if (newDeg === 0) queue.push(edge.toId);
    }
  }

  // Cycle detection: any component not in order is in a cycle
  const inOrder = new Set(order);
  for (const [id, comp] of components) {
    const isCyclic = !inOrder.has(id);
    comp.element.classList.toggle('cycle-error', isCyclic);

    // Still compute for cyclic components so display isn't stale
    if (isCyclic) computeOutputs(comp);
  }

  // Update visuals
  for (const comp of components.values()) {
    updatePinVisuals(comp);
    if (comp.type === 'DECIMAL_DISPLAY')   updateDecimalDisplay(comp);
    if (comp.type === 'BINARY_OUTPUT')     updateBinaryOutput(comp);
    if (comp.type === 'BIG_NUMBER_OUTPUT') updateBigNumberOutput(comp);
  }
  updateWireColors();
}

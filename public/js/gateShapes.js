/**
 * SVG shapes for traditional logic gate symbols.
 * All shapes use a 120×80 viewBox.
 * Pin offsets are from the component's top-left corner.
 */
import { GATE_WIDTH, GATE_HEIGHT } from './constants.js';

const NS = 'http://www.w3.org/2000/svg';

const GATE_COLORS = {
  AND: { fill: '#4fc3f7', stroke: '#0288d1' },
  OR:  { fill: '#a5d6a7', stroke: '#388e3c' },
  NOT: { fill: '#ef9a9a', stroke: '#c62828' },
  XOR: { fill: '#ce93d8', stroke: '#7b1fa2' },
};

// Main body path for each gate (viewBox 0 0 120 80)
const BODY_PATHS = {
  // D-shape: flat left, semicircle right (center 65,40 r=30 → rightmost at 95,40)
  AND: 'M 22,10 L 65,10 A 30,30 0 0 1 65,70 L 22,70 Z',

  // OR: concave left curve, pointed right tip at (110,40)
  OR:  'M 22,10 C 55,10 95,20 110,40 C 95,60 55,70 22,70 Q 38,40 22,10 Z',

  // Triangle pointing right; bubble drawn separately
  NOT: 'M 22,12 L 88,40 L 22,68 Z',

  // Same body as OR; extra arc drawn separately
  XOR: 'M 22,10 C 55,10 95,20 110,40 C 95,60 55,70 22,70 Q 38,40 22,10 Z',
};

// Where wire stubs connect to the gate body (used for pin offsets)
// All x values are relative to the component div (0 = left edge, GATE_WIDTH = right edge)
export const GATE_PIN_OFFSETS = {
  AND: {
    inputs:  [{ x: 0, y: 27 }, { x: 0, y: 53 }],
    outputs: [{ x: GATE_WIDTH, y: 40 }],
  },
  OR: {
    inputs:  [{ x: 0, y: 27 }, { x: 0, y: 53 }],
    outputs: [{ x: GATE_WIDTH, y: 40 }],
  },
  NOT: {
    inputs:  [{ x: 0, y: 40 }],
    outputs: [{ x: GATE_WIDTH, y: 40 }],
  },
  XOR: {
    inputs:  [{ x: 0, y: 27 }, { x: 0, y: 53 }],
    outputs: [{ x: GATE_WIDTH, y: 40 }],
  },
};

function svgEl(tag, attrs) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

function wireLine(x1, y1, x2, y2, stroke) {
  return svgEl('line', {
    x1, y1, x2, y2,
    stroke,
    'stroke-width': 2.5,
    'stroke-linecap': 'round',
  });
}

/**
 * Create an SVG element for a gate shape.
 * @param {string} type - AND | OR | NOT | XOR
 * @param {number} [w]  - display width in px (default GATE_WIDTH)
 * @param {number} [h]  - display height in px (default GATE_HEIGHT)
 */
export function makeGateSVG(type, w = GATE_WIDTH, h = GATE_HEIGHT) {
  const { fill, stroke } = GATE_COLORS[type];

  const svg = svgEl('svg', {
    viewBox: `0 0 ${GATE_WIDTH} ${GATE_HEIGHT}`,
    width: w,
    height: h,
  });
  svg.style.display  = 'block';
  svg.style.overflow = 'visible';

  // Gate body
  svg.appendChild(svgEl('path', {
    d: BODY_PATHS[type],
    fill,
    stroke,
    'stroke-width': 3,
    'stroke-linejoin': 'round',
  }));

  if (type === 'AND') {
    // Input stubs (left edge to flat body side at x=22)
    svg.appendChild(wireLine(0, 27, 22, 27, stroke));
    svg.appendChild(wireLine(0, 53, 22, 53, stroke));
    // Output stub (arc rightmost point 95 to right edge 120)
    svg.appendChild(wireLine(95, 40, GATE_WIDTH, 40, stroke));
  }
  else if (type === 'OR') {
    // Concave left curve at y=27/53 is at x≈28.5; stubs run 0→29
    svg.appendChild(wireLine(0, 27, 29, 27, stroke));
    svg.appendChild(wireLine(0, 53, 29, 53, stroke));
    // Output stub (tip at 110 to right edge 120)
    svg.appendChild(wireLine(110, 40, GATE_WIDTH, 40, stroke));
  }
  else if (type === 'NOT') {
    // Input stub (left edge to triangle base at x=22)
    svg.appendChild(wireLine(0, 40, 22, 40, stroke));
    // Bubble circle at tip of triangle
    svg.appendChild(svgEl('circle', {
      cx: 94, cy: 40, r: 6,
      fill, stroke,
      'stroke-width': 2.5,
    }));
    // Output stub (bubble far edge 100 to right edge 120)
    svg.appendChild(wireLine(100, 40, GATE_WIDTH, 40, stroke));
  }
  else if (type === 'XOR') {
    // Extra concave curve 10px to the left of the OR body
    svg.appendChild(svgEl('path', {
      d: 'M 12,10 Q 28,40 12,70',
      fill: 'none',
      stroke,
      'stroke-width': 2.5,
      'stroke-linecap': 'round',
    }));
    svg.appendChild(wireLine(0, 27, 29, 27, stroke));
    svg.appendChild(wireLine(0, 53, 29, 53, stroke));
    svg.appendChild(wireLine(110, 40, GATE_WIDTH, 40, stroke));
  }

  // Label centered within the gate body
  const LABEL_CX = { AND: 58, OR: 62, NOT: 48, XOR: 64 };
  svg.appendChild(svgEl('text', {
    x: LABEL_CX[type],
    y: 40,
    'text-anchor': 'middle',
    'dominant-baseline': 'middle',
    'font-family': 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
    'font-size': 14,
    'font-weight': 'bold',
    fill: '#111',
    'pointer-events': 'none',
  })).textContent = type;

  return svg;
}

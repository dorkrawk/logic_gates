# Logic Gates Simulator

A browser-based digital logic circuit simulator. Drag components onto a canvas, wire them together, and watch signals propagate in real time.

![Screenshot placeholder](docs/screenshot.png)

## What You Can Do

- **Place components** from the palette: AND, OR, NOT, XOR gates; binary and decimal inputs; binary, decimal, and 8-bit number outputs; and text labels
- **Wire components** by dragging from an output pin to an input pin — wires route as smooth bezier curves
- **Edit inputs** by clicking on them to toggle bits or type decimal values
- **Watch live evaluation** — the circuit re-evaluates instantly whenever any input changes
- **Save and load** circuits as JSON files using the toolbar buttons
- **Load examples** from the built-in Examples menu (half adder, full adder, decimal arithmetic, 4-bit multiplier, and more)
- **Snap-to-grid** layout keeps everything tidy at 40px increments

### Component Types

| Component | Inputs | Outputs | Notes |
|---|---|---|---|
| AND / OR / XOR | 2 | 1 | Standard logic gates |
| NOT | 1 | 1 | Inverter |
| Binary Input | 0 | 1 | Click to toggle 0/1 |
| Binary Output | 1 | 0 | Displays 0 or 1 |
| Number Input | 0 | 4 | Enter a decimal 0–15; outputs 4-bit binary (MSB first) |
| Number Output | 4 | 0 | Reads 4-bit binary input; displays decimal 0–15 |
| Big Number Output | 8 | 0 | Reads 8-bit binary input; displays decimal 0–255 |
| Text Label | 0 | 0 | Annotation only |

## How to Run

### Prerequisites

- Ruby 3.x
- Bundler (`gem install bundler`)

### Setup

```bash
git clone https://github.com/yourusername/logic-gates.git
cd logic-gates
bundle install
```

### Start the server

```bash
bundle exec ruby app.rb
```

Then open [http://localhost:4567](http://localhost:4567) in your browser.

## Generating Example Circuits

The `tools/` directory contains Ruby scripts that generate complex example circuits as JSON.

```bash
# Regenerate the 4-bit × 4-bit multiplier example
ruby tools/generate_multiplier.rb > examples/multiplier.json
```

To add your own: save a circuit from the UI, drop the JSON file into `examples/`, and it will appear in the Examples menu automatically.

## Project Structure

```
logic_gates/
├── app.rb                  # Sinatra server
├── Gemfile
├── examples/               # Built-in example circuits (JSON)
├── tools/                  # Scripts for generating complex circuits
│   └── generate_multiplier.rb
└── public/
    ├── index.html
    ├── css/style.css
    └── js/
        ├── main.js         # Entry point
        ├── constants.js    # Component type definitions
        ├── state.js        # Global circuit state
        ├── components.js   # Component creation and rendering
        ├── pins.js         # Pin positioning and interaction
        ├── wires.js        # Wire drawing and routing
        ├── workspace.js    # Canvas, drag, snap-to-grid
        ├── palette.js      # Component palette sidebar
        ├── evaluator.js    # Signal propagation (Kahn's algorithm)
        ├── persistence.js  # Save / load JSON
        └── gateShapes.js   # SVG gate renderings
```

---

*This project was mostly built with [Claude Code](https://claude.ai/claude-code).*

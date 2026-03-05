import { components, wires } from './state.js';

/**
 * Serialize current circuit to JSON and trigger a file download.
 */
export function saveCircuit() {
  const data = {
    version: 1,
    components: [...components.values()].map(c => ({
      id:        c.id,
      type:      c.type,
      x:         c.x,
      y:         c.y,
      userValue: c.userValue,
    })),
    wires: wires.map(w => ({
      id:              w.id,
      fromComponentId: w.fromComponentId,
      fromOutputIndex: w.fromOutputIndex,
      toComponentId:   w.toComponentId,
      toInputIndex:    w.toInputIndex,
    })),
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = 'circuit.json';
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Read a JSON file and return parsed data.
 * Returns a Promise that resolves with the parsed object.
 */
export function loadCircuitFromFile() {
  return new Promise((resolve, reject) => {
    const input = document.getElementById('file-input');
    input.value = ''; // reset so same file can be re-loaded
    input.onchange = e => {
      const file = e.target.files[0];
      if (!file) return reject(new Error('No file selected'));
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          resolve(JSON.parse(ev.target.result));
        } catch (err) {
          reject(err);
        }
      };
      reader.readAsText(file);
    };
    input.click();
  });
}

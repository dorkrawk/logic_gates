#!/usr/bin/env ruby
# Generates examples/multiplier.json — 4-bit × 4-bit binary multiplier
# Usage: ruby tools/generate_multiplier.rb > examples/multiplier.json

require 'json'

components = []
wires = []
wire_id = 0

def add_comp(components, id, type, x, y, user_value = nil)
  components << { "id" => id, "type" => type, "x" => x, "y" => y, "userValue" => user_value }
end

def add_wire(wires, wire_id, from_comp, from_out, to_comp, to_in)
  wires << {
    "id" => "w#{wire_id[0]}",
    "fromComponentId" => from_comp,
    "fromOutputIndex" => from_out,
    "toComponentId" => to_comp,
    "toInputIndex" => to_in
  }
  wire_id[0] += 1
end

wire_id = [0]

# ── Labels / IO ─────────────────────────────────────────────────────────────
add_comp(components, "title",   "TEXT_LABEL",        320,   0,   "4-Bit Multiplier")
add_comp(components, "in_a",    "DECIMAL_INPUT",       40,  80,   7)
add_comp(components, "in_b",    "DECIMAL_INPUT",      240,  80,   6)
add_comp(components, "lbl_x",   "TEXT_LABEL",         160, 120,  "×")
add_comp(components, "lbl_eq",  "TEXT_LABEL",        1560, 120,  "=")
add_comp(components, "out",     "BIG_NUMBER_OUTPUT", 1640, 760,   nil)

# ── 16 Partial Product AND gates ─────────────────────────────────────────────
# pp_aX_bY: output = bit_X(A) AND bit_Y(B)
# DECIMAL_INPUT output k = bit (3-k), so bit X → output index (3-X)
4.times do |x|
  4.times do |y|
    id = "pp_a#{x}_b#{y}"
    px = 440 + x * 80
    py = 160 + y * 120
    add_comp(components, id, "AND", px, py)
    # in_a output (3-x) = bit x of A
    add_wire(wires, wire_id, "in_a", 3 - x, id, 0)
    # in_b output (3-y) = bit y of B
    add_wire(wires, wire_id, "in_b", 3 - y, id, 1)
  end
end

# ── Layer 1a: add rows b0 + b1 ───────────────────────────────────────────────
# Bit 0: pp_a0_b0 passes through (no gate needed)
# Bit 1: HA(pp_a1_b0, pp_a0_b1)
add_comp(components, "ha01_1_xor", "XOR",  800, 200)
add_comp(components, "ha01_1_and", "AND",  800, 280)
add_wire(wires, wire_id, "pp_a1_b0", 0, "ha01_1_xor", 0)
add_wire(wires, wire_id, "pp_a0_b1", 0, "ha01_1_xor", 1)
add_wire(wires, wire_id, "pp_a1_b0", 0, "ha01_1_and", 0)
add_wire(wires, wire_id, "pp_a0_b1", 0, "ha01_1_and", 1)

# Bit 2: FA(pp_a2_b0, pp_a1_b1, ha01_1_and)
add_comp(components, "fa01_2_x1",  "XOR",  840, 360)
add_comp(components, "fa01_2_a1",  "AND",  840, 440)
add_comp(components, "fa01_2_x2",  "XOR",  960, 320)
add_comp(components, "fa01_2_a2",  "AND",  960, 400)
add_comp(components, "fa01_2_or",  "OR",  1080, 360)
add_wire(wires, wire_id, "pp_a2_b0",   0, "fa01_2_x1", 0)
add_wire(wires, wire_id, "pp_a1_b1",   0, "fa01_2_x1", 1)
add_wire(wires, wire_id, "pp_a2_b0",   0, "fa01_2_a1", 0)
add_wire(wires, wire_id, "pp_a1_b1",   0, "fa01_2_a1", 1)
add_wire(wires, wire_id, "fa01_2_x1",  0, "fa01_2_x2", 0)
add_wire(wires, wire_id, "ha01_1_and", 0, "fa01_2_x2", 1)
add_wire(wires, wire_id, "fa01_2_x1",  0, "fa01_2_a2", 0)
add_wire(wires, wire_id, "ha01_1_and", 0, "fa01_2_a2", 1)
add_wire(wires, wire_id, "fa01_2_a1",  0, "fa01_2_or", 0)
add_wire(wires, wire_id, "fa01_2_a2",  0, "fa01_2_or", 1)

# Bit 3: FA(pp_a3_b0, pp_a2_b1, fa01_2_or)
add_comp(components, "fa01_3_x1",  "XOR",  840, 520)
add_comp(components, "fa01_3_a1",  "AND",  840, 600)
add_comp(components, "fa01_3_x2",  "XOR",  960, 480)
add_comp(components, "fa01_3_a2",  "AND",  960, 560)
add_comp(components, "fa01_3_or",  "OR",  1080, 520)
add_wire(wires, wire_id, "pp_a3_b0",  0, "fa01_3_x1", 0)
add_wire(wires, wire_id, "pp_a2_b1",  0, "fa01_3_x1", 1)
add_wire(wires, wire_id, "pp_a3_b0",  0, "fa01_3_a1", 0)
add_wire(wires, wire_id, "pp_a2_b1",  0, "fa01_3_a1", 1)
add_wire(wires, wire_id, "fa01_3_x1", 0, "fa01_3_x2", 0)
add_wire(wires, wire_id, "fa01_2_or", 0, "fa01_3_x2", 1)
add_wire(wires, wire_id, "fa01_3_x1", 0, "fa01_3_a2", 0)
add_wire(wires, wire_id, "fa01_2_or", 0, "fa01_3_a2", 1)
add_wire(wires, wire_id, "fa01_3_a1", 0, "fa01_3_or", 0)
add_wire(wires, wire_id, "fa01_3_a2", 0, "fa01_3_or", 1)

# Bit 4: HA(pp_a3_b1, fa01_3_or)
add_comp(components, "ha01_4_xor", "XOR",  840, 680)
add_comp(components, "ha01_4_and", "AND",  840, 760)
add_wire(wires, wire_id, "pp_a3_b1",  0, "ha01_4_xor", 0)
add_wire(wires, wire_id, "fa01_3_or", 0, "ha01_4_xor", 1)
add_wire(wires, wire_id, "pp_a3_b1",  0, "ha01_4_and", 0)
add_wire(wires, wire_id, "fa01_3_or", 0, "ha01_4_and", 1)

# ── Layer 1b: add rows b2 + b3 ───────────────────────────────────────────────
# Bit 2: pp_a0_b2 passes through
# Bit 3: HA(pp_a1_b2, pp_a0_b3)
add_comp(components, "ha23_3_xor", "XOR",  800,  880)
add_comp(components, "ha23_3_and", "AND",  800,  960)
add_wire(wires, wire_id, "pp_a1_b2", 0, "ha23_3_xor", 0)
add_wire(wires, wire_id, "pp_a0_b3", 0, "ha23_3_xor", 1)
add_wire(wires, wire_id, "pp_a1_b2", 0, "ha23_3_and", 0)
add_wire(wires, wire_id, "pp_a0_b3", 0, "ha23_3_and", 1)

# Bit 4: FA(pp_a2_b2, pp_a1_b3, ha23_3_and)
add_comp(components, "fa23_4_x1",  "XOR",  840, 1040)
add_comp(components, "fa23_4_a1",  "AND",  840, 1120)
add_comp(components, "fa23_4_x2",  "XOR",  960, 1000)
add_comp(components, "fa23_4_a2",  "AND",  960, 1080)
add_comp(components, "fa23_4_or",  "OR",  1080, 1040)
add_wire(wires, wire_id, "pp_a2_b2",   0, "fa23_4_x1", 0)
add_wire(wires, wire_id, "pp_a1_b3",   0, "fa23_4_x1", 1)
add_wire(wires, wire_id, "pp_a2_b2",   0, "fa23_4_a1", 0)
add_wire(wires, wire_id, "pp_a1_b3",   0, "fa23_4_a1", 1)
add_wire(wires, wire_id, "fa23_4_x1",  0, "fa23_4_x2", 0)
add_wire(wires, wire_id, "ha23_3_and", 0, "fa23_4_x2", 1)
add_wire(wires, wire_id, "fa23_4_x1",  0, "fa23_4_a2", 0)
add_wire(wires, wire_id, "ha23_3_and", 0, "fa23_4_a2", 1)
add_wire(wires, wire_id, "fa23_4_a1",  0, "fa23_4_or", 0)
add_wire(wires, wire_id, "fa23_4_a2",  0, "fa23_4_or", 1)

# Bit 5: FA(pp_a3_b2, pp_a2_b3, fa23_4_or)
add_comp(components, "fa23_5_x1",  "XOR",  840, 1200)
add_comp(components, "fa23_5_a1",  "AND",  840, 1280)
add_comp(components, "fa23_5_x2",  "XOR",  960, 1160)
add_comp(components, "fa23_5_a2",  "AND",  960, 1240)
add_comp(components, "fa23_5_or",  "OR",  1080, 1200)
add_wire(wires, wire_id, "pp_a3_b2",  0, "fa23_5_x1", 0)
add_wire(wires, wire_id, "pp_a2_b3",  0, "fa23_5_x1", 1)
add_wire(wires, wire_id, "pp_a3_b2",  0, "fa23_5_a1", 0)
add_wire(wires, wire_id, "pp_a2_b3",  0, "fa23_5_a1", 1)
add_wire(wires, wire_id, "fa23_5_x1", 0, "fa23_5_x2", 0)
add_wire(wires, wire_id, "fa23_4_or", 0, "fa23_5_x2", 1)
add_wire(wires, wire_id, "fa23_5_x1", 0, "fa23_5_a2", 0)
add_wire(wires, wire_id, "fa23_4_or", 0, "fa23_5_a2", 1)
add_wire(wires, wire_id, "fa23_5_a1", 0, "fa23_5_or", 0)
add_wire(wires, wire_id, "fa23_5_a2", 0, "fa23_5_or", 1)

# Bit 6: HA(pp_a3_b3, fa23_5_or)
add_comp(components, "ha23_6_xor", "XOR",  840, 1360)
add_comp(components, "ha23_6_and", "AND",  840, 1440)
add_wire(wires, wire_id, "pp_a3_b3",  0, "ha23_6_xor", 0)
add_wire(wires, wire_id, "fa23_5_or", 0, "ha23_6_xor", 1)
add_wire(wires, wire_id, "pp_a3_b3",  0, "ha23_6_and", 0)
add_wire(wires, wire_id, "fa23_5_or", 0, "ha23_6_and", 1)

# ── Layer 2: final combination ───────────────────────────────────────────────
# Bit 0: pp_a0_b0 passes through (→ out input 7)
# Bit 1: ha01_1_xor passes through (→ out input 6)
# Bit 2: HA(fa01_2_x2, pp_a0_b2)
add_comp(components, "ha2_2_xor", "XOR", 1200,  480)
add_comp(components, "ha2_2_and", "AND", 1200,  560)
add_wire(wires, wire_id, "fa01_2_x2", 0, "ha2_2_xor", 0)
add_wire(wires, wire_id, "pp_a0_b2",  0, "ha2_2_xor", 1)
add_wire(wires, wire_id, "fa01_2_x2", 0, "ha2_2_and", 0)
add_wire(wires, wire_id, "pp_a0_b2",  0, "ha2_2_and", 1)

# Bit 3: FA(fa01_3_x2, ha23_3_xor, ha2_2_and)
add_comp(components, "fa2_3_x1",  "XOR", 1200,  640)
add_comp(components, "fa2_3_a1",  "AND", 1200,  720)
add_comp(components, "fa2_3_x2",  "XOR", 1320,  600)
add_comp(components, "fa2_3_a2",  "AND", 1320,  680)
add_comp(components, "fa2_3_or",  "OR",  1440,  640)
add_wire(wires, wire_id, "fa01_3_x2",  0, "fa2_3_x1", 0)
add_wire(wires, wire_id, "ha23_3_xor", 0, "fa2_3_x1", 1)
add_wire(wires, wire_id, "fa01_3_x2",  0, "fa2_3_a1", 0)
add_wire(wires, wire_id, "ha23_3_xor", 0, "fa2_3_a1", 1)
add_wire(wires, wire_id, "fa2_3_x1",  0, "fa2_3_x2", 0)
add_wire(wires, wire_id, "ha2_2_and",  0, "fa2_3_x2", 1)
add_wire(wires, wire_id, "fa2_3_x1",  0, "fa2_3_a2", 0)
add_wire(wires, wire_id, "ha2_2_and",  0, "fa2_3_a2", 1)
add_wire(wires, wire_id, "fa2_3_a1",  0, "fa2_3_or", 0)
add_wire(wires, wire_id, "fa2_3_a2",  0, "fa2_3_or", 1)

# Bit 4: FA(ha01_4_xor, fa23_4_x2, fa2_3_or)
add_comp(components, "fa2_4_x1",  "XOR", 1200,  800)
add_comp(components, "fa2_4_a1",  "AND", 1200,  880)
add_comp(components, "fa2_4_x2",  "XOR", 1320,  760)
add_comp(components, "fa2_4_a2",  "AND", 1320,  840)
add_comp(components, "fa2_4_or",  "OR",  1440,  800)
add_wire(wires, wire_id, "ha01_4_xor", 0, "fa2_4_x1", 0)
add_wire(wires, wire_id, "fa23_4_x2",  0, "fa2_4_x1", 1)
add_wire(wires, wire_id, "ha01_4_xor", 0, "fa2_4_a1", 0)
add_wire(wires, wire_id, "fa23_4_x2",  0, "fa2_4_a1", 1)
add_wire(wires, wire_id, "fa2_4_x1",  0, "fa2_4_x2", 0)
add_wire(wires, wire_id, "fa2_3_or",  0, "fa2_4_x2", 1)
add_wire(wires, wire_id, "fa2_4_x1",  0, "fa2_4_a2", 0)
add_wire(wires, wire_id, "fa2_3_or",  0, "fa2_4_a2", 1)
add_wire(wires, wire_id, "fa2_4_a1",  0, "fa2_4_or", 0)
add_wire(wires, wire_id, "fa2_4_a2",  0, "fa2_4_or", 1)

# Bit 5: FA(ha01_4_and, fa23_5_x2, fa2_4_or)
add_comp(components, "fa2_5_x1",  "XOR", 1200,  960)
add_comp(components, "fa2_5_a1",  "AND", 1200, 1040)
add_comp(components, "fa2_5_x2",  "XOR", 1320,  920)
add_comp(components, "fa2_5_a2",  "AND", 1320, 1000)
add_comp(components, "fa2_5_or",  "OR",  1440,  960)
add_wire(wires, wire_id, "ha01_4_and", 0, "fa2_5_x1", 0)
add_wire(wires, wire_id, "fa23_5_x2",  0, "fa2_5_x1", 1)
add_wire(wires, wire_id, "ha01_4_and", 0, "fa2_5_a1", 0)
add_wire(wires, wire_id, "fa23_5_x2",  0, "fa2_5_a1", 1)
add_wire(wires, wire_id, "fa2_5_x1",  0, "fa2_5_x2", 0)
add_wire(wires, wire_id, "fa2_4_or",  0, "fa2_5_x2", 1)
add_wire(wires, wire_id, "fa2_5_x1",  0, "fa2_5_a2", 0)
add_wire(wires, wire_id, "fa2_4_or",  0, "fa2_5_a2", 1)
add_wire(wires, wire_id, "fa2_5_a1",  0, "fa2_5_or", 0)
add_wire(wires, wire_id, "fa2_5_a2",  0, "fa2_5_or", 1)

# Bit 6: HA(ha23_6_xor, fa2_5_or)
add_comp(components, "ha2_6_xor", "XOR", 1200, 1120)
add_comp(components, "ha2_6_and", "AND", 1200, 1200)
add_wire(wires, wire_id, "ha23_6_xor", 0, "ha2_6_xor", 0)
add_wire(wires, wire_id, "fa2_5_or",   0, "ha2_6_xor", 1)
add_wire(wires, wire_id, "ha23_6_xor", 0, "ha2_6_and", 0)
add_wire(wires, wire_id, "fa2_5_or",   0, "ha2_6_and", 1)

# Bit 7: HA(ha23_6_and, ha2_6_and)
add_comp(components, "ha2_7_xor", "XOR", 1200, 1280)
add_comp(components, "ha2_7_and", "AND", 1200, 1360)
add_wire(wires, wire_id, "ha23_6_and", 0, "ha2_7_xor", 0)
add_wire(wires, wire_id, "ha2_6_and",  0, "ha2_7_xor", 1)
add_wire(wires, wire_id, "ha23_6_and", 0, "ha2_7_and", 0)
add_wire(wires, wire_id, "ha2_6_and",  0, "ha2_7_and", 1)

# ── Output wires → BIG_NUMBER_OUTPUT ─────────────────────────────────────────
# BIG_NUMBER_OUTPUT input i = bit (7-i): input 0 = MSB (bit7), input 7 = LSB (bit0)
add_wire(wires, wire_id, "ha2_7_xor",  0, "out", 0)  # bit 7 MSB
add_wire(wires, wire_id, "ha2_6_xor",  0, "out", 1)  # bit 6
add_wire(wires, wire_id, "fa2_5_x2",   0, "out", 2)  # bit 5
add_wire(wires, wire_id, "fa2_4_x2",   0, "out", 3)  # bit 4
add_wire(wires, wire_id, "fa2_3_x2",   0, "out", 4)  # bit 3
add_wire(wires, wire_id, "ha2_2_xor",  0, "out", 5)  # bit 2
add_wire(wires, wire_id, "ha01_1_xor", 0, "out", 6)  # bit 1
add_wire(wires, wire_id, "pp_a0_b0",   0, "out", 7)  # bit 0 LSB

# ── Emit JSON ────────────────────────────────────────────────────────────────
puts JSON.pretty_generate({ "version" => 1, "components" => components, "wires" => wires })

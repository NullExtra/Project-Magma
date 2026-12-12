// Encoder QR mandiri (tanpa library): mode byte, koreksi galat level M, versi 1–10.
// Catatan: mask tetap 0 tanpa skor penalti; semua mask sah dibaca pemindai. Tambah
// pemilihan mask bila ada laporan QR sulit dipindai.

const ECC_CODEWORDS_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
const NUM_ECC_BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
const MAX_VERSION = 10;
const FORMAT_ECC_BITS_M = 0;
const MASK_ID = 0;

const get_bit = (value, index) => ((value >>> index) & 1) !== 0;

function raw_data_modules(version) {
  let result = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const num_align = Math.floor(version / 7) + 2;
    result -= (25 * num_align - 10) * num_align - 55;
    if (version >= 7) result -= 36;
  }
  return result;
}

function data_codeword_count(version) {
  return (
    Math.floor(raw_data_modules(version) / 8) -
    ECC_CODEWORDS_PER_BLOCK[version] * NUM_ECC_BLOCKS[version]
  );
}

function alignment_positions(version) {
  if (version === 1) return [];
  const size = version * 4 + 17;
  const num_align = Math.floor(version / 7) + 2;
  const step = Math.ceil((version * 4 + 4) / (num_align * 2 - 2)) * 2;
  const result = [6];
  for (let pos = size - 7; result.length < num_align; pos -= step) result.splice(1, 0, pos);
  return result;
}

function gf_multiply(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

function reed_solomon_divisor(degree) {
  const result = new Array(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = gf_multiply(result[j], root);
      if (j + 1 < result.length) result[j] ^= result[j + 1];
    }
    root = gf_multiply(root, 0x02);
  }
  return result;
}

function reed_solomon_remainder(data, divisor) {
  const result = divisor.map(() => 0);
  for (const byte of data) {
    const factor = byte ^ result.shift();
    result.push(0);
    divisor.forEach((coef, i) => {
      result[i] ^= gf_multiply(coef, factor);
    });
  }
  return result;
}

function build_codewords(bytes, version) {
  const capacity_bits = data_codeword_count(version) * 8;
  const bits = [];
  const append_bits = (value, length) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  append_bits(0b0100, 4);
  append_bits(bytes.length, version <= 9 ? 8 : 16);
  bytes.forEach((byte) => append_bits(byte, 8));
  append_bits(0, Math.min(4, capacity_bits - bits.length));
  append_bits(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacity_bits; pad ^= 0xec ^ 0x11) append_bits(pad, 8);

  const data_codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    data_codewords.push(bits.slice(i, i + 8).reduce((acc, bit) => (acc << 1) | bit, 0));
  }

  const num_blocks = NUM_ECC_BLOCKS[version];
  const ecc_length = ECC_CODEWORDS_PER_BLOCK[version];
  const raw_codewords = Math.floor(raw_data_modules(version) / 8);
  const num_short_blocks = num_blocks - (raw_codewords % num_blocks);
  const short_block_length = Math.floor(raw_codewords / num_blocks);
  const divisor = reed_solomon_divisor(ecc_length);

  const blocks = [];
  for (let i = 0, offset = 0; i < num_blocks; i++) {
    const block_data = data_codewords.slice(
      offset,
      offset + short_block_length - ecc_length + (i < num_short_blocks ? 0 : 1)
    );
    offset += block_data.length;
    const ecc = reed_solomon_remainder(block_data, divisor);
    if (i < num_short_blocks) block_data.push(0);
    blocks.push(block_data.concat(ecc));
  }

  const interleaved = [];
  for (let i = 0; i < blocks[0].length; i++) {
    blocks.forEach((block, j) => {
      if (i !== short_block_length - ecc_length || j >= num_short_blocks) interleaved.push(block[i]);
    });
  }
  return interleaved;
}

// Mengembalikan matriks boolean (true = modul gelap), baris demi baris.
export function encode_qr(text) {
  const bytes = Array.from(new TextEncoder().encode(text));
  let version = 1;
  while (
    version <= MAX_VERSION &&
    4 + (version <= 9 ? 8 : 16) + bytes.length * 8 > data_codeword_count(version) * 8
  ) {
    version++;
  }
  if (version > MAX_VERSION) throw new Error("QR_TEXT_TOO_LONG");

  const size = version * 4 + 17;
  const modules = Array.from({ length: size }, () => new Array(size).fill(false));
  const is_function = Array.from({ length: size }, () => new Array(size).fill(false));
  const set_function = (x, y, is_dark) => {
    modules[y][x] = is_dark;
    is_function[y][x] = true;
  };

  for (let i = 0; i < size; i++) {
    set_function(6, i, i % 2 === 0);
    set_function(i, 6, i % 2 === 0);
  }

  for (const [center_x, center_y] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        const x = center_x + dx;
        const y = center_y + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) set_function(x, y, dist !== 2 && dist !== 4);
      }
    }
  }

  const align = alignment_positions(version);
  const last = align.length - 1;
  align.forEach((pos_x, i) => {
    align.forEach((pos_y, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          set_function(pos_x + dx, pos_y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    });
  });

  const format_data = (FORMAT_ECC_BITS_M << 3) | MASK_ID;
  let format_rem = format_data;
  for (let i = 0; i < 10; i++) format_rem = (format_rem << 1) ^ ((format_rem >>> 9) * 0x537);
  const format_bits = ((format_data << 10) | format_rem) ^ 0x5412;
  for (let i = 0; i <= 5; i++) set_function(8, i, get_bit(format_bits, i));
  set_function(8, 7, get_bit(format_bits, 6));
  set_function(8, 8, get_bit(format_bits, 7));
  set_function(7, 8, get_bit(format_bits, 8));
  for (let i = 9; i < 15; i++) set_function(14 - i, 8, get_bit(format_bits, i));
  for (let i = 0; i < 8; i++) set_function(size - 1 - i, 8, get_bit(format_bits, i));
  for (let i = 8; i < 15; i++) set_function(8, size - 15 + i, get_bit(format_bits, i));
  set_function(8, size - 8, true);

  if (version >= 7) {
    let version_rem = version;
    for (let i = 0; i < 12; i++) version_rem = (version_rem << 1) ^ ((version_rem >>> 11) * 0x1f25);
    const version_bits = (version << 12) | version_rem;
    for (let i = 0; i < 18; i++) {
      const is_dark = get_bit(version_bits, i);
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set_function(a, b, is_dark);
      set_function(b, a, is_dark);
    }
  }

  const codewords = build_codewords(bytes, version);
  const total_bits = codewords.length * 8;
  let bit_index = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const is_upward = ((right + 1) & 2) === 0;
        const y = is_upward ? size - 1 - vert : vert;
        if (!is_function[y][x] && bit_index < total_bits) {
          modules[y][x] = get_bit(codewords[bit_index >>> 3], 7 - (bit_index & 7));
          bit_index++;
        }
      }
    }
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!is_function[y][x] && (x + y) % 2 === 0) modules[y][x] = !modules[y][x];
    }
  }
  return modules;
}

export function draw_qr_on_canvas(canvas, text, module_px = 6) {
  const modules = encode_qr(text);
  const quiet_zone = 4;
  const canvas_size = (modules.length + quiet_zone * 2) * module_px;
  canvas.width = canvas_size;
  canvas.height = canvas_size;
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas_size, canvas_size);
  context.fillStyle = "#000000";
  modules.forEach((row, y) => {
    row.forEach((is_dark, x) => {
      if (is_dark) {
        context.fillRect((x + quiet_zone) * module_px, (y + quiet_zone) * module_px, module_px, module_px);
      }
    });
  });
}

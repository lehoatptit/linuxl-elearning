// Máy Debian 12 chạy ngay trong trình duyệt bằng v86. Ổ đĩa tải dần theo từng mảnh 256 KB khi cần đọc tới.
import wasm from 'v86/build/v86.wasm?url';

const BAN = '1';
const GOC = `/may-ao/${BAN}/`;
const tuB64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
const raB64 = (s) => {
  const b = new TextEncoder().encode(s);
  let r = '';
  for (let i = 0; i < b.length; i += 4096) r += String.fromCharCode(...b.subarray(i, i + 4096));
  return btoa(r);
};
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));

// Các hàm dùng chung cho mọi đoạn chuẩn bị và chấm bài, giống DAU trong scripts/doc-lab.js.
export { DAU } from '../scripts/dau.js';

// onTai(tỉ lệ 0..1), onRa(byte) nhận chữ cho terminal.
export async function bat({ onTai, onRa }) {
  const thu = await fetch(`${GOC}seabios.bin`).catch(() => null);
  if (!thu?.ok) throw new Error('chua-co-may');
  const { V86 } = await import('v86');
  const may = new V86({
    wasm_path: wasm,
    memory_size: 512 << 20,
    vga_memory_size: 2 << 20,
    bios: { url: `${GOC}seabios.bin` },
    vga_bios: { url: `${GOC}vgabios.bin` },
    initial_state: { url: `${GOC}may.bin.zst` },
    hda: {
      url: `${GOC}dia/.img.zst`,
      async: true,
      use_parts: true,
      fixed_chunk_size: 262144,
      size: 3 * 1024 ** 3,
    },
    virtio_console: true,
    net_device: { type: 'ne2k' },
    disable_speaker: true,
    disable_keyboard: true,
    disable_mouse: true,
    autostart: true,
  });
  let dong = '',
    so = 0,
    tat = false;
  const cho = new Map();
  const nghe = (b) => {
    if (b !== 10) return void (dong += String.fromCharCode(b));
    const m = dong.match(/@@(\d+) (\d+) (.*)$/);
    dong = '';
    if (!m) return;
    cho.get(+m[1])?.({ ma: +m[2], ra: tuB64(m[3].trim()).trim() });
    cho.delete(+m[1]);
  };
  may.add_listener('serial0-output-byte', nghe);
  may.add_listener('virtio-console0-output-bytes', onRa);
  await new Promise((r, loi) => {
    may.add_listener('download-progress', (e) => {
      if (/may\.bin/.test(e.file_name || '') && e.total) onTai(e.loaded / e.total);
    });
    may.add_listener('download-error', () => loi(new Error('loi-tai')));
    may.add_listener('emulator-started', r);
  });
  onTai(1);

  // v86 bỏ mất phím gõ khi máy chưa kịp nhận, nên phải xếp hàng và chờ.
  const hang = may.v86.cpu.devices.virtio_console.virtio.queues[0];
  let phim = [],
    dangGui = false;
  const gui = () => {
    dangGui = false;
    if (tat || !phim.length) return;
    if (hang.has_request()) may.bus.send('virtio-console0-input-bytes', Uint8Array.from(phim.splice(0, 256)));
    if (phim.length) {
      dangGui = true;
      setTimeout(gui, 8);
    }
  };
  return {
    chay(script, han = 240_000) {
      const i = ++so;
      return Promise.race([
        new Promise((r) => {
          cho.set(i, r);
          may.serial0_send(`${i} ${raB64(script)}\n`);
        }),
        ngu(han).then(() => ({ ma: 124, ra: 'Máy lab không trả lời. Hãy bấm "Tạo lại máy".' })),
      ]);
    },
    go(s) {
      phim.push(...new TextEncoder().encode(s));
      if (!dangGui) gui();
    },
    co: (c, r) => !tat && may.bus.send('virtio-console0-resize', [c, r]),
    async tat() {
      tat = true;
      await may.destroy();
    },
  };
}

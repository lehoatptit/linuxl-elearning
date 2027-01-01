// Chạy thử lab trong chính máy ảo dùng trên web: chuẩn bị, chấm khi chưa làm, làm theo lời giải, chấm lại.
//   MAY=/duong/dan/may-ao node scripts/thu-lab.mjs K1 104.5     (bỏ trống mã bài để chạy hết)
import { spawn } from 'node:child_process';
import {
  closeSync,
  existsSync,
  ftruncateSync,
  openSync,
  readFileSync,
  readdirSync,
  renameSync,
  writeSync,
} from 'node:fs';
import { zstdDecompressSync } from 'node:zlib';
import { V86 } from 'v86';
import { DAU, docLab } from './doc-lab.js';

const MAY = process.env.MAY || '../vm/web';
const DIA =
  process.env.DISK || (existsSync(`${MAY}/../disk.img`) ? `${MAY}/../disk.img` : '/tmp/hoclinux-dia.img');
if (!existsSync(DIA)) {
  // Ghép các mảnh ổ đĩa, bỏ qua mảnh trống để file không chiếm đủ 3 GB.
  const f = openSync(DIA + '.tam', 'w');
  ftruncateSync(f, 3 * 1024 ** 3);
  for (const t of readdirSync(`${MAY}/dia`)) {
    const b = zstdDecompressSync(readFileSync(`${MAY}/dia/${t}`));
    if (b.some((x) => x)) writeSync(f, b, 0, b.length, parseInt(t));
  }
  closeSync(f);
  renameSync(DIA + '.tam', DIA);
}
const ds = docLab('labs').filter((l) => l.kiem.length);
const chon = process.argv.slice(2).filter((x) => !x.startsWith('--'));
if (!process.argv.includes('--mot')) {
  const q = ds.map((l) => l.c).filter((c) => !chon.length || chon.includes(c));
  const hong = [];
  await Promise.all(
    Array.from({ length: +(process.env.SONG || 4) }, async () => {
      for (let c; (c = q.shift());) {
        const { ma, ra } = await new Promise((r) => {
          const p = spawn(process.execPath, [process.argv[1], '--mot', c], { env: process.env });
          let ra = '';
          const t = setTimeout(() => p.kill('SIGKILL'), (+process.env.HAN || 280) * 1000);
          p.stdout.on('data', (d) => (ra += d));
          p.stderr.on('data', (d) => (ra += d));
          p.on('close', (ma) => (clearTimeout(t), r({ ma, ra })));
        });
        if (ma !== 0) hong.push(c);
        console.log(ra.trim() || `HỎNG ${c}  quá giờ`);
      }
    }),
  );
  console.log(hong.length ? `HỎNG: ${hong.join(' ')}` : 'Mọi lab đều đạt');
  process.exit(hong.length ? 1 : 0);
}

const lab = ds.find((l) => l.c === chon[0]);
const ab = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const doc = (f) => ab(readFileSync(f));
const t0 = Date.now();
const e = new V86({
  wasm_path: 'node_modules/v86/build/v86.wasm',
  memory_size: 512 << 20,
  vga_memory_size: 2 << 20,
  bios: { buffer: doc(`${MAY}/seabios.bin`) },
  vga_bios: { buffer: doc(`${MAY}/vgabios.bin`) },
  hda: { url: DIA, async: true, size: 3 * 1024 ** 3 },
  initial_state: { buffer: ab(zstdDecompressSync(readFileSync(`${MAY}/may.bin.zst`))) },
  virtio_console: true,
  net_device: { type: 'ne2k' },
  disable_speaker: true,
  autostart: true,
});
let dong = '',
  man = '',
  so = 0;
const cho = new Map();
e.add_listener('serial0-output-byte', (b) => {
  if (b !== 10) return (dong += String.fromCharCode(b));
  const m = dong.match(/@@(\d+) (\d+) (.*)$/);
  dong = '';
  if (m) cho.get(+m[1])?.({ ma: +m[2], ra: Buffer.from(m[3], 'base64').toString().trim() });
});
e.add_listener('virtio-console0-output-bytes', (b) => (man += Buffer.from(b).toString()));
await new Promise((r) => e.add_listener('emulator-ready', r));
const chay = (s) =>
  new Promise((r) => {
    cho.set(++so, r);
    e.serial0_send(`${so} ${Buffer.from(DAU + s).toString('base64')}\n`);
  });
const go = (s) => e.bus.send('virtio-console0-input-bytes', new TextEncoder().encode(s));
const ra = [];
let hong = false;
const cham = async () => {
  const kq = [];
  for (const k of lab.kiem) kq.push(await chay('exec 2>/dev/null\n' + k.s));
  return kq;
};
const cb = await chay(`date -s @${(Date.now() / 1000) | 0} >/dev/null\n${lab.chuanBi}`);
if (cb.ma) ((hong = true), ra.push(`  CHUẨN BỊ LỖI ${cb.ma}: ${cb.ra.slice(-700)}`));
const t1 = Date.now();
const truoc = await cham();
if (truoc.every((k) => !k.ma)) ((hong = true), ra.push('  Chưa làm gì đã đạt hết'));
truoc.forEach(
  (k, i) => k.ma && !k.ra && ((hong = true), ra.push(`  Yêu cầu ${i + 1} trượt mà không nói lý do`)),
);
if (process.env.XEM) truoc.forEach((k, i) => ra.push(`  trước ${i + 1}: ${k.ma} ${k.ra}`));
await chay(`base64 -d > /tmp/giai.sh <<< '${Buffer.from(lab.giai + '\n').toString('base64')}'`);
man = '';
go('. /tmp/giai.sh; echo XONG$((40+2))\r');
const t2 = Date.now();
while (!man.includes('XONG42') && Date.now() - t2 < 200_000) await new Promise((r) => setTimeout(r, 100));
if (!man.includes('XONG42')) ((hong = true), ra.push('  Lời giải không chạy xong'));
const t3 = Date.now();
(await cham()).forEach(
  (k, i) => k.ma && ((hong = true), ra.push(`  TRƯỢT ${i + 1}. ${lab.kiem[i].t}: ${k.ra}`)),
);
if (hong || process.env.XEM)
  ra.push(
    man
      .replace(/\x1b\[[0-9;?]*[a-zA-Z]|\x1b\][^\x07]*\x07/g, '')
      .slice(-2500)
      .replace(/^/gm, '    | '),
  );
console.log(
  `${hong ? 'HỎNG' : 'đạt '} ${lab.c}  chuẩn bị ${((t1 - t0) / 1000).toFixed(0)}s, giải ${((t3 - t2) / 1000).toFixed(0)}s, chấm ${((Date.now() - t3) / 1000).toFixed(0)}s\n${ra.join('\n')}`,
);
process.exit(hong ? 1 : 0);

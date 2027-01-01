// Chép tình huống và tiêu chí chấm từ labs/*.txt sang src/data/lo-trinh.json, để trang lộ trình luôn khớp với lab.
//   npm run lab:dong-bo
import { readFileSync, writeFileSync } from 'node:fs';
import { docLab } from './doc-lab.js';

export const TEP = new URL('../src/data/lo-trinh.json', import.meta.url);
const bo = (s) => s.replaceAll('`', '');
export const labCuaBai = (l) => ({
  e: l.hoi ? 'Q' : 'S',
  th: bo(l.tinhHuong),
  b: l.hoi ? [] : l.buoc.map((b) => bo(b.t)),
  ck: l.hoi ? l.hoi.map((h) => bo(h.t)) : l.kiem.map((k) => bo(k.t)),
});
if (process.argv[1]?.endsWith('dong-bo-lab.js')) {
  const lab = Object.fromEntries(docLab('labs').map((l) => [l.c, labCuaBai(l)]));
  const goc = readFileSync(TEP, 'utf8');
  const d = JSON.parse(goc);
  for (const s of d) for (const t of s.topics) for (const l of t.ls) Object.assign(l, lab[l.c]);
  writeFileSync(TEP, goc.startsWith('[\n') ? JSON.stringify(d, null, 2) + '\n' : JSON.stringify(d));
}

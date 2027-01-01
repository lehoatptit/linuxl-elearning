// Đưa nội dung lab thành /labs/<mã>.json, và phục vụ máy lab ở /may-ao/ khi chạy dev hoặc preview.
import { createReadStream, existsSync } from 'node:fs';
import { join, normalize } from 'node:path';
import { docLab } from './doc-lab.js';

const LAB = 'labs';
const MAY = process.env.MAY_AO; // thư mục chứa may.bin.zst, seabios.bin, vgabios.bin và dia/

const phucVu = (docMoi) => (req, res, next) => {
  const duong = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const m = duong.match(/^\/labs\/([\w.]+)\.json$/);
  if (m && docMoi) {
    const lab = docLab(LAB).find((l) => l.c === m[1]);
    if (!lab) return next();
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify(lab));
  }
  const a = duong.match(/^\/may-ao\/[\w.-]+\/(.+)$/);
  if (!a) return next();
  const tep = MAY && join(MAY, normalize('/' + a[1]));
  res.statusCode = tep && existsSync(tep) ? 200 : 404;
  if (res.statusCode === 404) return res.end('');
  res.setHeader('Content-Type', 'application/octet-stream');
  createReadStream(tep).pipe(res);
};

export default function lab() {
  return {
    name: 'hoc-linux-lab',
    configureServer: (s) => void s.middlewares.use(phucVu(true)),
    configurePreviewServer: (s) => void s.middlewares.use(phucVu(false)),
    generateBundle() {
      for (const l of docLab(LAB))
        this.emitFile({ type: 'asset', fileName: `labs/${l.c}.json`, source: JSON.stringify(l) });
    },
  };
}

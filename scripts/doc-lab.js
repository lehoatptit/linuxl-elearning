// Đọc các file labs/*.txt. Cách viết được mô tả trong labs/README.md.
import { readdirSync, readFileSync } from 'node:fs';

export function phanTich(text, file = '') {
  const labs = [];
  let lab, khoi, buoc;
  text.split('\n').forEach((dong, i) => {
    const sai = (m) => {
      throw new Error(`${file}:${i + 1}: ${m}`);
    };
    let m;
    if ((m = dong.match(/^=== (\S+)$/))) {
      lab = { c: m[1], tinhHuong: '', may: [], buoc: [], goiY: [], loi: [], kiem: [], chuanBi: '', giai: '' };
      labs.push(lab);
      khoi = buoc = null;
    } else if (!lab) {
      if (dong.trim()) sai('thiếu dòng === mã bài');
    } else if ((m = dong.match(/^=(chuan-bi|giai|kiem|hoi)(?: (.+))?$/))) {
      if (m[1] === 'kiem') lab.kiem.push((khoi = { t: m[2] || sai('thiếu tên yêu cầu'), s: '' }));
      else if (m[1] === 'hoi') (lab.hoi ??= []).push((khoi = { t: m[2] || sai('thiếu câu hỏi'), da: [] }));
      else khoi = m[1] === 'giai' ? { giai: 1 } : { cb: 1 };
    } else if (khoi) {
      if (khoi.da) {
        if ((m = dong.match(/^\[([ x])\] (.+)$/))) {
          if (m[1] === 'x') khoi.dung = khoi.da.length;
          khoi.da.push(m[2]);
        } else if ((m = dong.match(/^> (.+)$/))) khoi.vi = m[1];
        else if (dong.trim()) sai('câu hỏi chỉ nhận [ ], [x] và >');
      } else if (khoi.giai) lab.giai += dong + '\n';
      else if (khoi.cb) lab.chuanBi += dong + '\n';
      else khoi.s += dong + '\n';
    } else if ((m = dong.match(/^([~?>!]) (.+)$/))) {
      if (m[1] === '~') lab.tinhHuong = m[2];
      else lab[{ '?': 'may', '>': 'goiY', '!': 'loi' }[m[1]]].push(m[2]);
    } else if ((m = dong.match(/^# (.+)$/))) lab.buoc.push((buoc = { t: m[1], d: '', l: '' }));
    else if (/^\$ /.test(dong))
      buoc ? (buoc.l += (buoc.l && '\n') + dong.slice(2)) : sai('lệnh nằm ngoài bước');
    else if (dong.trim()) buoc ? (buoc.d += (buoc.d && ' ') + dong.trim()) : sai('dòng không thuộc mục nào');
  });
  for (const l of labs) l.giai = l.giai.trim();
  return labs;
}

export const docLab = (dir) =>
  readdirSync(dir)
    .filter((f) => f.endsWith('.txt'))
    .flatMap((f) => phanTich(readFileSync(`${dir}/${f}`, 'utf8'), f));

export { DAU } from './dau.js';

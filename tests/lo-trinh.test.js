import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { docLab } from '../scripts/doc-lab.js';
import { labCuaBai } from '../scripts/dong-bo-lab.js';

const CHANG = JSON.parse(readFileSync(new URL('../src/data/lo-trinh.json', import.meta.url)));
const baiCua = (s) => s.topics.flatMap((t) => t.ls);

test('đủ 95 bài, không trùng mã', () => {
  const ma = CHANG.flatMap(baiCua).map((l) => l.c);
  assert.equal(ma.length, 95);
  assert.equal(new Set(ma).size, 95);
});

test('tổng trọng số mỗi đề thi là 60', () => {
  for (const s of CHANG.slice(1))
    assert.equal(
      baiCua(s).reduce((a, l) => a + l.w, 0),
      60,
      s.n,
    );
});

test('bài nào cũng có nội dung, lệnh, lab và tiêu chí chấm', () => {
  for (const l of CHANG.flatMap(baiCua)) assert.ok(l.k.length && l.m.length && l.lt && l.ck.length, l.c);
});

test('mã bài trong danh sách học trước đều tồn tại', () => {
  const ma = new Set(CHANG.flatMap(baiCua).map((l) => l.c));
  const src = readFileSync(new URL('../src/pages/LoTrinh.jsx', import.meta.url), 'utf8');
  const khoi = src.slice(src.indexOf('const PRE'), src.indexOf('const GOALS'));
  const dung = khoi.match(/\d{3}\.\d/g);
  assert.ok(dung.length > 50);
  for (const c of dung) assert.ok(ma.has(c), c);
});

const LAB = docLab(new URL('../labs', import.meta.url).pathname);

test('lộ trình khớp với nội dung lab. Nếu lỗi, chạy npm run lab:dong-bo', () => {
  const lab = Object.fromEntries(LAB.map((l) => [l.c, l]));
  assert.equal(LAB.length, 95);
  for (const l of CHANG.flatMap(baiCua))
    for (const [k, v] of Object.entries(labCuaBai(lab[l.c]))) assert.deepEqual(l[k], v, `${l.c} ${k}`);
});

test('lab nào cũng đủ phần hướng dẫn và chấm được', () => {
  for (const l of LAB) {
    assert.ok(l.tinhHuong && l.may.length && l.buoc.length >= 3 && l.goiY.length && l.loi.length, l.c);
    if (l.hoi) for (const h of l.hoi) assert.ok(h.da.length >= 2 && h.dung >= 0 && h.vi, `${l.c}: ${h.t}`);
    else assert.ok(l.kiem.length >= 2 && l.giai, l.c);
  }
});

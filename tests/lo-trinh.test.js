import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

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

import CHANG from './lo-trinh.json';

export { CHANG };

// Bốn đề thi LPIC (bỏ chặng Khởi động), kèm tổng trọng số của từng chủ đề.
export const DE_THI = CHANG.slice(1).map((s) => ({
  id: s.id,
  cert: s.n.split(',')[0],
  c: `Mã đề ${s.e}, ${s.topics.reduce((a, t) => a + t.ls.length, 0)} bài`,
  ts: s.topics.map((t) => [t.n, t.ls.reduce((a, l) => a + l.w, 0)]),
}));

// Đếm số lần thử theo khóa (IP hoặc email) trong bộ nhớ. Khởi động lại thì đếm lại từ đầu.
export class GioiHan {
  constructor(toiDa, phut) {
    this.toiDa = toiDa;
    this.ms = phut * 60_000;
    this.dem = new Map();
  }
  vuot(khoa) {
    const nay = Date.now();
    if (this.dem.size > 20_000) for (const [k, v] of this.dem) if (v.het < nay) this.dem.delete(k);
    let o = this.dem.get(khoa);
    if (!o || o.het < nay) this.dem.set(khoa, (o = { n: 0, het: nay + this.ms }));
    return ++o.n > this.toiDa;
  }
  xoa(khoa) {
    this.dem.delete(khoa);
  }
}

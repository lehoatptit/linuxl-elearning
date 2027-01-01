import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const bam = promisify(scrypt);
const N = 2 ** 15,
  R = 8,
  P = 3;
const TUY_CHON = (n, r, p) => ({ N: n, r, p, maxmem: 256 * n * r });

export async function taoHash(matKhau) {
  const muoi = randomBytes(16);
  const h = await bam(matKhau.normalize('NFKC'), muoi, 32, TUY_CHON(N, R, P));
  return ['scrypt', N, R, P, muoi.toString('base64url'), h.toString('base64url')].join('$');
}

const GIA = await taoHash(randomBytes(16).toString('hex'));

// Không có hash thì vẫn tính một lần, để thời gian trả lời không lộ email nào đã có tài khoản.
export async function dungMatKhau(matKhau, hash) {
  const [, n, r, p, muoi, h] = (hash || GIA).split('$');
  const kq = await bam(matKhau.normalize('NFKC'), Buffer.from(muoi, 'base64url'), 32, TUY_CHON(+n, +r, +p));
  return timingSafeEqual(kq, Buffer.from(h, 'base64url')) && !!hash;
}

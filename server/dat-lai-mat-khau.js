// Đặt mật khẩu tạm cho một tài khoản: sudo hoclinux reset-password ban@example.com
import { randomBytes } from 'node:crypto';
import { taoPool } from './db.js';
import { taoHash } from './mat-khau.js';

const email = (process.argv[2] || '').trim().toLowerCase();
const pool = taoPool(process.env.DATABASE_URL);
const mk = randomBytes(12).toString('base64url');
const { rows } = await pool.query('UPDATE users SET password_hash = $2 WHERE email = $1 RETURNING id', [
  email,
  await taoHash(mk),
]);
if (rows[0]) {
  await pool.query('DELETE FROM sessions WHERE user_id = $1', [rows[0].id]);
  console.log(`Mật khẩu tạm của ${email}: ${mk}`);
} else {
  console.log(`Không có tài khoản ${email}`);
  process.exitCode = 1;
}
await pool.end();

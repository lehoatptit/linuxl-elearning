import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { giaoDich } from './db.js';
import { GioiHan } from './gioi-han.js';
import * as google from './google.js';
import { dungMatKhau, taoHash } from './mat-khau.js';

const CHANG = JSON.parse(readFileSync(new URL('../src/data/lo-trinh.json', import.meta.url)));
const MA_BAI = new Set(CHANG.flatMap((s) => s.topics.flatMap((t) => t.ls.map((l) => l.c))));
const MUC_TIEU = ['zero', 'l1', 'l2', 'job'];
const TRANG = ['/', '/lo-trinh/', '/phong-lab/', '/tai-khoan/'];
const NGAY = 86_400_000,
  HAN_PHIEN = 30 * NGAY;

class Loi extends Error {
  constructor(ma, thongBao) {
    super(thongBao);
    this.ma = ma;
  }
}
const bam = (token) => createHash('sha256').update(token).digest();
const bangNhau = (a, b) => typeof a === 'string' && typeof b === 'string' && timingSafeEqual(bam(a), bam(b));

const chuanEmail = (x) => {
  const e = typeof x === 'string' ? x.trim().toLowerCase() : '';
  if (e.length > 254 || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(e))
    throw new Loi(400, 'Email chưa đúng.');
  return e;
};
const chuanMatKhau = (x) => {
  if (typeof x !== 'string' || x.length < 10) throw new Loi(400, 'Mật khẩu cần ít nhất 10 ký tự.');
  if (x.length > 200) throw new Loi(400, 'Mật khẩu dài quá 200 ký tự.');
  return x;
};
const chuanTen = (x) => {
  const t = typeof x === 'string' ? x.replace(/\s+/g, ' ').trim() : '';
  if (!t || t.length > 80) throw new Loi(400, 'Tên cần từ 1 đến 80 ký tự.');
  return t;
};

async function docBody(req) {
  if (!/^application\/json\b/.test(req.headers['content-type'] || ''))
    throw new Loi(415, 'Dữ liệu phải là JSON.');
  let n = 0;
  const p = [];
  for await (const c of req) {
    if ((n += c.length) > 16_384) throw new Loi(413, 'Dữ liệu quá lớn.');
    p.push(c);
  }
  try {
    const d = JSON.parse(Buffer.concat(p).toString());
    if (d && typeof d === 'object' && !Array.isArray(d)) return d;
  } catch {}
  throw new Loi(400, 'Dữ liệu không hợp lệ.');
}

export function taoApp({
  pool,
  publicUrl,
  googleId,
  googleSecret,
  contact = '',
  log = () => {},
  googleUrls = {},
}) {
  const goc = new URL(publicUrl).origin,
    https = goc.startsWith('https:');
  const TEN = (https ? '__Host-' : '') + 'hoclinux',
    TEN_G = (https ? '__Host-' : '') + 'hoclinux-google';
  const gg = googleId &&
    googleSecret && {
      clientId: googleId,
      clientSecret: googleSecret,
      redirectUri: goc + '/api/auth/google/callback',
      authUrl: googleUrls.auth || 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenUrl: googleUrls.token || 'https://oauth2.googleapis.com/token',
    };
  const hanIp = new GioiHan(40, 15),
    hanEmail = new GioiHan(10, 15),
    hanDangKy = new GioiHan(10, 60);

  const cookie = (ten, giaTri, giay) =>
    `${ten}=${giaTri}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${giay}${https ? '; Secure' : ''}`;
  const docCookie = (req, ten) => {
    for (const c of (req.headers.cookie || '').split(';')) {
      const i = c.indexOf('=');
      if (c.slice(0, i).trim() === ten) return c.slice(i + 1).trim();
    }
    return '';
  };
  const json = (res, ma, d, them = {}) => {
    res.writeHead(ma, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...them,
    });
    res.end(JSON.stringify(d));
  };
  const chuyen = (res, toi, cookies) => {
    res.writeHead(302, { Location: toi, 'Cache-Control': 'no-store', 'Set-Cookie': cookies });
    res.end();
  };
  const ip = (req) => req.headers['x-real-ip'] || req.socket.remoteAddress;

  async function moPhien(db, userId) {
    const token = randomBytes(32).toString('base64url');
    await db.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [
      bam(token),
      userId,
      new Date(Date.now() + HAN_PHIEN),
    ]);
    await db.query('UPDATE users SET last_login_at = now() WHERE id = $1', [userId]);
    return cookie(TEN, token, HAN_PHIEN / 1000);
  }
  async function nguoiDung(req) {
    const t = docCookie(req, TEN);
    if (!t) return null;
    const { rows } = await pool.query(
      'SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()',
      [bam(t)],
    );
    return rows[0] || null;
  }
  const canDangNhap = async (req) => {
    const u = await nguoiDung(req);
    if (!u) throw new Loi(401, 'Bạn cần đăng nhập.');
    return u;
  };
  const congKhai = (u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    hasPassword: !!u.password_hash,
    hasGoogle: !!u.google_sub,
  });

  async function vaoBangGoogle(g) {
    return giaoDich(pool, async (c) => {
      let u = (await c.query('SELECT * FROM users WHERE google_sub = $1', [g.sub])).rows[0];
      if (!u) {
        u = (await c.query('SELECT * FROM users WHERE email = $1 FOR UPDATE', [g.email])).rows[0];
        if (u && (u.google_sub || !g.chacChan)) throw new Loi(409, 'trung-email');
        if (u) {
          // Ai cũng có thể đăng ký trước bằng email của người khác. Google vừa xác nhận chủ thật của email,
          // nên mật khẩu và phiên đặt ra khi email chưa xác minh phải bị gỡ.
          if (!u.email_verified) {
            await c.query('DELETE FROM sessions WHERE user_id = $1', [u.id]);
            await c.query('UPDATE users SET password_hash = NULL WHERE id = $1', [u.id]);
          }
          await c.query('UPDATE users SET google_sub = $2, email_verified = true WHERE id = $1', [
            u.id,
            g.sub,
          ]);
        } else {
          u = (
            await c.query(
              'INSERT INTO users (email, name, google_sub, email_verified) VALUES ($1, $2, $3, true) RETURNING *',
              [g.email, g.name.slice(0, 80), g.sub],
            )
          ).rows[0];
        }
      }
      return moPhien(c, u.id);
    });
  }

  const TUYEN = {
    'GET /api/health': async (req, res) => {
      await pool.query('SELECT 1');
      json(res, 200, { ok: true });
    },
    'GET /api/me': async (req, res) => {
      const u = await nguoiDung(req);
      json(res, 200, { user: u && congKhai(u), google: !!gg, contact });
    },
    'POST /api/auth/register': async (req, res) => {
      const d = await docBody(req);
      const ten = chuanTen(d.name),
        email = chuanEmail(d.email),
        mk = chuanMatKhau(d.password);
      if (hanDangKy.vuot(ip(req)))
        throw new Loi(429, 'Bạn đã đăng ký quá nhiều lần. Hãy thử lại sau một giờ.');
      const hash = await taoHash(mk);
      const { rows } = await pool.query(
        'INSERT INTO users (email, name, password_hash) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING RETURNING *',
        [email, ten, hash],
      );
      if (!rows[0]) throw new Loi(409, 'Email này đã có tài khoản. Hãy đăng nhập.');
      json(res, 201, { user: congKhai(rows[0]) }, { 'Set-Cookie': await moPhien(pool, rows[0].id) });
    },
    'POST /api/auth/login': async (req, res) => {
      const d = await docBody(req),
        email = chuanEmail(d.email);
      const mk = typeof d.password === 'string' ? d.password.slice(0, 200) : '';
      if (hanIp.vuot(ip(req)) || hanEmail.vuot(email))
        throw new Loi(429, 'Bạn thử quá nhiều lần. Hãy đợi 15 phút.');
      const u = (await pool.query('SELECT * FROM users WHERE email = $1', [email])).rows[0];
      if (!(await dungMatKhau(mk, u?.password_hash))) throw new Loi(401, 'Email hoặc mật khẩu không đúng.');
      hanEmail.xoa(email);
      json(res, 200, { user: congKhai(u) }, { 'Set-Cookie': await moPhien(pool, u.id) });
    },
    'POST /api/auth/logout': async (req, res) => {
      const t = docCookie(req, TEN);
      if (t) await pool.query('DELETE FROM sessions WHERE token_hash = $1', [bam(t)]);
      json(res, 200, { ok: true }, { 'Set-Cookie': cookie(TEN, '', 0) });
    },
    'GET /api/auth/google': async (req, res, url) => {
      if (!gg) throw new Loi(404, 'Chưa bật đăng nhập bằng Google.');
      const { phien, url: toi } = google.batDau(gg);
      const next = TRANG.includes(url.searchParams.get('next')) ? url.searchParams.get('next') : '/lo-trinh/';
      const v = Buffer.from(JSON.stringify({ ...phien, next })).toString('base64url');
      chuyen(res, toi, [cookie(TEN_G, v, 600)]);
    },
    'GET /api/auth/google/callback': async (req, res, url) => {
      const xoa = cookie(TEN_G, '', 0),
        hong = (ly) => chuyen(res, '/dang-nhap/?loi=' + ly, [xoa]);
      if (!gg) return hong('google');
      let p = null;
      try {
        p = JSON.parse(Buffer.from(docCookie(req, TEN_G), 'base64url').toString());
      } catch {}
      if (!p || !bangNhau(p.state, url.searchParams.get('state'))) return hong('het-han');
      if (!url.searchParams.get('code')) return hong('huy');
      try {
        const g = await google.layNguoiDung(gg, url.searchParams.get('code'), p);
        chuyen(res, TRANG.includes(p.next) ? p.next : '/lo-trinh/', [await vaoBangGoogle(g), xoa]);
      } catch (e) {
        if (e instanceof Loi) return hong(e.message);
        log({ loi: 'google', chiTiet: e.message });
        hong('google');
      }
    },
    'PUT /api/account/password': async (req, res) => {
      const u = await canDangNhap(req),
        d = await docBody(req),
        moi = chuanMatKhau(d.next);
      if (hanEmail.vuot(u.email)) throw new Loi(429, 'Bạn thử quá nhiều lần. Hãy đợi 15 phút.');
      if (u.password_hash && !(await dungMatKhau(String(d.current ?? '').slice(0, 200), u.password_hash)))
        throw new Loi(403, 'Mật khẩu hiện tại không đúng.');
      hanEmail.xoa(u.email);
      await pool.query('UPDATE users SET password_hash = $2 WHERE id = $1', [u.id, await taoHash(moi)]);
      // Đổi mật khẩu thì các thiết bị khác phải đăng nhập lại.
      await pool.query('DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2', [
        u.id,
        bam(docCookie(req, TEN)),
      ]);
      json(res, 200, { ok: true });
    },
    'DELETE /api/account': async (req, res) => {
      const u = await canDangNhap(req),
        d = await docBody(req);
      if (chuanEmail(d.email) !== u.email) throw new Loi(400, 'Email xác nhận không khớp.');
      await pool.query('DELETE FROM users WHERE id = $1', [u.id]);
      json(res, 200, { ok: true }, { 'Set-Cookie': cookie(TEN, '', 0) });
    },
    'GET /api/progress': async (req, res) => {
      const u = await canDangNhap(req);
      const { rows } = await pool.query('SELECT done, goal, pace FROM progress WHERE user_id = $1', [u.id]);
      json(res, 200, { progress: rows[0] || null });
    },
    'PUT /api/progress': async (req, res) => {
      const u = await canDangNhap(req),
        d = await docBody(req);
      if (!Array.isArray(d.done) || !MUC_TIEU.includes(d.goal) || ![3, 5, 10].includes(d.pace))
        throw new Loi(400, 'Tiến độ không hợp lệ.');
      const done = [...new Set(d.done)].filter((c) => MA_BAI.has(c));
      await pool.query(
        `INSERT INTO progress (user_id, done, goal, pace) VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id) DO UPDATE SET done = $2, goal = $3, pace = $4, updated_at = now()`,
        [u.id, done, d.goal, d.pace],
      );
      json(res, 200, { ok: true });
    },
  };

  return createServer(async (req, res) => {
    const t0 = Date.now(),
      url = new URL(req.url, 'http://x');
    try {
      const xuLy = TUYEN[`${req.method} ${url.pathname}`];
      if (!xuLy) throw new Loi(404, 'Không có địa chỉ này.');
      // Chặn website khác gửi yêu cầu thay người dùng.
      if (req.method !== 'GET' && req.headers.origin !== goc)
        throw new Loi(403, 'Yêu cầu không đến từ website này.');
      await xuLy(req, res, url);
    } catch (e) {
      if (!(e instanceof Loi)) log({ loi: 'server', duong: url.pathname, chiTiet: e.stack });
      if (!res.headersSent) {
        const ma = e instanceof Loi ? e.ma : 500;
        json(
          res,
          ma,
          { error: ma === 500 ? 'Máy chủ gặp lỗi. Hãy thử lại sau.' : e.message },
          ma === 413 ? { Connection: 'close' } : {},
        );
      } else res.end();
    }
    // Không ghi query, email hay cookie vào log.
    if (url.pathname !== '/api/health')
      log({ duong: `${req.method} ${url.pathname}`, ma: res.statusCode, ms: Date.now() - t0, ip: ip(req) });
  });
}

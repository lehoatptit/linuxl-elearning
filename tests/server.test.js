// Cần một database PostgreSQL trống: TEST_DATABASE_URL=postgres://... npm test
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';

const DB = process.env.TEST_DATABASE_URL;
const bo = DB ? {} : { skip: 'chưa đặt TEST_DATABASE_URL' };
const GOC = 'https://hoc.test';
let pool, app, gg, api, idToken, nhanCode;

const nghe = (s) =>
  new Promise((ok) => s.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${s.address().port}`)));
const cookieCua = (r) =>
  r.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .filter((c) => !c.endsWith('='))
    .join('; ');
let soIp = 0;
const goi = (method, duong, { body, cookie = '', origin = GOC, ip = `10.0.0.${++soIp}` } = {}) =>
  fetch(api + duong, {
    method,
    redirect: 'manual',
    headers: {
      cookie,
      'x-real-ip': ip,
      ...(method === 'GET' ? {} : { origin, 'content-type': 'application/json' }),
    },
    body: body && JSON.stringify(body),
  });
const dangKy = (email, password = 'mat-khau-dai-123') =>
  goi('POST', '/api/auth/register', { body: { name: 'An', email, password } });

async function quaGoogle(t, { state, next = '/tai-khoan/' } = {}) {
  const r1 = await goi('GET', '/api/auth/google?next=' + encodeURIComponent(next));
  const u = new URL(r1.headers.get('location'));
  const than = {
    iss: 'https://accounts.google.com',
    aud: 'id-app',
    exp: Date.now() / 1000 + 600,
    nonce: u.searchParams.get('nonce'),
    email_verified: true,
    name: 'Bình',
    ...t,
  };
  idToken = ['x', Buffer.from(JSON.stringify(than)).toString('base64url'), 'y'].join('.');
  return goi('GET', `/api/auth/google/callback?code=c1&state=${state ?? u.searchParams.get('state')}`, {
    cookie: cookieCua(r1),
  });
}

before(async () => {
  if (!DB) return;
  const { taoPool, nangCap } = await import('../server/db.js');
  const { taoApp } = await import('../server/app.js');
  pool = taoPool(DB);
  await pool.query('DROP TABLE IF EXISTS progress, sessions, users, migrations');
  await nangCap(pool);
  await nangCap(pool); // chạy lại không được lỗi
  gg = createServer(async (req, res) => {
    let b = '';
    for await (const c of req) b += c;
    nhanCode = new URLSearchParams(b);
    res.end(JSON.stringify({ id_token: idToken }));
  });
  const token = (await nghe(gg)) + '/token';
  app = taoApp({ pool, publicUrl: GOC, googleId: 'id-app', googleSecret: 'bi-mat', googleUrls: { token } });
  api = await nghe(app);
});
after(async () => {
  if (!DB) return;
  app.close();
  gg.close();
  await pool.end();
});

test('đăng ký, đăng nhập, đăng xuất', bo, async () => {
  const r = await dangKy('An@Example.com');
  assert.equal(r.status, 201);
  const sc = r.headers.getSetCookie()[0];
  assert.match(sc, /^__Host-hoclinux=.*HttpOnly; SameSite=Lax; .*Secure$/);
  const ck = cookieCua(r);
  assert.equal((await (await goi('GET', '/api/me', { cookie: ck })).json()).user.email, 'an@example.com');
  assert.equal((await dangKy('an@example.com')).status, 409);
  assert.equal(
    (await goi('POST', '/api/auth/login', { body: { email: 'an@example.com', password: 'sai-mat-khau' } }))
      .status,
    401,
  );
  assert.equal(
    (await goi('POST', '/api/auth/login', { body: { email: 'khong@co.vn', password: 'sai-mat-khau' } }))
      .status,
    401,
  );
  assert.equal(
    (
      await goi('POST', '/api/auth/login', {
        body: { email: 'AN@example.com', password: 'mat-khau-dai-123' },
      })
    ).status,
    200,
  );
  await goi('POST', '/api/auth/logout', { cookie: ck });
  assert.equal((await (await goi('GET', '/api/me', { cookie: ck })).json()).user, null);
  const { rows } = await pool.query('SELECT password_hash FROM users');
  assert.ok(!rows[0].password_hash.includes('mat-khau'));
});

test('từ chối dữ liệu sai và yêu cầu từ website khác', bo, async () => {
  assert.equal((await dangKy('khong-phai-email')).status, 400);
  assert.equal((await dangKy('a@b.vn', 'ngan')).status, 400);
  assert.equal(
    (
      await goi('POST', '/api/auth/login', {
        origin: 'https://xau.test',
        body: { email: 'a@b.vn', password: 'x' },
      })
    ).status,
    403,
  );
  assert.equal(
    (await goi('POST', '/api/auth/login', { body: { email: 'a@b.vn', password: 'x'.repeat(20000) } })).status,
    413,
  );
  assert.equal((await goi('GET', '/api/progress')).status, 401);
  assert.equal((await goi('GET', '/api/khong-co')).status, 404);
});

test('khóa tạm khi thử mật khẩu quá nhiều', bo, async () => {
  const thu = () => goi('POST', '/api/auth/login', { body: { email: 'bi-do@b.vn', password: 'x' } });
  for (let i = 0; i < 10; i++) assert.equal((await thu()).status, 401);
  assert.equal((await thu()).status, 429);
});

test('lưu tiến độ riêng từng người, bỏ mã bài lạ', bo, async () => {
  const a = cookieCua(await dangKy('td1@b.vn')),
    b = cookieCua(await dangKy('td2@b.vn'));
  const r = await goi('PUT', '/api/progress', {
    cookie: a,
    body: { done: ['K1', '104.5', 'K1', 'BAY-BA', 5], goal: 'l1', pace: 3 },
  });
  assert.equal(r.status, 200);
  assert.deepEqual((await (await goi('GET', '/api/progress', { cookie: a })).json()).progress, {
    done: ['K1', '104.5'],
    goal: 'l1',
    pace: 3,
  });
  assert.equal((await (await goi('GET', '/api/progress', { cookie: b })).json()).progress, null);
  assert.equal(
    (await goi('PUT', '/api/progress', { cookie: a, body: { done: 'K1', goal: 'l1', pace: 3 } })).status,
    400,
  );
});

test('đăng nhập bằng Google tạo tài khoản rồi dùng lại', bo, async () => {
  const r = await quaGoogle({ sub: 'g1', email: 'binh@gmail.com' });
  assert.equal(r.headers.get('location'), '/tai-khoan/');
  assert.equal(nhanCode.get('redirect_uri'), GOC + '/api/auth/google/callback');
  assert.ok(nhanCode.get('code_verifier'));
  const u = (await (await goi('GET', '/api/me', { cookie: cookieCua(r) })).json()).user;
  assert.deepEqual([u.email, u.hasGoogle, u.hasPassword], ['binh@gmail.com', true, false]);
  // đổi email bên Google vẫn vào đúng tài khoản
  const r2 = await quaGoogle({ sub: 'g1', email: 'binh-moi@gmail.com' });
  assert.equal((await (await goi('GET', '/api/me', { cookie: cookieCua(r2) })).json()).user.id, u.id);
});

test('Google: chặn token và phiên không hợp lệ', bo, async () => {
  const loi = async (t, o) =>
    (await quaGoogle({ sub: 'g9', email: 'x@gmail.com', ...t }, o)).headers.get('location');
  assert.equal(await loi({}, { state: 'gia' }), '/dang-nhap/?loi=het-han');
  for (const t of [
    { aud: 'khac' },
    { iss: 'https://xau.test' },
    { nonce: 'gia' },
    { exp: 1 },
    { email_verified: false },
  ])
    assert.equal(await loi(t), '/dang-nhap/?loi=google');
  assert.equal(await loi({}, { next: 'https://xau.test/' }), '/lo-trinh/');
});

test('đăng ký chiếm trước email của người khác không giữ được tài khoản', bo, async () => {
  const ke = cookieCua(await dangKy('nan-nhan@gmail.com', 'mat-khau-ke-xau'));
  const r = await quaGoogle({ sub: 'g2', email: 'nan-nhan@gmail.com' });
  assert.ok((await (await goi('GET', '/api/me', { cookie: cookieCua(r) })).json()).user.hasGoogle);
  assert.equal((await (await goi('GET', '/api/me', { cookie: ke })).json()).user, null);
  assert.equal(
    (
      await goi('POST', '/api/auth/login', {
        body: { email: 'nan-nhan@gmail.com', password: 'mat-khau-ke-xau' },
      })
    ).status,
    401,
  );
  // email ngoài Gmail không có hd thì không tự gắn vào tài khoản có sẵn
  await dangKy('cty@congty.vn');
  assert.equal(
    (await quaGoogle({ sub: 'g3', email: 'cty@congty.vn' })).headers.get('location'),
    '/dang-nhap/?loi=trung-email',
  );
});

test('đổi mật khẩu, xóa tài khoản', bo, async () => {
  const ck = cookieCua(await dangKy('doi@b.vn'));
  const khac = cookieCua(
    await goi('POST', '/api/auth/login', { body: { email: 'doi@b.vn', password: 'mat-khau-dai-123' } }),
  );
  assert.equal(
    (
      await goi('PUT', '/api/account/password', {
        cookie: ck,
        body: { current: 'sai', next: 'mat-khau-moi-456' },
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await goi('PUT', '/api/account/password', {
        cookie: ck,
        body: { current: 'mat-khau-dai-123', next: 'mat-khau-moi-456' },
      })
    ).status,
    200,
  );
  assert.ok((await (await goi('GET', '/api/me', { cookie: ck })).json()).user);
  assert.equal((await (await goi('GET', '/api/me', { cookie: khac })).json()).user, null);
  assert.equal(
    (await goi('DELETE', '/api/account', { cookie: ck, body: { email: 'sai@b.vn' } })).status,
    400,
  );
  assert.equal(
    (await goi('DELETE', '/api/account', { cookie: ck, body: { email: 'doi@b.vn' } })).status,
    200,
  );
  assert.equal((await pool.query("SELECT 1 FROM users WHERE email = 'doi@b.vn'")).rowCount, 0);
});

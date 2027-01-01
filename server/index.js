import { createWriteStream } from 'node:fs';
import { taoApp } from './app.js';
import { nangCap, taoPool } from './db.js';

const E = process.env;
for (const k of ['DATABASE_URL', 'PUBLIC_URL']) {
  if (!E[k]) {
    console.error(`Thiếu ${k}`);
    process.exit(1);
  }
}
const file = E.LOG_FILE && createWriteStream(E.LOG_FILE, { flags: 'a' });
const log = (d) => {
  const dong = JSON.stringify({ luc: new Date().toISOString(), ...d });
  console.log(dong);
  file?.write(dong + '\n');
};

const pool = taoPool(E.DATABASE_URL);
pool.on('error', (e) => log({ loi: 'database', chiTiet: e.message }));
try {
  await nangCap(pool);
} catch (e) {
  log({ loi: 'database', chiTiet: e.message });
  setTimeout(() => process.exit(1), 200);
  await new Promise(() => {});
}

const app = taoApp({
  pool,
  log,
  publicUrl: E.PUBLIC_URL,
  googleId: E.GOOGLE_CLIENT_ID,
  googleSecret: E.GOOGLE_CLIENT_SECRET,
  contact: E.CONTACT_EMAIL,
});
app.listen(+(E.PORT || 8189), E.HOST || '0.0.0.0', () =>
  log({ trangThai: 'đã chạy', google: !!(E.GOOGLE_CLIENT_ID && E.GOOGLE_CLIENT_SECRET) }),
);

const donPhien = setInterval(
  () => pool.query('DELETE FROM sessions WHERE expires_at < now()').catch(() => {}),
  3_600_000,
);
for (const s of ['SIGTERM', 'SIGINT'])
  process.on(s, () => {
    clearInterval(donPhien);
    app.close(() => pool.end().then(() => process.exit(0)));
    setTimeout(() => process.exit(0), 5000).unref();
  });

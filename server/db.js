import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';

export const taoPool = (url) =>
  new pg.Pool({ connectionString: url, max: 10, connectionTimeoutMillis: 5000 });

export async function giaoDich(pool, viec) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const kq = await viec(c);
    await c.query('COMMIT');
    return kq;
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

// Chạy lần lượt các file trong migrations/ chưa từng chạy. File đã chạy thì không được sửa, hãy thêm file mới.
// Chỉ thêm bảng hoặc cột, không xóa, để rollback về bản cũ vẫn dùng được database.
export async function nangCap(pool) {
  const thuMuc = new URL('./migrations/', import.meta.url);
  await giaoDich(pool, async (c) => {
    await c.query('SELECT pg_advisory_xact_lock(4032027)');
    await c.query(
      'CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY, ran_at timestamptz NOT NULL DEFAULT now())',
    );
    const roi = new Set((await c.query('SELECT name FROM migrations')).rows.map((r) => r.name));
    for (const f of (await readdir(thuMuc)).filter((x) => x.endsWith('.sql')).sort()) {
      if (roi.has(f)) continue;
      await c.query(await readFile(new URL(f, thuMuc), 'utf8'));
      await c.query('INSERT INTO migrations (name) VALUES ($1)', [f]);
    }
  });
}

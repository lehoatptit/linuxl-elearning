import { createHash, randomBytes } from 'node:crypto';

const ngauNhien = () => randomBytes(32).toString('base64url');

export function batDau({ clientId, redirectUri, authUrl }) {
  const phien = { state: ngauNhien(), nonce: ngauNhien(), verifier: ngauNhien() };
  const u = new URL(authUrl);
  u.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state: phien.state,
    nonce: phien.nonce,
    code_challenge: createHash('sha256').update(phien.verifier).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  return { phien, url: u.href };
}

// ID token lấy thẳng từ Google qua HTTPS bằng client secret, nên theo tài liệu của Google
// không cần kiểm tra chữ ký. Vẫn phải kiểm tra nơi phát hành, nơi nhận, hạn dùng và nonce.
export async function layNguoiDung({ clientId, clientSecret, redirectUri, tokenUrl }, code, phien) {
  const r = await fetch(tokenUrl, {
    method: 'POST',
    signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
      code_verifier: phien.verifier,
    }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.id_token) throw new Error(`Google trả về ${r.status} ${d.error || ''}`);
  const t = JSON.parse(Buffer.from(d.id_token.split('.')[1], 'base64url').toString());
  if (!['https://accounts.google.com', 'accounts.google.com'].includes(t.iss)) throw new Error('sai iss');
  if (t.aud !== clientId) throw new Error('sai aud');
  if (!(t.exp * 1000 > Date.now())) throw new Error('id_token hết hạn');
  if (t.nonce !== phien.nonce) throw new Error('sai nonce');
  if (!t.sub || !t.email || t.email_verified !== true) throw new Error('email chưa được Google xác minh');
  const email = t.email.toLowerCase();
  // Google chỉ chắc chắn người này đang giữ email khi đó là Gmail hoặc Google Workspace (có hd).
  return {
    sub: t.sub,
    email,
    name: t.name || email.split('@')[0],
    chacChan: email.endsWith('@gmail.com') || !!t.hd,
  };
}

import { Component } from 'react';
import oDia from '../assets/o-dia.webp';
import '../styles/phong-lab.css';

const FS = () => ({
  '/': { d: 1, m: 0o755 },
  '/srv': { d: 1, m: 0o755 },
  '/srv/web': { d: 1, m: 0o777 },
  '/srv/web/images': { d: 1, m: 0o744 },
  '/srv/web/index.html': { m: 0o600, c: '<h1>Xin chào</h1>' },
  '/srv/web/images/logo.png': { m: 0o644, c: '(file ảnh)' },
  '/home': { d: 1, m: 0o755 },
  '/home/hocvien': { d: 1, m: 0o755, u: 'hocvien' },
});
const HI = [
  { t: 'Máy của bạn đã sẵn sàng. Đây là terminal mô phỏng.', c: '#94a3b8' },
  { t: 'Gõ help để xem các lệnh dùng được.', c: '#94a3b8' },
];
const HINT = [
  'Xem quyền hiện tại bằng ls -l /srv/web',
  'Muốn vào được một thư mục thì cần quyền x.',
  'Lời giải: sudo chmod 755 /srv/web /srv/web/images và sudo chmod 644 /srv/web/index.html',
];
const str = (n) =>
  (n.d ? 'd' : '-') +
  [6, 3, 0]
    .map((s) => {
      const b = (n.m >> s) & 7;
      return (b & 4 ? 'r' : '-') + (b & 2 ? 'w' : '-') + (b & 1 ? 'x' : '-');
    })
    .join('');
export default class PhongLab extends Component {
  constructor(p) {
    super(p);
    this.state = this.fresh();
    this.boxEl = { current: null };
    this.inEl = { current: null };
    this.hist = [];
    this.hi = 0;
  }
  fresh() {
    return {
      fs: FS(),
      cwd: '/home/hocvien',
      log: HI,
      val: '',
      res: null,
      h: 0,
      boot: false,
      win: false,
      left: 45 * 60,
      chk: false,
    };
  }
  componentDidMount() {
    this.iv = setInterval(() => this.setState((s) => ({ left: Math.max(0, s.left - 1) })), 1000);
  }
  componentWillUnmount() {
    clearInterval(this.iv);
    clearTimeout(this.t);
  }
  componentDidUpdate(_, o) {
    const b = this.boxEl.current;
    if (b && o && o.log !== this.state.log) b.scrollTop = b.scrollHeight;
  }
  reset() {
    try {
      localStorage.removeItem('hoclinux-403');
    } catch (e) {}
    this.setState({
      ...this.fresh(),
      boot: true,
      log: [{ t: 'Đang xóa máy cũ và tạo máy mới...', c: '#94a3b8' }],
    });
    clearTimeout(this.t);
    this.t = setTimeout(() => this.setState({ boot: false, log: HI }), 1800);
  }
  abs(p) {
    if (p === '~') p = '/home/hocvien';
    if (p[0] !== '/') p = this.state.cwd + '/' + p;
    const o = [];
    p.split('/').forEach((x) => {
      if (x === '..') o.pop();
      else if (x && x !== '.') o.push(x);
    });
    return '/' + o.join('/');
  }
  tests(fs) {
    const w = fs['/srv/web'].m,
      i = fs['/srv/web/images'].m,
      h = fs['/srv/web/index.html'].m,
      top = w & 1;
    const open = Object.keys(fs).filter((k) => k.startsWith('/srv/web') && fs[k].m & 2);
    return [
      top && h & 4
        ? ''
        : !top
          ? 'www-data không vào được /srv/web vì thiếu quyền x.'
          : 'File đang thiếu quyền đọc cho người dùng khác.',
      top && i & 1
        ? ''
        : !top
          ? 'www-data bị chặn từ thư mục cha /srv/web.'
          : 'Thư mục images đang thiếu quyền x cho người dùng khác.',
      open.length ? 'Người dùng khác vẫn ghi được vào ' + open[0] + '.' : '',
    ];
  }
  exec(line) {
    const out = [],
      say = (t, c) => out.push({ t, c: c || '#cbd6e6' }),
      err = (t) => say(t, '#ff9a8a');
    let a = line.trim().split(/\s+/),
      fs = this.state.fs,
      cwd = this.state.cwd;
    const root = a[0] === 'sudo';
    if (root) a = a.slice(1);
    const c = a[0],
      fl = a
        .slice(1)
        .filter((x) => x[0] === '-' && c !== 'chmod')
        .join(''),
      ar = a.slice(1).filter((x) => x[0] !== '-' || c === 'chmod');
    const no = (p) => err(`${c}: không có file hoặc thư mục '${p}'`);
    if (!c) {
      if (root) err('Cách dùng: sudo <lệnh>');
    } else if (c === 'clear') return { log: [] };
    else if (c === 'help') say('ls  cd  pwd  cat  chmod  sudo  whoami  curl localhost  clear');
    else if (c === 'pwd') say(cwd);
    else if (c === 'whoami') say(root ? 'root' : 'hocvien');
    else if (c === 'cd') {
      const p = this.abs(ar[0] || '~');
      if (!fs[p]) no(ar[0]);
      else if (!fs[p].d) err(`cd: '${ar[0]}' không phải thư mục`);
      else cwd = p;
    } else if (c === 'ls') {
      (ar.length ? ar : ['.']).forEach((q) => {
        const p = this.abs(q),
          n = fs[p];
        if (!n) return no(q);
        if (n.d && n.m & 4 && !(n.m & 1) && !root && !fl.includes('d'))
          return err(`ls: không vào được '${q}', thiếu quyền x`);
        if (n.d && !(n.m & 4) && !root && !n.u && !fl.includes('d'))
          return err(`ls: không mở được '${q}', bị từ chối quyền`);
        const kids =
          n.d && !fl.includes('d')
            ? Object.keys(fs)
                .filter((k) => k !== '/' && (k.slice(0, k.lastIndexOf('/')) || '/') === p)
                .sort()
            : [p];
        const row = (k, name) => {
          const u = fs[k].u || 'root';
          return `${str(fs[k])} ${u.padEnd(7)} ${u.padEnd(7)} ${name}`;
        };
        const nm = (k) => (kids[0] === p ? q : k.split('/').pop());
        if (fl.includes('l')) {
          if (fl.includes('a') && n.d && kids[0] !== p) say(row(p, '.'));
          kids.forEach((k) => say(row(k, nm(k))));
        } else if (kids.length) say(kids.map(nm).join('  '));
      });
    } else if (c === 'cat') {
      if (!ar.length) err('Cách dùng: cat <file>');
      ar.forEach((q) => {
        const p = this.abs(q),
          n = fs[p];
        if (!n) no(q);
        else if (n.d) err(`cat: '${q}' là thư mục`);
        else if (
          !root &&
          (!(n.m & 4) ||
            (p.startsWith('/srv/web') && !(fs['/srv/web'].m & 1)) ||
            (p.includes('/images/') && !(fs['/srv/web/images'].m & 1)))
        )
          err(`cat: '${q}': bị từ chối quyền`);
        else say(n.c);
      });
    } else if (c === 'chmod') {
      const rec = ar.filter((x) => x === '-R').length,
        [mode, ...fsx] = ar.filter((x) => x !== '-R');
      const sym = mode && mode.split(',').map((x) => x.match(/^([ugoa]*)([+=-])([rwx]*)$/));
      if (!mode || !fsx.length) err('Cách dùng: chmod 644 <file>');
      else if (!/^0?[0-7]{3}$/.test(mode) && !sym.every(Boolean)) err(`chmod: chế độ '${mode}' không hợp lệ`);
      else {
        fs = { ...fs };
        fsx.forEach((q) => {
          const p = this.abs(q);
          if (!fs[p]) return no(q);
          Object.keys(fs)
            .filter((k) => k === p || (rec && k.startsWith(p === '/' ? '/' : p + '/')))
            .forEach((k) => {
              if (!root && fs[k].u !== 'hocvien')
                return err(`chmod: không đổi được quyền của '${k}'. Thử thêm sudo`);
              let m = fs[k].m;
              if (/^\d+$/.test(mode)) m = parseInt(mode, 8);
              else
                sym.forEach(([, w, op, r]) => {
                  const b = [...r].reduce((s, x) => s | { r: 4, w: 2, x: 1 }[x], 0);
                  [...(!w || w.includes('a') ? 'ugo' : w)].forEach((z) => {
                    const s = { u: 6, g: 3, o: 0 }[z];
                    m = op === '+' ? m | (b << s) : op === '-' ? m & ~(b << s) : (m & ~(7 << s)) | (b << s);
                  });
                });
              fs[k] = { ...fs[k], m };
            });
        });
      }
    } else if (c === 'curl') {
      const ok = !this.tests(fs)[0];
      say(ok ? 'HTTP/1.1 200 OK' : 'HTTP/1.1 403 Forbidden', ok ? '#7fe0ae' : '#ff9a8a');
      if (ok) say(fs['/srv/web/index.html'].c);
    } else err(`${c}: terminal mô phỏng chưa có lệnh này. Gõ help để xem danh sách`);
    return { fs, cwd, out };
  }
  run(line) {
    if (this.state.boot) return;
    if (line.trim()) {
      this.hist.push(line);
    }
    this.hi = this.hist.length;
    const ps = this.ps(),
      r = this.exec(line);
    if (r.log) return this.setState({ log: [], val: '' });
    this.setState({
      fs: r.fs,
      cwd: r.cwd,
      val: '',
      res: r.fs !== this.state.fs ? null : this.state.res,
      log: [...this.state.log, { p: ps + ' ', t: line, c: '#fff' }, ...r.out].slice(-200),
    });
  }
  ps() {
    return 'hocvien@web01:' + this.state.cwd.replace('/home/hocvien', '~') + '$';
  }
  values() {
    const S = this.state,
      T = this.tests(S.fs),
      up = !T[0],
      p2 = (n) => String(n).padStart(2, '0');
    return {
      clock: p2((S.left / 60) | 0) + ':' + p2(S.left % 60),
      reset: () => this.reset(),
      code: {
        padding: '2px 7px',
        borderRadius: 6,
        background: '#1b273a',
        font: "15px 'JetBrains Mono Variable', monospace",
      },
      reqs: [
        'www-data đọc được index.html',
        'www-data vào được thư mục images',
        'Người dùng khác không ghi được vào /srv/web',
      ].map((t, i) => {
        const r = S.res,
          bad = r && r[i],
          ok = r && !r[i];
        return {
          t,
          st: ok ? 'Đạt' : bad ? 'Chưa đạt' : '',
          why: bad || '',
          fill: ok ? '#2460f0' : 'transparent',
          line: ok ? '#2460f0' : bad ? '#ff9a8a' : '#70819b',
          tick: ok ? '#fff' : 'transparent',
          cross: bad ? '#ff9a8a' : 'transparent',
          stc: ok ? '#7fe0ae' : '#ff9a8a',
        };
      }),
      check: () => {
        if (S.chk || S.boot) return;
        this.setState({ chk: true, res: null });
        clearTimeout(this.t);
        this.t = setTimeout(() => {
          const r = this.tests(this.state.fs);
          if (r.every((x) => !x))
            try {
              localStorage.setItem('hoclinux-403', '1');
            } catch (e) {}
          this.setState({ chk: false, res: r, win: r.every((x) => !x), t0: this.state.left });
        }, 800);
      },
      checkText: S.chk ? 'Đang kiểm tra máy...' : 'Kiểm tra',
      hints: HINT.slice(0, S.h),
      more: S.h < 3,
      hint: () => this.setState({ h: S.h + 1 }),
      hintText: ['Mở gợi ý đầu tiên', 'Mở gợi ý tiếp theo', 'Xem lời giải'][S.h],
      box: this.boxEl,
      inp: this.inEl,
      focus: () => {
        if (!String(getSelection()) && this.inEl.current) this.inEl.current.focus();
      },
      log: S.log.map((l) => ({ p: '', ...l })),
      boot: S.boot,
      ready: !S.boot,
      ps: this.ps(),
      val: S.val,
      type: (e) => this.setState({ val: e.target.value }),
      keyd: (e) => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === 'Enter') this.run(S.val);
        else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          this.hi = Math.max(0, Math.min(this.hist.length, this.hi + (e.key === 'ArrowUp' ? -1 : 1)));
          this.setState({ val: this.hist[this.hi] || '' });
        }
      },
      quick: ['ls -l /srv/web', 'curl localhost', 'help'].map((t) => ({ t, run: () => this.run(t) })),
      siteC: up ? '#7fe0ae' : '#ff9a8a',
      used: (() => {
        const s = 2700 - (S.t0 || S.left);
        return ((s / 60) | 0) + ' phút ' + (s % 60) + ' giây';
      })(),
      hn: S.h ? S.h + '/3' : 'Không dùng',
      siteNo: up ? '200 OK' : '403 Forbidden',
      siteT: up ? 'Khách đã mở được trang' : 'Khách đang bị từ chối',
      siteD: up ? 'Web server đọc được index.html.' : 'Web server không đọc được index.html.',
      win: S.win,
      stay: () => this.setState({ win: false }),
    };
  }

  render() {
    const v = this.values();
    return (
      <div
        style={{
          position: 'relative',
          fontFamily: 'Archivo Variable, system-ui, sans-serif',
          color: '#eef3fa',
          fontSize: '16px',
          lineHeight: '1.55',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          background: '#05080d',
        }}
      >
        <header
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '8px 18px',
            padding: '10px 20px',
            borderBottom: '1px solid #243044',
          }}
        >
          <a
            href="/lo-trinh/"
            aria-label="Về lộ trình"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '44px',
              height: '44px',
              marginLeft: '-10px',
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </a>
          <h1
            style={{
              margin: '0',
              flex: '1 1 240px',
              fontSize: '20px',
              fontStretch: '110%',
              fontWeight: '600',
            }}
          >
            Website báo lỗi 403{' '}
            <span style={{ fontWeight: '400', color: '#94a3b8', whiteSpace: 'nowrap' }}>
              web01, Debian 12
            </span>
          </h1>
          <span
            style={{ font: "500 16px 'JetBrains Mono Variable', monospace" }}
            aria-label="Thời gian còn lại"
          >
            {v.clock}
          </span>
          <button
            className="sec"
            onClick={v.reset}
            style={{
              minHeight: '44px',
              padding: '0 15px',
              borderRadius: '4px',
              border: '1px solid #4a5a74',
              background: 'transparent',
              color: 'inherit',
              fontSize: '15px',
              fontWeight: '500',
              cursor: 'pointer',
            }}
          >
            Tạo lại máy
          </button>
          <a
            className="sec"
            href="/lo-trinh/"
            style={{
              display: 'flex',
              alignItems: 'center',
              minHeight: '42px',
              padding: '0 15px',
              borderRadius: '4px',
              border: '1px solid #4a5a74',
              fontWeight: '500',
              fontSize: '15px',
            }}
          >
            Kết thúc
          </a>
        </header>
        <div style={{ flex: '1', display: 'flex', flexWrap: 'wrap', minHeight: '0' }}>
          <main
            className="side"
            style={{
              flex: '1 1 360px',
              minWidth: '0',
              boxSizing: 'border-box',
              padding: '26px 26px 30px',
              background: '#0b111a',
              borderRight: '1px solid #243044',
              display: 'flex',
              flexDirection: 'column',
              gap: '26px',
            }}
          >
            <img
              src={oDia}
              alt=""
              className="cov"
              style={{
                display: 'block',
                width: 'calc(100% + 52px)',
                height: '150px',
                margin: '-26px -26px 0',
                objectFit: 'cover',
                objectPosition: '50% 40%',
              }}
            />
            <section>
              <h2 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: '600' }}>Tình huống</h2>
              <p style={{ margin: '0', color: '#cbd6e6' }}>
                Đồng nghiệp vừa chép website mới lên máy chủ, và khách truy cập gặp lỗi 403. File nằm trong{' '}
                <code style={v.code}>/srv/web</code>, web server chạy bằng user{' '}
                <code style={v.code}>www-data</code>.
              </p>
            </section>
            <section>
              <h2 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: '600' }}>Yêu cầu</h2>
              {v.reqs.map((r, i) => (
                <div
                  key={i}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '20px minmax(0, 1fr) auto',
                    gap: '12px',
                    padding: '13px 0',
                    borderTop: '1px solid #243044',
                  }}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    aria-hidden="true"
                    style={{ marginTop: '2px' }}
                  >
                    <circle cx="10" cy="10" r="8.5" fill={r.fill} stroke={r.line} strokeWidth="1.5" />
                    <path d="M6 10.3l2.7 2.7L14 7.6" fill="none" stroke={r.tick} strokeWidth="2" />
                    <path d="M7 7l6 6M13 7l-6 6" stroke={r.cross} strokeWidth="1.7" />
                  </svg>
                  <div>
                    {r.t}
                    {r.why && (
                      <>
                        <div className="inn" style={{ marginTop: '3px', color: '#a9b7ca', fontSize: '15px' }}>
                          {r.why}
                        </div>
                      </>
                    )}
                  </div>
                  <span style={{ fontWeight: '500', fontSize: '15px', whiteSpace: 'nowrap', color: r.stc }}>
                    {r.st}
                  </span>
                </div>
              ))}
              <button
                className="pri"
                onClick={v.check}
                style={{
                  width: '100%',
                  marginTop: '12px',
                  minHeight: '50px',
                  border: '0',
                  borderRadius: '4px',
                  background: '#2460f0',
                  color: '#fff',
                  fontSize: '16px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                {v.checkText}
              </button>
            </section>
            <section style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h2 style={{ margin: '0', fontSize: '18px', fontWeight: '600' }}>Gợi ý</h2>
              {v.hints.map((h, i) => (
                <p
                  key={i}
                  className="inn"
                  style={{
                    margin: '0',
                    padding: '12px 14px',
                    borderRadius: '4px',
                    background: '#131c2a',
                    color: '#cbd6e6',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {h}
                </p>
              ))}
              {v.more && (
                <>
                  <button
                    className="sec"
                    onClick={v.hint}
                    style={{
                      alignSelf: 'flex-start',
                      minHeight: '44px',
                      padding: '0 15px',
                      borderRadius: '4px',
                      border: '1px solid #4a5a74',
                      background: 'transparent',
                      color: 'inherit',
                      fontSize: '15px',
                      fontWeight: '500',
                      cursor: 'pointer',
                    }}
                  >
                    {v.hintText}
                  </button>
                </>
              )}
            </section>
          </main>
          <section
            aria-label="Terminal"
            style={{
              flex: '2.6 1 480px',
              minWidth: '0',
              display: 'flex',
              flexDirection: 'column',
              background: '#060a11',
            }}
          >
            <div
              className="term"
              ref={v.box}
              onClick={v.focus}
              style={{
                flex: '1 1 400px',
                height: '400px',
                overflowY: 'auto',
                boxSizing: 'border-box',
                padding: '20px 24px',
                font: "15px/1.7 'JetBrains Mono Variable', monospace",
              }}
            >
              {v.log.map((l, i) => (
                <div key={i} style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', color: l.c }}>
                  <span style={{ color: '#8db4ff' }}>{l.p}</span>
                  {l.t}
                </div>
              ))}
              {v.boot && (
                <>
                  <div
                    style={{
                      marginTop: '14px',
                      maxWidth: '420px',
                      height: '4px',
                      borderRadius: '2px',
                      background: '#1b273a',
                    }}
                  >
                    <div
                      className="load"
                      style={{ width: '100%', height: '100%', borderRadius: '2px', background: '#8db4ff' }}
                    />
                  </div>
                </>
              )}
              {v.ready && (
                <>
                  <label style={{ display: 'flex', flexWrap: 'wrap', gap: '0 9px' }}>
                    <span style={{ color: '#8db4ff', whiteSpace: 'nowrap' }}>{v.ps}</span>
                    <input
                      ref={v.inp}
                      id="cmd"
                      aria-label="Nhập lệnh"
                      value={v.val}
                      onChange={v.type}
                      onKeyDown={v.keyd}
                      autoComplete="off"
                      autoCapitalize="off"
                      spellCheck="false"
                      placeholder="Nhập lệnh"
                      style={{
                        flex: '1 1 150px',
                        minWidth: '0',
                        padding: '0',
                        border: '0',
                        background: 'transparent',
                        color: '#fff',
                        caretColor: '#fff',
                        font: 'inherit',
                      }}
                    />
                  </label>
                </>
              )}
            </div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '10px 24px',
                padding: '14px 24px',
                borderTop: '1px solid #243044',
                background: '#0b111a',
              }}
            >
              <div style={{ flex: '1 1 240px' }}>
                <span style={{ color: '#94a3b8', fontSize: '15px' }}>Khách truy cập nhận</span>
                <strong
                  style={{
                    display: 'block',
                    fontSize: '24px',
                    fontStretch: '112%',
                    lineHeight: '1.3',
                    fontWeight: '600',
                    transition: 'color .3s',
                    color: v.siteC,
                  }}
                >
                  {v.siteNo}
                </strong>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {v.quick.map((q, i) => (
                  <button
                    key={i}
                    className="sec"
                    onClick={q.run}
                    style={{
                      minHeight: '44px',
                      padding: '0 13px',
                      borderRadius: '4px',
                      border: '1px solid #33425a',
                      background: 'transparent',
                      color: '#cbd6e6',
                      font: "14px 'JetBrains Mono Variable', monospace",
                      cursor: 'pointer',
                    }}
                  >
                    {q.t}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>
        {v.win && (
          <>
            <div
              style={{
                position: 'absolute',
                inset: '0',
                background: 'rgba(5,6,7,.74)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '20px',
              }}
            >
              <div
                className="inn"
                role="dialog"
                aria-label="Hoàn thành bài"
                style={{
                  width: '100%',
                  maxWidth: '520px',
                  boxSizing: 'border-box',
                  padding: '0 32px 32px',
                  borderRadius: '6px',
                  overflow: 'hidden',
                  background: '#fff',
                  color: '#0a101a',
                }}
              >
                <img
                  src={oDia}
                  alt=""
                  style={{
                    display: 'block',
                    width: 'calc(100% + 64px)',
                    height: '170px',
                    margin: '0 -32px 26px',
                    objectFit: 'cover',
                  }}
                />
                <h2
                  style={{
                    margin: '0 0 8px',
                    fontSize: '30px',
                    fontStretch: '110%',
                    lineHeight: '1.18',
                    fontWeight: '600',
                    letterSpacing: '-.02em',
                  }}
                >
                  Website đã hoạt động trở lại
                </h2>
                <p style={{ margin: '0 0 20px', color: '#465468' }}>
                  Khách mở được trang, và người dùng khác không ghi được vào thư mục web.
                </p>
                <div style={{ borderTop: '1px solid #d9e0ea' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '12px 0',
                      borderBottom: '1px solid #d9e0ea',
                    }}
                  >
                    <span>Yêu cầu đạt</span>
                    <strong style={{ fontWeight: '600' }}>3/3</strong>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '12px 0',
                      borderBottom: '1px solid #d9e0ea',
                    }}
                  >
                    <span>Thời gian làm</span>
                    <strong style={{ fontWeight: '600' }}>{v.used}</strong>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '12px 0',
                      borderBottom: '1px solid #d9e0ea',
                    }}
                  >
                    <span>Gợi ý đã mở</span>
                    <strong style={{ fontWeight: '600' }}>{v.hn}</strong>
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '24px' }}>
                  <a
                    className="pri"
                    href="/lo-trinh/"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      minHeight: '48px',
                      padding: '0 20px',
                      borderRadius: '4px',
                      background: '#2460f0',
                      color: '#fff',
                      fontWeight: '600',
                    }}
                  >
                    Sang bài tiếp theo
                  </a>
                  <button
                    onClick={v.stay}
                    style={{
                      minHeight: '48px',
                      padding: '0 18px',
                      borderRadius: '4px',
                      border: '1px solid #7d8ca3',
                      background: '#fff',
                      color: '#0a101a',
                      fontSize: '16px',
                      fontWeight: '500',
                      cursor: 'pointer',
                    }}
                  >
                    Xem lại máy
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    );
  }
}

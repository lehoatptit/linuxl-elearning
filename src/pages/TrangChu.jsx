import { Component, Fragment } from 'react';
import hall from '../assets/phong-may-chu.webp';
import hallNho from '../assets/phong-may-chu-nho.webp';
import oDia from '../assets/o-dia.webp';
import NutTaiKhoan from '../NutTaiKhoan.jsx';
import { DE_THI } from '../data/index.js';
import '../styles/trang-chu.css';

const P = 'hocvien@web01:~$ ';
const TR = [
  [1, 'curl -I http://localhost'],
  [0, 'HTTP/1.1 403 Forbidden', '#ff9a8a'],
  [1, 'sudo tail -n 1 /var/log/nginx/error.log'],
  [0, '[error] open() "/srv/web/index.html" failed (13: Permission denied)', '#a9b7ca'],
  [1, 'ls -l /srv/web'],
  [0, 'drwxr--r-- 2 root root 4096 Jan  1 09:12 images', '#a9b7ca'],
  [0, '-rw------- 1 root root 1204 Jan  1 09:12 index.html', '#a9b7ca'],
  [1, 'sudo chmod 755 /srv/web/images'],
  [1, 'sudo chmod 644 /srv/web/index.html'],
  [1, 'curl -I http://localhost'],
  [0, 'HTTP/1.1 200 OK', '#7fe0ae'],
];
const EX = DE_THI;
export default class TrangChu extends Component {
  constructor(p) {
    super(p);
    this.state = { n: TR.length, ch: 0, bits: [1, 1, 0, 0, 0, 0, 0, 0, 0] };
    this.heroEl = { current: null };
  }
  componentDidMount() {
    this.mq = matchMedia('(prefers-reduced-motion: reduce)');
    this.onMq = () => {
      this.stop();
      if (this.mq.matches) this.setState({ n: TR.length, ch: 0 });
      else this.start();
    };
    this.mq.addEventListener('change', this.onMq);
    this.onMq();
  }
  componentWillUnmount() {
    this.stop();
    this.mq.removeEventListener('change', this.onMq);
  }
  stop() {
    clearTimeout(this.t);
    clearInterval(this.iv);
    if (this.io) this.io.disconnect();
  }
  start() {
    this.setState({ n: 7, ch: 0 });
    this.t = setTimeout(() => this.type(), 1500);
    if (this.heroEl.current) {
      this.io = new IntersectionObserver((e) => {
        this.vis = e[0].isIntersecting;
      });
      this.io.observe(this.heroEl.current);
    }
  }
  type() {
    const { n, ch } = this.state;
    let d;
    if (this.vis === false) d = 600;
    else if (n >= TR.length) {
      this.setState({ n: 0, ch: 0 });
      d = 900;
    } else if (TR[n][0] && ch < TR[n][1].length) {
      this.setState({ ch: ch + 1 });
      d = 26 + Math.random() * 46;
    } else {
      this.setState({ n: n + 1, ch: 0 });
      d = n + 1 >= TR.length ? 7000 : TR[n][0] ? 260 : TR[n + 1][0] ? 900 : 40;
    }
    this.t = setTimeout(() => this.type(), d);
  }
  values() {
    const S = this.state,
      B = S.bits,
      done = S.n >= TR.length;
    const lines = TR.slice(0, S.n).map(([c, text, color]) => ({
      prompt: c ? P : '',
      text,
      color: color || '#eef3fa',
      caret: false,
    }));
    if (done) lines.push({ prompt: P, text: '', color: '#eef3fa', caret: true });
    else
      lines.push({
        prompt: TR[S.n][0] ? P : '',
        text: TR[S.n][0] ? TR[S.n][1].slice(0, S.ch) : '',
        color: '#eef3fa',
        caret: true,
      });
    const ok = !!B[6],
      oct = [0, 3, 6].map((i) => B[i] * 4 + B[i + 1] * 2 + B[i + 2]).join('');
    return {
      hero: this.heroEl,
      lines,
      stT: S.n >= 9 ? '200 OK' : '403 Forbidden',
      stC: S.n >= 9 ? '#7fe0ae' : '#ff9a8a',
      who: ['Chủ file', 'Nhóm', 'Người khác'].map((name, r) => ({
        name,
        bits: ['Đọc', 'Ghi', 'Chạy'].map((label, i) => {
          const k = r * 3 + i,
            on = !!B[k];
          return {
            label,
            on,
            bg: on ? '#0a101a' : '#fff',
            bd: on ? '#0a101a' : '#a7afb3',
            ink: on ? '#fff' : '#0a101a',
            flip: () => this.setState({ bits: this.state.bits.map((v, j) => (j === k ? 1 - v : v)) }),
          };
        }),
      })),
      oct,
      okT: ok ? '200 OK' : '403 Forbidden',
      okC: ok ? '#0b6e3c' : '#b3261e',
      okD: !ok
        ? 'Web server chưa đọc được file. Thử bật quyền đọc cho người khác.'
        : B[7]
          ? 'Khách xem được trang, nhưng mọi tài khoản trên máy đều sửa được file này.'
          : 'Khách xem được trang và người khác không sửa được file.',
      exams: EX.map((e) => ({
        ...e,
        ts: e.ts.map(([n, w]) => ({ n, w, p: (w / 26) * 100 + '%', b: w >= 11 ? '#8db4ff' : '#3f66b8' })),
      })),
      pipe: [
        ['Đề bài', 'Tình huống, từng bước, gợi ý và lời giải nằm cạnh terminal.'],
        ['Máy Linux của bạn', 'Debian 12 thật, có quyền root, chạy trong tab trình duyệt của bạn.'],
        ['Chấm bài', 'Hệ thống kiểm tra trạng thái thật của máy và nói rõ chỗ chưa đạt.'],
      ].map(([t, d], i) => ({ t, d, more: i < 2 })),
      specs: [
        ['Không cần cài gì', 'chỉ cần trình duyệt trên máy tính'],
        ['512 MB RAM', 'và 3 GB ổ đĩa cho mỗi máy'],
        ['Không có Internet', 'gói phần mềm lấy từ kho nội bộ'],
        ['Khoảng 40 MB', 'tải về ở lần mở đầu tiên'],
      ].map(([n, t]) => ({ n, t })),
    };
  }

  render() {
    const v = this.values();
    return (
      <div
        style={{
          fontFamily: 'Archivo Variable, system-ui, sans-serif',
          color: '#eef3fa',
          background: '#05080d',
          fontSize: '17px',
          lineHeight: '1.6',
          overflowX: 'clip',
        }}
      >
        <section ref={v.hero} className="hero">
          <img
            className="bg"
            src={hall}
            srcSet={`${hallNho} 1000w, ${hall} 1920w`}
            sizes="100vw"
            alt="Lối đi giữa hai hàng tủ máy chủ"
          />
          <div className="sh" />
          <header className="hd">
            <a
              href="/"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                fontWeight: '600',
                fontSize: '19px',
                minHeight: '44px',
              }}
            >
              <svg width="30" height="30" viewBox="0 0 28 28" aria-hidden="true">
                <rect width="28" height="28" rx="6" fill="#eef3fa" />
                <path d="M7 9l5 5-5 5M14 19h7" fill="none" stroke="#05080d" strokeWidth="2.4" />
              </svg>
              Học Linux
            </a>
            <nav className="nav">
              <a href="/lo-trinh/">Lộ trình</a>
              <a href="#noi-dung">Nội dung khóa học</a>
              <a href="#cham-bai">Cách chấm bài</a>
              <a href="#ha-tang">Hạ tầng lab</a>
            </nav>
            <NutTaiKhoan />
          </header>
          <div className="ct">
            <div>
              <h1 className="h">
                Bước vào
                <br />
                phòng máy chủ
              </h1>
              <p style={{ fontSize: '20px', maxWidth: '560px', margin: '24px 0 32px', color: '#cbd6e6' }}>
                95 bài Linux theo khung LPIC-1 và LPIC-2. Bạn sửa sự cố ngay trong trình duyệt, hệ thống chấm
                tự động.
              </p>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <a className="b b1" href="/phong-lab/?bai=K9&amp;chay">
                  Bắt đầu thực hành
                </a>
                <a className="b b2" href="/lo-trinh/">
                  Xem lộ trình
                </a>
              </div>
            </div>
            <div className="tm">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '12px 20px',
                  borderBottom: '1px solid #33425a',
                  font: '600 15px Archivo Variable, sans-serif',
                }}
              >
                <span>Website báo lỗi 403</span>
                <span style={{ color: v.stC }}>{v.stT}</span>
              </div>
              <div className="tb">
                {v.lines.map((l, i) => (
                  <div key={i} style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', color: l.color }}>
                    <span style={{ color: '#8db4ff' }}>{l.prompt}</span>
                    {l.text}
                    {l.caret && (
                      <>
                        <span
                          className="cur"
                          style={{
                            display: 'inline-block',
                            width: '8px',
                            height: '16px',
                            verticalAlign: '-3px',
                            background: '#eef3fa',
                          }}
                        />
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="noi-dung" className="w" style={{ paddingTop: '96px', paddingBottom: '112px' }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '20px 56px',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              marginBottom: '56px',
            }}
          >
            <div style={{ flex: '1 1 560px' }}>
              <h2 className="h2">Bốn đề thi, đi lần lượt từ dòng lệnh đến bảo mật</h2>
              <p className="lead">
                Độ dài thanh là trọng số của chủ đề trong đề thi, tổng mỗi đề là 60. Chưa biết gì về Linux thì
                bắt đầu với 12 bài khởi động.
              </p>
            </div>
            <a className="b b2" href="/lo-trinh/">
              Mở lộ trình chi tiết
            </a>
          </div>
          <div className="eg">
            {v.exams.map((e, i) => (
              <div key={i} style={{ borderTop: '1px solid #4a5a74', paddingTop: '22px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'space-between',
                    gap: '20px',
                    marginBottom: '20px',
                  }}
                >
                  <div className="num">{e.id}</div>
                  <div style={{ textAlign: 'right' }}>
                    <h3 style={{ margin: '0', fontSize: '20px', fontWeight: '600' }}>{e.cert}</h3>
                    <span style={{ color: '#a9b7ca', fontSize: '16px' }}>{e.c}</span>
                  </div>
                </div>
                {e.ts.map((t, i) => (
                  <a
                    key={i}
                    className="tr"
                    href="/lo-trinh/"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(0, 1.25fr) minmax(0, 1fr) 24px',
                      gap: '14px',
                      alignItems: 'center',
                      padding: '11px 0',
                      borderTop: '1px solid #1b273a',
                      fontSize: '16px',
                    }}
                  >
                    <span>{t.n}</span>
                    <span style={{ display: 'block', height: '8px', background: '#101826' }}>
                      <span
                        className="g"
                        style={{ display: 'block', height: '8px', width: t.p, background: t.b }}
                      />
                    </span>
                    <span
                      style={{ textAlign: 'right', fontWeight: '600', fontVariantNumeric: 'tabular-nums' }}
                    >
                      {t.w}
                    </span>
                  </a>
                ))}
              </div>
            ))}
          </div>
        </section>

        <section id="cham-bai" style={{ background: '#e9eef5', color: '#0a101a' }}>
          <div className="w" style={{ paddingTop: '104px', paddingBottom: '104px' }}>
            <h2 className="h2">Chấm trạng thái của máy, không chấm câu lệnh bạn gõ</h2>
            <p style={{ margin: '0 0 48px', maxWidth: '38em', fontSize: '18px', color: '#465468' }}>
              Cách giải nào cũng được, miễn là hệ thống chạy đúng. Khi chưa đạt, bạn biết chính xác điều kiện
              nào còn sai.
            </p>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(380px, 100%), 1fr))',
                gap: '20px',
              }}
            >
              <div
                style={{
                  borderRadius: '6px',
                  background: '#05080d',
                  color: '#eef3fa',
                  padding: '30px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '22px',
                }}
              >
                <div>
                  <h3 style={{ margin: '0 0 6px', fontSize: '21px', fontWeight: '600' }}>
                    Kết quả từng yêu cầu
                  </h3>
                  <p style={{ margin: '0', color: '#a9b7ca', fontSize: '16px' }}>
                    Script chấm thử truy cập bằng đúng tài khoản của web server.
                  </p>
                </div>
                <div
                  style={{
                    marginTop: 'auto',
                    border: '1px solid #243044',
                    borderRadius: '4px',
                    background: '#060a11',
                    padding: '20px',
                    font: "14px/1.8 'JetBrains Mono Variable', monospace",
                    overflowWrap: 'anywhere',
                  }}
                >
                  <div style={{ color: '#94a3b8' }}>$ kiem-tra 104.5</div>
                  <div>
                    <span style={{ color: '#7fe0ae' }}>ĐẠT</span> www-data đọc được index.html
                  </div>
                  <div>
                    <span style={{ color: '#ff9a8a' }}>CHƯA ĐẠT</span> www-data vào được images/
                  </div>
                  <div style={{ color: '#a9b7ca', paddingLeft: '20px' }}>quyền hiện tại: drwxr--r--</div>
                  <div style={{ color: '#a9b7ca', paddingLeft: '20px' }}>
                    còn thiếu: x cho người dùng khác
                  </div>
                  <div>
                    <span style={{ color: '#7fe0ae' }}>ĐẠT</span> /srv/web không cho người khác ghi
                  </div>
                  <div style={{ marginTop: '10px' }}>Đạt 2 trên 3 yêu cầu</div>
                </div>
              </div>
              <div
                style={{
                  borderRadius: '6px',
                  background: '#fff',
                  padding: '30px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '22px',
                }}
              >
                <div>
                  <h3 style={{ margin: '0 0 6px', fontSize: '21px', fontWeight: '600' }}>
                    Thử ngay: ai đọc được file này?
                  </h3>
                  <p style={{ margin: '0', color: '#465468', fontSize: '16px' }}>
                    Bật hoặc tắt từng quyền. Web server thuộc hàng cuối cùng.
                  </p>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {v.who.map((w, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'minmax(92px, 1.1fr) repeat(3, minmax(0, 1fr))',
                        gap: '8px',
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ fontWeight: '500', fontSize: '16px' }}>{w.name}</span>
                      {w.bits.map((b, i) => (
                        <button
                          key={i}
                          className="bit"
                          onClick={b.flip}
                          aria-pressed={b.on}
                          style={{
                            minHeight: '46px',
                            border: `1px solid ${b.bd}`,
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '15px',
                            fontWeight: '500',
                            background: b.bg,
                            color: b.ink,
                          }}
                        >
                          {b.label}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
                <div
                  style={{
                    marginTop: 'auto',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px 20px',
                    paddingTop: '20px',
                    borderTop: '1px solid #c5cfdc',
                  }}
                >
                  <code style={{ font: "500 17px 'JetBrains Mono Variable', monospace" }}>
                    chmod {v.oct} index.html
                  </code>
                  <strong style={{ fontSize: '17px', color: v.okC }}>{v.okT}</strong>
                </div>
                <p style={{ margin: '-8px 0 0', fontSize: '15px', color: '#465468' }}>{v.okD}</p>
              </div>
            </div>
          </div>
        </section>

        <section id="ha-tang" style={{ position: 'relative', overflow: 'hidden' }}>
          <img src={oDia} alt="Cận cảnh các ổ đĩa trên máy chủ" loading="lazy" className="mac" />
          <div className="msh" />
          <div className="w" style={{ position: 'relative', paddingTop: '320px', paddingBottom: '96px' }}>
            <h2 className="h2">Mỗi người học một máy riêng, làm hỏng cũng không sao</h2>
            <p style={{ margin: '0 0 52px', maxWidth: '38em', fontSize: '18px', color: '#a9b7ca' }}>
              Máy được tạo khi bạn bấm bắt đầu và mất khi bạn đóng trang. Người khác không thấy máy của bạn.
            </p>
            <div className="pipe" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              {v.pipe.map((p, i) => (
                <Fragment key={i}>
                  <div
                    style={{
                      flex: '1',
                      minWidth: '0',
                      alignSelf: 'stretch',
                      border: '1px solid #33425a',
                      borderRadius: '6px',
                      background: 'rgba(8,13,21,.86)',
                      padding: '24px',
                    }}
                  >
                    <strong
                      style={{ display: 'block', fontSize: '18px', fontWeight: '600', marginBottom: '6px' }}
                    >
                      {p.t}
                    </strong>
                    <span style={{ color: '#a9b7ca', fontSize: '16px' }}>{p.d}</span>
                  </div>
                  {p.more && (
                    <>
                      <svg
                        className="arr"
                        aria-hidden="true"
                        style={{ flex: 'none' }}
                        width="56"
                        height="16"
                        viewBox="0 0 56 16"
                      >
                        <path
                          className="flow"
                          d="M0 8h46"
                          stroke="#8db4ff"
                          strokeWidth="2"
                          strokeDasharray="6 6"
                          fill="none"
                        />
                        <path d="M45 2l8 6-8 6" stroke="#8db4ff" strokeWidth="2" fill="none" />
                      </svg>
                    </>
                  )}
                </Fragment>
              ))}
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 42%), 1fr))',
                gap: '30px 28px',
                marginTop: '56px',
                paddingTop: '34px',
                borderTop: '1px solid #243044',
              }}
            >
              {v.specs.map((f, i) => (
                <div key={i}>
                  <div
                    style={{
                      fontSize: '27px',
                      lineHeight: '1.3',
                      fontWeight: '600',
                      letterSpacing: '-.02em',
                    }}
                  >
                    {f.n}
                  </div>
                  <div style={{ color: '#a9b7ca', fontSize: '16px' }}>{f.t}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section style={{ borderTop: '1px solid #243044' }}>
          <div
            className="w"
            style={{
              paddingTop: '104px',
              paddingBottom: '104px',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '36px 56px',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
            }}
          >
            <h2 className="h" style={{ flex: '1 1 560px', fontSize: 'clamp(36px, 5.4vw, 78px)' }}>
              Website đang báo lỗi 403. Bạn kiểm tra gì trước?
            </h2>
            <a className="b b1" href="/phong-lab/?bai=K9&amp;chay">
              Mở máy và sửa lỗi này
            </a>
          </div>
        </section>
        <footer style={{ borderTop: '1px solid #243044', color: '#a9b7ca', fontSize: '15px' }}>
          <div
            className="w"
            style={{
              paddingTop: '30px',
              paddingBottom: '30px',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '10px 48px',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ flex: '1 1 480px', maxWidth: '820px' }}>
              Khung terminal ở đầu trang là ví dụ minh họa. Nội dung theo mục tiêu thi do Linux Professional
              Institute công bố, website không liên kết với tổ chức này.
            </span>
            <span style={{ display: 'flex', gap: '26px' }}>
              <a href="/lo-trinh/">Lộ trình</a>
              <a href="/phong-lab/">Phòng lab</a>
              <a href="/quyen-rieng-tu/">Quyền riêng tư</a>
              <a href="/dieu-khoan/">Điều khoản</a>
            </span>
          </div>
        </footer>
      </div>
    );
  }
}

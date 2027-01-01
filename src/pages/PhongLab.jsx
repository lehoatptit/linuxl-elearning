import { useEffect, useRef, useState } from 'react';
import { dongBo, docMay, luuTienDo } from '../api.js';
import { CHANG } from '../data/index.js';
import '@xterm/xterm/css/xterm.css';
import '../styles/phong-lab.css';

const BAI = CHANG.flatMap((s) => s.topics.flatMap((t) => t.ls));
const chonBai = () => {
  const c = new URLSearchParams(location.search).get('bai');
  return BAI.find((l) => l.c === c);
};
const tiepTheo = () => {
  const xong = new Set(docMay()?.done || []);
  return BAI.find((l) => !xong.has(l.c)) || BAI[0];
};
const phutGiay = (ms) => {
  const s = (ms / 1000) | 0;
  return s < 60 ? `${s} giây` : `${(s / 60) | 0} phút ${s % 60} giây`;
};
// Chữ trong dấu ` ` là lệnh hoặc tên file.
const Chu = ({ children }) =>
  children.split(/(`[^`]+`)/).map((x, i) => (x[0] === '`' ? <code key={i}>{x.slice(1, -1)}</code> : x));

const Dau = ({ loai }) => (
  <svg className={'dau ' + loai} width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
    <circle cx="10" cy="10" r="8.5" />
    {loai === 'dat' && <path d="M6 10.3l2.7 2.7L14 7.6" />}
    {loai === 'truot' && <path d="M7 7l6 6M13 7l-6 6" />}
  </svg>
);

const LOI_MAY = {
  'chua-co-may': 'Máy lab chưa được tải về server. Người quản trị cần chạy: sudo hoclinux update',
  'loi-tai': 'Chưa tải được máy lab. Hãy kiểm tra mạng rồi thử lại.',
};

// Terminal và vòng đời của máy. Mỗi lần tạo lại máy là một lần bật mới.
function useMay(lab, khung) {
  const [tt, datTT] = useState({ buoc: 'tat' }); // tat | tai | chuan-bi | chay | loi
  const may = useRef(null);
  const lan = useRef(0);
  const term = useRef(null);
  const daGo = useRef(false);

  async function bat() {
    const nay = ++lan.current;
    const con = () => lan.current === nay;
    datTT({ buoc: 'tai', p: 0, luc: Date.now() });
    daGo.current = false;
    await may.current?.tat().catch(() => {});
    may.current = null;
    try {
      const [{ Terminal }, { FitAddon }, { bat: moMay, DAU }] = await Promise.all([
        import('@xterm/xterm'),
        import('@xterm/addon-fit'),
        import('../may-ao.js'),
      ]);
      await document.fonts?.load("15px 'JetBrains Mono Variable'").catch(() => {});
      if (!con()) return;
      term.current?.dispose();
      const t = new Terminal({
        fontFamily: "'JetBrains Mono Variable', monospace",
        fontSize: innerWidth < 600 ? 13 : 15,
        lineHeight: 1.25,
        cursorBlink: true,
        scrollback: 3000,
        disableStdin: true,
        theme: {
          background: '#060a11',
          foreground: '#dbe4f0',
          cursor: '#eef3fa',
          selectionBackground: '#33496e',
        },
      });
      const vua = new FitAddon();
      t.loadAddon(vua);
      t.open(khung.current);
      term.current = t;
      t.vua = () => {
        if (!khung.current?.clientHeight) return;
        vua.fit();
        may.current?.co(t.cols, t.rows);
      };
      vua.fit();
      let hien = false;
      const m = await moMay({
        onTai: (p) => con() && datTT((s) => (s.buoc === 'tai' ? { ...s, p } : s)),
        onRa: (b) => hien && con() && t.write(b),
      });
      if (!con()) return void m.tat();
      may.current = m;
      datTT({ buoc: 'chuan-bi', luc: Date.now() });
      m.co(t.cols, t.rows);
      await m.chay(`date -s @${(Date.now() / 1000) | 0}`);
      if (lab.chuanBi) {
        const r = await m.chay(DAU + lab.chuanBi);
        if (r.ma === 124) throw new Error('cham');
      }
      if (!con()) return;
      hien = true;
      t.options.disableStdin = false;
      t.onData((d) => {
        daGo.current = true;
        m.go(d);
      });
      m.go('\x0c'); // vẽ lại dấu nhắc
      datTT({ buoc: 'chay', luc: Date.now() });
      t.focus();
    } catch (e) {
      if (con())
        datTT({ buoc: 'loi', loi: LOI_MAY[e.message] || 'Máy lab chưa khởi động được. Hãy thử lại.' });
    }
  }

  useEffect(() => {
    const ro = new ResizeObserver(() => term.current?.vua?.());
    ro.observe(khung.current);
    const roi = (e) => daGo.current && e.preventDefault();
    addEventListener('beforeunload', roi);
    return () => {
      ro.disconnect();
      removeEventListener('beforeunload', roi);
      lan.current++;
      may.current?.tat().catch(() => {});
      term.current?.dispose();
    };
  }, []);

  return {
    tt,
    bat,
    go: (s) => {
      if (tt.buoc !== 'chay') return;
      daGo.current = true;
      may.current.go(s);
      term.current.focus();
    },
    chay: (s) => may.current.chay(s),
    xong: () => (daGo.current = false),
  };
}

function ManCho({ may, lab }) {
  const { tt } = may;
  const [, ve] = useState(0);
  const dem = tt.buoc === 'tai' || tt.buoc === 'chuan-bi';
  useEffect(() => {
    if (!dem) return;
    const i = setInterval(() => ve((n) => n + 1), 1000);
    return () => clearInterval(i);
  }, [dem]);
  if (tt.buoc === 'chay') return null;
  return (
    <div className="man-cho">
      {tt.buoc === 'tat' && (
        <>
          <h2>{lab.hoi ? 'Mở máy Linux để thử lệnh' : 'Máy lab của bạn đã sẵn sàng'}</h2>
          <p>
            Một máy Debian 12 thật, có quyền root, chạy ngay trong trình duyệt này. Lần đầu tải khoảng 40 MB,
            các lần sau mở nhanh hơn.
          </p>
          <button className="chinh to" onClick={may.bat}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M7 4.5v15l12-7.5z" />
            </svg>
            {lab.hoi ? 'Mở máy Linux' : 'Bắt đầu thực hành'}
          </button>
        </>
      )}
      {dem && (
        <div role="status">
          <h2>{tt.buoc === 'tai' ? 'Đang tải máy lab' : 'Đang chuẩn bị tình huống'}</h2>
          <div className="thanh">
            <i
              className={tt.buoc === 'tai' ? '' : 'chay'}
              style={{ width: tt.buoc === 'tai' ? `${4 + tt.p * 96}%` : '100%' }}
            />
          </div>
          <p>
            {tt.buoc === 'tai'
              ? `${Math.round(tt.p * 100)}%. Chỉ lần đầu mới phải tải đủ.`
              : `Đã chờ ${phutGiay(Date.now() - tt.luc)}. Một số lab cần dựng thêm máy chủ nên có thể mất gần một phút.`}{' '}
            Trong lúc chờ, hãy đọc tình huống và các bước.
          </p>
        </div>
      )}
      {tt.buoc === 'loi' && (
        <>
          <h2>Chưa mở được máy lab</h2>
          <p>{tt.loi}</p>
          <button className="chinh" onClick={may.bat}>
            Thử lại
          </button>
        </>
      )}
    </div>
  );
}

function CauHoi({ hoi, xong }) {
  const [chon, datChon] = useState({});
  const [cham, datCham] = useState(false);
  const dung = hoi.filter((h, i) => chon[i] === h.dung).length;
  const du = Object.keys(chon).length === hoi.length;
  return (
    <section className="cau-hoi" aria-label="Câu hỏi tình huống">
      {hoi.map((h, i) => (
        <fieldset key={i} disabled={cham}>
          <legend>
            Câu {i + 1}. <Chu>{h.t}</Chu>
          </legend>
          {h.da.map((d, j) => (
            <label key={j} className={cham ? (j === h.dung ? 'dung' : chon[i] === j ? 'sai' : '') : ''}>
              <input
                type="radio"
                name={'c' + i}
                checked={chon[i] === j}
                onChange={() => datChon({ ...chon, [i]: j })}
              />
              <span>
                <Chu>{d}</Chu>
              </span>
            </label>
          ))}
          {cham && h.vi && (
            <p className="vi" role="note">
              <strong>{chon[i] === h.dung ? 'Đúng.' : 'Chưa đúng.'}</strong> <Chu>{h.vi}</Chu>
            </p>
          )}
        </fieldset>
      ))}
      <div className="hang">
        {cham && dung < hoi.length ? (
          <button
            className="chinh"
            onClick={() => {
              datCham(false);
              datChon({});
            }}
          >
            Làm lại
          </button>
        ) : (
          <button
            className="chinh"
            disabled={!du || cham}
            onClick={() => {
              datCham(true);
              if (dung === hoi.length) xong();
            }}
          >
            Nộp bài
          </button>
        )}
        <span role="status">
          {cham
            ? `Bạn trả lời đúng ${dung}/${hoi.length} câu.`
            : du
              ? ''
              : 'Chọn đáp án cho mọi câu rồi nộp bài.'}
        </span>
      </div>
    </section>
  );
}

function GoiY({ lab, mo, datMo }) {
  const [giai, datGiai] = useState(false);
  return (
    <section>
      <h2>Gợi ý</h2>
      {lab.goiY.slice(0, mo).map((g, i) => (
        <p key={i} className="o-chu">
          <Chu>{g}</Chu>
        </p>
      ))}
      <div className="hang">
        {mo < lab.goiY.length && (
          <button className="phu" onClick={() => datMo(mo + 1)}>
            {mo ? 'Mở gợi ý tiếp theo' : 'Mở gợi ý đầu tiên'}
          </button>
        )}
        {lab.giai && (
          <button className="phu" onClick={() => datGiai(!giai)} aria-expanded={giai}>
            {giai ? 'Ẩn lời giải' : 'Xem lời giải'}
          </button>
        )}
      </div>
      {giai && <pre className="giai">{lab.giai}</pre>}
    </section>
  );
}

function Phong({ bai, lab }) {
  const khung = useRef(null);
  const may = useMay(lab, khung);
  const [kq, datKQ] = useState([]);
  const [dang, datDang] = useState(-1);
  const [goiY, datGoiY] = useState(0);
  const [het, datHet] = useState(null);
  const [tab, datTab] = useState('de');
  const batDau = useRef(0);
  const oYeuCau = useRef(null);
  const chay = may.tt.buoc === 'chay';
  const sau = BAI[BAI.indexOf(bai) + 1];

  useEffect(() => {
    if (chay) batDau.current = Date.now();
  }, [chay]);
  // Người học bấm "Bắt đầu thực hành" ở trang lộ trình thì mở máy luôn.
  useEffect(() => {
    if (!lab.hoi && new URLSearchParams(location.search).has('chay')) moMay();
  }, []);

  function moMay() {
    datKQ([]);
    datTab('may');
    may.bat();
  }
  function hoanThanh() {
    may.xong();
    datHet({ luc: batDau.current ? Date.now() - batDau.current : 0 });
    dongBo([bai.c])
      .catch(() => null)
      .then((p) => {
        if (p) return;
        const s = docMay() || { goal: 'zero', pace: 5, done: [] };
        luuTienDo({ ...s, done: [...new Set([...(s.done || []), bai.c])] });
      });
  }
  async function kiemTra() {
    if (!chay || dang >= 0) return;
    const { DAU } = await import('../may-ao.js');
    datKQ([]);
    datTab('de');
    oYeuCau.current.scrollIntoView({ block: 'start' });
    const r = [];
    for (let i = 0; i < lab.kiem.length; i++) {
      datDang(i);
      const k = await may.chay('exec 2>/dev/null\n' + DAU + lab.kiem[i].s);
      r.push(k.ma ? { loi: k.ra.split('\n').pop() || 'Yêu cầu này chưa đạt.' } : {});
      datKQ([...r]);
    }
    datDang(-1);
    if (r.every((x) => !x.loi)) hoanThanh();
  }

  const nutKiemTra = (
    <button
      className="chinh"
      onClick={chay ? kiemTra : moMay}
      disabled={dang >= 0 || (!chay && !/tat|loi/.test(may.tt.buoc))}
    >
      {dang >= 0
        ? `Đang kiểm tra ${dang + 1}/${lab.kiem.length}...`
        : chay
          ? 'Kiểm tra bài làm'
          : /tat|loi/.test(may.tt.buoc)
            ? 'Bắt đầu thực hành'
            : 'Đang mở máy lab...'}
    </button>
  );

  return (
    <div className={'phong tab-' + tab}>
      <header>
        <a href="/lo-trinh/" className="ve" aria-label="Về lộ trình">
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
        <h1>
          {bai.lt}{' '}
          <span>
            Bài {bai.c}, {bai.t}
          </span>
        </h1>
        {chay && (
          <button
            className="phu"
            onClick={() => confirm('Xóa mọi thay đổi và tạo lại máy từ đầu?') && moMay()}
          >
            Tạo lại máy
          </button>
        )}
        <a className="phu" href="/lo-trinh/">
          Kết thúc
        </a>
      </header>
      <div className="chon-tab" role="group" aria-label="Chọn phần hiển thị">
        <button aria-pressed={tab === 'de'} onClick={() => datTab('de')}>
          Đề bài
        </button>
        <button aria-pressed={tab === 'may'} onClick={() => datTab('may')}>
          Máy Linux
        </button>
      </div>
      <div className="hai-cot">
        <main>
          <div className="cuon">
            <section>
              <h2>Tình huống</h2>
              <p>
                <Chu>{lab.tinhHuong}</Chu>
              </p>
            </section>
            <section>
              <h2>{lab.hoi ? 'Cần biết trước' : 'Thông tin máy'}</h2>
              <ul>
                {lab.may.map((m, i) => (
                  <li key={i}>
                    <Chu>{m}</Chu>
                  </li>
                ))}
                {!lab.hoi && (
                  <li>
                    Bạn đăng nhập bằng <code>hocvien</code>, dùng <code>sudo</code> không cần mật khẩu. Máy
                    không có Internet.
                  </li>
                )}
              </ul>
            </section>
            {!lab.hoi && (
              <section ref={oYeuCau}>
                <h2>Yêu cầu</h2>
                <ol className="yeu-cau">
                  {lab.kiem.map((k, i) => (
                    <li key={i}>
                      <Dau loai={kq[i] ? (kq[i].loi ? 'truot' : 'dat') : dang === i ? 'dang' : ''} />
                      <div>
                        {k.t}
                        {kq[i]?.loi && <p className="ly-do">{kq[i].loi}</p>}
                      </div>
                      <b>{kq[i] ? (kq[i].loi ? 'Chưa đạt' : 'Đạt') : ''}</b>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            <section>
              <h2>{lab.hoi ? 'Kiến thức cần nắm' : 'Các bước'}</h2>
              <ol className="buoc">
                {lab.buoc.map((b, i) => (
                  <li key={i}>
                    <h3>{b.t}</h3>
                    {b.d && (
                      <p>
                        <Chu>{b.d}</Chu>
                      </p>
                    )}
                    {b.l && (
                      <div className="lenh">
                        {b.l.split('\n').map((l, j) =>
                          chay ? (
                            <button
                              key={j}
                              title="Đưa lệnh này vào terminal"
                              onClick={() => {
                                may.go(l);
                                datTab('may');
                              }}
                            >
                              {l}
                            </button>
                          ) : (
                            <code key={j}>{l}</code>
                          ),
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ol>
              {!lab.hoi && (
                <p className="nho">
                  Bấm vào lệnh để đưa vào terminal, rồi sửa phần viết hoa cho đúng máy của bạn và nhấn Enter.
                </p>
              )}
            </section>
            {lab.hoi && <CauHoi hoi={lab.hoi} xong={hoanThanh} />}
            <GoiY lab={lab} mo={goiY} datMo={datGoiY} />
            <section>
              <h2>Lỗi hay gặp</h2>
              <ul>
                {lab.loi.map((m, i) => (
                  <li key={i}>
                    <Chu>{m}</Chu>
                  </li>
                ))}
              </ul>
            </section>
          </div>
          {!lab.hoi && <div className="day">{nutKiemTra}</div>}
        </main>
        <section className="may" aria-label="Terminal">
          <div className="khung" ref={khung} />
          <ManCho may={{ ...may, bat: moMay }} lab={lab} />
          {chay && (
            <div className="phim">
              {[
                ['Tab', '\t'],
                ['Esc', '\x1b'],
                ['Ctrl+C', '\x03'],
                ['Ctrl+D', '\x04'],
                ['↑', '\x1b[A'],
                ['↓', '\x1b[B'],
              ].map(([t, k]) => (
                <button
                  key={t}
                  className="phu"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => may.go(k)}
                >
                  {t}
                </button>
              ))}
              {!lab.hoi && nutKiemTra}
            </div>
          )}
        </section>
      </div>
      {het && (
        <HopXong
          bai={bai}
          sau={sau}
          dong={[
            [
              lab.hoi ? 'Câu trả lời đúng' : 'Yêu cầu đạt',
              lab.hoi ? `${lab.hoi.length}/${lab.hoi.length}` : `${kq.length}/${kq.length}`,
            ],
            ...(het.luc ? [['Thời gian làm', phutGiay(het.luc)]] : []),
            ['Gợi ý đã mở', goiY ? `${goiY}/${lab.goiY.length}` : 'Không dùng'],
          ]}
          dongLai={() => datHet(null)}
        />
      )}
    </div>
  );
}

function HopXong({ bai, sau, dong, dongLai }) {
  const o = useRef(null);
  useEffect(() => o.current.showModal(), []);
  return (
    <dialog ref={o} className="hop-xong" onClose={dongLai} aria-labelledby="xong">
      <h2 id="xong">Bạn đã hoàn thành lab này</h2>
      <p>
        Bài {bai.c}, {bai.t}, đã được đánh dấu là đã học.
      </p>
      <dl>
        {dong.map(([a, b]) => (
          <div key={a}>
            <dt>{a}</dt>
            <dd>{b}</dd>
          </div>
        ))}
      </dl>
      <div className="hang">
        {sau && (
          <a className="chinh" href={`/phong-lab/?bai=${sau.c}`}>
            Sang bài {sau.c}
          </a>
        )}
        <a className="phu" href="/lo-trinh/">
          Về lộ trình
        </a>
        <button className="phu" onClick={() => o.current.close()}>
          Ở lại máy này
        </button>
      </div>
    </dialog>
  );
}

export default function PhongLab() {
  const [bai] = useState(() => chonBai() || tiepTheo());
  const [lab, datLab] = useState(null);
  const [loi, datLoi] = useState(false);
  const tai = () => {
    datLoi(false);
    fetch(`/labs/${bai.c}.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(datLab)
      .catch(() => datLoi(true));
  };
  useEffect(() => {
    document.title = `Phòng lab: ${bai.lt}`;
    tai();
  }, []);
  if (lab) return <Phong bai={bai} lab={lab} />;
  return (
    <div className="phong cho-de" role="status">
      {loi ? (
        <>
          <p>Chưa tải được đề bài.</p>
          <button className="chinh" onClick={tai}>
            Thử lại
          </button>
        </>
      ) : (
        <p>Đang tải đề bài...</p>
      )}
    </div>
  );
}

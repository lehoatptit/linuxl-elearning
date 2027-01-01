import { Component } from 'react';
import hall from '../assets/phong-may-chu.webp';
import hallNho from '../assets/phong-may-chu-nho.webp';
import { dongBo, docMay, luuTienDo } from '../api.js';
import NutTaiKhoan from '../NutTaiKhoan.jsx';
import { CHANG } from '../data/index.js';
import '../styles/lo-trinh.css';

const D = CHANG;
const ALL = D.flatMap((s) =>
    s.topics.flatMap((t) => t.ls.map((l) => Object.assign(l, { s: s.id, tn: t.n }))),
  ),
  BY = Object.fromEntries(ALL.map((l) => [l.c, l]));
// bài cần học trước
const PRE = {
  103.2: ['103.1'],
  103.3: ['103.1'],
  103.4: ['103.1'],
  103.5: ['103.1'],
  103.6: ['103.5'],
  103.7: ['103.2'],
  101.2: ['101.1'],
  101.3: ['101.2'],
  102.2: ['102.1', '101.2'],
  102.3: ['102.4'],
  104.1: ['102.1'],
  104.2: ['104.1'],
  104.3: ['104.1'],
  104.6: ['103.3'],
  104.7: ['103.3'],
  105.1: ['103.1'],
  105.2: ['105.1'],
  107.1: ['104.5'],
  107.2: ['105.2'],
  108.2: ['103.7'],
  108.3: ['108.2'],
  109.2: ['109.1'],
  109.3: ['109.2'],
  109.4: ['109.1'],
  110.1: ['107.1'],
  110.2: ['110.1'],
  110.3: ['109.1'],
  106.2: ['106.1'],
  200.2: ['200.1'],
  201.2: ['201.1'],
  201.3: ['201.1'],
  202.2: ['202.1'],
  202.3: ['202.1'],
  203.2: ['203.1'],
  203.3: ['203.1'],
  204.1: ['203.1'],
  204.3: ['203.1'],
  204.2: ['204.1'],
  205.2: ['205.1'],
  205.3: ['205.2'],
  207.2: ['207.1'],
  207.3: ['207.2'],
  208.2: ['208.1'],
  208.3: ['208.1'],
  208.4: ['208.1'],
  209.2: ['209.1'],
  210.4: ['210.3'],
  211.1: ['207.2'],
  211.2: ['211.1'],
  211.3: ['211.1'],
  212.4: ['212.3'],
  212.5: ['212.1'],
};
const JOB = [
  '103.1',
  '103.3',
  '103.4',
  '103.7',
  '104.5',
  '103.5',
  '102.4',
  '105.1',
  '105.2',
  '107.1',
  '107.2',
  '108.2',
  '109.1',
  '109.3',
  '109.4',
  '110.1',
  '110.3',
  '104.1',
  '104.3',
  '200.1',
  '202.1',
  '204.3',
  '206.2',
  '208.1',
  '208.4',
  '208.2',
  '212.3',
  '212.4',
];
const GOALS = [
  ['zero', 'Học từ con số 0'],
  ['l1', 'Thi LPIC-1'],
  ['l2', 'Thi LPIC-2'],
  ['job', 'Làm quản trị máy chủ'],
];
const ENV = {
  S: ['Lab thực hành', '#dcefe4', '#0b5a33'],
  Q: ['Câu hỏi', '#fbe8c8', '#6b4300'],
};
const duongLab = (l) => `/phong-lab/?bai=${l.c}&chay`;
const mins = (l) => (l.w ? 25 + l.w * 10 : 15),
  dur = (m) => (m < 60 ? m + ' phút' : ((m / 60) | 0) + ' giờ' + (m % 60 ? ' ' + (m % 60) + ' phút' : ''));
const plain = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ');
ALL.forEach((l) => {
  l.find = plain([l.c, l.t, l.tn, l.m.join(' '), l.k.join(' '), l.lt, l.th].join(' '));
});
const TAM_GIAC = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M7 4.5v15l12-7.5z" />
  </svg>
);
export default class LoTrinh extends Component {
  constructor(p) {
    super(p);
    this.state = { done: [], goal: 'zero', pace: 5, stage: 'K', open: 'K1', q: '', f: 'all' };
  }
  componentDidMount() {
    let lab = false;
    try {
      lab = !!localStorage.getItem('hoclinux-403');
    } catch (e) {}
    const moi = lab ? ['K9', '104.5'] : [];
    const s = docMay() || {};
    const done = [...new Set([...(Array.isArray(s.done) ? s.done : []), ...moi])];
    this.nap({ ...s, done });
    dongBo(moi)
      .then((p) => {
        // Người học đã bấm gì đó trong lúc chờ thì gộp cả hai.
        if (p && this.daSua) this.save({ done: [...new Set([...p.done, ...this.state.done])] });
        else if (p) this.nap(p);
        else if (!p && lab) luuTienDo({ ...s, done });
        if (lab) localStorage.removeItem('hoclinux-403');
        if (p) this.setState({ dangNhap: true });
      })
      .catch(() => {});
  }
  nap(s) {
    const done = s.done.filter((c) => BY[c]),
      goal = GOALS.some((g) => g[0] === s.goal) ? s.goal : 'zero',
      pace = [3, 5, 10].includes(s.pace) ? s.pace : 5,
      n = this.plan(goal, done)[0];
    this.setState({ done, goal, pace, stage: n ? n.s : 'K', open: n ? n.c : '' });
  }
  save(x) {
    const s = { ...this.state, ...x };
    this.daSua = true;
    this.setState(x);
    luuTienDo({ done: s.done, goal: s.goal, pace: s.pace });
  }
  pool(goal) {
    return goal === 'l1'
      ? ALL.filter((l) => l.s === '101' || l.s === '102')
      : goal === 'l2'
        ? ALL.filter((l) => l.s === '201' || l.s === '202')
        : goal === 'job'
          ? JOB.map((c) => BY[c])
          : ALL;
  }
  // xếp thứ tự: bài đã đủ điều kiện trước; khi ôn thi thì ưu tiên trọng số cao, hết đề này mới sang đề sau
  plan(goal, done) {
    const pool = this.pool(goal),
      ids = new Set(pool.map((l) => l.c)),
      have = new Set(done),
      left = pool.filter((l) => !have.has(l.c)),
      out = [],
      exam = goal === 'l1' || goal === 'l2';
    while (left.length) {
      const ok = left.filter((l) => (PRE[l.c] || []).every((c) => have.has(c) || !ids.has(c)));
      let n = ok[0] || left[0];
      if (exam)
        ok.forEach((l) => {
          if (l.s === n.s && l.w > n.w) n = l;
        });
      out.push(n);
      have.add(n.c);
      left.splice(left.indexOf(n), 1);
    }
    return out;
  }
  why(l, goal, done) {
    const un = ALL.filter((x) => !done.includes(x.c) && (PRE[x.c] || []).includes(l.c)).length,
      a = [];
    if (l.w) a.push(`Chiếm ${l.w}/60 trọng số của đề ${l.s}`);
    else a.push(`Bước tiếp theo trong phần ${l.tn}`);
    if (un) a.push(`mở đường cho ${un} bài khác`);
    return a.join(', ') + `. Học khoảng ${dur(mins(l))}.`;
  }
  show(l) {
    this.setState({ stage: l.s, open: l.c, q: '', f: 'all' });
    setTimeout(() => {
      const e = document.getElementById('bai-' + l.c.replace('.', '-'));
      if (e)
        e.scrollIntoView({
          block: 'start',
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        });
    }, 60);
  }
  values() {
    const S = this.state,
      has = new Set(S.done),
      plan = this.plan(S.goal, S.done),
      pool = this.pool(S.goal),
      n = plan[0],
      left = plan.reduce((a, l) => a + mins(l), 0),
      wk = Math.ceil(left / 60 / S.pace);
    const pill = (on) => ({
      on,
      bg: on ? '#0a101a' : '#fff',
      ink: on ? '#fff' : '#0a101a',
      bd: on ? '#0a101a' : '#b6c2d2',
      dbg: on ? '#eef3fa' : 'transparent',
      dink: on ? '#05080d' : '#eef3fa',
      dbd: on ? '#eef3fa' : '#4a5a74',
    });
    const q = plain(S.q.trim()),
      pass = (l) => (S.f === 'todo' ? !has.has(l.c) : S.f === 'sand' ? l.e === 'S' : true);
    const src = q ? D : D.filter((s) => s.id === S.stage),
      cur = D.find((s) => s.id === S.stage);
    const topics = src
      .flatMap((s) =>
        s.topics.map((t) => ({
          s,
          t,
          ls: t.ls.filter((l) => pass(l) && q.split(/\s+/).every((w) => l.find.includes(w))),
        })),
      )
      .filter((x) => x.ls.length);
    const count = topics.reduce((a, x) => a + x.ls.length, 0);
    return {
      goals: GOALS.map(([id, t]) => ({
        t,
        ...pill(S.goal === id),
        pick: () => {
          const p = this.plan(id, S.done)[0];
          this.save({ goal: id, ...(p ? { stage: p.s, open: p.c } : {}) });
        },
      })),
      paces: [3, 5, 10].map((h) => ({
        t: h + ' giờ',
        ...pill(S.pace === h),
        pick: () => this.save({ pace: h }),
      })),
      gDone: pool.length - plan.length,
      gAll: pool.length,
      gPct: ((pool.length - plan.length) / pool.length) * 100 + '%',
      eta: n ? `Còn khoảng ${Math.round(left / 60) || 1} giờ, tức ${wk} tuần.` : '',
      hasNext: !!n,
      noNext: !n,
      next: n
        ? {
            m: n.m,
            lt: n.lt,
            c: n.c,
            t: n.t,
            why: this.why(n, S.goal, S.done),
            lab: duongLab(n),
            q: n.e === 'Q',
            open: () => this.show(n),
          }
        : {},
      queue: plan.slice(1, 4).map((l) => ({ c: l.c, t: l.t, time: dur(mins(l)), open: () => this.show(l) })),
      stages: D.map((s) => {
        const a = ALL.filter((l) => l.s === s.id),
          d = a.filter((l) => has.has(l.c)).length,
          on = !q && S.stage === s.id;
        return {
          n: s.n,
          on,
          cnt: d + '/' + a.length,
          bg: on ? '#1b273a' : 'transparent',
          wt: on ? 600 : 500,
          dash: ((d / a.length) * 50.3).toFixed(1) + ' 60',
          pick: () => this.setState({ stage: s.id, q: '', open: '' }),
        };
      }),
      title: q ? 'Kết quả tìm kiếm' : cur.n,
      sub: q ? '' : cur.d + '.',
      hasMap: !q && !!cur.e,
      mapT: cur.e
        ? (() => {
            const a = ALL.filter((l) => l.s === cur.id);
            return a.filter((l) => has.has(l.c)).reduce((x, l) => x + l.w, 0);
          })()
        : 0,
      segs:
        q || !cur.e
          ? []
          : cur.topics.map((t) => {
              const w = t.ls.reduce((x, l) => x + l.w, 0);
              return {
                id: t.id,
                w,
                grow: w,
                ls: t.ls.map((l) => ({
                  grow: l.w,
                  tip: `${l.c} ${l.t}, trọng số ${l.w}`,
                  bg: has.has(l.c) ? '#2460f0' : n && n.c === l.c ? '#0a101a' : '#bccadd',
                  go: () => this.show(l),
                })),
              };
            }),
      q: S.q,
      search: (e) => this.setState({ q: e.target.value, open: '' }),
      filters: [
        ['all', 'Tất cả'],
        ['todo', 'Chưa học'],
        ['sand', 'Lab thực hành'],
      ].map(([id, t]) => ({ t, on: S.f === id, ...pill(S.f === id), pick: () => this.setState({ f: id }) })),
      summary: q
        ? `Tìm thấy ${count} bài.`
        : cur.e
          ? `Mã đề ${cur.e}. Trọng số càng cao thì đề thi càng có nhiều câu hỏi về bài đó.`
          : 'Bạn đã quen dòng lệnh thì có thể vào thẳng LPIC-1.',
      empty: !count,
      clear: () => this.setState({ q: '', f: 'all' }),
      topics: topics.map(({ s, t, ls }) => ({
        n: t.id ? `${t.id}. ${t.n}` : t.n,
        meta: (q ? s.n + ', ' : '') + `${t.ls.filter((l) => has.has(l.c)).length}/${t.ls.length} bài đã học`,
        ls: ls.map((l) => {
          const d = has.has(l.c),
            open = S.open === l.c,
            e = ENV[l.e],
            need = PRE[l.c] || [];
          return {
            id: 'bai-' + l.c.replace('.', '-'),
            c: l.c,
            t: l.t,
            cmds: l.m.join('  '),
            env: e[0],
            ebg: e[1],
            eink: e[2],
            th: l.th,
            b: l.b,
            lab: duongLab(l),
            labT: l.e === 'Q' ? 'Bắt đầu làm bài' : 'Bắt đầu thực hành',
            ckT: l.e === 'Q' ? 'Câu hỏi trong bài' : 'Hệ thống sẽ kiểm tra',
            note:
              l.e === 'Q'
                ? 'Bài này làm bằng câu hỏi tình huống. Bạn vẫn mở được máy Linux bên cạnh để thử lệnh.'
                : 'Bấm nút để mở một máy Linux thật ngay trong trình duyệt. Không cần cài gì, làm sai thì tạo lại máy.',
            time: l.w ? 'Trọng số ' + l.w : '15 phút',
            k: l.k,
            m: l.m,
            lt: l.lt,
            ck: l.ck,
            open,
            hbg: open ? '#f1f4f8' : 'transparent',
            done: d,
            ck1: d ? '#2460f0' : 'transparent',
            ck2: d ? '#2460f0' : '#7d8ca3',
            ck3: d ? '#fff' : 'transparent',
            turn: open ? 'rotate(180deg)' : 'none',
            pre:
              `Thời lượng khoảng ${dur(mins(l))}. ` +
              (need.length
                ? 'Nên học trước: ' + need.map((c) => `${c} ${BY[c].t}`).join('; ') + '.'
                : 'Học được ngay, không cần bài nào trước.'),
            toggle: () => this.setState({ open: open ? '' : l.c }),
            mark: () => this.save({ done: d ? S.done.filter((c) => c !== l.c) : [...S.done, l.c] }),
            markT: d ? 'Bỏ đánh dấu đã học' : 'Đánh dấu đã học',
          };
        }),
      })),
    };
  }

  render() {
    const v = this.values();
    return (
      <div
        style={{
          fontFamily: 'Archivo Variable, system-ui, sans-serif',
          color: '#0a101a',
          fontSize: '16px',
          lineHeight: '1.55',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div className="ban">
          <img src={hall} srcSet={`${hallNho} 1000w, ${hall} 1920w`} sizes="100vw" alt="" className="bg" />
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
            <nav style={{ display: 'flex', gap: '28px', fontWeight: '500' }}>
              <a href="/" style={{ padding: '10px 0', color: '#cbd6e6' }}>
                Trang chủ
              </a>
              <a href="/lo-trinh/" aria-current="page" style={{ padding: '10px 0', fontWeight: '600' }}>
                Lộ trình
              </a>
              <NutTaiKhoan />
            </nav>
          </header>
          <div className="bc">
            <h1 className="h">Lộ trình học Linux, từ cơ bản đến LPIC-2</h1>
            <section
              aria-label="Bài nên học tiếp"
              style={{
                borderRadius: '6px',
                border: '1px solid #33425a',
                background: 'rgba(6,10,17,.84)',
                backdropFilter: 'blur(14px)',
                overflow: 'hidden',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(340px, 100%), 1fr))',
              }}
            >
              {v.hasNext && (
                <>
                  <div
                    style={{
                      padding: '30px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                      alignItems: 'flex-start',
                    }}
                  >
                    <span style={{ color: '#9db7ff', fontWeight: '500' }}>Nên học tiếp, bài {v.next.c}</span>
                    <h2
                      style={{
                        margin: '0',
                        fontSize: '34px',
                        fontStretch: '110%',
                        lineHeight: '1.18',
                        fontWeight: '600',
                        letterSpacing: '-.02em',
                      }}
                    >
                      {v.next.t}
                    </h2>
                    <p style={{ margin: '0', color: '#a9b7ca' }}>{v.next.why}</p>
                    <p style={{ margin: '0' }}>
                      <span style={{ color: '#a9b7ca' }}>Lab:</span> {v.next.lt}
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '8px' }}>
                      <a className="pri nut-lab" href={v.next.lab}>
                        {TAM_GIAC}
                        {v.next.q ? 'Bắt đầu làm bài' : 'Bắt đầu thực hành'}
                      </a>
                      <button
                        className="sec"
                        onClick={v.next.open}
                        style={{
                          minHeight: '48px',
                          padding: '0 18px',
                          border: '1px solid #4a5a74',
                          borderRadius: '4px',
                          background: 'transparent',
                          color: '#eef3fa',
                          fontSize: '16px',
                          fontWeight: '500',
                          cursor: 'pointer',
                        }}
                      >
                        Xem nội dung bài
                      </button>
                    </div>
                  </div>
                  <div
                    style={{
                      padding: '30px',
                      borderLeft: '1px solid #243044',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <span style={{ fontWeight: '600', marginBottom: '10px' }}>Các bài sau đó</span>
                    {v.queue.map((q, i) => (
                      <button
                        key={i}
                        className="q"
                        onClick={q.open}
                        style={{
                          minHeight: '54px',
                          display: 'grid',
                          gridTemplateColumns: '54px minmax(0, 1fr) auto',
                          gap: '10px',
                          alignItems: 'center',
                          padding: '8px 6px',
                          border: '0',
                          borderTop: '1px solid #33425a',
                          background: 'transparent',
                          color: 'inherit',
                          textAlign: 'left',
                          fontSize: '16px',
                          cursor: 'pointer',
                        }}
                      >
                        <span
                          style={{ font: "500 14px 'JetBrains Mono Variable', monospace", color: '#a9b7ca' }}
                        >
                          {q.c}
                        </span>
                        <span>{q.t}</span>
                        <span style={{ fontSize: '14px', color: '#a9b7ca' }}>{q.time}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
              {v.noNext && (
                <>
                  <div style={{ padding: '30px' }}>
                    <h2 style={{ margin: '0 0 8px', fontSize: '28px', fontWeight: '600' }}>
                      Bạn đã học hết mục tiêu này
                    </h2>
                    <p style={{ margin: '0', color: '#a9b7ca' }}>Chọn mục tiêu khác để học tiếp.</p>
                  </div>
                </>
              )}
            </section>
          </div>
        </div>
        <div style={{ flex: '1', display: 'flex', flexWrap: 'wrap', background: '#05080d' }}>
          <aside
            className="side"
            style={{
              alignSelf: 'flex-start',
              position: 'sticky',
              top: '0',
              maxHeight: '100vh',
              overflowY: 'auto',
              scrollbarWidth: 'thin',
              scrollbarColor: '#33425a transparent',
              flex: '1 1 290px',
              minWidth: '0',
              boxSizing: 'border-box',
              background: '#05080d',
              color: '#eef3fa',
              padding: '28px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '30px',
            }}
          >
            <nav aria-label="Chặng học">
              <div style={{ fontWeight: '600', padding: '0 12px', marginBottom: '8px' }}>Chặng học</div>
              <div className="sl" style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                {v.stages.map((s, i) => (
                  <button
                    key={i}
                    className="st"
                    onClick={s.pick}
                    aria-pressed={s.on}
                    style={{
                      minHeight: '46px',
                      border: '0',
                      borderRadius: '4px',
                      padding: '0 12px',
                      display: 'grid',
                      gridTemplateColumns: '20px minmax(0, 1fr) auto',
                      gap: '12px',
                      alignItems: 'center',
                      textAlign: 'left',
                      cursor: 'pointer',
                      fontSize: '16px',
                      fontWeight: s.wt,
                      background: s.bg,
                      color: '#eef3fa',
                    }}
                  >
                    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                      <circle cx="10" cy="10" r="8" fill="none" stroke="#33425a" strokeWidth="3" />
                      <circle
                        cx="10"
                        cy="10"
                        r="8"
                        fill="none"
                        stroke="#8db4ff"
                        strokeWidth="3"
                        strokeDasharray={s.dash}
                        transform="rotate(-90 10 10)"
                      />
                    </svg>
                    <span>{s.n}</span>
                    <span
                      style={{
                        fontSize: '14px',
                        fontWeight: '400',
                        color: '#a9b7ca',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {s.cnt}
                    </span>
                  </button>
                ))}
              </div>
            </nav>
            <div style={{ padding: '0 12px' }}>
              <div style={{ fontWeight: '600', marginBottom: '10px' }}>Mục tiêu</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {v.goals.map((g, i) => (
                  <button
                    key={i}
                    onClick={g.pick}
                    aria-pressed={g.on}
                    style={{
                      minHeight: '44px',
                      padding: '0 14px',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '15px',
                      fontWeight: '500',
                      border: `1px solid ${g.dbd}`,
                      background: g.dbg,
                      color: g.dink,
                    }}
                  >
                    {g.t}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ padding: '0 12px' }}>
              <div style={{ fontWeight: '600', marginBottom: '10px' }}>Thời gian học mỗi tuần</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {v.paces.map((g, i) => (
                  <button
                    key={i}
                    onClick={g.pick}
                    aria-pressed={g.on}
                    style={{
                      minHeight: '44px',
                      padding: '0 14px',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '15px',
                      fontWeight: '500',
                      border: `1px solid ${g.dbd}`,
                      background: g.dbg,
                      color: g.dink,
                    }}
                  >
                    {g.t}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ padding: '0 12px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  marginBottom: '8px',
                }}
              >
                <span style={{ fontWeight: '600' }}>Tiến độ mục tiêu</span>
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {v.gDone}/{v.gAll}
                </span>
              </div>
              <div style={{ height: '6px', borderRadius: '3px', background: '#33425a', overflow: 'hidden' }}>
                <div className="bar" style={{ width: v.gPct, height: '100%', background: '#8db4ff' }} />
              </div>
              <p style={{ margin: '10px 0 0', fontSize: '15px', color: '#a9b7ca' }}>{v.eta}</p>
            </div>
          </aside>
          <main
            className="main"
            style={{
              background: '#fff',
              flex: '999 1 620px',
              minWidth: '0',
              boxSizing: 'border-box',
              padding: '36px 44px 72px',
            }}
          >
            <div style={{ maxWidth: '1060px' }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '14px 24px',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  margin: '0',
                }}
              >
                <div style={{ flex: '1 1 300px' }}>
                  <h2
                    style={{
                      margin: '0',
                      fontSize: '28px',
                      lineHeight: '1.25',
                      fontWeight: '600',
                      letterSpacing: '-.02em',
                    }}
                  >
                    {v.title}
                  </h2>
                  <p style={{ margin: '4px 0 0', color: '#465468' }}>
                    {v.sub} {v.summary}
                  </p>
                </div>
              </div>
              {v.hasMap && (
                <>
                  <div style={{ marginTop: '24px' }}>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        gap: '2px 20px',
                        marginBottom: '10px',
                      }}
                    >
                      <strong style={{ fontWeight: '600' }}>Bản đồ trọng số</strong>
                      <span style={{ color: '#465468' }}>Đã học {v.mapT}/60. Ô đen là bài nên học tiếp.</span>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {v.segs.map((g, i) => (
                        <div key={i} style={{ flex: `${g.grow} 1 0`, minWidth: '0' }}>
                          <div style={{ display: 'flex', gap: '2px' }}>
                            {g.ls.map((x, i) => (
                              <button
                                key={i}
                                className="seg"
                                onClick={x.go}
                                title={x.tip}
                                aria-label={x.tip}
                                style={{
                                  flex: `${x.grow} 1 0`,
                                  minWidth: '0',
                                  height: '44px',
                                  padding: '0',
                                  border: '0',
                                  borderRadius: '3px',
                                  cursor: 'pointer',
                                  background: x.bg,
                                }}
                              />
                            ))}
                          </div>
                          <div style={{ marginTop: '6px', fontSize: '14px', color: '#465468' }}>{g.id}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '28px' }}>
                <label style={{ flex: '1 1 260px', position: 'relative', display: 'block' }}>
                  <span
                    style={{
                      position: 'absolute',
                      width: '1px',
                      height: '1px',
                      overflow: 'hidden',
                      clipPath: 'inset(50%)',
                    }}
                  >
                    Tìm bài học
                  </span>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 18 18"
                    aria-hidden="true"
                    style={{ position: 'absolute', left: '14px', top: '14px' }}
                  >
                    <circle cx="8" cy="8" r="5.5" fill="none" stroke="#465468" strokeWidth="1.8" />
                    <path d="M12.3 12.3L16 16" stroke="#465468" strokeWidth="1.8" />
                  </svg>
                  <input
                    id="tim"
                    value={v.q}
                    onChange={v.search}
                    placeholder="Tìm trong 95 bài: chmod, DNS, 104.5"
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      height: '46px',
                      padding: '0 14px 0 42px',
                      border: '1px solid #7d8ca3',
                      borderRadius: '4px',
                      background: '#fff',
                      color: '#0a101a',
                      font: '16px Archivo Variable, sans-serif',
                    }}
                  />
                </label>
                {v.filters.map((g, i) => (
                  <button
                    key={i}
                    onClick={g.pick}
                    aria-pressed={g.on}
                    style={{
                      minHeight: '46px',
                      padding: '0 16px',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '15px',
                      fontWeight: '500',
                      border: `1px solid ${g.bd}`,
                      background: g.bg,
                      color: g.ink,
                    }}
                  >
                    {g.t}
                  </button>
                ))}
              </div>

              {v.topics.map((t, i) => (
                <section key={i} style={{ marginTop: '36px' }}>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'baseline',
                      justifyContent: 'space-between',
                      gap: '2px 20px',
                      paddingBottom: '10px',
                      borderBottom: '1px solid #0a101a',
                    }}
                  >
                    <h3
                      style={{
                        margin: '0',
                        fontSize: '20px',
                        lineHeight: '1.3',
                        fontWeight: '600',
                        letterSpacing: '-.01em',
                      }}
                    >
                      {t.n}
                    </h3>
                    <span style={{ fontSize: '15px', color: '#465468' }}>{t.meta}</span>
                  </div>
                  {t.ls.map((l, i) => (
                    <article
                      key={i}
                      id={l.id}
                      style={{ borderBottom: '1px solid #d9e0ea', scrollMarginTop: '16px' }}
                    >
                      <button
                        className="row head"
                        onClick={l.toggle}
                        aria-expanded={l.open}
                        style={{
                          width: '100%',
                          minHeight: '64px',
                          border: '0',
                          padding: '10px 12px',
                          display: 'grid',
                          gridTemplateColumns: '22px 56px minmax(0, 1fr) 112px 92px 18px',
                          gap: '14px',
                          alignItems: 'center',
                          textAlign: 'left',
                          background: l.hbg,
                          color: '#0a101a',
                          cursor: 'pointer',
                          fontSize: '16px',
                        }}
                      >
                        <svg width="22" height="22" viewBox="0 0 20 20" aria-hidden="true">
                          <circle cx="10" cy="10" r="8.5" fill={l.ck1} stroke={l.ck2} strokeWidth="1.4" />
                          <path d="M6 10.3l2.7 2.7L14 7.6" fill="none" stroke={l.ck3} strokeWidth="1.9" />
                        </svg>
                        <span
                          style={{ font: "500 15px 'JetBrains Mono Variable', monospace", color: '#465468' }}
                        >
                          {l.c}
                        </span>
                        <span>
                          <strong style={{ display: 'block', fontWeight: '600' }}>{l.t}</strong>
                          <span
                            style={{
                              font: "14px/1.5 'JetBrains Mono Variable', monospace",
                              color: '#52617a',
                              overflowWrap: 'anywhere',
                            }}
                          >
                            {l.cmds}
                          </span>
                        </span>
                        <span
                          className="env"
                          style={{
                            justifySelf: 'start',
                            padding: '3px 9px',
                            borderRadius: '6px',
                            fontSize: '14px',
                            fontWeight: '500',
                            whiteSpace: 'nowrap',
                            background: l.ebg,
                            color: l.eink,
                          }}
                        >
                          {l.env}
                        </span>
                        <span
                          className="env"
                          style={{ fontSize: '15px', color: '#465468', whiteSpace: 'nowrap' }}
                        >
                          {l.time}
                        </span>
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#465468"
                          strokeWidth="2.2"
                          aria-hidden="true"
                          style={{ transition: 'transform .2s', transform: l.turn }}
                        >
                          <path d="M6 9l6 6 6-6" />
                        </svg>
                      </button>
                      {l.open && (
                        <>
                          <div
                            className="inn in"
                            style={{
                              padding: '22px 12px 32px 48px',
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))',
                              gap: '28px 44px',
                            }}
                          >
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                              <h4 style={{ margin: '0', fontSize: '17px', fontWeight: '600' }}>
                                Nội dung bài học
                              </h4>
                              <ul
                                style={{
                                  margin: '0',
                                  paddingLeft: '19px',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '6px',
                                }}
                              >
                                {l.k.map((k, i) => (
                                  <li key={i}>{k}</li>
                                ))}
                              </ul>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                {l.m.map((k, i) => (
                                  <code
                                    key={i}
                                    style={{
                                      padding: '4px 10px',
                                      borderRadius: '6px',
                                      background: '#e7ecf3',
                                      font: "14px/1.6 'JetBrains Mono Variable', monospace",
                                    }}
                                  >
                                    {k}
                                  </code>
                                ))}
                              </div>
                              <p style={{ margin: '0', fontSize: '15px', color: '#465468' }}>{l.pre}</p>
                            </div>
                            <div
                              style={{
                                border: '1px solid #c5cfdc',
                                borderRadius: '6px',
                                padding: '22px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '12px',
                              }}
                            >
                              <h4
                                style={{
                                  margin: '0',
                                  fontSize: '18px',
                                  lineHeight: '1.35',
                                  fontWeight: '600',
                                }}
                              >
                                Lab: {l.lt}
                              </h4>
                              <p style={{ margin: '0' }}>{l.th}</p>
                              <a className="pri nut-lab" href={l.lab}>
                                {TAM_GIAC}
                                {l.labT}
                              </a>
                              <p style={{ margin: '0', fontSize: '15px', color: '#465468' }}>{l.note}</p>
                              {l.b.length > 0 && (
                                <>
                                  <strong style={{ fontWeight: '600', marginTop: '6px' }}>
                                    Các bước trong lab
                                  </strong>
                                  <ol className="ds">
                                    {l.b.map((k, i) => (
                                      <li key={i}>{k}</li>
                                    ))}
                                  </ol>
                                </>
                              )}
                              <strong style={{ fontWeight: '600', marginTop: '6px' }}>{l.ckT}</strong>
                              <ol
                                style={{
                                  margin: '0',
                                  paddingLeft: '20px',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '6px',
                                }}
                              >
                                {l.ck.map((k, i) => (
                                  <li key={i}>{k}</li>
                                ))}
                              </ol>
                              <div
                                style={{
                                  marginTop: 'auto',
                                  paddingTop: '6px',
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  gap: '10px',
                                }}
                              >
                                <button
                                  className="sec"
                                  onClick={l.mark}
                                  style={{
                                    minHeight: '46px',
                                    padding: '0 16px',
                                    borderRadius: '4px',
                                    border: '1px solid #7d8ca3',
                                    background: 'transparent',
                                    color: '#0a101a',
                                    fontSize: '16px',
                                    fontWeight: '500',
                                    cursor: 'pointer',
                                  }}
                                >
                                  {l.markT}
                                </button>
                              </div>
                            </div>
                          </div>
                        </>
                      )}
                    </article>
                  ))}
                </section>
              ))}
              {v.empty && (
                <>
                  <div
                    style={{ marginTop: '28px', padding: '30px', borderRadius: '6px', background: '#f1f4f8' }}
                  >
                    <strong style={{ fontSize: '18px' }}>Không có bài nào khớp</strong>
                    <p style={{ margin: '4px 0 16px', color: '#465468' }}>
                      Thử từ khóa ngắn hơn hoặc bỏ bộ lọc.
                    </p>
                    <button
                      className="sec"
                      onClick={v.clear}
                      style={{
                        minHeight: '46px',
                        padding: '0 16px',
                        border: '1px solid #7d8ca3',
                        borderRadius: '4px',
                        background: '#fff',
                        color: '#0a101a',
                        fontSize: '16px',
                        fontWeight: '500',
                        cursor: 'pointer',
                      }}
                    >
                      Xóa tìm kiếm và bộ lọc
                    </button>
                  </div>
                </>
              )}
              <p style={{ margin: '48px 0 0', fontSize: '14px', color: '#465468' }}>
                Mã bài và trọng số theo mục tiêu thi LPIC-1 bản 5.0 và LPIC-2 bản 4.5 do Linux Professional
                Institute công bố. Website không liên kết với tổ chức này. Tên bài, lab và thời lượng do Học
                Linux biên soạn, thời lượng là ước tính.{' '}
                {this.state.dangNhap
                  ? 'Tiến độ được lưu trong tài khoản của bạn.'
                  : 'Tiến độ được lưu trong trình duyệt này. Đăng nhập để học tiếp trên máy khác.'}
              </p>
            </div>
          </main>
        </div>
      </div>
    );
  }
}

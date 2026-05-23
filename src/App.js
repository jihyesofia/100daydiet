import { useState, useEffect, useCallback } from "react";

const START_DATE = new Date(2026, 4, 24);
const TOTAL_DAYS = 100;
const MEAL_ROWS = ["아침", "간식", "점심", "간식", "저녁", "간식"];
const MEAL_KEYS = ["breakfast", "snack1", "lunch", "snack2", "dinner", "snack3"];

const MOTIVATIONS = [
  "오늘도 기록하는 당신, 이미 달라지고 있어요 ✦",
  "작은 습관이 큰 변화를 만들어요 ♡",
  "어제보다 나은 오늘, 충분해요 ◦",
  "100일 뒤의 나를 위한 선물 ✧",
  "기록만 해도 절반은 성공이에요 ○",
  "포기하지 않는 게 제일 중요해요 ◠",
  "천천히, 그래도 꾸준히 ♢",
  "몸이 가벼워지는 건 시간 문제예요 ✦",
  "오늘의 한 끼가 내일의 나를 바꿔요 ◦",
  "잘하고 있어요, 정말로 ♡",
];

const MILESTONES = { 7: "🌱 첫 일주일 완주!", 14: "🌿 2주째, 습관이 되어가고 있어요", 21: "🌳 21일! 이제 몸이 기억해요", 30: "🎯 한 달 돌파! 대단해요", 50: "⭐ 반환점을 지났어요!", 75: "🔥 75일! 거의 다 왔어요", 100: "🏆 100일 완주! 정말 해냈어요!" };

const P = {
  bg: "#fdf6f0", card: "#ffffff", cardBorder: "#f0e6dd",
  accent: "#b8a9c9", accentLight: "#e8e0f0", accentDark: "#8b7ba8",
  pink: "#e8b4b8", pinkLight: "#fce4e6",
  mint: "#a8d8c8", mintLight: "#d8f0e8",
  peach: "#f4c8a0", peachLight: "#fce8d4",
  text: "#5a4e5c", textLight: "#9a8e9c", textMuted: "#c4b8c6",
  danger: "#e8a0a0", success: "#8bc8a0", white: "#ffffff",
};

// localStorage helpers
function loadJSON(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch { return fallback; }
}
function saveJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

function dateFromIndex(i) { const d = new Date(START_DATE); d.setDate(d.getDate() + i); return d; }
function fmtDate(d) { return `${d.getMonth() + 1}/${d.getDate()}`; }
function isoDate(d) { return d.toISOString().split("T")[0]; }
function todayIndex() { const n = new Date(); return Math.floor((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - START_DATE) / 864e5); }

function getStreak(weights) {
  if (!weights.length) return 0;
  const ti = todayIndex(), s = new Set(weights.map(w => w.dayIndex));
  let streak = 0;
  for (let i = ti; i >= 0; i--) { if (s.has(i)) streak++; else break; }
  return streak;
}

function WeightChart({ data, goalWeight, width = 320, height = 150 }) {
  if (!data.length) return <p style={{ color: P.textMuted, fontSize: 13, textAlign: "center", padding: "20px 0" }}>아직 기록이 없어요</p>;
  const values = data.map(d => d.value);
  const allVals = goalWeight ? [...values, parseFloat(goalWeight)] : values;
  const min = Math.min(...allVals) - 1, max = Math.max(...allVals) + 1, range = max - min || 1;
  const padX = 28, padTop = 24, padBot = 20, chartW = width - padX * 2, chartH = height - padTop - padBot;
  const points = data.map((d, i) => {
    const x = data.length === 1 ? width / 2 : padX + (i / (data.length - 1)) * chartW;
    const y = padTop + chartH - ((d.value - min) / range) * chartH;
    return { x, y, ...d };
  });
  const pathD = points.length > 1 ? points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") : "";
  const areaD = pathD ? `${pathD} L${points[points.length - 1].x},${padTop + chartH} L${points[0].x},${padTop + chartH} Z` : "";
  const goalY = goalWeight ? padTop + chartH - ((parseFloat(goalWeight) - min) / range) * chartH : null;

  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`} style={{ display: "block" }}>
      <defs><linearGradient id="aG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={P.accent} stopOpacity="0.25" /><stop offset="100%" stopColor={P.accent} stopOpacity="0.02" /></linearGradient></defs>
      {areaD && <path d={areaD} fill="url(#aG)" />}
      {goalY !== null && <><line x1={padX} y1={goalY} x2={width - padX} y2={goalY} stroke={P.pink} strokeWidth="1" strokeDasharray="4 3" /><text x={width - padX + 4} y={goalY + 3} fontSize="9" fill={P.pink} fontFamily="inherit">{goalWeight}</text></>}
      {pathD && <path d={pathD} fill="none" stroke={P.accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="4.5" fill={P.white} stroke={P.accent} strokeWidth="2.5" />
          <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="10" fill={P.text} fontWeight="600" fontFamily="inherit">{p.value}</text>
          <text x={p.x} y={height - 2} textAnchor="middle" fontSize="8" fill={P.textMuted} fontFamily="inherit">{fmtDate(dateFromIndex(p.dayIndex))}</text>
        </g>
      ))}
    </svg>
  );
}

function MealTable({ meals, onUpdate, currentPage, setCurrentPage }) {
  const COLS = 4, ti = todayIndex(), maxDay = Math.min(ti, TOTAL_DAYS - 1);
  const totalPages = Math.max(1, Math.ceil((maxDay + 1) / COLS));
  const startDay = currentPage * COLS, endDay = Math.min(startDay + COLS, maxDay + 1);
  const days = []; for (let i = startDay; i < endDay; i++) days.push(i);
  const [editing, setEditing] = useState(null);
  const [editVal, setEditVal] = useState("");
  const startEdit = (d, mk) => { setEditing({ day: d, mealKey: mk }); setEditVal(meals[`${d}-${mk}`] || ""); };
  const saveEdit = () => { if (!editing) return; onUpdate(`${editing.day}-${editing.mealKey}`, editVal.trim()); setEditing(null); setEditVal(""); };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <button onClick={() => setCurrentPage(Math.max(0, currentPage - 1))} disabled={currentPage === 0} style={{ ...navBtn, opacity: currentPage === 0 ? 0.3 : 1 }}>← 이전</button>
        <span style={{ fontSize: 11, color: P.textMuted }}>Day {startDay + 1}–{endDay} / {maxDay + 1}</span>
        <button onClick={() => setCurrentPage(Math.min(totalPages - 1, currentPage + 1))} disabled={currentPage >= totalPages - 1} style={{ ...navBtn, opacity: currentPage >= totalPages - 1 ? 0.3 : 1 }}>다음 →</button>
      </div>
      <div style={{ overflowX: "auto", borderRadius: 12, border: `1px solid ${P.cardBorder}` }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, tableLayout: "fixed" }}>
          <thead><tr>
            <th style={{ ...thStyle, background: P.accentLight, color: P.accentDark }}></th>
            {days.map(d => <th key={d} style={{ ...thStyle, background: d === ti ? P.accent : P.accentLight, color: d === ti ? P.white : P.accentDark }}><div style={{ fontWeight: 700, fontSize: 11 }}>D{d + 1}</div><div style={{ fontWeight: 400, fontSize: 10, opacity: 0.8 }}>{fmtDate(dateFromIndex(d))}</div></th>)}
          </tr></thead>
          <tbody>{MEAL_KEYS.map((mk, ri) => (
            <tr key={mk}>
              <td style={{ padding: "6px 4px", borderBottom: `1px solid ${P.cardBorder}`, fontWeight: 600, fontSize: 11, textAlign: "center", width: 48, background: ri % 2 === 0 ? P.peachLight : P.mintLight, color: ri % 2 === 0 ? "#c4946c" : "#6cab90" }}>{MEAL_ROWS[ri]}</td>
              {days.map(d => {
                const ck = `${d}-${mk}`, val = meals[ck] || "", isEd = editing && editing.day === d && editing.mealKey === mk;
                return (
                  <td key={ck} style={{ padding: "6px 4px", borderBottom: "1px solid #f8f0f0", verticalAlign: "middle", minWidth: 64, background: d === ti ? "#faf5ff" : P.white }}>
                    {isEd ? <input autoFocus value={editVal} onChange={e => setEditVal(e.target.value)} onBlur={saveEdit} onKeyDown={e => { if (e.key === "Enter") saveEdit(); if (e.key === "Escape") setEditing(null); }} style={{ width: "100%", border: "none", outline: "none", fontSize: 11, padding: 0, background: "transparent", textAlign: "center", color: P.text }} />
                    : <div onClick={() => startEdit(d, mk)} style={{ minHeight: 22, fontSize: 11, color: val ? P.text : P.textMuted, textAlign: "center", cursor: "pointer" }}>{val || "·"}</div>}
                  </td>
                );
              })}
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}

const navBtn = { background: "none", border: "none", fontSize: 12, color: "#9a8e9c", cursor: "pointer", padding: "4px 8px" };
const thStyle = { padding: "8px 4px", borderBottom: `1px solid #f0e6dd`, fontSize: 11, fontWeight: 600 };

export default function App() {
  const [tab, setTab] = useState(0);
  const [weights, setWeights] = useState([]);
  const [meals, setMeals] = useState({});
  const [goalWeight, setGoalWeight] = useState("");
  const [weightInput, setWeightInput] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tempGoalWeight, setTempGoalWeight] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [mealPage, setMealPage] = useState(0);

  const ti = todayIndex(), daysLeft = Math.max(0, TOTAL_DAYS - ti), dayNum = Math.min(ti + 1, TOTAL_DAYS);
  const streak = getStreak(weights);

  // Load from localStorage
  useEffect(() => {
    setWeights(loadJSON("d100-weights", []));
    setMeals(loadJSON("d100-meals", {}));
    const settings = loadJSON("d100-settings", {});
    setGoalWeight(settings.goalWeight || "");
    setLoaded(true);
  }, []);

  useEffect(() => { if (loaded) setMealPage(Math.floor(Math.min(ti, TOTAL_DAYS - 1) / 4)); }, [loaded, ti]);

  const saveW = useCallback(w => { setWeights(w); saveJSON("d100-weights", w); }, []);
  const saveM = useCallback(m => { setMeals(m); saveJSON("d100-meals", m); }, []);
  const saveS = useCallback(gw => { setGoalWeight(gw); saveJSON("d100-settings", { goalWeight: gw }); }, []);

  const addWeight = () => {
    const v = parseFloat(weightInput);
    if (!v || v < 20 || v > 300) return;
    const updated = [...weights.filter(w => w.dayIndex !== ti), { dayIndex: ti, value: v, date: isoDate(new Date()) }].sort((a, b) => a.dayIndex - b.dayIndex);
    saveW(updated); setWeightInput("");
  };

  const progressPct = Math.min((dayNum / TOTAL_DAYS) * 100, 100);
  const firstW = weights.length ? weights[0].value : null, lastW = weights.length ? weights[weights.length - 1].value : null;
  const totalChange = firstW && lastW ? (lastW - firstW).toFixed(1) : null;

  if (!loaded) return <div style={{ ...st.container, display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}><p style={{ color: P.textMuted, fontSize: 13 }}>불러오는 중...</p></div>;

  return (
    <div style={st.container}>
      <div style={st.header}>
        <div>
          <h1 style={st.title}>100-day Self Transformation</h1>
          <p style={st.subtitle}>Day {dayNum} · {daysLeft > 0 ? `${daysLeft}일 남음` : "완주!"}</p>
        </div>
        <button onClick={() => { setSettingsOpen(!settingsOpen); setTempGoalWeight(String(goalWeight)); }} style={st.settingsBtn}>{settingsOpen ? "✕" : "⚙"}</button>
      </div>

      <div style={st.progressWrap}><div style={{ ...st.progressBar, width: `${progressPct}%` }} /><span style={st.progressLabel}>{Math.round(progressPct)}%</span></div>

      <div style={st.motivationCard}>
        <p style={st.motivationText}>{MILESTONES[dayNum] || MOTIVATIONS[ti % MOTIVATIONS.length]}</p>
        {streak > 1 && <p style={st.streakText}>🔥 {streak}일 연속 기록 중</p>}
      </div>

      {settingsOpen && (
        <div style={st.card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 13, color: P.textLight }}>목표 체중 (kg)</span>
            <input type="number" value={tempGoalWeight} onChange={e => setTempGoalWeight(e.target.value)} style={st.settingsInput} placeholder="65" />
          </div>
          <button onClick={() => { saveS(tempGoalWeight); setSettingsOpen(false); }} style={st.saveBtn}>저장</button>
        </div>
      )}

      <div style={st.tabBar}>
        {["체중", "식단"].map((t, i) => <button key={t} onClick={() => setTab(i)} style={{ ...st.tab, ...(tab === i ? st.tabActive : {}) }}>{t}</button>)}
      </div>

      <div style={st.content}>
        {tab === 0 && <>
          <div style={st.card}>
            <p style={st.cardLabel}>오늘의 체중 (Day {dayNum})</p>
            <div style={st.inputRow}>
              <input type="number" step="0.1" value={weightInput} onChange={e => setWeightInput(e.target.value)} placeholder="kg" style={st.input} onKeyDown={e => e.key === "Enter" && addWeight()} />
              <button onClick={addWeight} style={st.addBtn}>기록</button>
            </div>
            {totalChange !== null && <p style={{ fontSize: 12, color: parseFloat(totalChange) <= 0 ? P.success : P.danger, marginTop: 10, textAlign: "right", fontWeight: 600 }}>{parseFloat(totalChange) <= 0 ? "▼" : "▲"} {Math.abs(parseFloat(totalChange))}kg (시작 대비)</p>}
          </div>
          <div style={st.card}><p style={st.cardLabel}>체중 변화</p><WeightChart data={weights} goalWeight={goalWeight} /></div>
          {weights.length > 0 && <div style={st.card}><p style={st.cardLabel}>기록</p>
            {[...weights].reverse().map(w => (
              <div key={w.dayIndex} style={st.listItem}>
                <span style={st.listDate}>Day {w.dayIndex + 1} ({fmtDate(dateFromIndex(w.dayIndex))})</span>
                <span style={{ flex: 1, fontSize: 14, fontWeight: 600, textAlign: "right", color: P.text }}>{w.value} kg</span>
                <button onClick={() => saveW(weights.filter(x => x.dayIndex !== w.dayIndex))} style={st.deleteBtn}>✕</button>
              </div>
            ))}
          </div>}
        </>}

        {tab === 1 && <div style={st.card}><p style={st.cardLabel}>식단 기록</p><MealTable meals={meals} onUpdate={(k, v) => { const u = { ...meals }; if (v) u[k] = v; else delete u[k]; saveM(u); }} currentPage={mealPage} setCurrentPage={setMealPage} /></div>}

        <div style={{ textAlign: "center", marginTop: 24 }}>
          <button onClick={() => { if (window.confirm("모든 데이터를 삭제할까요?")) { saveW([]); saveM({}); saveS(""); } }} style={{ background: "none", border: "none", color: P.textMuted, fontSize: 11, cursor: "pointer" }}>데이터 초기화</button>
        </div>
      </div>
    </div>
  );
}

const st = {
  container: { fontFamily: "'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif", maxWidth: 420, margin: "0 auto", minHeight: "100vh", background: P.bg, color: P.text },
  header: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "24px 20px 0" },
  title: { fontSize: 20, fontWeight: 800, letterSpacing: -0.5, margin: 0, color: P.accentDark },
  subtitle: { fontSize: 13, color: P.textLight, margin: "4px 0 0" },
  settingsBtn: { background: "none", border: "none", fontSize: 18, cursor: "pointer", color: P.textMuted, padding: 4, marginTop: 4 },
  progressWrap: { margin: "14px 20px 0", height: 8, background: P.accentLight, borderRadius: 4, overflow: "hidden", position: "relative" },
  progressBar: { height: "100%", background: `linear-gradient(90deg, ${P.accent}, ${P.pink})`, borderRadius: 4, transition: "width 0.6s ease" },
  progressLabel: { position: "absolute", right: 0, top: -14, fontSize: 10, color: P.textMuted, fontWeight: 600 },
  motivationCard: { margin: "14px 20px 0", padding: "14px 16px", background: `linear-gradient(135deg, ${P.pinkLight}, ${P.accentLight})`, borderRadius: 14, textAlign: "center" },
  motivationText: { fontSize: 13, color: P.accentDark, margin: 0, fontWeight: 500, lineHeight: 1.5 },
  streakText: { fontSize: 12, color: P.pink, margin: "6px 0 0", fontWeight: 600 },
  tabBar: { display: "flex", padding: "16px 20px 0", gap: 4 },
  tab: { flex: 1, padding: "10px 0", background: "none", border: "none", borderBottom: "2px solid transparent", fontSize: 14, fontWeight: 500, color: P.textMuted, cursor: "pointer", transition: "all 0.2s" },
  tabActive: { color: P.accentDark, borderBottomColor: P.accent },
  content: { padding: "12px 20px 40px" },
  card: { background: P.white, borderRadius: 16, padding: 16, marginBottom: 12, border: `1px solid ${P.cardBorder}`, boxShadow: "0 1px 4px rgba(180,160,180,0.06)" },
  cardLabel: { fontSize: 11, fontWeight: 700, color: P.textMuted, textTransform: "uppercase", letterSpacing: 0.5, margin: "0 0 10px" },
  inputRow: { display: "flex", gap: 8 },
  input: { flex: 1, padding: "10px 12px", border: `1px solid ${P.cardBorder}`, borderRadius: 12, fontSize: 14, outline: "none", background: P.bg, color: P.text },
  addBtn: { padding: "10px 18px", background: `linear-gradient(135deg, ${P.accent}, ${P.pink})`, color: P.white, border: "none", borderRadius: 12, fontSize: 13, fontWeight: 600, cursor: "pointer" },
  settingsInput: { width: 80, padding: "6px 10px", border: `1px solid ${P.cardBorder}`, borderRadius: 8, fontSize: 13, textAlign: "right", outline: "none", color: P.text },
  saveBtn: { width: "100%", padding: "8px 0", background: P.accent, color: P.white, border: "none", borderRadius: 10, fontSize: 13, fontWeight: 600, cursor: "pointer", marginTop: 12 },
  listItem: { display: "flex", alignItems: "center", padding: "8px 0", borderBottom: `1px solid ${P.cardBorder}`, gap: 8 },
  listDate: { fontSize: 12, color: P.textLight },
  deleteBtn: { background: "none", border: "none", color: P.textMuted, fontSize: 11, cursor: "pointer", padding: "2px 6px", marginLeft: 4 },
};

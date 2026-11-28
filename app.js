const mem = {};
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return k in mem ? mem[k] : d; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

let state = store.get("crescent_v1", { area:"north", attr:"all", memos:{}, mastered:{}, chests:{}, silver:0, bronze:0 });
const save = () => store.set("crescent_v1", state);
const $ = id => document.getElementById(id);

function toast(msg) {
  const el = $("toast"); el.textContent = msg; el.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("show"), 1800);
}

function switchTab(id, btn) {
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
  $("tab-" + id).classList.add("active");
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active"); window.scrollTo(0, 0);
}

function setArea(a) {
  state.area = a; state.attr = "all"; save();
  $("btnSouth").classList.toggle("active", a === "south");
  $("btnNorth").classList.toggle("active", a === "north");
  $("ceFilters").style.display = a === "north" ? "flex" : "none";
  document.querySelectorAll("#ceFilters .chip").forEach((c, i) => c.classList.toggle("active", i === 0));
  renderCE();
}

function setAttrFilter(attr, btn) {
  state.attr = attr;
  document.querySelectorAll("#ceFilters .chip").forEach(c => c.classList.remove("active"));
  btn.classList.add("active"); renderCE();
}

function renderCE() {
  const q = $("ceSearch").value.trim().toLowerCase();
  const cls = { 炎:"b-fire", 氷:"b-ice", 風:"b-wind", 雷:"b-thunder" };
  const ico = { 炎:"🔥", 氷:"❄️", 風:"🌪️", 雷:"⚡" };
  const list = CE_DATA[state.area].filter(c =>
    (state.area === "south" || state.attr === "all" || c.attr === state.attr) &&
    (!q || (c.name + c.trigger + c.drop).toLowerCase().includes(q))
  );
  $("ceList").innerHTML = list.length ? list.map(c => `
    <div class="ce-card" id="ce-${c.id}">
      <div class="ce-head" onclick="document.getElementById('ce-${c.id}').classList.toggle('open')">
        <div><div class="ce-name">${c.name}</div><div class="ce-sub">湧かせ：${c.trigger}</div></div>
        <div class="badges">
          ${c.drop ? `<span class="badge b-drop">★${c.drop}</span>` : ""}
          ${c.attr ? `<span class="badge ${cls[c.attr]}">${ico[c.attr]}${c.attr}</span>` : ""}
        </div>
      </div>
      <div class="ce-body">
        <div class="gimmick-box">${c.tip}</div>
        <input class="memo-input" placeholder="自分用メモ..." value="${(state.memos[c.id]||"").replace(/"/g,"&quot;")}" oninput="state.memos['${c.id}']=this.value;save()" />
      </div>
    </div>`).join("") : `<div class="card muted" style="text-align:center">一致するCEがありません</div>`;
}

function renderChests() {
  $("silverCount").textContent = state.silver; $("bronzeCount").textContent = state.bronze;
  $("chestChecklist").innerHTML = CHEST_ROUTES.map(r => {
    const d = !!state.chests[r.id];
    return `<div class="check-row ${d?"done":""}" onclick="state.chests['${r.id}']=!state.chests['${r.id}'];save();renderChests()"><span>${r.label}</span><div class="check-box">${d?"✓":""}</div></div>`;
  }).join("");
}
function addCount(t, n) { state[t] = Math.max(0, (state[t]||0) + n); save(); renderChests(); }
function resetChests() { state.chests = {}; state.silver = 0; state.bronze = 0; save(); renderChests(); toast("リセットしました"); }

function renderJobs() {
  const cnt = JOBS.filter(j => state.mastered[j.id]).length;
  $("masterCount").textContent = cnt; $("masterTotal").textContent = JOBS.length; $("buffPercent").textContent = cnt * 2;
  $("jobGrid").innerHTML = JOBS.map(j => {
    const m = !!state.mastered[j.id];
    return `<div class="job-card ${m?"mastered":""}" onclick="state.mastered['${j.id}']=!state.mastered['${j.id}'];save();renderJobs()"><div class="job-top"><span>${j.name}</span><span>${m?"⭐":"☆"}</span></div><div class="job-how">${j.how}</div></div>`;
  }).join("");
}

function setGoal(n) { $("goalCoin").value = n; calcCoins(); }
function calcCoins() {
  const cur = Math.max(0, +$("curCoin").value || 0), goal = Math.max(0, +$("goalCoin").value || 0), rem = Math.max(0, goal - cur);
  $("coinResult").innerHTML = rem === 0 ? `<strong style="color:var(--success)">🎉 目標達成！</strong>` : `あと <strong>${rem.toLocaleString()}</strong> 枚<br><span class="muted">CE(200枚換算)であと約 <strong>${Math.ceil(rem/200)}回</strong></span>`;
}

function calcChain() {
  const lv = Math.max(1, +$("myLv").value || 20), pt = +$("ptSize").value;
  const [a, b] = { 1:[2,2], 2:[3,3], 3:[4,5], 4:[4,5], 5:[6,7], 6:[6,7], 7:[7,8], 8:[7,8] }[pt];
  const txt = a === b ? `Lv.${lv+a} 以上` : `Lv.${lv+a} 〜 Lv.${lv+b}`;
  const odd = (pt > 1 && pt % 2) ? `<br><span style="color:var(--gold);font-size:12px">💡 偶数人(${pt+1}人)の方が楽です</span>` : "";
  $("chainResult").innerHTML = `適正ターゲット：<strong>${txt}</strong><br><span class="muted">必要レベル差：+${a}${a!==b?"〜"+b:""}</span>${odd}`;
}

function renderMacros() {
  $("macroList").innerHTML = MACROS.map((m, i) => `<div class="macro-item"><div><div class="muted">${m.title}</div><div class="macro-text">${m.text}</div></div><button class="mini-btn primary" onclick="copyText(MACROS[${i}].text)">コピー</button></div>`).join("");
}

function copyText(t) {
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(t).then(() => toast("コピーしました")).catch(() => fallbackCopy(t));
  else fallbackCopy(t);
}
function fallbackCopy(t) {
  const a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select();
  document.execCommand("copy"); document.body.removeChild(a); toast("コピーしました");
}

let sec = 1800, tid = null, wake = null;
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [880, 1174].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f; g.gain.value = 0.08; o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.18); o.stop(ctx.currentTime + i * 0.18 + 0.15);
    });
  } catch {}
}
function drawTimer() {
  $("timerDisplay").textContent = `${String(Math.floor(sec/60)).padStart(2,"0")}:${String(sec%60).padStart(2,"0")}`;
  $("timerStrip").classList.toggle("warn", sec <= 180);
}
function toggleTimer() {
  const b = $("timerToggleBtn");
  if (tid) { clearInterval(tid); tid = null; b.textContent = "再開"; return; }
  if (sec <= 0) sec = 1800; b.textContent = "停止";
  tid = setInterval(() => {
    sec--; drawTimer();
    if (sec === 180) { beep(); toast("バフ残り3分！"); }
    if (sec <= 0) { clearInterval(tid); tid = null; b.textContent = "開始"; beep(); toast("バフが切れました！"); }
  }, 1000);
}
function resetTimer() { clearInterval(tid); tid = null; sec = 1800; $("timerToggleBtn").textContent = "開始"; drawTimer(); }

async function toggleWakeLock() {
  if (!("wakeLock" in navigator)) return toast("このブラウザは未対応です");
  if (wake) { await wake.release(); wake = null; $("wakeBtn").classList.remove("on"); toast("スリープ防止OFF"); }
  else { try { wake = await navigator.wakeLock.request("screen"); $("wakeBtn").classList.add("on"); toast("スリープ防止ON"); } catch { toast("有効にできませんでした"); } }
}

function exportData() { copyText(JSON.stringify(state)); }
function importData() {
  const s = prompt("バックアップ文字列を貼り付けてください"); if (!s) return;
  try { Object.assign(state, JSON.parse(s)); save(); init(); toast("復元しました"); } catch { toast("形式が正しくありません"); }
}

function init() { setArea(state.area || "north"); renderChests(); renderJobs(); calcCoins(); calcChain(); renderMacros(); drawTimer(); }
init();

"use strict";
const $ = id => document.getElementById(id), key = "estooldos-v1";
const localDate = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
const shift = (d, n) => {
  let x = new Date(d);
  x.setDate(x.getDate() + n);
  return x
};
const today = () => localDate(new Date());
let state = {
  entries: [],
  color: "#e8d7f6",
  mode: "light"
}, editing = null, page = 1;
try {
  let saved = JSON.parse(localStorage.getItem(key));
  if (saved && Array.isArray(saved.entries)) {
    state = saved
  }
} catch (e) {
  $("storageWarning").hidden = false
}
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    $("storageWarning").hidden = true;
    return true
  } catch (e) {
    $("storageWarning").hidden = false;
    return false
  }
}
let timer;
function toast(s) {
  $("toast").textContent = s;
  $("toast").style.display = "block";
  clearTimeout(timer);
  timer = setTimeout(() => $("toast").style.display = "none", 3000)
}
function totals(list) {
  return list.reduce((a, r) => ({
    hours: a.hours + r.hours,
    questions: a.questions + r.questions,
    cards: a.cards + r.cards
  }), {
    hours: 0,
    questions: 0,
    cards: 0
  })
}
const fmt = n => Number(n.toFixed(2)).toLocaleString("pt-BR");
function metrics(id, list) {
  let t = totals(list);
  $(id).innerHTML = [["Horas de estudo", t.hours], ["Questões", t.questions], ["Flashcards", t.cards]].map(([l, v]) => '<div class="metric"><span>' + l + '</span><b>' + fmt(v) + '</b></div>').join("")
}
const indicators = [{
  key: "hours",
  label: "Horas de estudo",
  unit: "h",
  limit: 10,
  color: "#8954c4"
}, {
  key: "questions",
  label: "Questões",
  unit: "",
  limit: 150,
  color: "#c65391"
}, {
  key: "cards",
  label: "Flashcards",
  unit: "",
  limit: 400,
  color: "#26866e"
}];
function heatLevel(value, limit) {
  return value <= 0 ? 0: value >= limit ? 4: Math.min(3, Math.ceil(value / limit * 4))
}
function render() {
  document.documentElement.style.setProperty("--bg", state.color);
  document.documentElement.style.setProperty("--accent", state.accent);
  document.documentElement.style.setProperty("--accent-ink", ink(state.accent));
  document.documentElement.style.setProperty("--accent-text", accentText(state.accent, state.mode === "dark"));
  document.documentElement.dataset.mode = state.mode || "light";
  let now = new Date(), t = today(), start = localDate(shift(now, - ((now.getDay() + 6) % 7))), m = t.slice(0, 7);
  metrics("today", state.entries.filter(r => r.date === t));
  metrics("week", state.entries.filter(r => r.date >= start && r.date <= t));
  metrics("month", state.entries.filter(r => r.date.startsWith(m) && r.date <= t));
  let by = { };
  state.entries.forEach(r => {
    by[r.date] = totals([by[r.date] || {
      hours: 0,
      questions: 0,
      cards: 0
    }, r])
  });
  let first = shift(now, - ((Math.max(...indicators.map(i => state.maps[i.key].columns)) - 1) * 7 + ((now.getDay() + 6) % 7)));
  renderHeat(by, first);
  $("active").textContent = Object.keys(by).filter(k => k >= localDate(first) && k <= t && Object.values(by[k]).some(v => v > 0)).length + " dias ativos";
  let rows = $("records");
  rows.replaceChildren();
  let sorted = state.entries.map((r, i) => ({
    ...r,
    i
  })).sort((a, b) => b.date.localeCompare(a.date));
  if (!sorted.length) {
    rows.innerHTML = '<p class="empty">Nenhum estudo registrado ainda. Comece com “Registrar estudo”.</p>'
  }
  let count = sorted.length, pages = Math.max(1, Math.ceil(count / state.pageSize));
  page = Math.max(1, Math.min(page, pages));
  $("recordCount").textContent = "(" + count + ")";
  $("pageSize").value = state.pageSize;
  $("sizeLabel").textContent = state.pageSize;
  $("pageLabel").textContent = page + " / " + pages;
  $("prev").disabled = page <= 1;
  $("next").disabled = page >= pages;
  sorted.slice((page - 1) * state.pageSize, page * state.pageSize).forEach(r => {
    let el = document.createElement("div");
    el.className = "record";
    let info = document.createElement("span");
    info.textContent = r.date.split("-").reverse().join("/") + " · " + fmt(r.hours) + " h · " + r.questions + " questões · " + r.cards + " flashcards";
    let act = document.createElement("div");
    act.className = "actions";
    for (let[label, fn] of[["Editar", () => openEditor(r.i)], ["Excluir", () => {
      if (confirm("Excluir este registro?")) {
        state.entries.splice(r.i, 1);
        persist();
        render()
      }
    }]]) {
      let b = document.createElement("button");
      b.textContent = label;
      b.onclick = fn;
      act.append(b)
    }
    el.append(info, act);
    rows.append(el)
  });
  draw(by);
  if (dayDate) renderDay();
}
function openEditor(i = null, date = today()) {
  editing = i;
  let r = i === null ? {
    date,
    hours: 1,
    questions: 0,
    cards: 0
  }: state.entries[i];
  for (let k of["date", "hours", "questions", "cards"]) $(k).value = r[k];
  showFormError("");
  $("editor").showModal()
}
$("add").onclick = () => openEditor();
$("form").onsubmit = e => {
  e.preventDefault();
  let r = {
    date: $("date").value,
    hours: +$("hours").value,
    questions: +$("questions").value,
    cards: +$("cards").value
  };
  if (!valid(r)) {
    showFormError("Dados inválidos. Confira a data e os valores.");
    return
  }
  let error = dailyError(state.entries.filter((_, i) => i !== editing).concat(r), r.date);
  if (error) {
    showFormError(error);
    return
  }
  if (editing === null) state.entries.push(r); else state.entries[editing] = r;
  let saved = persist();
  $("editor").close();
  render();
  if (saved) toast("Estudo salvo.")
};
function valid(r) {
  return r && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && !isNaN(new Date(r.date + "T12:00:00")) && localDate(new Date(r.date + "T12:00:00")) === r.date && ["hours", "questions", "cards"].every(k => typeof r[k] === "number" && Number.isFinite(r[k]) && r[k] >= 0) && r.hours <= 24 && Number.isInteger(r.questions) && Number.isInteger(r.cards)
}
const dailyLimits = {
  hours: 24,
  questions: 10000,
  cards: 10000
};
function dailyError(entries, onlyDate = null) {
  let days = { };
  for (let r of entries) {
    if (onlyDate && r.date !== onlyDate) continue;
    let t = days[r.date] || (days[r.date] = {
      hours: 0,
      questions: 0,
      cards: 0
    });
    for (let k of Object.keys(dailyLimits)) {
      t[k] += r[k];
      if (t[k] > dailyLimits[k] + 1e-9) {
        let label = {
          hours: "24 horas",
          questions: "10.000 questões",
          cards: "10.000 flashcards"
        } [k];
        return "O limite diário de " + label + " seria ultrapassado em " + r.date.split("-").reverse().join("/") + "."
      }
    }
  }
  return "";
}
function showFormError(message) {
  $("formError").textContent = message;
  $("formError").hidden = !message
}
$("form").oninput = () => {
  let r = {
    date: $("date").value,
    hours: Number($("hours").value),
    questions: Number($("questions").value),
    cards: Number($("cards").value)
  };
  showFormError(valid(r) ? dailyError(state.entries.filter((_, i) => i !== editing).concat(r), r.date): "");
};
document.querySelectorAll("[data-close]").forEach(b => b.onclick = () => b.closest("dialog").close());
$("theme").onclick = () => {
  $("color").value = state.color;
  $("accentColor").value = state.accent;
  $("mode").value = state.mode || "light";
  $("themes").showModal()
};
$("mode").onchange = () => {
  $("color").value = $("mode").value === "dark" ? "#100d18": "#e8d7f6"
};
$("themeform").onsubmit = e => {
  e.preventDefault();
  state.color = $("color").value;
  state.accent = $("accentColor").value;
  state.mode = $("mode").value;
  persist();
  $("themes").close();
  render()
};
$("range").onchange = () => render();
new ResizeObserver(() => draw(chartData)).observe($("plots"));
state = normalize(state);
setupExtras();
setupCharts();
setupDay();
render();

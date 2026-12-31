function defaults() {
  return {
    entries: [],
    color: "#e8d7f6",
    mode: "light",
    accent: "#7141ac",
    pageSize: 20,
    maps: Object.fromEntries(indicators.map(i => [i.key, {
      limit: i.limit,
      color: i.color,
      style: "edges",
      columns: 52
    }]))
  }
}
const hex = v => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
function normalize(data) {
  let d = defaults();
  if (!data || typeof data !== "object") return d;
  if (Array.isArray(data.entries)) d.entries = data.entries.filter(valid);
  if (hex(data.color)) d.color = data.color;
  if (["light", "dark"].includes(data.mode)) d.mode = data.mode;
  if ([10, 20, 30, 40, 50, 60, 70, 80, 90, 100].includes(data.pageSize)) d.pageSize = data.pageSize;
  if (hex(data.accent)) d.accent = data.accent;
  for (let i of indicators) {
    let m = data.maps?.[i.key];
    if (!m) continue;
    let max = i.key === "hours" ? 24: 10000;
    if (Number.isFinite(m.limit) && m.limit >= 4 && m.limit <= max) d.maps[i.key].limit = m.limit;
    let cols = m.columns ?? data.columns;
    if (Number.isInteger(cols) && cols >= 10 && cols <= 52) d.maps[i.key].columns = cols;
    if (hex(m.color)) d.maps[i.key].color = m.color;
    if (["all", "edges", "none"].includes(m.style)) d.maps[i.key].style = m.style;
  }
  return d;
}
function mix(a, b, t) {
  return "#" + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("")
}
function ink(c) {
  let v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  return v[0] * .299 + v[1] * .587 + v[2] * .114 > 145 ? "#17121e": "#ffffff"
}
function luminance(c) {
  return[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92: ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0)
}
function accentText(c, dark) {
  let bg = dark ? "#24202d": "#fbf9fd", target = dark ? "#ffffff": "#17121e", v = c;
  for (let i = 0; i < 20; i++) {
    let a = luminance(v), b = luminance(bg);
    if ((Math.max(a, b) + .05) / (Math.min(a, b) + .05) >= 4.5) return v;
    v = mix(v, target, .15)
  }
  return target
}
const weekdays = ["S", "T", "Q", "Q", "S", "S", "D"];
function setupExtras() {
  setupHeatTips();
  $("heatmaps").onclick = e => {
    let btn = e.target.closest("[data-config]");
    if (!btn) return;
    let panel = btn.nextElementSibling, open = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!open));
    panel.inert = open;
    btn.closest(".mapsettings").classList.toggle("open", !open);
  };
  $("heatmaps").oninput = e => {
    let el = e.target;
    if (el.dataset.setting !== "columns") return;
    el.parentElement.querySelector(".rangevalue").textContent = el.value;
  };
  $("heatmaps").onchange = e => {
    let el = e.target, k = el.dataset.setting, group = el.closest("[data-map]");
    if (!k || !group) return;
    let m = state.maps[group.dataset.map];
    if (!m) return;
    if (k === "limit") {
      let n = Number(el.value);
      if (!Number.isFinite(n) || n < 4 || n > (group.dataset.map === "hours" ? 24: 10000)) {
        el.value = m.limit;
        toast("O limite deve estar entre 4 e " + (group.dataset.map === "hours" ? 24: 10000) + ".");
        return
      }
      m.limit = n
    }
    if (k === "color" && hex(el.value)) m.color = el.value;
    if (k === "columns") m.columns = Math.max(10, Math.min(52, Math.round(Number(el.value))));
    if (k === "style" && ["all", "edges", "none"].includes(el.value)) m.style = el.value;
    persist();
    render();
    let replacement = $("heatmaps").querySelector('[data-map="' + group.dataset.map + '"] [data-setting="' + k + '"]');
    replacement?.focus({
      preventScroll: true
    });
  };
  $("pageSize").oninput = () => {
    $("sizeLabel").textContent = $("pageSize").value
  };
  $("pageSize").onchange = () => {
    state.pageSize = Number($("pageSize").value);
    page = 1;
    persist();
    render()
  };
  $("prev").onclick = () => {
    page--;
    render()
  };
  $("next").onclick = () => {
    page++;
    render()
  };
  let stage = 0;
  function showClear(n) {
    stage = n;
    $("confirmTitle").textContent = n === 1 ? "Excluir todos os dados?": "Confirmar exclusão definitiva";
    $("confirmText").textContent = n === 1 ? "Todos os registros e preferências serão apagados.": "Esta ação não pode ser desfeita. Deseja excluir tudo agora?";
    $("confirmClear").textContent = n === 1 ? "Continuar": "Excluir definitivamente";
    $("confirmDialog").showModal()
  }
  $("clear").onclick = () => showClear(1);
  $("cancelClear").onclick = () => {
    $("confirmDialog").close();
    stage = 0
  };
  $("confirmDialog").oncancel = () => {
    stage = 0
  };
  $("confirmClear").onclick = () => {
    $("confirmDialog").close();
    if (stage === 1) {
      showClear(2);
      return
    }
    if (stage === 2) {
      state = defaults();
      page = 1;
      persist();
      render();
      toast("Dados excluídos e preferências restauradas.")
    }
    stage = 0
  };
  $("export").onclick = () => {
    let data = JSON.stringify({
      format: "estooldos-backup",
      version: 2,
      config: {
        color: state.color,
        mode: state.mode,
        accent: state.accent,
        pageSize: state.pageSize,
        maps: state.maps
      },
      entries: state.entries
    }, null, 2);
    let url = URL.createObjectURL(new Blob([data], {
      type: "text/plain;charset=utf-8"
    })), a = document.createElement("a");
    a.href = url;
    a.download = "esTooLdos.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  $("import").onclick = () => $("file").click();
  $("file").onchange = async() => {
    let f = $("file").files[0];
    if (!f) return;
    try {
      let data = parseBackup(await f.text());
      let error = dailyError(state.entries.concat(data.entries));
      if (error) {
        toast("Importação recusada. " + error);
        return
      }
      if (data.config) {
        let entries = state.entries.concat(data.entries);
        state = {
          ...data.config,
          entries
        }
      }
      else state.entries.push(...data.entries);
      page = 1;
      let saved = persist();
      render();
      if (saved) toast(data.entries.length + " registros importados." + (data.config ? " Configurações restauradas.": ""));
    } catch (e) {
      toast("Arquivo inválido. Use um backup esTooLdos ou o formato data;horas;questoes;flashcards.")
    }
    finally {
      $("file").value = ""
    }
  };
}
function parseBackup(text) {
  let raw = text.replace(/^\uFEFF/, "").trim();
  if (raw.startsWith("{")) {
    let obj = JSON.parse(raw);
    if (obj.format !== "estooldos-backup" || obj.version !== 2 || !Array.isArray(obj.entries) || !obj.entries.every(valid) || !obj.config || typeof obj.config !== "object") throw Error();
    return {
      entries: obj.entries,
      config: normalize({
        ...obj.config,
        entries: []
      })
    };
  }
  let lines = raw.split(/\r?\n/);
  if (lines[0].trim().toLowerCase() === "data;horas;questoes;flashcards") lines.shift();
  let entries = lines.filter(l => l.trim()).map(l => {
    let[date, h, q, c, ...extra] = l.trim().split(";");
    if (extra.length || [h, q, c].some(v => v === undefined || v.trim() === "")) throw Error();
    let r = {
      date,
      hours: Number(h.replace(",", ".")),
      questions: Number(q),
      cards: Number(c)
    };
    if (!valid(r)) throw Error();
    return r;
  });
  if (!entries.length) throw Error();
  return {
    entries,
    config: null
  };
}

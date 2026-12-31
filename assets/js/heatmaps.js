let heatDays = { };
const limits = {
  hours: 24,
  questions: 10000,
  cards: 10000
};
const infoIcon = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01" stroke-linecap="round"/></svg>';
function renderHeat(by) {
  heatDays = by;
  let container = $("heatmaps"), open = Array.from(container.querySelectorAll(".mapsettings.open")).map(el => el.dataset.map);
  let positions = Array.from(container.querySelectorAll(".heatwrap")).map(el => ({
    left: el.scrollLeft,
    end: el.scrollWidth - el.clientWidth - el.scrollLeft < 4
  }));
  container.innerHTML = indicators.map(ind => {
    let m = state.maps[ind.key], now = new Date(), first = shift(now, - ((m.columns - 1) * 7 + ((now.getDay() + 6) % 7)));
    let cells = "", months = "", last = "", zero = state.mode === "dark" ? "#514b59": "#eeeaf2";
    let shades = [0, .35, .55, .78, 1].map(t => mix(zero, m.color, t));
    let vars = shades.map((c, i) => "--shade" + i + ":" + c + ";--text" + i + ":" + ink(c)).join(";");
    vars += ";--subtle:" + mix(zero, "#ffffff", .48) + ";--map-color:" + m.color + ";--columns:" + m.columns;
    for (let w = 0; w < m.columns; w++) {
      let d = shift(first, w * 7);
      for (let j = 0; j < 7; j++) {
        let day = shift(d, j), date = localDate(day), v = by[date]?.[ind.key] || 0, l = heatLevel(v, m.limit);
        let month = day.getMonth();
        if (month !== last && !months.includes('grid-column:' + (w + 1) + '"')) {
          let md = localDate(new Date(day.getFullYear(), month, 1));
          months += '<button type="button" class="monthname" data-day="' + md + '" style="grid-column:' + (w + 1) + '">' + day.toLocaleDateString("pt-BR", {
            month: "short"
          }).replace(".", "") + '</button>';
          last = month
        }
        cells += '<span tabindex="' + (w === m.columns - 1 && j === 0 ? 0: -1) + '" role="button" class="cell shade' + l + '" data-day="' + date + '" aria-label="' + date + '">' + (m.style === "all" ? weekdays[j]: "") + '</span>';
      }
    }
    let edges = m.style === "edges" ? '<div class="daylabels">' + weekdays.map(x => '<span>' + x + '</span>').join("") + '</div>': "";
    let labels = ["0", ">0", ">" + fmt(m.limit / 4), ">" + fmt(m.limit / 2), fmt(m.limit) + "+"];
    let isOpen = open.includes(ind.key), id = "panel-" + ind.key;
    return '<div class="heatgroup" style="' + vars + '"><div class="heathead"><h3>' + ind.label + '</h3><div class="mapsettings ' + (isOpen ? "open": "") + '" data-map="' + ind.key + '"><button type="button" class="configbutton" data-config aria-expanded="' + isOpen + '" aria-controls="' + id + '">Configurar <span aria-hidden="true"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m5 8 5 5 5-5" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button><div id="' + id + '" class="configpanel" ' + (isOpen ? "": "inert") + '><div class="mapfields"><label class="limitlabel">Limite da cor máxima <span class="info"><button type="button" data-info aria-label="Informações sobre o limite">' + infoIcon + '</button><span class="info-text" role="note">O limite mínimo é 4. A intensidade aumenta gradualmente conforme o valor se aproxima do limite escolhido. Tons claros representam valores menores e tons fortes representam valores próximos ao limite. Zero indica ausência de atividade.</span></span><input data-setting="limit" type="number" min="4" max="' + limits[ind.key] + '" step="any" value="' + m.limit + '"></label><label>Cor do mapa<input data-setting="color" type="color" value="' + m.color + '"></label><label>Iniciais dos dias<select data-setting="style"><option value="all" ' + (m.style === "all" ? "selected": "") + '>Em cada quadrado</option><option value="edges" ' + (m.style === "edges" ? "selected": "") + '>Nas extremidades</option><option value="none" ' + (m.style === "none" ? "selected": "") + '>Sem iniciais</option></select></label><label class="maprange">Colunas <span class="rangevalue">' + m.columns + '</span><input data-setting="columns" type="range" min="10" max="52" step="1" value="' + m.columns + '"></label></div></div></div></div><div class="heatwrap"><div class="heatline">' + edges + '<div class="heatbody"><div class="monthlabels">' + months + '</div><div class="heatgrid">' + cells + '</div></div>' + edges + '</div></div><div class="legend"><span>Menos</span>' + labels.map((l, i) => '<span class="legenditem"><i class="shade' + i + '"></i>' + l + '</span>').join("") + '<span>Mais</span></div></div>';
  }).join("");
  container.querySelectorAll(".heatwrap").forEach((el, i) => {
    let p = positions[i];
    el.tabIndex = 0;
    el.setAttribute("aria-label", "Mapa de " + indicators[i].label);
    el.scrollLeft = !p || p.end ? el.scrollWidth: p.left
  });
}
function setupHeatTips() {
  let root = $("heatmaps"), tip = $("heatTip"), active = null;
  function hide() {
    tip.hidden = true;
    active = null
  }
  function show(el) {
    if (!el || !el.dataset.day) return hide();
    active = el;
    let date = el.dataset.day, d = new Date(date + "T12:00:00"), v = heatDays[date] || {
      hours: 0,
      questions: 0,
      cards: 0
    };
    tip.innerHTML = '<strong>' + d.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    }) + '</strong><span>' + fmt(v.hours) + ' h · ' + fmt(v.cards) + ' flashcards · ' + fmt(v.questions) + ' questões</span>';
    tip.hidden = false;
    let r = el.getBoundingClientRect(), b = tip.getBoundingClientRect();
    tip.style.left = Math.max(8, Math.min(innerWidth - b.width - 8, r.left + r.width / 2 - b.width / 2)) + "px";
    tip.style.top = Math.max(8, r.top - b.height - 8) + "px";
  }
  root.addEventListener("pointerover", e => {
    let el = e.target.closest("[data-day]");
    if (el && el !== active) show(el)
  });
  root.addEventListener("pointerout", e => {
    if (active && (!e.relatedTarget || !active.contains(e.relatedTarget))) hide()
  });
  root.addEventListener("focusin", e => show(e.target.closest("[data-day]")));
  root.addEventListener("focusout", hide);
  root.addEventListener("click", e => {
    let cell = e.target.closest(".heatgrid .cell");
    if (cell) {
      hide();
      openDay(cell.dataset.day)
    }
  });
  root.addEventListener("keydown", e => {
    let cell = e.target.closest(".heatgrid .cell");
    if (!cell) return;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      let cells = Array.from(cell.parentElement.querySelectorAll(".cell")), i = cells.indexOf(cell);
      let delta = {
        ArrowLeft: -7,
        ArrowRight: 7,
        ArrowUp: -1,
        ArrowDown: 1
      } [e.key] || 0;
      let next = e.key === "Home" ? 0: e.key === "End" ? cells.length - 1: Math.max(0, Math.min(cells.length - 1, i + delta));
      cell.tabIndex = -1;
      cells[next].tabIndex = 0;
      cells[next].focus();
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      hide();
      openDay(cell.dataset.day)
    }
  });
  window.addEventListener("scroll", hide, true);
  window.addEventListener("resize", () => {
    hide();
    root.querySelectorAll(".heatwrap").forEach(el => {
      el.scrollLeft = el.scrollWidth
    });
  });
}

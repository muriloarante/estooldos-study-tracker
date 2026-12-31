let chartData = { }, chartPoints = [], chartHover = null;
function niceStep(raw) {
  let power = 10 ** Math.floor(Math.log10(raw || 1));
  return[1, 2, 5, 10].map(n => n * power).find(n => n >= raw) || power * 10
}
function chartLength() {
  let value = $("range").value;
  if (value !== "year") return Math.max(1, Number(value) || 7);
  let d = new Date();
  return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 86400000) + 1;
}
function draw(by) {
  chartData = by;
  chartPoints = [];
  let n = chartLength();
  if (!$("plots").children.length) {
    $("plots").innerHTML = indicators.map((ind, i) => '<div class="plotgroup"><h3>' + ind.label + '</h3><div class="plotbox"><canvas id="canvas' + i + '"></canvas></div></div>').join("")
  }
  indicators.forEach((ind, index) => {
    let c = $("canvas" + index), box = c.getBoundingClientRect(), ratio = devicePixelRatio || 1;
    if (!box.width || !box.height) return;
    c.width = Math.max(1, box.width * ratio);
    c.height = Math.max(1, box.height * ratio);
    let g = c.getContext("2d");
    g.scale(ratio, ratio);
    let w = box.width, h = box.height, p = 48, base = h - 28;
    let arr = Array.from({
      length: n
    }, (_, i) => {
      let date = localDate(shift(new Date(), i - n + 1));
      return {
        date,
        value: by[date]?.[ind.key] || 0
      }
    });
    let max = Math.max(1, ...arr.map(r => r.value)), step = Math.max(ind.unit ? 0.25: 1, niceStep(max / 4)), top = step * 4;
    let dark = state.mode === "dark", muted = dark ? "#bcb5ca": "#70697e";
    g.font = "11px system-ui";
    g.fillStyle = muted;
    g.strokeStyle = dark ? "#40394c": "#e7e0ed";
    g.lineWidth = 1;
    for (let j = 0; j <= 4; j++) {
      let y = base - j * (base - 16) / 4;
      g.beginPath();
      g.moveTo(p, y);
      g.lineTo(w - 12, y);
      g.stroke();
      g.fillText(fmt(j * step) + (ind.unit ? " h": ""), 2, y + 4)
    }
    let points = arr.map((r, i) => ({
      ...r,
      x: n === 1 ? p: p + i * (w - p - 12) / (n - 1),
      y: base - r.value / top * (base - 16)
    }));
    chartPoints[index] = points;
    g.strokeStyle = state.maps[ind.key].color;
    g.lineWidth = 2.5;
    g.beginPath();
    points.forEach((r, i) => {
      i ? g.lineTo(r.x, r.y): g.moveTo(r.x, r.y)
    });
    g.stroke();
    if (n <= 90 || n === 1) {
      g.fillStyle = state.maps[ind.key].color;
      points.forEach(r => {
        g.beginPath();
        g.arc(r.x, r.y, 2, 0, Math.PI * 2);
        g.fill()
      })
    }
    if (chartHover && chartHover.index === index && points[chartHover.i]) {
      let r = points[chartHover.i];
      g.beginPath();
      g.arc(r.x, r.y, 6, 0, Math.PI * 2);
      g.fillStyle = state.maps[ind.key].color;
      g.fill();
      g.strokeStyle = "#ffffff";
      g.lineWidth = 2;
      g.stroke();
    }
    for (let i = 0; i < n; i += Math.max(1, Math.ceil(n / 6))) {
      g.fillStyle = muted;
      g.fillText(points[i].date.slice(8) + "/" + points[i].date.slice(5, 7), points[i].x, base + 19)
    }
  });
}
function setupCharts() {
  let plots = $("plots"), tip = $("chartTip");
  function hide() {
    if (chartHover) {
      chartHover = null;
      draw(chartData)
    }
    tip.hidden = true
  }
  plots.onpointermove = e => {
    let id = e.target.id?.match(/^canvas([0-2])$/);
    if (!id) {
      hide();
      return
    }
    let index = Number(id[1]), rect = e.target.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top;
    let best = -1, distance = 14;
    (chartPoints[index] || []).forEach((p, i) => {
      let d = Math.hypot(p.x - x, p.y - y);
      if (d < distance) {
        distance = d;
        best = i
      }
    });
    if (best < 0) {
      hide();
      return
    }
    if (!chartHover || chartHover.index !== index || chartHover.i !== best) {
      chartHover = {
        index,
        i: best
      };
      draw(chartData)
    }
    let point = chartPoints[index][best], ind = indicators[index], date = new Date(point.date + "T12:00:00");
    tip.innerHTML = '<strong>' + date.toLocaleDateString("pt-BR") + '</strong><span>' + ind.label + ': ' + fmt(point.value) + (ind.unit ? " h": "") + '</span>';
    tip.hidden = false;
    let box = tip.getBoundingClientRect();
    tip.style.left = Math.max(8, Math.min(innerWidth - box.width - 8, rect.left + point.x - box.width / 2)) + "px";
    tip.style.top = Math.max(8, rect.top + point.y - box.height - 12) + "px";
  };
  plots.onpointerleave = hide;
  plots.onpointerdown = plots.onpointermove;
  window.addEventListener("scroll", hide, true);
  window.addEventListener("resize", hide);
  document.addEventListener?.("pointerdown", e => {
    if (!plots.contains(e.target)) hide()
  });
  $("range").onchange = () => {
    hide();
    render()
  };
}

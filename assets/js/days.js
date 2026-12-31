let dayDate = null;
function setupDay() {
  $("closeDay").onclick = () => $("dayDialog").close();
  $("dayDialog").onclose = () => {
    dayDate = null
  };
  $("addDay").onclick = () => openEditor(null, dayDate);
}
function openDay(date) {
  dayDate = date;
  renderDay();
  $("dayDialog").showModal();
}
function renderDay() {
  if (!dayDate) return;
  let d = new Date(dayDate + "T12:00:00"), list = state.entries.map((r, i) => ({
    ...r,
    i
  })).filter(r => r.date === dayDate), t = totals(list);
  $("dayTitle").textContent = d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });
  $("dayTotals").textContent = fmt(t.hours) + " h · " + fmt(t.questions) + " questões · " + fmt(t.cards) + " flashcards";
  let rows = $("dayRecords");
  rows.replaceChildren();
  if (!list.length) {
    rows.innerHTML = '<p class="empty">Nenhum registro neste dia.</p>';
    return
  }
  list.forEach(r => {
    let el = document.createElement("div");
    el.className = "record";
    let info = document.createElement("span");
    info.textContent = fmt(r.hours) + " h · " + fmt(r.questions) + " questões · " + fmt(r.cards) + " flashcards";
    let actions = document.createElement("div");
    actions.className = "actions";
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
      actions.append(b);
    }
    el.append(info, actions);
    rows.append(el);
  });
}

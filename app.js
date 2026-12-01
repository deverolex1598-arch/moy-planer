const DAYS = ["Пн","Вт","Ср","Чт","Пт","Сб","Вс"];
const FULL = ["Понедельник","Вторник","Среда","Четверг","Пятница","Суббота","Воскресенье"];

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

let state, tab = "home", selectedDay = (new Date().getDay() + 6) % 7, weekOffset = 0, editing = null;

const today = new Date();
const monday = d => {
  let x = new Date(d);
  x.setHours(0,0,0,0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
};
let weekStart = monday(today);

function dateKey(d) {
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0,10);
}
function dateFor(i) {
  let d = new Date(weekStart);
  d.setDate(d.getDate() + i + weekOffset * 7);
  return d;
}

function normalizeState(data) {
  const s = data && typeof data === "object" ? data : {};
  s.tasks = Array.isArray(s.tasks) ? s.tasks : [];
  s.dailyHabits = Array.isArray(s.dailyHabits) ? s.dailyHabits : [];
  s.weeklyHabits = Array.isArray(s.weeklyHabits) ? s.weeklyHabits : [];
  s.notes = Array.isArray(s.notes) ? s.notes : [];
  s.archive = Array.isArray(s.archive) ? s.archive : [];
  s.quotes = Array.isArray(s.quotes) ? s.quotes : [];
  s.theme = s.theme === "pink" ? "rose" : (s.theme || "soft");
  s.customTheme = s.customTheme && typeof s.customTheme === "object" ? s.customTheme : {};
  s.reminder = s.reminder || "20:00";
  s.reminderEnabled = Boolean(s.reminderEnabled);
  s.dailyHabits.forEach(h => {
    if (!Array.isArray(h.done)) h.done = Array(7).fill(false);
    while (h.done.length < 7) h.done.push(false);
  });
  return s;
}

function save() {
  localStorage.setItem("softPlanner", JSON.stringify(state));
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"'"
  }[c]));
}

function quote() {
  const quotes = Array.isArray(state?.quotes) ? state.quotes : [];
  const q = quotes.length ? quotes[Math.floor(Math.random() * quotes.length)] : "";
  const box = $("#quoteBox");
  if (box) box.textContent = q || "Маленькие шаги тоже важны ♡";
}

function applyTheme() {
  const defaults = THEME_PALETTES.soft;
  const key = state.theme || "soft";
  let t = THEME_PALETTES[key] || defaults;
  if (key === "custom") {
    const c = state.customTheme || {};
    t = [...defaults];
    t[0] = c.bg || defaults[0];
    t[1] = c.card || defaults[1];
    t[5] = c.accent || defaults[5];
  }
  ["--bg","--card","--surface2","--ink","--muted","--accent","--soft","--rose","--lav"].forEach((name,i) => document.documentElement.style.setProperty(name,t[i]));
  document.body.className = key === "dark" ? "theme-dark" : "";
}

const THEME_PALETTES={"soft":["#f7f4ef","#fffdfa","#f0ebe4","#27352f","#839087","#7f9b8d","#d8e4dc","#e8c8c2","#ded8eb"],"sage":["#edf3ee","#fbfdfb","#e2ebe4","#283b31","#7b8d80","#6f9a80","#d5e6d9","#e9d3cb","#dce6df"],"sand":["#f4eee4","#fffdf8","#ece3d6","#3c342b","#928574","#a58b68","#e8dcc8","#e8c9b9","#e3d8c9"],"lavender":["#f1eef7","#fffefe","#e8e3f0","#342d43","#8c849b","#9585b2","#e2dced","#e8d6df","#ddd5eb"],"rose":["#fff0f3","#fffafb","#f8e2e8","#49313d","#9a7e8a","#d58ca8","#f4d5e0","#e9b7c9","#ead9e7"],"dark":["#202a27","#2b3733","#35433d","#f2f3ee","#aab7ae","#91b49e","#40594b","#75564f","#51465f"],"ocean":["#eaf2f7","#fbfdff","#dce9f0","#263b4a","#718596","#5b91b5","#d4e6f1","#e4c7bd","#d5ddea"],"sky":["#edf6fb","#ffffff","#e0eff8","#263b50","#7b8ea4","#6d9fc8","#d8ebf7","#f0d9d0","#dce5f2"],"mint":["#eaf5f0","#fbfffd","#dceee5","#263e34","#718d80","#579a7a","#cfe8da","#e8d6c9","#d9e8df"],"peach":["#fff1e8","#fffaf6","#f6e2d6","#49362d","#9b8376","#d28d6b","#f2d7c8","#e9c1b2","#eadbd4"],"cocoa":["#eee7df","#fbf8f4","#e2d7cb","#3d3029","#8d7b70","#9b745c","#e5d3c4","#d9b9aa","#d7c9bc"],"graphite":["#e9ecef","#fcfcfd","#dde2e7","#303942","#7d8791","#6d8499","#d4dce4","#d9c7c5","#d3d5df"],"cherry":["#f8edf0","#fffafb","#efdae1","#472e39","#967986","#b45f7a","#ead0da","#e4b7c7","#e2d5e5"],"olive":["#f0f2e8","#fdfdf8","#e4e8d8","#3a402e","#858b73","#87965b","#dce3c9","#e4d3bd","#d9ddce"]};
const THEME_LABELS={"soft":"Эстетичная","sage":"Мятная","sand":"Песочная","lavender":"Лавандовая","rose":"Розовая","dark":"Тёмная","ocean":"Океан","sky":"Небо","mint":"Свежая мята","peach":"Персиковая","cocoa":"Какао","graphite":"Графит","cherry":"Вишнёвая","olive":"Оливковая"};

function openSettings() {
  tab = "settings";
  const swatches = Object.entries(THEME_PALETTES).map(([key,p]) => `<button class="theme-swatch ${state.theme===key?"selected":""}" data-theme="${key}" style="background:${p[0]};color:${key==="dark"?"#fff":"#27352f"}"><span>${THEME_LABELS[key]}${state.theme===key?" ✓":""}</span></button>`).join("");
  const custom = state.customTheme || {};
  $("#view").innerHTML = section("Настройки оформления","Готовые темы · 14 вариантов") +
    `<div class="card"><div class="theme-options">${swatches}</div><h3>Своя палитра</h3><div class="custom-colors"><label>Фон<input id="customBg" type="color" value="${custom.bg||"#f7f4ef"}"></label><label>Карточки<input id="customCard" type="color" value="${custom.card||"#fffdfa"}"></label><label>Акцент<input id="customAccent" type="color" value="${custom.accent||"#7f9b8d"}"></label></div><button class="primary" id="applyCustomTheme">Применить свои цвета</button></div>`;
}

function dayTasks(day) {
  return state.tasks.filter(t => t.day === day && !t.archived);
}

function pct(done,total) {
  return total ? Math.round(done / total * 100) : 0;
}

function render() {
  if (!state) return;
  applyTheme();
  $("#todayLabel").textContent = today.toLocaleDateString("ru-RU", {
    weekday:"long", day:"numeric", month:"long", year:"numeric"
  });
  $$("#tabs button").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  let v = $("#view");
  if (tab === "settings") openSettings(); else ({home, week, habits, notes, archive, stats}[tab] || home)(v);
}

function section(title, sub = "") {
  return `<div class="row between"><div><h2>${title}</h2>${sub ? `<div class="sub">${sub}</div>` : ""}</div></div>`;
}

function progress(n) {
  return `<div class="progress"><i style="width:${Math.max(0,Math.min(100,n))}%"></i></div>`;
}

function home(v) {
  const h = state.dailyHabits.reduce((n,x) => n + (x.done[selectedDay] ? 1 : 0), 0);
  const total = state.dailyHabits.length;
  const todayNotes = state.notes.filter(n => Number(n.day ?? selectedDay) === selectedDay && !n.archived);
  const weekTasks = DAYS.map((day,i) => {
    const items = dayTasks(i);
    return `<div class="week-task-day"><div class="row between"><b>${day}</b><button class="mini" data-day="${i}">${i===selectedDay?"Выбран":"Выбрать"}</button></div>${taskList(items)}</div>`;
  }).join("");
  v.innerHTML = section("Главная","Твой день — в твоём ритме") +
    `<div class="card home-progress"><div class="row between"><div><div class="muted">Привычки за сегодня</div><div class="big">${h} из ${total}</div></div>${donut(h,total,"выполнено сегодня")}</div></div>
    <div class="card"><div class="row between"><h3>Привычки на сегодня · ${DAYS[selectedDay]}</h3><button class="mini" data-go="habits">Все привычки</button></div>${state.dailyHabits.map(x => habitRow(x,selectedDay)).join("") || '<div class="empty">Добавь первую привычку ♡</div>'}</div>
    <div class="card"><div class="row between"><h3>Задачи на неделю</h3><button class="mini" data-go="week">Открыть неделю</button></div><div class="home-week">${weekTasks}</div><button class="primary" data-add="task" data-add-day="${selectedDay}">＋ Добавить задачу</button></div>
    <div class="card"><div class="row between"><h3>Выбранный день</h3><span class="muted">${FULL[selectedDay]}</span></div>${dayPicker()}</div>
    <div class="card"><div class="row between"><div><h3>Заметки на выбранный день</h3><div class="muted">${FULL[selectedDay]}</div></div><button class="mini" data-add="note">＋ Заметка</button></div>
    ${todayNotes.map(n => `<div class="note-preview"><b>${escapeHtml(n.title || "Заметка")}</b><p>${escapeHtml(n.text)}</p><button class="mini" data-edit-note="${n.id}">Изменить</button></div>`).join("") || '<div class="empty">На этот день заметок пока нет ♡</div>'}</div>
    <div class="quick-add"><button class="primary" data-add="task">＋ Задача</button><button class="ghost" data-add="habit">＋ Привычка</button><button class="ghost" data-add="note">＋ Заметка</button></div>`;
}
function dayPicker() {
  return `<div class="daygrid">${DAYS.map


((d,i) =>
    `<button class="day ${i===selectedDay?"selected":""} ${dayTasks(i).length?"has":""}" data-day="${i}">${d}<strong>${dateFor(i).getDate()}</strong></button>`
  ).join("")}</div>`;
}

function habitRow(h,day) {
  return `<div class="item"><button class="check ${h.done[day]?"on":""}" data-habit="${h.id}" data-day="${day}">${h.done[day]?"✓":""}</button><span class="itemtext">${escapeHtml(h.name)}</span><button class="mini" data-edit-habit="${h.id}">⋯</button></div>`;
}

function taskList(items) {
  return items.length ? items.map(t =>
    `<div class="item ${t.done?"done":""}"><button class="check ${t.done?"on":""}" data-task="${t.id}">${t.done?"✓":""}</button><span class="itemtext">${escapeHtml(t.title)}</span><button class="mini" data-edit-task="${t.id}">✎</button><button class="mini" data-archive-task="${t.id}">▣</button></div>`
  ).join("") : `<div class="empty">Пока нет задач. Добавь первую ♡</div>`;
}

function week(v) {
  const d = dateFor(selectedDay);
  const tasks = dayTasks(selectedDay);
  const completed = tasks.filter(t => t.done).length;
  v.innerHTML = section("План недели","Выбери день, чтобы увидеть только его задачи") +
    `<div class="weeknav"><button class="ghost" data-week="-1">‹</button><b>${dateFor(0).toLocaleDateString("ru-RU",{day:"numeric",month:"short"})} — ${dateFor(6).toLocaleDateString("ru-RU",{day:"numeric",month:"short"})}</b><button class="ghost" data-week="1">›</button></div>
    <div class="card"><h3>Выбери день</h3>${dayPicker()}</div>
    <div class="card"><div class="row between"><div><h3>${FULL[selectedDay]}, ${d.getDate()} ${d.toLocaleDateString("ru-RU",{month:"long"})}</h3><div class="muted">${completed} из ${tasks.length} задач выполнено</div></div><button class="primary" data-add="task" data-add-day="${selectedDay}">＋ Добавить</button></div>${taskList(tasks)}</div>`;
}function habits(v) {
  v.innerHTML = section("Мои привычки","Формируй полезные привычки маленькими шагами") +
    `<div class="card"><div class="row between"><h3>Ежедневные привычки</h3><button class="primary" data-add="habit">＋ Добавить</button></div>
    ${state.dailyHabits.map(h => `<div class="item"><span class="itemtext">${escapeHtml(h.name)}</span><button class="mini" data-edit-habit="${h.id}">✎</button><button class="mini" data-delete-habit="${h.id}">×</button></div>`).join("") || `<div class="empty">Добавь первую привычку ♡</div>`}</div>
    <div class="card"><h3>Отметки за неделю</h3>${state.dailyHabits.map(h => `<div class="habitweek"><b>${escapeHtml(h.name)}</b><div class="habitdays">${DAYS.map((d,i) => `<button class="check ${h.done[i]?"on":""}" data-habit="${h.id}" data-day="${i}">${h.done[i]?"✓":d[0]}</button>`).join("")}</div></div>`).join("")}</div>`;
}

function notes(v) {
  const items = state.notes.filter(n => Number(n.day ?? selectedDay) === selectedDay && !n.archived);
  v.innerHTML = section("Заметки","Выбери день — и увидишь его записи") +
    `<div class="card"><h3>День</h3>${dayPicker()}<button class="primary" data-add="note">＋ Новая заметка</button></div>
    ${items.map(n => `<div class="card"><div class="row between"><h3>${escapeHtml(n.title || "Без названия")}</h3><button class="mini" data-edit-note="${n.id}">✎</button></div><p>${escapeHtml(n.text)}</p><button class="mini" data-delete-note="${n.id}">Удалить</button></div>`).join("") || `<div class="empty">На ${FULL[selectedDay].toLowerCase()} пока нет заметок ♡</div>`}`;
}
function archive(v) {
  v.innerHTML = section("Архив","Завершённые и отложенные задачи") +
    (state.archive.length ? state.archive.map(t => `<div class="card"><div class="itemtext">${escapeHtml(t.title)}</div><button class="mini" data-restore="${t.id}">Вернуть</button><button class="mini" data-delete-archive="${t.id}">Удалить</button></div>`).join("") : `<div class="empty">Архив пока пуст ♡</div>`);
}

function donut(done,total,label) {
  const value = pct(done,total);
  return `<div class="donut-wrap"><div class="donut" style="--donut-value:${value}%"><div class="donut-center"><strong>${value}%</strong><span>${done}/${total}</span></div></div><div>${label}</div></div>`;
}

function stats(v) {
  const tasks = state.tasks.filter(t => !t.archived);
  const taskDone = tasks.filter(t => t.done).length;
  const habitTotal = state.dailyHabits.length * 7;
  const habitDone = state.dailyHabits.reduce((n,h) => n + h.done.filter(Boolean).length,0);
  v.innerHTML = section("Мой прогресс","Каждый маленький шаг имеет значение") +
    `<div class="card"><h3>Выполнение задач</h3><div class="progress-charts">${donut(taskDone,tasks.length,"Задачи")}</div></div>
    <div class="card"><h3>Привычки за неделю</h3><div class="progress-charts">${donut(habitDone,habitTotal,"Привычки")}</div></div>
    <div class="card"><div class="row between"><span>Выполнено задач</span><b>${taskDone} из ${tasks.length}</b></div>${progress(pct(taskDone,tasks.length))}</div>`;
}

function openEditor(type,item = {}) {
  editing = {type,id:item.id};
  const form = $("#editForm");
  form.innerHTML = "";
  const fields = {
    task: `<label>Название задачи<input name="title" required value="${escapeHtml(item.title || "")}"></label><label>День<select name="day">${DAYS.map((d,i) => `<option value="${i}" ${Number(item.day ?? selectedDay)===i?"selected":""}>${d}</option>`).join("")}</select></label>`,
    habit: `<label>Название привычки<input name="name" required value="${escapeHtml(item.name || "")}"></label>`,
    note: `<label>Заголовок<input name="title" value="${escapeHtml(item.title || "")}"></label><label>Текст<textarea name="text" rows="5">${escapeHtml(item.text || "")}</textarea></label>`
  };
  form.innerHTML = (fields[type] || "") + `<div class="form-actions"><button type="button" class="ghost" id="cancelEdit">Отмена</button><button type="submit" class="primary" id="saveEdit">Сохранить</button></div>`;
  $("#editDialog").showModal();
}

function closeEditor() {
  editing = null;
  const dialog = $("#editDialog");
  if (dialog?.open) dialog.close();
}

function byId(list,id) {
  return list.find(x => String(x.id) === String(id));
}

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2,7);
}

function handleAdd(type,day = selectedDay) {
  if (type === "task") openEditor("task",{day});
  else if (type === "habit") openEditor("habit");
  else if (type === "note") openEditor("note");
}


document.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;

  if (b.dataset.tab) {
    tab = b.dataset.tab;
    render();
    return;
  }

  if (b.dataset.go) {
    tab = b.dataset.go;
    render();
    return;
  }

  if (b.dataset.day !== undefined) {
    selectedDay = Number(b.dataset.day);
    render();
    return;
  }

  if (b.dataset.week) {
    weekOffset += Number(b.dataset.week);
    render();
    return;
  }

  if (b.dataset.add) {
    handleAdd(b.dataset.add, Number(b.dataset.addDay ?? selectedDay));
    return;
  }

  if (b.id === "cancelEdit") {
    closeEditor();
    return;
  }

  if (b.dataset.habit) {
    const h = byId(state.dailyHabits,b.dataset.habit);
    const day = Number(b.dataset.day ?? selectedDay);
    if (h) {
      h.done[day] = !h.done[day];
      save();
      render();
    }
    return;
  }

  if (b.dataset.task) {
    const t = byId(state.tasks,b.dataset.task);
    if (t) {
      t.done = !t.done;
      save();
      render();
    }
    return;
  }

  if (b.dataset.editTask) {
    const t = byId(state.tasks,b.dataset.editTask);
    if (t) openEditor("task",t);
    return;
  }

  if (b.dataset.editHabit) {
    const h = byId(state.dailyHabits,b.dataset.editHabit);
    if (h) openEditor("habit",h);
    return;
  }

  if (b.dataset.editNote) {
    const n = byId(state.notes,b.dataset.editNote);
    if (n) openEditor("note",n);
    return;
  }

  if (b.dataset.archiveTask) {
    const t = byId(state.tasks,b.dataset.archiveTask);
    if (t) {
      state.tasks = state.tasks.filter(x => x.id !== t.id);
      state.archive.push({...t,archived:true});
      save();
      render();
    }
    return;
  }

  if (b.dataset.deleteHabit) {
    state.dailyHabits = state.dailyHabits.filter(x => String(x.id) !== b.dataset.deleteHabit);
    save();
    render();
    return;
  }

  if (b.dataset.deleteNote) {
    state.notes = state.notes.filter(x => String(x.id) !== b.dataset.deleteNote);
    save();
    render();
    return;
  }

  if (b.dataset.restore) {
    const t = byId(state.archive,b.dataset.restore);
    if (t) {
      state.archive = state.archive.filter(x => x.id !== t.id);
      delete t.archived;
      state.tasks.push(t);
      save();
      render();
    }
    return;
  }

  if (b.dataset.deleteArchive) {
    state.archive = state.archive.filter(x => String(x.id) !== b.dataset.deleteArchive);
    save();
    render();
    return;
  }
});

document.addEventListener("submit", e => {
  if (e.target.id !== "editForm") return;
  e.preventDefault();

  if (!editing || e.submitter?.id !== "saveEdit") {
    closeEditor();
    return;
  }

  const data = new FormData(e.target);
  const values = Object.fromEntries(data.entries());
  const {type,id} = editing;

  if (type === "task") {
    if (id) {
      const t = byId(state.tasks,id);
      if (t) Object.assign(t,values,{day:Number(values.day)});
    } else {
      state.tasks.push({
        id:newId(),
        title:values.title,
        day:Number(values.day),
        done:false
      });
    }
  }

  if (type === "habit") {
    if (id) {
      const h = byId(state.dailyHabits,id);
      if (h) h.name = values.name;
    } else {
      state.dailyHabits.push({
        id:newId(),
        name:values.name,
        done:Array(7).fill(false)
      });
    }
  }

  if (type === "note") {
    if (id) {
      const n = byId(state.notes,id);
      if (n) Object.assign(n,values);
    } else {
      state.notes.unshift({
        id:newId(),
        title:values.title,
        text:values.text,
        day:selectedDay, createdAt:new Date().toISOString()
      });
    }
  }

  save();
  closeEditor();
  render();
});

$("#editDialog")?.addEventListener("close", () => {
  editing = null;
});

$("#quoteBtn")?.addEventListener("click", quote);

function init() {
  const saved = localStorage.getItem("softPlanner");
  if (saved) {
    try {
      state = normalizeState(JSON.parse(saved));
      quote();
    } catch (e) {
      state = normalizeState({});
    }
    render();
  } else {
    fetch("seed.json")


.then(r => r.ok ? r.json() : {})
      .then(data => {
        state = normalizeState(data);
        quote();
        save();
        render();
      })
      .catch(() => {
        state = normalizeState({});
        quote();
        save();
        render();
      });
  }
}

$("#settingsBtn")?.addEventListener("click", openSettings);
$("#quoteBtn")?.addEventListener("dblclick", openSettings);

document.addEventListener("click", e => {
  const b = e.target.closest("[data-theme]");
  if (b) {
    state.theme = b.dataset.theme;
    save(); applyTheme(); openSettings();
    return;
  }
  if (e.target.closest("#applyCustomTheme")) {
    const bg=$("#customBg")?.value, card=$("#customCard")?.value, accent=$("#customAccent")?.value;
    if (!bg || !card || !accent) return;
    state.customTheme={bg,card,accent}; state.theme="custom";
    save(); applyTheme(); openSettings();
  }
});

init();

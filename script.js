const STORAGE_KEY = "daily-mood-tracker:v1";

const MOODS = {
  happy: { label: "Happy", emoji: "😊", theme: "happy" },
  neutral: { label: "Neutral", emoji: "😐", theme: "neutral" },
  sad: { label: "Sad", emoji: "😔", theme: "sad" },
};

function getTodayKey() {
  // Local date (YYYY-MM-DD)
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory(history) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
}

function upsertTodayMood(history, moodKey) {
  const today = getTodayKey();
  const idx = history.findIndex((h) => h.date === today);
  const entry = { date: today, mood: moodKey };

  if (idx === -1) {
    return [entry, ...history];
  }

  const next = history.slice();
  next[idx] = entry;

  // Keep most-recent (today) at top
  if (idx !== 0) {
    next.splice(idx, 1);
    next.unshift(entry);
  }

  return next;
}

function formatDate(yyyyMmDd) {
  const [y, m, d] = yyyyMmDd.split("-").map((x) => Number(x));
  const date = new Date(y, (m || 1) - 1, d || 1);
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function setTheme(moodKey) {
  const mood = MOODS[moodKey];
  document.body.dataset.theme = mood ? mood.theme : "neutral";
}

function setPressedState(moodKey) {
  document.querySelectorAll(".mood-btn").forEach((btn) => {
    const isPressed = btn.dataset.mood === moodKey;
    btn.setAttribute("aria-pressed", String(isPressed));
  });
}

function render(history) {
  const list = document.getElementById("historyList");
  const empty = document.getElementById("emptyState");
  const todayLine = document.getElementById("todayLine");

  list.innerHTML = "";

  if (!history.length) {
    empty.hidden = false;
    todayLine.textContent = `Today (${formatDate(getTodayKey())}): no mood selected yet.`;
    setPressedState(null);
    setTheme("neutral");
    return;
  }

  empty.hidden = true;

  const today = getTodayKey();
  const todayEntry = history.find((h) => h.date === today);
  if (todayEntry && MOODS[todayEntry.mood]) {
    const m = MOODS[todayEntry.mood];
    todayLine.textContent = `Today (${formatDate(today)}): ${m.label}.`;
    setPressedState(todayEntry.mood);
    setTheme(todayEntry.mood);
  } else {
    todayLine.textContent = `Today (${formatDate(today)}): no mood selected yet.`;
    setPressedState(null);
    setTheme("neutral");
  }

  for (const entry of history) {
    const mood = MOODS[entry.mood] || { label: entry.mood, emoji: "❓" };

    const li = document.createElement("li");
    li.className = "history-item";

    const left = document.createElement("div");
    left.className = "history-left";

    const badge = document.createElement("div");
    badge.className = "badge";
    const emoji = document.createElement("span");
    emoji.textContent = mood.emoji;
    emoji.setAttribute("aria-hidden", "true");
    badge.appendChild(emoji);

    const text = document.createElement("div");

    const date = document.createElement("div");
    date.className = "date";
    date.textContent = formatDate(entry.date);

    const moodLine = document.createElement("div");
    moodLine.className = "mood";
    moodLine.textContent = mood.label;

    text.appendChild(date);
    text.appendChild(moodLine);

    left.appendChild(badge);
    left.appendChild(text);

    const right = document.createElement("div");
    right.className = "mood";
    right.textContent = entry.date === today ? "(today)" : "";

    li.appendChild(left);
    li.appendChild(right);

    list.appendChild(li);
  }
}

function showConfirmation(message) {
  const el = document.getElementById("confirmation");
  el.textContent = message;
  el.hidden = false;

  window.clearTimeout(showConfirmation._t);
  showConfirmation._t = window.setTimeout(() => {
    el.hidden = true;
  }, 2200);
}

function main() {
  let history = loadHistory();
  render(history);

  document.querySelectorAll(".mood-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const moodKey = btn.dataset.mood;
      if (!MOODS[moodKey]) return;

      const before = history.find((h) => h.date === getTodayKey());
      const isUpdate = Boolean(before);

      history = upsertTodayMood(history, moodKey);
      saveHistory(history);
      render(history);

      const label = MOODS[moodKey].label;
      showConfirmation(
        isUpdate
          ? `Updated today’s mood to ${label}.`
          : `Saved today’s mood as ${label}.`
      );
    });
  });

  document.getElementById("clearHistory").addEventListener("click", () => {
    history = [];
    saveHistory(history);
    render(history);
    showConfirmation("Cleared mood history.");
  });
}

document.addEventListener("DOMContentLoaded", main);

const namesInput = document.getElementById("names");
const modeRadios = document.querySelectorAll('input[name="mode"]');
const teamCountInput = document.getElementById("team-count");
const membersPerTeamInput = document.getElementById("members-per-team");
const useRepresentativesInput = document.getElementById("use-representatives");
const representativesPerTeamInput = document.getElementById(
  "representatives-per-team"
);
const divideBtn = document.getElementById("divide-btn");
const exportBtn = document.getElementById("export-btn");
const resultsContainer = document.getElementById("results");
const messageBox = document.getElementById("message");

let lastResult = null;
const MESSAGE_BASE_CLASSES =
  "rounded-2xl border px-5 py-3 text-sm font-semibold shadow-sm transition-all duration-200 max-w-xl";

modeRadios.forEach((radio) => {
  radio.addEventListener("change", () => {
    const isTeamsMode = radio.value === "teams";
    if (isTeamsMode && radio.checked) {
      teamCountInput.disabled = false;
      membersPerTeamInput.disabled = true;
      teamCountInput.focus();
    } else if (!isTeamsMode && radio.checked) {
      teamCountInput.disabled = true;
      membersPerTeamInput.disabled = false;
      membersPerTeamInput.focus();
    }
  });
});

useRepresentativesInput.addEventListener("change", () => {
  representativesPerTeamInput.disabled = !useRepresentativesInput.checked;
});

divideBtn.addEventListener("click", () => {
  clearMessage();

  const names = parseNames(namesInput.value);
  if (!names.length) {
    return showMessage("Masukkan minimal satu nama.", "error");
  }

  const selectedMode = getSelectedMode();
  const useRepresentatives = useRepresentativesInput.checked;
  const representativesPerTeam = useRepresentatives
    ? parseInt(representativesPerTeamInput.value, 10)
    : 0;

  if (
    useRepresentatives &&
    (!representativesPerTeam || representativesPerTeam < 1)
  ) {
    return showMessage(
      "Jumlah perwakilan per tim harus lebih dari nol.",
      "error"
    );
  }

  let teamCount = 0;
  if (selectedMode === "teams") {
    teamCount = parseInt(teamCountInput.value, 10);
    if (!teamCount || teamCount < 1) {
      return showMessage("Jumlah tim harus lebih dari nol.", "error");
    }
    if (teamCount > names.length) {
      return showMessage(
        "Jumlah tim melebihi jumlah anggota. Kurangi jumlah tim.",
        "error"
      );
    }
  } else {
    const membersPerTeam = parseInt(membersPerTeamInput.value, 10);
    if (!membersPerTeam || membersPerTeam < 1) {
      return showMessage(
        "Jumlah anggota per tim harus lebih dari nol.",
        "error"
      );
    }
    teamCount = Math.ceil(names.length / membersPerTeam);
    if (teamCount < 1) {
      return showMessage(
        "Tidak dapat membuat tim dengan pengaturan tersebut.",
        "error"
      );
    }
  }

  const shuffledNames = shuffle([...names]);
  const teams = distributeMembers(shuffledNames, teamCount);

  if (useRepresentatives) {
    const hasInsufficientMembers = teams.some(
      (team) => team.length < representativesPerTeam
    );
    if (hasInsufficientMembers) {
      return showMessage(
        "Jumlah perwakilan per tim melebihi jumlah anggota di salah satu tim.",
        "error"
      );
    }
  }

  lastResult = { teams, useRepresentatives, representativesPerTeam };
  renderResults(lastResult);
  exportBtn.disabled = false;
  showMessage("Kelompok berhasil dibentuk!", "success");
});

exportBtn.addEventListener("click", () => {
  if (!lastResult) {
    return;
  }

  const csvContent = buildCsv(lastResult);
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `kelompok-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
});

function parseNames(inputText) {
  return inputText
    .split(/\r?\n/)
    .map((name) => name.trim())
    .filter(Boolean);
}

function getSelectedMode() {
  const active = [...modeRadios].find((radio) => radio.checked);
  return active ? active.value : "teams";
}

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function distributeMembers(members, teamCount) {
  const teams = Array.from({ length: teamCount }, () => []);
  members.forEach((member, index) => {
    teams[index % teamCount].push(member);
  });
  return teams;
}

function renderResults({ teams, useRepresentatives, representativesPerTeam }) {
  resultsContainer.innerHTML = "";

  if (!teams.length) {
    return;
  }

  if (useRepresentatives && representativesPerTeam > 0) {
    const representativesSection = document.createElement("div");
    representativesSection.className =
      "rounded-3xl border border-indigo-200 bg-indigo-50/60 p-6 shadow-inner shadow-indigo-100";

    const representativesHeading = document.createElement("h2");
    representativesHeading.textContent = "Perwakilan";
    representativesHeading.className =
      "mb-4 text-center font-display text-lg font-semibold uppercase tracking-[0.35em] text-indigo-600";
    representativesSection.appendChild(representativesHeading);

    const representativesWrap = document.createElement("div");
    representativesWrap.className =
      "flex flex-wrap items-center justify-center gap-3 text-indigo-700";

    teams.forEach((team) => {
      const reps = team.slice(0, representativesPerTeam);
      reps.forEach((rep) => {
        const badge = document.createElement("span");
        badge.textContent = rep;
        badge.className =
          "inline-flex items-center rounded-2xl border border-indigo-300 bg-white px-4 py-2 text-sm font-semibold shadow-sm shadow-indigo-200";
        representativesWrap.appendChild(badge);
      });
    });

    representativesSection.appendChild(representativesWrap);
    resultsContainer.appendChild(representativesSection);
  }

  const teamsWrap = document.createElement("div");
  teamsWrap.className =
    "grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4";

  teams.forEach((team, index) => {
    const card = document.createElement("div");
    card.className =
      "flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-glow shadow-slate-200/40 transition hover:-translate-y-0.5 hover:shadow-slate-300/60";

    const heading = document.createElement("h3");
    heading.textContent = `Tim ${index + 1}`;
    heading.className =
      "font-display text-lg font-semibold text-indigo-600 drop-shadow-sm";

    card.appendChild(heading);
    const list = document.createElement("ul");
    list.className = "flex flex-col gap-2";

    team.forEach((member, memberIndex) => {
      const item = document.createElement("li");
      item.textContent = member;
      item.className =
        "rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 shadow-inner shadow-slate-200";
      if (useRepresentatives && memberIndex < representativesPerTeam) {
        item.classList.add(
          "border-indigo-300",
          "bg-indigo-50",
          "text-indigo-700",
          "font-semibold",
          "shadow",
          "shadow-indigo-100"
        );
      }
      list.appendChild(item);
    });

    card.appendChild(list);
    teamsWrap.appendChild(card);
  });

  resultsContainer.appendChild(teamsWrap);
}

function buildCsv({ teams, useRepresentatives, representativesPerTeam }) {
  if (!teams.length) {
    return "";
  }

  const maxMembers = Math.max(...teams.map((team) => team.length));

  const rows = teams.map((team, index) => {
    const row = [`tim ${index + 1}`, ...team];
    while (row.length < maxMembers + 1) {
      row.push("");
    }
    return row;
  });

  return rows.map((cols) => cols.map(escapeForCsv).join(",")).join("\n");
}

function escapeForCsv(value) {
  const needsWrap = /[",\n]/.test(value);
  const escaped = value.replace(/"/g, '""');
  return needsWrap ? `"${escaped}"` : escaped;
}

function showMessage(text, type = "info") {
  const colorClasses =
    type === "error"
      ? "border-rose-200 bg-rose-50 text-rose-600 shadow-rose-100"
      : "border-emerald-200 bg-emerald-50 text-emerald-600 shadow-emerald-100";
  messageBox.className = `${MESSAGE_BASE_CLASSES} ${colorClasses}`;
  messageBox.textContent = text;
}

function clearMessage() {
  messageBox.className = "hidden";
  messageBox.textContent = "";
}

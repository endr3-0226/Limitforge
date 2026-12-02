
const STORAGE_KEY = "limitforge_projects";

let projects = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

const projectList = document.getElementById("projectList");
const projectCount = document.getElementById("projectCount");
const checkpointCount = document.getElementById("checkpointCount");

function saveProjects() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  renderProjects();
}

function renderProjects() {
  projectCount.textContent = projects.length;

  checkpointCount.textContent = projects.reduce(
    (total, project) => total + project.checkpoints.length, 0
  );

  if (projects.length === 0) {
    projectList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">◇</div>
        <h3>No projects yet</h3>
        <p>Create your first project to get started.</p>
      </div>`;
    return;
  }

  projectList.innerHTML = projects.map(project => `
    <article class="stat-card project-card">
      <h3>${escapeHTML(project.name)}</h3>
      <p>${escapeHTML(project.goal || "No project description yet.")}</p>
      <button class="primary-btn" onclick="openProject('${project.id}')">
        Open Project
      </button>
    </article>
  `).join("");
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

document.getElementById("newProjectBtn").addEventListener("click", () => {
  const name = prompt("Project name:");
  if (!name || !name.trim()) return;

  const goal = prompt("What is this project about?") || "";

  projects.push({
    id: crypto.randomUUID(),
    name: name.trim(),
    goal: goal.trim(),
    notes: [],
    checkpoints: [],
    createdAt: new Date().toISOString()
  });

  saveProjects();
});

function openProject(id) {
  const project = projects.find(item => item.id === id);
  if (!project) return;

  const action = prompt(
    `PROJECT: ${project.name}\n\n` +
    `1 - Add context note\n` +
    `2 - Add checkpoint\n` +
    `3 - Generate Context Bridge\n` +
    `4 - Delete project\n\nEnter a number:`
  );

  if (action === "1") {
    const note = prompt("Enter your context note:");
    if (note && note.trim()) {
      project.notes.push(note.trim());
      saveProjects();
      alert("Context note saved.");
    }
  }

  if (action === "2") {
    const checkpoint = prompt("What progress have you made?");
    if (checkpoint && checkpoint.trim()) {
      project.checkpoints.push({
        text: checkpoint.trim(),
        date: new Date().toISOString()
      });
      saveProjects();
      alert("Checkpoint saved.");
    }
  }

  if (action === "3") {
    const latest = project.checkpoints.at(-1);

    const bridge = [
      "CONTINUE THIS PROJECT",
      `Project: ${project.name}`,
      `Goal: ${project.goal}`,
      "",
      "CONTEXT NOTES:",
      ...project.notes.map(note => "- " + note),
      "",
      "LATEST CHECKPOINT:",
      latest ? latest.text : "No checkpoint yet.",
      "",
      "INSTRUCTIONS:",
      "Continue from the latest checkpoint.",
      "Respect existing decisions and project requirements.",
      "Explain the next steps clearly."
    ].join("\n");

    navigator.clipboard.writeText(bridge)
      .then(() => alert("Context Bridge copied!"))
      .catch(() => prompt("Copy your Context Bridge:", bridge));
  }

  if (action === "4") {
    if (confirm("Delete this project permanently?")) {
      projects = projects.filter(item => item.id !== id);
      saveProjects();
    }
  }
}

document.getElementById("settingsBtn").addEventListener("click", () => {
  const choice = confirm("Export a backup of all LIMITFORGE projects?");
  if (!choice) return;

  const backup = new Blob(
    [JSON.stringify(projects, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(backup);
  const link = document.createElement("a");
  link.href = url;
  link.download = "limitforge-backup.json";
  link.click();
  URL.revokeObjectURL(url);
});

renderProjects();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(console.error);
  });
}

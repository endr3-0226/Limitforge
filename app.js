
const STORAGE_KEY = "limitforge_projects";

let projects = [];

try {
  projects = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  if (!Array.isArray(projects)) projects = [];
} catch {
  projects = [];
}

const projectList = document.getElementById("projectList");
const projectCount = document.getElementById("projectCount");
const checkpointCount = document.getElementById("checkpointCount");

const helpModal = document.getElementById("helpModal");
const helpTitle = document.getElementById("helpTitle");
const helpContent = document.getElementById("helpContent");

let helpCallback = null;

function saveProjects() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  renderProjects();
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

// HELP CENTER

const guides = {
  welcome: {
    title: "Welcome to LIMITFORGE",
    content: `
      <h3>Your personal AI workspace</h3>
      <p>LIMITFORGE helps you organize projects and transfer their
      context between AI services.</p>
      <div class="tip">
        <strong>Getting started</strong>
        <ol>
          <li>Create a project.</li>
          <li>Add context notes.</li>
          <li>Save checkpoints as you progress.</li>
          <li>Generate a Context Bridge when continuing elsewhere.</li>
        </ol>
      </div>
      <p>Your projects are stored locally in this browser.
      Export backups regularly.</p>
    `
  },

  note: {
    title: "Add Context Note",
    content: `
      <h3>What is a Context Note?</h3>
      <p>It stores important information about your project,
      such as device details, requirements, decisions and limitations.</p>
      <div class="tip">
        <strong>Example:</strong>
        <p>Target device: Tecno Pova 5 Pro 5G.</p>
        <p>Module type: KernelSU Next.</p>
        <p>Compatibility: Android 12 and above.</p>
      </div>
      <p>Use this for information you want the next AI to know.</p>
    `
  },

  checkpoint: {
    title: "Add Checkpoint",
    content: `
      <h3>Save your progress</h3>
      <p>A checkpoint records what you have completed and
      what needs to happen next.</p>
      <div class="tip">
        <strong>Example:</strong>
        <p>Completed: Created module structure.</p>
        <p>Pending: Test installation and compatibility.</p>
        <p>Next: Review installation logs.</p>
      </div>
      <p>Save a new checkpoint whenever you reach an important milestone.</p>
    `
  },

  bridge: {
    title: "Context Bridge",
    content: `
      <h3>Continue your project with another AI</h3>
      <p>Context Bridge combines your project goal, notes
      and latest checkpoint into one prompt.</p>
      <div class="tip">
        <strong>How to use it:</strong>
        <ol>
          <li>Generate the Context Bridge.</li>
          <li>Copy the generated text.</li>
          <li>Open ChatGPT, DeepSeek or Gemini.</li>
          <li>Paste the text into a new conversation.</li>
        </ol>
      </div>
      <p><strong>Remember:</strong> It does not automatically
      transfer conversations or switch AI providers.</p>
    `
  },

  delete: {
    title: "Delete Project",
    content: `
      <h3>Remove a project</h3>
      <p>This permanently removes the selected project
      and its notes and checkpoints from this browser.</p>
      <div class="tip">
        Export a backup first if you might need this project later.
      </div>
    `
  },

  connections: {
    title: "AI Connections",
    content: `
      <h3>Use your preferred AI service</h3>
      <p>These shortcuts open the official websites of:</p>
      <ul>
        <li>ChatGPT</li>
        <li>DeepSeek</li>
        <li>Gemini</li>
      </ul>
      <p>Use Context Bridge to transfer project information
      manually between them.</p>
    `
  }
};

function showHelp(type, callback = null) {
  const guide = guides[type] || guides.welcome;

  helpTitle.textContent = guide.title;
  helpContent.innerHTML = guide.content;
  helpCallback = callback;

  helpModal.classList.remove("hidden");
}

function closeHelp() {
  helpModal.classList.add("hidden");

  const callback = helpCallback;
  helpCallback = null;

  if (callback) callback();
}

document.getElementById("helpBtn").addEventListener("click", () => {
  showHelp("welcome");
});

document.getElementById("quickGuideBtn").addEventListener("click", () => {
  showHelp("welcome");
});

document.getElementById("closeHelpBtn").addEventListener("click", closeHelp);
document.getElementById("helpDoneBtn").addEventListener("click", closeHelp);

document.querySelectorAll("[data-help]").forEach(button => {
  button.addEventListener("click", () => {
    showHelp(button.dataset.help);
  });
});

// PROJECT MANAGER

function renderProjects() {
  projectCount.textContent = projects.length;

  checkpointCount.textContent = projects.reduce(
    (total, project) =>
      total + (project.checkpoints || []).length,
    0
  );

  if (!projects.length) {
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
      <button class="primary-btn" data-open-project="${escapeHTML(project.id)}">
        Open Project
      </button>
    </article>
  `).join("");

  projectList.querySelectorAll("[data-open-project]").forEach(button => {
    button.addEventListener("click", () => {
      openProject(button.dataset.openProject);
    });
  });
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
  alert("Project created successfully!");
});

function openProject(id) {
  const project = projects.find(item => item.id === id);
  if (!project) return;

  const action = prompt(
    `PROJECT: ${project.name}\n\n` +
    `1 - Add context note\n` +
    `2 - Add checkpoint\n` +
    `3 - Generate Context Bridge\n` +
    `4 - Delete project\n\n` +
    `Choose an option (1-4):`
  );

  if (action === "1") {
    showHelp("note", () => {
      const note = prompt(
        "Enter your context note:\n\nExample: Target device: Tecno Pova 5 Pro 5G."
      );

      if (note && note.trim()) {
        project.notes = project.notes || [];
        project.notes.push(note.trim());
        saveProjects();
        alert("Context note saved!");
      }
    });
  }

  else if (action === "2") {
    showHelp("checkpoint", () => {
      const checkpoint = prompt(
        "What progress have you made?\n\nExample: Completed project structure. Next: test compatibility."
      );

      if (checkpoint && checkpoint.trim()) {
        project.checkpoints = project.checkpoints || [];

        project.checkpoints.push({
          text: checkpoint.trim(),
          date: new Date().toISOString()
        });

        saveProjects();
        alert("Checkpoint saved!");
      }
    });
  }

  else if (action === "3") {
    showHelp("bridge", () => generateBridge(project));
  }

  else if (action === "4") {
    showHelp("delete", () => {
      if (confirm(`Permanently delete "${project.name}"?`)) {
        projects = projects.filter(item => item.id !== id);
        saveProjects();
        alert("Project deleted.");
      }
    });
  }
}

function generateBridge(project) {
  const latest = (project.checkpoints || []).at(-1);

  const bridge = [
    "CONTINUE THIS PROJECT",
    `Project: ${project.name}`,
    `Goal: ${project.goal}`,
    "",
    "CONTEXT NOTES:",
    ...(project.notes || []).map(note => "- " + note),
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
    .then(() => alert("Context Bridge copied! Paste it into your chosen AI."))
    .catch(() => prompt("Copy your Context Bridge:", bridge));
}

// BACKUP EXPORT

document.getElementById("settingsBtn").addEventListener("click", () => {
  const choice = confirm(
    "Download a backup of all your LIMITFORGE projects?"
  );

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

// OFFLINE SUPPORT

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(console.error);
  });
}

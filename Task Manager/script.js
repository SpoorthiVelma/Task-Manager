console.log("JS loaded");

const taskForm = document.getElementById("taskForm");
const titleInput = document.getElementById("title");
const descriptionInput = document.getElementById("description");
const dueDateInput = document.getElementById("dueDate");

const taskList = document.querySelector(".tasks-section");
const filterButtons = document.querySelectorAll(".filters-card button");

let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
let activeFilter = "all";
let editTaskId = null;

/* Safety check */
if (!taskForm || !titleInput || !dueDateInput || !taskList) {
  console.error("❌ Required HTML elements missing");
}

/* Notifications */
if ("Notification" in window && Notification.permission !== "granted") {
  Notification.requestPermission();
}

function saveTasks() {
  localStorage.setItem("tasks", JSON.stringify(tasks));
}

/* Render tasks */
function renderTasks() {
  taskList.innerHTML = "";

  let filteredTasks = tasks;
  if (activeFilter === "completed") {
    filteredTasks = tasks.filter(t => t.status === "completed");
  } else if (activeFilter === "pending") {
    filteredTasks = tasks.filter(t => t.status === "pending");
  }

  if (filteredTasks.length === 0) {
    taskList.innerHTML = `<p style="color:#9CA3AF">No tasks found.</p>`;
    return;
  }

  filteredTasks.forEach(task => {
    const div = document.createElement("div");
    div.className = `task-card ${task.status === "completed" ? "completed" : ""}`;

    div.innerHTML = `
      <div class="task-header">
        <h3>${task.title}</h3>
        <span class="status ${task.status}">${task.status}</span>
      </div>
      <p>${task.description || ""}</p>
      <small>Due: ${task.dueDate}</small>
      <br><br>
      <button class="toggle-btn">${task.status === "pending" ? "Mark Completed" : "Mark Pending"}</button>
      <button class="edit-btn">Edit</button>
      <button class="delete-btn">Delete</button>
    `;

    div.querySelector(".toggle-btn").onclick = () => {
      task.status = task.status === "pending" ? "completed" : "pending";
      saveTasks();
      renderTasks();
    };

    div.querySelector(".edit-btn").onclick = () => {
      titleInput.value = task.title;
      descriptionInput.value = task.description;
      dueDateInput.value = task.dueDate;
      editTaskId = task.id;
    };

    div.querySelector(".delete-btn").onclick = () => {
      tasks = tasks.filter(t => t.id !== task.id);
      saveTasks();
      renderTasks();
    };

    taskList.appendChild(div);
  });
}

/* ADD / UPDATE TASK */
console.log("SUBMIT editTaskId =", editTaskId);

taskForm.addEventListener("submit", e => {
  e.preventDefault();

  const title = titleInput.value.trim();
  const dueDate = dueDateInput.value;

  if (!title || !dueDate) return;

  if (editTaskId !== null) {
    const task = tasks.find(t => t.id === editTaskId);
    if (!task) return;

    task.title = title;
    task.description = descriptionInput.value.trim();
    task.dueDate = dueDate;

    task.notified24 = false;
    task.notified1 = false;

    editTaskId = null; 
  } else {
    tasks.push({
      id: Date.now(),
      title,
      description: descriptionInput.value.trim(),
      dueDate,
      status: "pending",
      notified24: false,
      notified1: false
    });
  }
  saveTasks();
  renderTasks();
  taskForm.reset();
});

/* Filters */
filterButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    filterButtons.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilter = btn.textContent.toLowerCase();
    renderTasks();
  });
});

/* 🔔 Reminder checker */
setInterval(() => {
  if (!("Notification" in window) || Notification.permission !== "granted") return;

  const now = new Date();

  tasks.forEach(task => {
    if (task.status !== "pending") return;

    const due = new Date(task.dueDate);
    const diffHours = (due - now) / (1000 * 60 * 60);

    // 24 hours before
    if (diffHours <= 24 && diffHours > 23 && !task.notified24) {
      new Notification("Task Reminder", {
        body: `${task.title} is due in 24 hours`
      });
      task.notified24 = true;
      saveTasks();
    }

    // 1 hour before
    if (diffHours <= 1 && diffHours > 0 && !task.notified1) {
      new Notification("Task Reminder", {
        body: `${task.title} is due in 1 hour`
      });
      task.notified1 = true;
      saveTasks();
    }
  });
}, 60000);

/* Initial render */
renderTasks();
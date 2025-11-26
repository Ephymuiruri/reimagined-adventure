/**
 * Main application entry point
 * 
 * Execution flow:
 * 1. Initialize database
 * 2. Once ready, initialize the projects view
 * 3. Set up event listeners (FAB button, etc.)
 * 
 * Why this order matters: We must wait for the database to be ready
 * before trying to read from it. This is asynchronous programming.
 */

import { initDatabase } from "./db.js";
import { initProjectsView,addProject } from "./projects.js";

// Global database reference
// This will be set once database initializes
let db = null;

// Initialize application
initDatabase()
  .then((database) => {
    // Store database reference for use throughout the app
    db = database;
    
    // Initialize the main view
    initProjectsView(db);
  
    setupUI();
  })
  .catch((error) => {
    console.error("Failed to initialize app:", error);
    document.getElementById("body").innerHTML = `
      <div class="empty-state">
        <h2>Failed to Initialize</h2>
        <p>Please refresh the page or check browser console</p>
      </div>
    `;
  });

/**
 * Set up Floating Action Button
 * This will eventually open a form to add new projects/tasks
 */
function setupUI() {
  const openBtn = document.getElementById("openProjectModalBtn");
  const modal = document.getElementById("project-modal");
  const form = document.getElementById("newProjectForm");
  const cancelBtn = document.getElementById("cancelProjectBtn");

  openBtn?.addEventListener("click", () => openModal(modal));
  cancelBtn?.addEventListener("click", () => closeModal(modal));
  
  modal?.addEventListener("click", (e)=>{
    if (e.target === modal) closeModal(modal);
  })

  document.addEventListener("keydown", (e)=>{
    if (e.key === "Escape" && modal?.classList.contains("open")) closeModal(modal);
  });
  
  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!db) return;

    const data = getFormData(form);
    const validationErrors = validateProjectData(data);

    if (validationErrors.length){
      markErrors(form, validationErrors);
      return;
    }
    console.log("adding Project",data);
    addProject(db, data)
      .then(()=>{
        form.reset();
        closeModal(modal);
        initProjectsView(db); // Refresh view to show new project
      })
      .catch((error)=>{
        console.error("Error adding project:", error);
      });
    
  });
}

function openModal(modal) {
  if (!modal) return;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  // Focus first input for accessibility
  const firstInput = modal.querySelector("input[name='title']");
  firstInput?.focus();
}

function closeModal(modal) {
  if (!modal) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

function getFormData(form) {
  const fd = new FormData(form);
  return {
    title: fd.get("title") || "",
    description: fd.get("description") || "",
    dueDate: fd.get("dueDate") ? fd.get("dueDate") : null,
    status: fd.get("status") || "active"
  };
}

function validateProjectData(data) {
  const errors = [];
  if (!data.title.trim()) errors.push({ field: "title" });
  // Future: validate dueDate is >= today
  return errors;
}

function markErrors(form, errors) {
  // Clear previous error styles
  form.querySelectorAll(".input-error").forEach(el => el.classList.remove("input-error"));
  errors.forEach(err => {
    const field = form.querySelector(`[name='${err.field}']`);
    field?.classList.add("input-error");
  });
}

/**
 * Temporary function to test adding projects
 * Remove this once you have a proper form
 */
function addTestProject() {
  if (!db) {
    console.error("Database not initialized");
    return;
  }
  
  const transaction = db.transaction(["items"], "readwrite");
  const objectStore = transaction.objectStore("items");
  
  const newProject = {
    type: "project",
    title: `Test Project ${Date.now()}`,
    description: "This is a test project created by clicking the FAB",
    status: "active",
    createdAt: new Date().toISOString(),
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days from now
  };
  
  const request = objectStore.add(newProject);
  
  request.onsuccess = () => {
    console.log("Test project added successfully");
    // Refresh the view to show the new project
    initProjectsView(db);
  };
  
  request.onerror = (event) => {
    console.error("Error adding test project:", event.target.error);
  };
}

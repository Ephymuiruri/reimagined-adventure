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
// Drill-down helpers for single project view
import {
  fetchProjectDetails,
  renderProjectDetails,
  attachProjectDetailInteractions,
} from "./Categories.js"; // Corrected import statement

export function addProject(db, projectData) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["items"], "readwrite");
    const store = tx.objectStore("items");

    const baseRecord = makeBaseRecord(projectData);

    const req = store.add(baseRecord);

    req.onsuccess = () => resolve(req.result);
    req.onerror = (e) => reject(e.target.error);
  });
}
export function makeBaseRecord(projectData = null) {
  const now = new Date().toISOString();

  return{
    type: projectData?.type || "project",
    title: projectData?.title?.trim() || "New Project",
    description: projectData?.description?.trim() || "",
    dueDate: projectData?.dueDate || null,
    parentId: projectData?.parentId || null,
    
    createdAt: now,
    updatedAt: now,
    status: projectData?.status || "active",
    isDirty: true,
    lastSyncedAt: null,
    sortOrder: 0,        // we'll update later when inserting
    path: "",            // we'll fill it after we know the ID
    deleted: false
  }

}

export function updateProject(db, projectId, updates) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["items"], "readwrite");
    const store = tx.objectStore("items");

    const getReq = store.get(projectId);
    getReq.onsuccess = () => {
      const existing = getReq.result;
      if (!existing) {
        reject(new Error(`Project with ID ${projectId} not found.`));
        return;
      }

      const updatedRecord = {
        ...existing,
        ...updates,
        updatedAt: new Date().toISOString(),
        isDirty: true,
      };

      const putReq = store.put(updatedRecord);
      putReq.onsuccess = () => resolve(updatedRecord);
      putReq.onerror = (event) => reject(event.target.error);
    };

    getReq.onerror = (event) => reject(event.target.error);
  });
}

/**
 * Projects management module
 * 
 * This handles all project-related operations:
 * - Fetching projects from IndexedDB
 * - Rendering projects to the DOM
 * - Handling project interactions
 */

/**
 * Fetch all projects from IndexedDB
 * 
 * How this works:
 * 1. Creates a read-only transaction (prevents accidental modifications)
 * 2. Accesses the "items" object store
 * 3. Uses the "type" index for efficient filtering
 * 4. Returns all items where type === "project"
 * 
 * Trade-off: getAll() loads everything into memory at once
 * Alternative: Use a cursor for large datasets to iterate one-by-one
 */
export function getAllProjects(db) {
  return new Promise((resolve, reject) => {
    // Transaction: A wrapper around database operations that ensures atomicity
    // "readonly" means we're only reading, which is faster and safer
    const transaction = db.transaction(["items"], "readonly");
    const objectStore = transaction.objectStore("items");
    
    // Using an index is faster than filtering all items manually
    // It's like using WHERE in SQL vs filtering in JavaScript
    const index = objectStore.index("type");
    const request = index.getAll("project");

    request.onsuccess = (event) => {
      resolve(event.target.result);
    };

    request.onerror = (event) => {
      reject(`Error fetching projects: ${event.target.error}`);
    };
  });
}

/**
 * Render projects to the DOM
 * 
 * Changes from previous version:
 * - Replaced Unicode arrow (➔) with SVG for better styling control
 * - SVG allows smooth animations, color changes, and transforms
 * - Accessible: Includes aria-hidden since arrow is decorative
 */
function renderProjects(projects,db) {
  const body = document.getElementById("body");
  body.innerHTML = "";
  
  if (projects.length === 0) {
    body.innerHTML = `
      <div class="empty-state">
        <h2>No Projects Yet</h2>
        <p>Click the + button to create your first project</p>
      </div>
    `;
    return;
  }

  projects.forEach((project) => {
    const projectDiv = document.createElement("div");
    projectDiv.className = "project-item";
    const arrow = document.createElement("div");
    arrow.dataset.projectId = project.id;
    projectDiv.innerHTML = `
      <div>
        <h3 class="project-title">${escapeHtml(project.title)}</h3>
        ${project.description ? `<p class="project-desc">${escapeHtml(project.description)}</p>` : ''}
        <div class="project-meta">
          <span class="project-meta-item">
            📅 ${formatDate(project.createdAt)}
          </span>
          ${project.dueDate ? `
            <span class="project-meta-item">
              ⏰ Due ${formatDate(project.dueDate)}
            </span>
          ` : ''}
          ${project.status ? `
            <span class="project-stats">${project.status}</span>
          ` : ''}
        </div>
      </div>
    `;
    arrow.className = "navigation-arrow";
    arrow.innerHTML = `
    <!-- Navigation Arrow with SVG -->
      <div class="navigation-arrow" id="${project.id}" aria-hidden="true">
        <!-- 
          SVG Breakdown:
          - viewBox="0 0 24 24": Coordinate system (24x24 grid)
          - xmlns: Required namespace for SVG elements
          - Path: Draws the arrow shape using commands:
            * M: Move to point
            * L: Line to point
            * Commands: M5,12 (start middle-left) L19,12 (line to middle-right)
                       M12,5 L19,12 L12,19 (draws the arrowhead >)
        -->
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
          <path d="M5 12h14M12 5l7 7-7 7"/>
        </svg>
      </div>
    `;
    arrow.addEventListener("click", () => {
      openProjectDetails(project.id,db);
    });
    
    // Click anywhere on the project item to open details
    projectDiv.addEventListener("click", () => {
      openProjectDetails(project.id,db);
    });    

    // Optional: Add keyboard support for accessibility
    projectDiv.setAttribute("tabindex", "0"); // Makes div keyboard-focusable
    projectDiv.setAttribute("role", "button"); // Screen reader announces as button
    projectDiv.addEventListener("keydown", (e) => {
      // Trigger on Enter or Space (standard button behavior)
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault(); // Prevent page scroll on Space
        openProjectDetails(project.id,db);
      }
    });
    
    body.appendChild(projectDiv);
    projectDiv.appendChild(arrow);
  });

}

/**
 * Security: Escape HTML to prevent XSS attacks
 * 
 * Why this matters: If a user enters "<script>alert('hacked')</script>" as a title,
 * we don't want it to execute. This converts < to &lt; etc.
 * 
 * Learn more: Search "XSS prevention javascript" or read OWASP guidelines
 */
function escapeHtml(unsafe) {
  const div = document.createElement('div');
  div.textContent = unsafe;
  return div.innerHTML;
}

/**
 * Format date for display
 * 
 * Using Intl.DateTimeFormat: Built-in, locale-aware date formatting
 * Alternative: Use a library like date-fns or dayjs for more features
 */
function formatDate(dateString) {
  if (!dateString) return 'N/A';
  
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', { 
    month: 'short', 
    day: 'numeric',
    year: 'numeric'
  }).format(date);
}

/**
 * Navigate to project details
 * Placeholder for now - you'll implement this later
**/
function openProjectDetails(projectId, db) {
  const body = document.getElementById("body");
  if (body) {
    body.innerHTML = '<div class="loading">Loading project…</div>';
  }

  fetchProjectDetails(db, projectId)
    .then((payload) => {
      const refs = renderProjectDetails(payload);
      attachProjectDetailInteractions(refs, payload, {
        db,
        updateProject,
        onBack: () => initProjectsView(db),
        onProjectUpdated: (id) => openProjectDetails(id, db),
      });
    })
    .catch((error) => {
      console.error(`Error fetching project details: ${error}`);
      if (body) {
        body.innerHTML = `
          <div class="empty-state">
            <h2>Unable to load project</h2>
            <p>${error}</p>
            <button class="btn-primary" type="button" data-action="back-to-projects">Back to list</button>
          </div>
        `;
        body.querySelector("[data-action='back-to-projects']")?.addEventListener("click", () => initProjectsView(db));
      }
    });
}

/**
 * Initialize the projects view
 * This is called from main.js after database is ready
 */
export function initProjectsView(db) {
  const body = document.getElementById("body");
  
  // Show loading state
  body.innerHTML = '<div class="loading">Loading projects...</div>';
  
  // Fetch and render projects
  getAllProjects(db)
    .then((projects) => {
      renderProjects(projects,db);
    })
    .catch((error) => {
      console.error(error);
      body.innerHTML = `
        <div class="empty-state">
          <h2>Error Loading Projects</h2>
          <p>${error}</p>
        </div>
      `;
    });
}/**
 * AFter someone clicks on a Singular Project item
*  This function handles opening the project details view
  * Automatically the project Id is used to load project data
  * this includs the categories and the tasks under each 
  * BUt the default is all and thats what we'll start with 
  * Operations:
  * 1. Clear body HTML and show loading state
  * 2. Fetch project details from IndexedDB using projectId
  * 3. Render project details view
  * 4. Set up event listeners for adding tasks, editing project,adding categories of tasks and etc.
  * 
  * Note: This is a placeholder function. Actual implementation will depend
  * on how you want to structure the project details view (modal, new page, etc.)
 */


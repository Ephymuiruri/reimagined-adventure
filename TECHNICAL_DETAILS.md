# Technical Details & Implementation Plan

## Part 1: Technical Overview

This section explains the technical architecture and implementation details of the Task Manager application.

### Architecture
The application is a **Single Page Application (SPA)** built with **Vanilla JavaScript (ES Modules)**, **HTML**, and **CSS**. It uses a **local-first** approach, storing all data in the browser's **IndexedDB**.

### Core Components

1.  **Entry Point (`main.js`)**
    -   Initializes the IndexedDB connection.
    -   Sets up global UI elements (Floating Action Button, Modals).
    -   Loads the initial "Projects List" view.

2.  **Database Layer (`db.js`)**
    -   Wraps `IndexedDB` operations in Promises for easier `async/await` usage.
    -   Manages the `items` object store.
    -   Maintains indexes for efficient querying (e.g., by `type`, `parentId`, `status`).
    -   **Schema**: A single `items` store holds all entity types (`project`, `category`, `task`).
        -   `type`: Discriminator field (`project`, `category`, `task`).
        -   `parentId`: Establishes the hierarchical relationship.

3.  **Project Management (`projects.js`)**
    -   **`initProjectsView(db)`**: Fetches all projects and renders the list.
    -   **`addProject(db, data)`**: Creates a new project record.
    -   **`updateProject(db, id, updates)`**: Updates an existing project.
    -   **`renderProjects(projects, db)`**: Generates the HTML for the project list.

4.  **Project Detail & Drill-Down (`Categories.js`)**
    -   **`fetchProjectDetails(db, projectId)`**: Performs a complex fetch to get:
        -   The Project record.
        -   All Categories linked to the project (`parentId` = `projectId`).
        -   All Tasks, grouped by their Category.
    -   **`renderProjectDetails(payload)`**: Renders the detailed view, including:
        -   Project metadata (header).
        -   Category tabs (filtering).
        -   Task list (filtered by active tab).
        -   Edit form (sidebar).
    -   **`attachProjectDetailInteractions(...)`**: Wires up event listeners for:
        -   Tab switching.
        -   Form submission (Project Edit).
        -   Navigation (Back button).

### Data Flow

1.  **Initialization**: `main.js` waits for `initDatabase()`.
2.  **View Rendering**:
    -   `initProjectsView` calls `getAllProjects` (IndexedDB).
    -   Data is passed to `renderProjects` which updates the DOM.
3.  **Navigation**:
    -   Clicking a project triggers `openProjectDetails`.
    -   `openProjectDetails` calls `fetchProjectDetails` (IndexedDB).
    -   Data is passed to `renderProjectDetails` which replaces the DOM content.
4.  **Updates**:
    -   Forms (e.g., "New Project", "Edit Project") collect data.
    -   Data is validated and sent to `db.js` / `projects.js` helpers.
    -   On success, the view is re-fetched and re-rendered.

### Key Technical Decisions

-   **No Framework**: Uses native DOM APIs for maximum performance and zero build-step dependency (initially).
-   **IndexedDB**: Chosen over `localStorage` for better performance with large datasets and structured querying capabilities.
-   **Dynamic Import/Export**: Uses ES Modules (`import`/`export`) to organize code into logical units (`db`, `projects`, `categories`).
-   **CSS Variables**: Used in `style.css` for consistent theming.

## Part 2: Implementation Plan

This section outlines the technical steps to complete the remaining features of the Task Manager, based on the `README.MD` objectives.

### Phase 1: Core Task & Category Management (Immediate Priority)
*Goal: Make the "Project Detail" view fully functional.*

1.  **Implement Category Creation**
    -   **Action**: Wire up the "New Category" button in `Categories.js`.
    -   **UI**: Create a simple modal or inline input to capture Category Title.
    -   **DB**: Add `addCategory(db, projectId, title)` helper.
    -   **Update**: Refresh the view (tabs) upon creation.

2.  **Implement Task Creation**
    -   **Action**: Wire up the "Add Task" button in `Categories.js`.
    -   **UI**: Create a "New Task" modal/form.
        -   Fields: Title, Description, Due Date, Category (Dropdown).
    -   **DB**: Add `addTask(db, projectId, taskData)` helper.
    -   **Update**: Refresh the task list upon creation.

3.  **Task Interaction**
    -   **Status Toggling**: Allow clicking a task status to cycle through (Active -> Completed).
    -   **Task Editing**: Clicking "Open" should show a Task Detail view (modal or drill-down).

### Phase 2: Subtasks & Notes (Drill-Down Depth)
*Goal: Support the full hierarchy: Project -> Task -> Subtask.*

1.  **Task Detail View**
    -   **View**: Create a new view/module `TaskDetails.js` (similar to `Categories.js`).
    -   **Routing**: Clicking a task in Project Detail opens this view.
    -   **Content**:
        -   Task Metadata (Title, Desc, Due Date).
        -   **Subtasks List**: Checklist style.
        -   **Notes Area**: Text area for free-form notes.

2.  **Subtask Implementation**
    -   **DB**: Subtasks are items with `type: 'subtask'` and `parentId: {taskId}`.
    -   **UI**: "Add Subtask" input in Task Detail view.

### Phase 3: AI Integration (Gemini)
*Goal: Enable the AI assistant to read/write data.*

1.  **AI Service Module**
    -   Create `ai.js`.
    -   Implement `initAI()` to handle Google OAuth (if client-side) or API Key input (for prototype).
    -   **Context Building**: Create helper `getProjectContext(projectId)` that formats project data into a prompt string.

2.  **Chat Interface**
    -   **UI**: Add a floating "AI Assistant" button/panel.
    -   **Interaction**: User types a request (e.g., "Break down this project into tasks").
    -   **Execution**:
        -   App sends context + prompt to Gemini.
        -   Gemini returns JSON actions (e.g., `[{ action: "createTask", title: "..." }]`).
        -   App executes these actions against IndexedDB.

### Phase 4: GitHub Sync (Optional/Advanced)
*Goal: Backup and version control.*

1.  **Auth**: Implement GitHub OAuth flow.
2.  **Sync Logic (`sync.js`)**:
    -   **Export**: Convert IndexedDB `items` to a JSON structure.
    -   **Push**: Use GitHub API to commit `project-data.json` to a user's repo.
    -   **Pull**: Fetch JSON from repo and merge into IndexedDB.

### Phase 5: Polish & Optimization
1.  **Mobile Responsiveness**: Ensure all modals and grids stack correctly on small screens.
2.  **Accessibility**: Audit ARIA labels, focus management, and keyboard navigation.
3.  **Performance**: Implement pagination or virtualization if task lists grow large.

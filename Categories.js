
const CATEGORY_TYPES = {
    ALL: "all",
    UNCATEGORIZED: "uncategorized",
};

/**
 * Helper to convert an IndexedDB request into a Promise for easier async/await usage.
 * @param {IDBRequest} request
 * @returns {Promise<any>}
 */
function requestToPromise(request) {
    return new Promise((resolve, reject) => {
        request.onsuccess = (event) => resolve(event.target.result);
        request.onerror = (event) => reject(event.target.error);
    });
}

/**
 * Fetch a project, its categories, and related tasks from IndexedDB
 * so we can render a drill-down view.
 */
export async function fetchProjectDetails(db, projectId) {
    const transaction = db.transaction(["items"], "readonly");
    const store = transaction.objectStore("items");

    // 1. Fetch the project itself
    const project = await requestToPromise(store.get(projectId));

    if (!project || project.type !== "project") {
        throw new Error(`Project with ID ${projectId} not found.`);
    }

    // 2. Fetch categories whose parentId is the projectId
    const parentTypeIndex = store.index("parentId_type");
    const categoryRange = IDBKeyRange.only([projectId, "category"]);
    const categories = await requestToPromise(parentTypeIndex.getAll(categoryRange));

    // 3. Fetch tasks grouped by category
    const parentIndex = store.index("parentId");

    const categoryTasksEntries = await Promise.all(
        categories.map(async (category) => {
            const tasks = await requestToPromise(parentIndex.getAll(category.id));
            return [category.id, tasks];
        })
    );

    // 4. Fetch tasks that belong directly to the project (uncategorized)
    const uncategorizedTasks = await requestToPromise(parentIndex.getAll(projectId));

    const tasksByCategory = Object.fromEntries(categoryTasksEntries);
    tasksByCategory[CATEGORY_TYPES.UNCATEGORIZED] = uncategorizedTasks;

    return {
        project,
        categories,
        tasksByCategory,
    };
}

/**
 * Render the full project detail view: hero summary, category tabs,
 * tasks list, and editable project form.
 * @param {{project: object, categories: object[], tasksByCategory: Record<string, object[]>}} payload
 * @returns {{
 *   root: HTMLElement,
 *   tabs: NodeListOf<HTMLButtonElement>,
 *   taskList: HTMLElement,
 *   editForm: HTMLFormElement,
 *   backButton: HTMLButtonElement,
 *   missingList: HTMLElement
 * }}
 */
export function renderProjectDetails(payload) {
    const { project, categories, tasksByCategory } = payload;
    const container = document.querySelector(".main-content .container");

    if (!container) {
        throw new Error(".main-content .container element not found. Cannot render project details.");
    }

    container.innerHTML = `
        <div class="dashboard" data-project-id="${project.id}">
            <!-- Header Section -->
            <header class="dashboard__header">
                <div>
                    <button class="back-btn" data-action="back-to-projects">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M19 12H5M12 19l-7-7 7-7"/>
                        </svg>
                        Back to Projects
                    </button>
                    <div class="dashboard__title-wrapper">
                        <h1 class="dashboard__title" contenteditable="true" data-field="title">${escapeHtml(project.title)}</h1>
                    </div>
                    <div class="dashboard__badges">
                        <span class="badge badge--${project.status || 'active'}">${project.status || 'active'}</span>
                        ${project.dueDate ? `<span class="badge badge--due">Due ${formatDate(project.dueDate)}</span>` : ''}
                    </div>
                </div>
            </header>

            <!-- Project Info Card -->
            <section class="dashboard__info-card">
                <div class="info-card__section">
                    <span class="info-card__label">Description</span>
                    <div class="info-card__value" 
                         contenteditable="true" 
                         data-field="description"
                         data-placeholder="What is this project about?">${escapeHtml(project.description || '')}</div>
                </div>

                <div class="info-card__metadata">
                    <div class="metadata-item">
                        <span class="info-card__label">Status</span>
                        <select data-field="status">
                            <option value="active" ${project.status === 'active' ? 'selected' : ''}>Active</option>
                            <option value="paused" ${project.status === 'paused' ? 'selected' : ''}>Paused</option>
                            <option value="completed" ${project.status === 'completed' ? 'selected' : ''}>Completed</option>
                        </select>
                    </div>
                    <div class="metadata-item">
                        <span class="info-card__label">Due Date</span>
                        <input type="date" data-field="dueDate" value="${project.dueDate ? project.dueDate.split('T')[0] : ''}">
                    </div>
                    <div class="metadata-item">
                        <span class="info-card__label">Tags</span>
                        <input type="text" data-field="tags" placeholder="tag1, tag2" value="${escapeAttribute(project.tags?.join(', ') || '')}">
                    </div>
                </div>
            </section>

            <!-- Categories Section -->
            <section class="dashboard__categories">
                <div class="section-header">
                    <h2 class="section-title">Categories & Tasks</h2>
                    <button class="add-btn" data-action="add-category">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M12 5v14M5 12h14"/>
                        </svg>
                        Add Category
                    </button>
                </div>

                <div class="categories-grid">
                    ${renderCategoriesGrid(categories, tasksByCategory)}
                </div>
            </section>
        </div>
    `;

    return {
        root: container.querySelector(".dashboard"),
        titleEl: container.querySelector("[data-field='title']"),
        descEl: container.querySelector("[data-field='description']"),
        statusEl: container.querySelector("[data-field='status']"),
        dueDateEl: container.querySelector("[data-field='dueDate']"),
        tagsEl: container.querySelector("[data-field='tags']"),
        backBtn: container.querySelector("[data-action='back-to-projects']"),
        addCategoryBtn: container.querySelector("[data-action='add-category']"),
    };
}

function renderCategoriesGrid(categories, tasksByCategory) {
    if (!categories.length && !tasksByCategory[CATEGORY_TYPES.UNCATEGORIZED]?.length) {
        return `
            <div class="empty-state">
                <div class="empty-state__icon">📁</div>
                <p class="empty-state__text">No categories yet. Click "Add Category" to get started.</p>
            </div>
        `;
    }

    let html = '';

    // Render each category
    categories.forEach(category => {
        const tasks = tasksByCategory[category.id] || [];
        html += `
            <div class="category-card" data-category-id="${category.id}">
                <div class="category-card__header">
                    <h3 class="category-card__title">${escapeHtml(category.title || 'Untitled')}</h3>
                    <span class="category-card__count">${tasks.length}</span>
                    <div class="category-card__actions">
                        <button class="icon-btn" data-action="add-task" data-category-id="${category.id}" title="Add task">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M12 5v14M5 12h14"/>
                            </svg>
                        </button>
                        <button class="icon-btn icon-btn--danger" data-action="delete-category" data-category-id="${category.id}" title="Delete category">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                            </svg>
                        </button>
                    </div>
                </div>
                <div class="category-card__tasks">
                    ${tasks.length ? tasks.map(task => renderTaskItem(task)).join('') : '<div class="empty-state"><p class="empty-state__text">No tasks yet</p></div>'}
                </div>
            </div>
        `;
    });

    // Render uncategorized tasks if any
    const uncategorizedTasks = tasksByCategory[CATEGORY_TYPES.UNCATEGORIZED] || [];
    if (uncategorizedTasks.length > 0) {
        html += `
            <div class="category-card" data-category-id="${CATEGORY_TYPES.UNCATEGORIZED}">
                <div class="category-card__header">
                    <h3 class="category-card__title">Uncategorized</h3>
                    <span class="category-card__count">${uncategorizedTasks.length}</span>
                </div>
                <div class="category-card__tasks">
                    ${uncategorizedTasks.map(task => renderTaskItem(task)).join('')}
                </div>
            </div>
        `;
    }

    return html;
}

function renderTaskItem(task) {
    return `
        <div class="task-item" data-task-id="${task.id}">
            <div class="task-item__header">
                <div class="task-item__info">
                    <div class="task-item__title">${escapeHtml(task.title || 'Untitled Task')}</div>
                    ${task.description ? `<div class="task-item__desc">${escapeHtml(task.description)}</div>` : ''}
                    <div class="task-item__meta">
                        ${task.dueDate ? `<span>📅 ${formatDate(task.dueDate)}</span>` : ''}
                        ${task.status ? `<span class="badge badge--${task.status}">${task.status}</span>` : ''}
                    </div>
                </div>
                <div class="task-item__actions">
                    <button class="icon-btn" data-action="edit-task" data-task-id="${task.id}" title="Edit task">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                    </button>
                    <button class="icon-btn icon-btn--danger" data-action="delete-task" data-task-id="${task.id}" title="Delete task">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    `;
}

/**
 * Wire up category filtering, edit form submission, and back navigation.
 */
export function attachProjectDetailInteractions(refs, payload, options) {
    const { project, categories, tasksByCategory } = payload;
    const { db, onBack, onProjectUpdated, updateProject } = options;

    if (!refs.root) return;

    // Auto-save project fields on blur
    const saveField = (fieldName, value) => {
        if (!db || !updateProject) return;

        const updates = { [fieldName]: value };

        // Special handling for tags (convert to array)
        if (fieldName === 'tags') {
            updates.tags = value.split(',').map(t => t.trim()).filter(Boolean);
        }

        updateProject(db, project.id, updates)
            .then(() => {
                console.log(`Saved ${fieldName}`);
                onProjectUpdated?.(project.id);
            })
            .catch((error) => console.error(`Failed to save ${fieldName}:`, error));
    };

    // Title inline editing
    if (refs.titleEl) {
        refs.titleEl.addEventListener('blur', (e) => {
            const newTitle = e.target.textContent.trim();
            if (newTitle && newTitle !== project.title) {
                saveField('title', newTitle);
            }
        });

        // Prevent line breaks in title
        refs.titleEl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                e.target.blur();
            }
        });
    }

    // Description inline editing
    if (refs.descEl) {
        refs.descEl.addEventListener('blur', (e) => {
            const newDesc = e.target.textContent.trim();
            if (newDesc !== project.description) {
                saveField('description', newDesc);
            }
        });
    }

    // Status dropdown
    if (refs.statusEl) {
        refs.statusEl.addEventListener('change', (e) => {
            saveField('status', e.target.value);
        });
    }

    // Due date
    if (refs.dueDateEl) {
        refs.dueDateEl.addEventListener('change', (e) => {
            saveField('dueDate', e.target.value || null);
        });
    }

    // Tags
    if (refs.tagsEl) {
        refs.tagsEl.addEventListener('blur', (e) => {
            saveField('tags', e.target.value);
        });
    }

    // Back button
    if (refs.backBtn) {
        refs.backBtn.addEventListener('click', () => onBack?.());
    }

    // Add Category button
    if (refs.addCategoryBtn) {
        refs.addCategoryBtn.addEventListener('click', () => {
            const categoryName = prompt('Enter category name:');
            if (categoryName?.trim()) {
                addCategory(db, project.id, categoryName.trim())
                    .then(() => onProjectUpdated?.(project.id))
                    .catch(err => console.error('Failed to add category:', err));
            }
        });
    }

    // Listen for category and task actions (event delegation)
    refs.root.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;

        const action = btn.dataset.action;
        const categoryId = btn.dataset.categoryId;
        const taskId = btn.dataset.taskId;

        switch (action) {
            case 'delete-category':
                if (confirm('Delete this category and all its tasks?')) {
                    deleteCategory(db, categoryId)
                        .then(() => onProjectUpdated?.(project.id))
                        .catch(err => console.error('Failed to delete category:', err));
                }
                break;

            case 'add-task':
                const taskTitle = prompt('Enter task title:');
                if (taskTitle?.trim()) {
                    addTask(db, categoryId, taskTitle.trim())
                        .then(() => onProjectUpdated?.(project.id))
                        .catch(err => console.error('Failed to add task:', err));
                }
                break;

            case 'edit-task':
                // TODO: Open task edit modal
                console.log('Edit task:', taskId);
                break;

            case 'delete-task':
                if (confirm('Delete this task?')) {
                    deleteTask(db, taskId)
                        .then(() => onProjectUpdated?.(project.id))
                        .catch(err => console.error('Failed to delete task:', err));
                }
                break;
        }
    });
}

// Helper functions for CRUD operations
function addCategory(db, projectId, categoryName) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(['items'], 'readwrite');
        const store = tx.objectStore('items');

        const newCategory = {
            type: 'category',
            title: categoryName,
            parentId: projectId,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            status: 'active',
            deleted: false,
        };

        const req = store.add(newCategory);
        req.onsuccess = () => resolve(req.result);
        req.onerror = (e) => reject(e.target.error);
    });
}

function deleteCategory(db, categoryId) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(['items'], 'readwrite');
        const store = tx.objectStore('items');

        // Mark category as deleted
        const getReq = store.get(categoryId);
        getReq.onsuccess = () => {
            const category = getReq.result;
            if (category) {
                category.deleted = true;
                category.updatedAt = new Date().toISOString();
                const putReq = store.put(category);
                putReq.onsuccess = () => resolve();
                putReq.onerror = (e) => reject(e.target.error);
            } else {
                reject(new Error('Category not found'));
            }
        };
        getReq.onerror = (e) => reject(e.target.error);
    });
}

function addTask(db, categoryId, taskTitle) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(['items'], 'readwrite');
        const store = tx.objectStore('items');

        const newTask = {
            type: 'task',
            title: taskTitle,
            parentId: categoryId,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            status: 'active',
            deleted: false,
        };

        const req = store.add(newTask);
        req.onsuccess = () => resolve(req.result);
        req.onerror = (e) => reject(e.target.error);
    });
}

function deleteTask(db, taskId) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(['items'], 'readwrite');
        const store = tx.objectStore('items');

        const getReq = store.get(taskId);
        getReq.onsuccess = () => {
            const task = getReq.result;
            if (task) {
                task.deleted = true;
                task.updatedAt = new Date().toISOString();
                const putReq = store.put(task);
                putReq.onsuccess = () => resolve();
                putReq.onerror = (e) => reject(e.target.error);
            } else {
                reject(new Error('Task not found'));
            }
        };
        getReq.onerror = (e) => reject(e.target.error);
    });
}

function computeMissingFields(project) {
    const missing = [];
    if (!project.description) missing.push({ field: "description", label: "Add description" });
    if (!project.dueDate) missing.push({ field: "dueDate", label: "Set due date" });
    if (!project.tags || project.tags.length === 0) missing.push({ field: "tags", label: "Add tags" });
    return missing;
}

function renderMissingChip(missing) {
    return `<button type="button" class="chip chip--warning" data-missing-action="${missing.field}">${missing.label}</button>`;
}

function buildTabsMarkup(categories, tasksByCategory) {
    const hasUncategorized = (tasksByCategory[CATEGORY_TYPES.UNCATEGORIZED] || []).length > 0;

    const baseTabs = [
        `<button class="category-tab is-active" role="tab" data-category-tab="${CATEGORY_TYPES.ALL}">All</button>`,
    ];

    const categoryTabs = categories.map(
        (category) => `
            <button class="category-tab" role="tab" data-category-tab="${category.id}">
                ${escapeHtml(category.title || "Untitled Category")}
                <span class="category-count">${(tasksByCategory[category.id] || []).length}</span>
            </button>
        `
    );

    if (hasUncategorized) {
        categoryTabs.push(
            `<button class="category-tab" role="tab" data-category-tab="${CATEGORY_TYPES.UNCATEGORIZED}">
                Uncategorized
                <span class="category-count">${tasksByCategory[CATEGORY_TYPES.UNCATEGORIZED].length}</span>
            </button>`
        );
    }

    return baseTabs.concat(categoryTabs).join("");
}

function buildTasksMarkup(activeCategory, categories, tasksByCategory) {
    const collectTasks = () => {
        if (activeCategory === CATEGORY_TYPES.ALL) {
            return categories
                .flatMap((category) => annotateTasks(category.title || "Untitled", tasksByCategory[category.id] || []))
                .concat(annotateTasks("Uncategorized", tasksByCategory[CATEGORY_TYPES.UNCATEGORIZED] || []));
        }

        if (activeCategory === CATEGORY_TYPES.UNCATEGORIZED) {
            return annotateTasks("Uncategorized", tasksByCategory[CATEGORY_TYPES.UNCATEGORIZED] || []);
        }

        const selectedCategory = categories.find((cat) => String(cat.id) === String(activeCategory));
        return annotateTasks(selectedCategory?.title || "Untitled", tasksByCategory[activeCategory] || []);
    };

    const tasks = collectTasks();

    if (!tasks.length) {
        return `
            <div class="empty-panel">
                <p>No tasks yet.</p>
                <p class="panel-subtitle">Add your first task to keep momentum.</p>
            </div>
        `;
    }

    return tasks
        .map(
            (task) => `
                <article class="task-card task-card--compact">
                    <header class="task-card__header">
                        <div>
                            <p class="task-card__title">${escapeHtml(task.title || "Untitled Task")}</p>
                            <p class="task-card__category">${escapeHtml(task.categoryLabel)}</p>
                        </div>
                        <span class="status-chip status-chip--${task.status || "active"}">${task.status || "active"}</span>
                    </header>
                    ${task.description ? `<p class="task-card__desc">${escapeHtml(task.description)}</p>` : ""}
                    <footer class="task-card__meta">
                        ${task.dueDate ? `<span>Due ${formatDate(task.dueDate)}</span>` : "<span>No due date</span>"}
                        <button class="ghost-button" type="button" data-task-id="${task.id}">Open</button>
                    </footer>
                </article>
            `
        )
        .join("");
}

function annotateTasks(categoryLabel, tasks) {
    return tasks.map((task) => ({ ...task, categoryLabel }));
}

function escapeHtml(value = "") {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function escapeAttribute(value = "") {
    return escapeHtml(String(value));
}

function formatDate(dateString) {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    }).format(date);
}

/**
 * Database initialization
 * 
 * This version is tailored for:
 * - One-table hierarchical project manager
 * - Drilldown navigation
 * - Future GitHub sync
 * - Offline-first behavior
 */


export function initDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("Projects", 4); // bumped version

    request.onerror = (event) => {
      console.error("Database failed to open:", event.target.error);
      reject(event.target.error);
    };

    request.onsuccess = (event) => {
      const db = event.target.result;

      db.onerror = (event) => {
        console.error(`Database error: ${event.target.error?.message}`);
      };

      resolve(db);
    };

    request.onupgradeneeded = (event) => {
  const db = event.target.result;
  let store;

  // Create object store if first install
  if (!db.objectStoreNames.contains("items")) {
    store = db.createObjectStore("items", {
      keyPath: "id",
      autoIncrement: true,
    });
  } else {
    store = event.target.transaction.objectStore("items");
  }

  // Helper to add indexes safely
  const ensureIndex = (name, keyPath, options = {}) => {
    if (!store.indexNames.contains(name)) {
      store.createIndex(name, keyPath, options);
    }
  };

  // === Base indexes (always ensure they exist) ===
  ensureIndex("type", "type");
  ensureIndex("parentId", "parentId");
  ensureIndex("title", "title");
  ensureIndex("status", "status");
  ensureIndex("createdAt", "createdAt");
  ensureIndex("updatedAt", "updatedAt");
  ensureIndex("description", "description");
  ensureIndex("dueDate", "dueDate");

  // === Version 4 indexes (new) ===
  ensureIndex("sortOrder", "sortOrder");
  ensureIndex("category", "category");
  ensureIndex("path", "path");

  ensureIndex("parentId_type", ["parentId", "type"]);
  ensureIndex("parentId_sort", ["parentId", "sortOrder"]);

  ensureIndex("isDirty", "isDirty");
  ensureIndex("lastSyncedAt", "lastSyncedAt");
  ensureIndex("deleted", "deleted");
};        
});
}

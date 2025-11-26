# Offline-First AI-Enhanced Project Manager

## Overview
A lightweight, mobile-accessible, offline-first project manager application designed for individuals and small teams. It leverages client-side storage for complete offline functionality and integrates an AI assistant (Gemini) for enhanced productivity. The application is hosted as a static site on GitHub Pages with optional cloud synchronization.

## Problem Statement
I have several projects running concurrently and need a way to keep track of them from creation to completion. Existing solutions often fall short due to:
- **Dependency on Internet**: Most require constant connectivity.
- **Cloud-First Storage**: Data is stored on external servers by default.
- **Complexity**: Many apps are heavy, slow, or subscription-based.
- **Lack of Customization**: Limited ability to integrate personal AI assistants with controlled access.

## Objectives
- **Lightweight**: Simple architecture with no complex backend.
- **Drill-Down Capabilities**: Navigate easily from Projects → Tasks → Subtasks → Notes/Blockers.
- **Progress Tracking**: Visual indicators of project completion.
- **Mobile-First**: Optimized for quick data entry and viewing on mobile devices.
- **AI Integration**: A smart assistant to help note down problems, suggest solutions, and manage tasks.

## Key Features
- **100% Offline Operation**: Uses IndexedDB and LocalStorage to ensure data is always available.
- **Hierarchical Organization**: Structured as Projects → Tasks → Subtasks → Notes.
- **AI Assistant (Gemini)**: Can read project data and perform modifications (create, update, delete) with permission.
- **GitHub Sync**: Optional integration to sync data to a GitHub repository for version control and backup.
- **Static Hosting**: Runs entirely in the browser, hosted on GitHub Pages.

## Tech Stack
- **Frontend**: HTML, CSS, JavaScript
- **Database**: IndexedDB (Browser-based)
- **AI**: Google Gemini API
- **Authentication**: Google OAuth, GitHub OAuth
- **Hosting**: GitHub Pages

## Getting Started
1.  **Clone the repository**:
    ```bash
    git clone <repository-url>
    ```
2.  **Open the application**:
    - Simply open `index.html` in your web browser.
    - Or serve locally using a static server (e.g., `npx serve` or `python3 -m http.server`).

---

# Software Requirements Specification (SRS)
**Version:** 1.0

## 1. Introduction

### 1.1 Purpose
The purpose of this SRS is to define the requirements for a lightweight, mobile-accessible, offline-first project manager application that uses client-side storage and integrates an AI assistant (Gemini) with controlled write capabilities. The system will be hosted on GitHub Pages as a static application and will optionally sync project data to GitHub repositories.

This document provides:
- Problem definition
- Project goals
- Functional requirements
- Non-functional requirements
- Constraints

*Design and implementation details are intentionally excluded.*

### 1.2 Scope
The system is a static web-based project manager with the following key capabilities:
- Offline operation using client-side storage (IndexedDB/localStorage).
- A hierarchical “drill-down” structure: projects → tasks → subtasks → notes/files.
- AI assistant (Gemini) that can read and modify project data.
- Optional GitHub integration for cloud sync and versioned storage.
- Mobile-friendly lightweight UI.
- Fully static hosting on GitHub Pages.

The system is intended for individuals or small teams who need a lightweight, private, customizable project manager that does not depend on heavy cloud services.

### 1.3 Definitions, Acronyms & Abbreviations
- **AI Assistant / Gemini**: Google’s generative model used for project automation.
- **IndexedDB**: Browser-based database used for complex offline storage.
- **Local-first**: Design where data is stored and usable locally first, with optional sync to cloud.
- **GitHub Pages**: A static hosting platform for HTML/JS/CSS.
- **OAuth**: Authorization protocol enabling secure GitHub/Google login.
- **JSON File Structure**: Format used to store project data in GitHub.

### 1.4 References
*(Include later if you want links to APIs, standards, SDKs, etc.)*

### 1.5 Overview
This SRS describes the system’s intended functionality, constraints, and performance expectations. Design, algorithms, UI components, and code organization will be defined separately.

## 2. Overall Description

### 2.1 Current Problem
Current mobile and web-based project managers suffer from these issues:
- Most require constant internet connectivity.
- Cloud-first systems store data on external servers by default.
- Few support true offline functionality and hierarchical drill-down project organization.
- Many applications are heavy, slow, or subscription-based.
- Existing tools do not allow integrating a customizable AI assistant with permission-controlled write access.
- Self-hosted options are often too complex or require backend servers.

**Conclusion**: Users who want a simple, private, offline-capable, AI-assisted project manager currently lack suitable options.

### 2.2 Proposed Solution
A browser-based, static, offline-first project manager hosted on GitHub Pages that:
- Works 100% offline using IndexedDB.
- Allows nested project structures.
- Uses GitHub API for optional cloud sync (with versioning).
- Integrates Gemini AI for reading/writing project data.
- Works on mobile and desktop without installation.
- Is lightweight, fast, and does not depend on any server backend.

### 2.3 User Types
**1. Standard User**
- Creates and manages projects locally.
- Uses offline features.
- Uses AI assistant.
- May sync to GitHub.

**2. Advanced User**
- Enables AI-powered project generation and restructuring.
- Manages GitHub repository connections.
- Allows AI to commit changes.

### 2.4 System Environment
- Runs on any modern browser supporting IndexedDB, localStorage, and JavaScript.
- Hosted statically on GitHub Pages.
- Integrates with Google OAuth for AI access.
- Integrates with GitHub OAuth for repo write access.

## 3. System Requirements

### 3.1 Functional Requirements

#### 3.1.1 Project & Task Management
- The system shall allow users to create, edit, delete, and view projects.
- The system shall support hierarchical structure:
    - Project
    - Sections / Categories
    - Tasks
    - Subtasks
    - Notes or attachments (text-based)
- The system shall allow drill-down navigation into deeper levels.
- The system shall display project summaries and task statuses.
- The system shall allow sorting, filtering, and searching.

#### 3.1.2 Client-Side Storage
- The system shall store all data locally using IndexedDB.
- The system shall support full offline operation.
- The system shall automatically save all changes without requiring internet connectivity.
- The system shall allow exporting project data as JSON.
- The system shall allow importing JSON to restore data.

#### 3.1.3 AI Assistant Integration (Gemini)
- The system shall allow users to authenticate with Google OAuth for AI access.
- The AI assistant shall be able to read project data stored in the browser.
- The AI assistant shall be able to modify project data (create, update, delete) via commands.
- The AI shall only modify data through the application’s permission guards.
- The AI shall be able to generate documentation or summaries.
- The AI shall not have direct access to GitHub keys or tokens.

#### 3.1.4 GitHub Sync (Optional)
- The system shall allow users to authenticate with GitHub OAuth.
- The system shall allow syncing local data to a chosen GitHub repository.
- The system shall store project data in structured JSON or Markdown files.
- The system shall allow AI-generated content to be committed to GitHub through the app.
- The system shall keep version history using Git commits.
- The user shall have full control over when sync occurs.

#### 3.1.5 UI/UX Requirements
- The system shall provide a mobile-friendly layout.
- The system shall load fully from static files without server calls.
- The system shall offer a dark and light mode (optional).
- The system shall provide an AI chat interface within the app.

### 3.2 Non-Functional Requirements

#### 3.2.1 Performance
- The application must load within 3 seconds on mobile.
- All operations must work instantly offline.
- IndexedDB read/write must complete within 100 ms for typical workloads.

#### 3.2.2 Security
- No API keys shall be stored in frontend code.
- All AI operations must use OAuth tokens.
- GitHub access must use OAuth with limited scopes (repo content only).
- AI must follow app-level permission boundaries.
- No external servers shall handle user data.

#### 3.2.3 Reliability
- App must be usable without internet at all times.
- Sync conflicts must be handled gracefully (last-write-wins or manual resolution).
- Local data must persist after browser restarts.

#### 3.2.4 Maintainability
- Code should be modular and easy to update.
- Storage schema must be documented.
- AI integration must be replaceable (Gemini → other models).

#### 3.2.5 Portability
- Must run on any browser supporting IndexedDB.
- Must not depend on OS features.
- Must work on Android and iOS mobile browsers.

#### 3.2.6 Constraints
- Hosted on GitHub Pages → no backend server.
- All logic must execute client-side.
- AI access must avoid exposing secret keys.
- GitHub write operations must use OAuth flows only.

## 4. System Features Summary
- **Offline-first project manager**
- **Hierarchical drill-down structure**
- **AI assistant with write abilities (controlled)**
- **GitHub sync + versioning**
- **Mobile-friendly static site**
- **Local database powered by IndexedDB**
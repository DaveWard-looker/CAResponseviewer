# CortadoViewer - Conversational Analytics Response Viewer

CortadoViewer is a client-side web application designed to help developers analyze, debug, and visualize complex logs from the conversational analytics API. It features integration with Gemini to provide human-readable explanations of response log errors and quick testing of customer issues.

## Screenshots

### Main Logs View
*Visualize structured logs with clear categorization and timestamps.*
![Main Logs View](screenshots/logs_view.png)

### Chat with Gemini
*Ask specific questions about your logs and get actionable advice.*
![Chat with Gemini](screenshots/chat_view.png)

### JSON Editor
*Edit logs in real-time to test edge cases and validate fixes.*
![JSON Editor](screenshots/edit_view.png)


## Purpose

When developing conversational analytics interfaces, logs can become large, complex, and hard to read. CortadoViewer helps by:
*   **Visualizing Logs:** Rendering structured views for thoughts, responses, schemas, data tables, and Vega-Lite charts.
*   **Replicating Issues:** Allowing in-app editing of logs to validate fixes without altering the original source files.
*   **AI-Assisted Diagnostics:** Using Gemini to explain malformed JSON logs and answer specific questions about the log data.
*   **Auto-Fixing Malformed Logs:** Automatically detects and fixes common logging artifacts, such as string-escaped JSON and multi-part concatenated arrays frequently found when copying logs from larger files.

## Installation & Execution

The application is a static web app and does not require a complex build process or backend database.

### Prerequisites
*   **Node.js** (optional, for running the dev server)
*   **Python** (optional, for running a simple server)

### Steps

1.  **Clone the repository** to your local machine.
2.  **Navigate** to the project directory.
3.  **Start a local HTTP server.** Browsers block fetch requests to local files (CORS), so you must serve the files.

    **Option A: Using Node (Recommended if you have Node installed)**
    ```bash
    npm run dev
    ```
    *(This runs `npx serve .` which serves the current directory).*

    **Option B: Using Python**
    ```bash
    python3 -m http.server 8000
    ```

4.  **Open your browser** and navigate to the address provided by the server (usually `http://localhost:3000` for Node or `http://localhost:8000` for Python).

## Functionality & Usage Guide

### 1. Loading Logs
*   By default, the app loads `Example.json` to demonstrate functionality.
*   Click the **"Upload Log"** button in the header to load your own customer JSON logs.
*   **Advanced Cleaning:** The app automatically handles files that are dumped as strings wrapped in outer quotes or multiple JSON arrays concatenated together!

### 2. Viewing and Filtering
*   Logs are automatically categorized into types like `thought`, `response`, `schema`, `chart`, and `data`.
*   Data tables are rendered dynamically, automatically handling objects and arrays within cells.
*   Vega-Lite charts are rendered interactively within the log stream.

### 3. Editing and Validating Fixes
*   Switch to the **"Edit Log"** tab in the central pane to see the raw JSON.
*   You can modify the JSON directly in the editor to test edge cases or fix errors.
*   Click **"Apply Changes"** to see the rendered view update immediately with visual feedback.
*   Click **"Revert"** to discard your edits and restore the original file state.

### 4. Ask Gemini
*   To use the AI features, you need a Gemini API Key.
*   Click **"Add Gemini Key"** in the header to enter your key. It is saved securely in your browser's `localStorage`.
*   If a file fails to load because it is malformed, the app will automatically prompt Gemini to explain the error to you.
*   You can ask specific questions in the right panel chat, such as *"Why is this chart breaking?"* or *"Summarize the user intent"*.

## Utilities

### `fix_log.py`
Sometimes logs are dumped as strings wrapped in outer quotes with internal quotes escaped. 
*   Run `python3 fix_log.py <file_path>` to clean up a file that has this specific issue.
*   This script has been updated to accept file paths as arguments!


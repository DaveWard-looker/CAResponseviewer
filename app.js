(() => {
  // State
  let currentLogData = null;
  let activeFile = 'Example.json';
  let uploadedFiles = {};
  let originalFiles = {};
  let geminiApiKey = 'YOUR_KEY_HERE';

  // DOM Elements
  const logsWrapper = document.getElementById('logs-wrapper');
  const jsonEditor = document.getElementById('json-editor');
  const chatMessages = document.getElementById('chat-messages');
  const chatInput = document.getElementById('chat-input');
  const btnAsk = document.getElementById('btn-ask');
  const btnApplyChanges = document.getElementById('btn-apply-changes');
  const fileInput = document.getElementById('file-input');
  const btnUpload = document.getElementById('btn-upload');
  const logFilter = document.getElementById('log-filter');
  const logSearch = document.getElementById('log-search');

  // Initialize
  function init() {
    const storedKey = localStorage.getItem('geminiApiKey');
    if (storedKey) {
      geminiApiKey = storedKey;
    }

    loadLogFile(activeFile);
    setupEventListeners();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  function setupEventListeners() {
    // Chat
    btnAsk.addEventListener('click', handleChat);
    chatInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') handleChat();
    });

    // Editor
    btnApplyChanges.addEventListener('click', applyEditorChanges);

    // Tabs
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const tabName = tab.id.replace('tab-', '');
        switchTab(tabName);
      });
    });

    // Add Gemini Key
    const btnAddKey = document.getElementById('btn-add-key');
    const keyModal = document.getElementById('key-modal');
    const btnKeySubmit = document.getElementById('btn-key-submit');
    const btnKeyCancel = document.getElementById('btn-key-cancel');
    const modalApiKeyInput = document.getElementById('modal-api-key-input');

    if (btnAddKey && keyModal && btnKeySubmit && btnKeyCancel) {
      btnAddKey.addEventListener('click', () => {
        keyModal.classList.add('active');
        modalApiKeyInput.focus();
      });

      btnKeyCancel.addEventListener('click', () => {
        keyModal.classList.remove('active');
        modalApiKeyInput.value = '';
      });

      btnKeySubmit.addEventListener('click', () => {
        const key = modalApiKeyInput.value.trim();
        if (key) {
          geminiApiKey = key;
          localStorage.setItem('geminiApiKey', key);
          keyModal.classList.remove('active');
          modalApiKeyInput.value = '';
        }
      });

      modalApiKeyInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          btnKeySubmit.click();
        }
      });
    }

    // Upload
    btnUpload.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', handleFileUpload);

    // File List Click (Event Delegation)
    const fileList = document.getElementById('file-list');
    if (fileList) {
      fileList.addEventListener('click', (e) => {
        const deleteBtn = e.target.closest('.delete-file-btn');
        const li = e.target.closest('li');

        if (deleteBtn && li) {
          e.stopPropagation(); // Prevent switching to the file!
          const filename = li.getAttribute('data-filename');
          console.log('Deleting file:', filename);

          // Remove from memory
          delete uploadedFiles[filename];
          delete originalFiles[filename];

          // Remove from DOM
          li.remove();

          // If active file was deleted, switch to another file if available
          if (activeFile === filename) {
            const remainingFiles = Object.keys(uploadedFiles);
            if (remainingFiles.length > 0) {
              const nextFile = remainingFiles[0];
              const nextLi = document.querySelector(`.file-list li[data-filename="${nextFile}"]`);
              if (nextLi) nextLi.click(); // Switch to it!
            } else {
              // No files left!
              activeFile = null;
              currentLogData = null;
              jsonEditor.value = '';
              logsWrapper.innerHTML = '<div style="color: var(--text-muted);">No files loaded</div>';
            }
          }
          return;
        }

        if (li) {
          const filename = li.getAttribute('data-filename');
          console.log('File clicked:', filename);
          if (uploadedFiles[filename]) {
            // Save current changes before switching
            if (activeFile) {
              uploadedFiles[activeFile] = jsonEditor.value;
            }

            document.querySelectorAll('.file-list li').forEach(item => item.classList.remove('active'));
            li.classList.add('active');

            activeFile = filename;
            const newText = uploadedFiles[filename];
            jsonEditor.value = newText;

            try {
              currentLogData = JSON.parse(newText);
              renderLogs();
            } catch (e) {
              console.warn('Failed to parse stored JSON for rendering:', e);
              logsWrapper.innerHTML = `<div style="color: var(--error);">Invalid JSON in stored file: ${e.message}</div>`;
            }
          } else {
            console.warn('File data not found in memory:', filename);
          }
        }
      });
    }

    // File List Rename (Double Click)
    if (fileList) {
      fileList.addEventListener('dblclick', (e) => {
        const span = e.target.closest('span');
        const li = e.target.closest('li');

        if (span && li && !span.classList.contains('delete-file-btn')) {
          const oldName = li.getAttribute('data-filename');
          const input = document.createElement('input');
          input.type = 'text';
          input.value = oldName;
          input.style.width = '100%';
          input.style.background = 'rgba(0,0,0,0.3)';
          input.style.color = 'white';
          input.style.border = '1px solid var(--border-glass)';
          input.style.borderRadius = '0.25rem';
          input.style.padding = '0.25rem';

          span.replaceWith(input);
          input.focus();

          const finishRename = () => {
            const newName = input.value.trim();
            if (newName && newName !== oldName) {
              if (uploadedFiles[newName]) {
                input.replaceWith(span);
                return;
              }

              uploadedFiles[newName] = uploadedFiles[oldName];
              delete uploadedFiles[oldName];

              originalFiles[newName] = originalFiles[oldName];
              delete originalFiles[oldName];

              if (activeFile === oldName) {
                activeFile = newName;
              }

              li.setAttribute('data-filename', newName);
              span.textContent = newName;
            }
            input.replaceWith(span);
          };

          input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') finishRename();
            if (e.key === 'Escape') {
              input.removeEventListener('blur', finishRename); // Prevent blur from saving!
              input.replaceWith(span);
            }
          });

          input.addEventListener('blur', finishRename);
        }
      });
    }

    // Revert Button
    const btnRevert = document.getElementById('btn-revert');
    const modal = document.getElementById('confirm-modal');
    const btnYes = document.getElementById('btn-confirm-yes');
    const btnNo = document.getElementById('btn-confirm-no');

    if (btnRevert && modal && btnYes && btnNo) {
      btnRevert.addEventListener('click', () => {
        modal.classList.add('active');
      });

      btnNo.addEventListener('click', () => {
        modal.classList.remove('active');
      });

      btnYes.addEventListener('click', () => {
        modal.classList.remove('active');
        if (originalFiles[activeFile]) {
          const text = originalFiles[activeFile];
          jsonEditor.value = text;
          uploadedFiles[activeFile] = text; // Update current state too!
          try {
            currentLogData = JSON.parse(text);
            renderLogs();
          } catch (e) {
            console.warn('Failed to parse reverted JSON:', e);
          }
          console.log('Reverted successfully');
        } else {
          console.warn('activeFile not found in originalFiles');
        }
      });
    }
  }

  function switchTab(tab) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));

    document.getElementById('tab-' + tab).classList.add('active');
    document.getElementById('pane-' + tab).classList.add('active');
  }

  function cleanJsonText(text) {
    text = text.trim();
    
    // Special case: Multi-part logs concatenated together
    // Format: "[{...}]\n"[{...}]"
    if (/^"\[\{/.test(text) && /\]\s*"$/.test(text)) {
      // Remove very first and very last quote
      text = text.substring(1, text.length - 1);
      // Combine parts: replace ] followed by quotes and whitespace with ,
      text = text.replace(/\]\s*["\s\r\n]+\[\{/g, ',\n{');
      // Replace escaped double quotes ("") with normal double quotes (")
      text = text.replace(/""/g, '"');
      return text;
    }
    
    // Attempt 1: Try to parse it as a JSON string. 
    // If it succeeds and returns a string, it handles all escapes automatically!
    try {
      const parsed = JSON.parse(text);
      if (typeof parsed === 'string') {
        return parsed;
      }
    } catch (e) {
      // Fallback to manual replacement if it's not a valid JSON string
    }

    // Attempt 2: Manual fix for doubled quotes
    if (text.startsWith('"') && text.endsWith('"')) {
      text = text.substring(1, text.length - 1);
      text = text.replace(/""/g, '"');
    }
    return text;
  }

  async function explainFileError(error, fileSnippet) {
    const apiKey = geminiApiKey;
    if (!apiKey) return;

    logsWrapper.innerHTML = '<div style="color: var(--text-muted);">Analyzing file error with Gemini...</div>';

    const prompt = `You are an expert JSON and log analyst. I tried to parse a file as JSON and got this error: ${error.message}.
Here is a snippet of the file content (first 2000 characters):
\`\`\`json
${fileSnippet}
\`\`\`
Can you explain what is wrong with it and how to fix it?
CRITICAL: Be Consise, Do not refer to yourself, Just explain the error and tell the user what needs to be fixed or directly and bluntly answer the question asked. The user wants to understand the error in order to replicate customer issues.`;

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }]
            }
          ]
        })
      });

      const result = await response.json();

      if (result.candidates && result.candidates[0] && result.candidates[0].content && result.candidates[0].content.parts[0]) {
        const answer = result.candidates[0].content.parts[0].text;
        logsWrapper.innerHTML = `
        <div style="color: var(--error); margin-bottom: 1rem;"><strong>Error loading file:</strong> ${error.message}</div>
        <div class="markdown-body">${marked.parse(answer)}</div>
      `;
      } else if (result.error) {
        logsWrapper.innerHTML = `<div style="color: var(--error);">API Error: ${result.error.message}</div>`;
      } else {
        logsWrapper.innerHTML = `<div style="color: var(--error);">Sorry, I couldn't generate a response from Gemini.</div>`;
      }
    } catch (err) {
      logsWrapper.innerHTML = `<div style="color: var(--error);">Error calling Gemini: ${err.message}</div>`;
    }
  }

  function finalizeFileLoad(filename, data) {
    currentLogData = data;
    const prettyText = JSON.stringify(data, null, 2);
    uploadedFiles[filename] = prettyText;
    originalFiles[filename] = prettyText;
    jsonEditor.value = prettyText;
    renderLogs();
    switchTab('logs');
  }

  // Load Log File
  async function loadLogFile(filename) {
    try {
      logsWrapper.innerHTML = '<div style="color: var(--text-muted);">Loading logs...</div>';
      // Add cache buster to prevent loading cached broken file
      const response = await fetch(filename + '?t=' + Date.now());
      let text = await response.text();
      text = cleanJsonText(text);
      const data = JSON.parse(text);
      
      finalizeFileLoad(filename, data);
    } catch (error) {
      console.error('Error loading log file:', error);
      logsWrapper.innerHTML = `<div style="color: var(--error);">Error loading log file: ${error.message}</div>`;
    }
  }

  // Handle File Upload
  function handleFileUpload(e) {
    const file = e.target.files[0];
    if (file) handleFile(file);
    e.target.value = ''; // Reset file input
  }

  function handleFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      let text = e.target.result;
      try {
        text = cleanJsonText(text);
        const data = JSON.parse(text);
        console.log("Parsed data successfully! Length:", data.length);

        // Save current changes before switching
        if (activeFile) {
          uploadedFiles[activeFile] = jsonEditor.value;
        }

        activeFile = file.name;

        // Update file list
        const fileList = document.getElementById('file-list');
        let li = document.querySelector(`.file-list li[data-filename="${file.name}"]`);

        if (!li) {
          li = document.createElement('li');
          li.setAttribute('data-filename', file.name);

          const span = document.createElement('span');
          span.textContent = file.name;
          li.appendChild(span);

          const deleteBtn = document.createElement('span');
          deleteBtn.innerHTML = '&times;';
          deleteBtn.className = 'delete-file-btn';
          deleteBtn.setAttribute('aria-label', 'Delete file');
          li.appendChild(deleteBtn);

          fileList.appendChild(li);
        }

        // Remove active class from all and set for current
        document.querySelectorAll('.file-list li').forEach(item => item.classList.remove('active'));
        li.classList.add('active');

        finalizeFileLoad(file.name, data);
      } catch (error) {
        console.error("JSON Parse failed in handleFile:", error);
        switchTab('logs');
        
        const snippet = text.substring(0, 2000);
        logsWrapper.innerHTML = `
          <div style="color: var(--error);">
            <h3>Failed to parse log file</h3>
            <p><strong>Reason:</strong> ${escapeHtml(error.message)}</p>
            <details style="margin-top: 1rem;">
              <summary style="cursor: pointer; color: var(--secondary);">Show file snippet</summary>
              <pre style="margin-top: 0.5rem; background: rgba(0,0,0,0.2); padding: 0.5rem; border-radius: 0.25rem;">${escapeHtml(snippet)}</pre>
            </details>
          </div>
        `;

        if (geminiApiKey && geminiApiKey !== 'YOUR_KEY_HERE') {
          explainFileError(error, snippet);
        }
      }
    };
    reader.readAsText(file);
  }

  // Render Logs
  function renderLogs() {
    if (!currentLogData) return;

    logsWrapper.innerHTML = '';
    const fragment = document.createDocumentFragment();

    currentLogData.forEach((msg, index) => {
      const type = getMessageType(msg);

      const logItem = document.createElement('div');
      logItem.classList.add('log-item');
      logItem.setAttribute('data-index', index);

      const timestamp = msg.timestamp ? new Date(msg.timestamp).toLocaleString() : 'No timestamp';

      logItem.innerHTML = `
      <div class="log-header">
        <span class="log-type ${type}">${type}</span>
        <span>${timestamp}</span>
      </div>
      <div class="log-content"></div>
    `;

      const contentDiv = logItem.querySelector('.log-content');
      renderMessageContent(msg, contentDiv, type);

      fragment.appendChild(logItem);
    });

    logsWrapper.appendChild(fragment);
  }

  function getMessageType(msg) {
    const sm = msg.systemMessage;
    if (!sm) return 'unknown';

    if (sm.text) {
      if (sm.text.textType === 'THOUGHT') return 'thought';
      if (sm.text.textType === 'FINAL_RESPONSE') return 'response';
    }
    if (sm.schema) return 'schema';
    if (sm.chart) return 'chart';
    if (sm.data) return 'data';

    return 'other';
  }

  function renderMessageContent(msg, container, type) {
    const sm = msg.systemMessage;

    if (type === 'thought') {
      const parts = sm.text.parts || [];
      container.innerHTML = `<p style="font-style: italic; color: var(--text-muted);">${parts.join('<br>')}</p>`;
    }
    else if (type === 'response') {
      const parts = sm.text.parts || [];
      const markdown = parts.join('\n');
      container.innerHTML = `<div class="markdown-body">${marked.parse(markdown)}</div>`;
    }
    else if (type === 'schema') {
      if (sm.schema.query) {
        container.innerHTML = `<p><strong>Query:</strong></p><pre>${escapeHtml(sm.schema.query.question)}</pre>`;
      } else if (sm.schema.result) {
        container.innerHTML = `<p><strong>Result:</strong> Schema loaded (${sm.schema.result.datasources?.length || 0} datasources)</p>`;
        const details = document.createElement('details');
        details.innerHTML = `<summary style="cursor:pointer; color: var(--secondary);">Show Schema Details</summary>
                           <pre style="margin-top:0.5rem;">${escapeHtml(JSON.stringify(sm.schema.result, null, 2))}</pre>`;
        container.appendChild(details);
      }
    }
    else if (type === 'chart') {
      const vegaConfig = sm.chart.result.vegaConfig;
      const chartId = `chart-${Math.random().toString(36).substr(2, 9)}`;
      container.innerHTML = `<div id="${chartId}" style="width:100%;"></div>`;

      setTimeout(() => {
        vegaEmbed(`#${chartId}`, vegaConfig, { theme: 'dark' }).catch(console.error);
      }, 0);
    }
    else if (type === 'data') {
      const result = sm.data.result;
      if (!result) {
        container.innerHTML = `<pre>${escapeHtml(JSON.stringify(msg, null, 2))}</pre>`;
        return;
      }
      const dataToRender = result.formattedData || result.data;
      if (dataToRender && dataToRender.length > 0) {
        const fields = result.schema?.fields || [];
        const headers = fields.map(f => f.displayName || f.name);
        const keys = fields.map(f => f.name);

        // If no fields in schema, use keys from first data item
        if (keys.length === 0) {
          keys.push(...Object.keys(dataToRender[0]));
          headers.push(...keys);
        }

        let tableHtml = '<table class="data-table"><thead><tr>';
        headers.forEach(h => {
          tableHtml += `<th>${escapeHtml(h)}</th>`;
        });
        tableHtml += '</tr></thead><tbody>';

        dataToRender.forEach(row => {
          tableHtml += '<tr>';
          keys.forEach(k => {
            tableHtml += `<td>${escapeHtml(row[k])}</td>`;
          });
          tableHtml += '</tr>';
        });
        tableHtml += '</tbody></table>';

        container.innerHTML = tableHtml;
      } else {
        container.innerHTML = `<pre>${escapeHtml(JSON.stringify(msg, null, 2))}</pre>`;
      }
    }
    else {
      container.innerHTML = `<pre>${escapeHtml(JSON.stringify(msg, null, 2))}</pre>`;
    }
  }

  function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    if (typeof text !== 'string') {
      if (typeof text === 'object') {
        text = JSON.stringify(text);
      } else {
        text = String(text);
      }
    }
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // Chat with Gemini
  async function handleChat() {
    const text = chatInput.value.trim();
    if (!text) return;

    const apiKey = geminiApiKey;

    appendChatMessage(text, 'user');
    chatInput.value = '';

    appendChatMessage("Thinking...", 'bot', true);

    if (!apiKey || apiKey === 'YOUR_KEY_HERE') {
      setTimeout(() => {
        removeLastMessage();
        appendChatMessage("Please add your Gemini API Key using the 'Add Gemini Key' button to enable real questions.", 'bot');
      }, 1000);
      return;
    }

    try {
      const prompt = `You are an expert, python, javascript, and vega-lite developer specialising in conversational analytics development. You help other developers in analysing logs for errors providing them with actionable feedback on where errors exist, how they can be fixd and how the developer can best achieve required goals based on logs provided from a conversational analytics application.
Here are the logs:
${JSON.stringify(currentLogData, null, 2)}

User question: ${text}

Please provide a helpful, human-friendly answer based on the logs. Use markdown for formatting (e.g., bullet points, bold text) to make it easy to read.`;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }]
            }
          ]
        })
      });

      const result = await response.json();
      removeLastMessage();

      if (result.candidates && result.candidates[0] && result.candidates[0].content && result.candidates[0].content.parts[0]) {
        const answer = result.candidates[0].content.parts[0].text;
        appendChatMessage(answer, 'bot');
      } else if (result.error) {
        appendChatMessage(`API Error: ${result.error.message}`, 'bot');
      } else {
        appendChatMessage("Sorry, I couldn't generate a response or received an unexpected format.", 'bot');
      }
    } catch (error) {
      removeLastMessage();
      appendChatMessage(`Error: ${error.message}`, 'bot');
    }
  }

  function removeLastMessage() {
    const lastMsg = chatMessages.lastElementChild;
    if (lastMsg && lastMsg.textContent === "Thinking...") {
      lastMsg.remove();
    }
  }

  function appendChatMessage(text, sender, isTemp = false) {
    const div = document.createElement('div');
    div.classList.add('chat-message', sender);

    if (sender === 'bot' && !isTemp) {
      div.innerHTML = marked.parse(text);
    } else {
      div.textContent = text;
    }

    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  // Editor Actions
  function applyEditorChanges() {
    const statusSpan = document.getElementById('editor-status');
    try {
      const data = JSON.parse(jsonEditor.value);
      currentLogData = data;
      renderLogs();
      
      if (statusSpan) {
        statusSpan.textContent = 'Changes applied successfully!';
        statusSpan.style.color = 'var(--secondary)';
        setTimeout(() => { statusSpan.textContent = ''; }, 3000);
      }
    } catch (error) {
      if (statusSpan) {
        statusSpan.textContent = 'Invalid JSON: ' + error.message;
        statusSpan.style.color = 'var(--error)';
      }
    }
  }
})();

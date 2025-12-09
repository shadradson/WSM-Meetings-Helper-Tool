// Utility functions for the extension

const Utils = {
  // Debounce function for auto-save
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },

  // Extract email from various formats
  extractEmail(text) {
    const emailRegex = /([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/;
    const match = text.match(emailRegex);
    return match ? match[1] : null;
  },

  // Clean display name (remove extra whitespace, special chars)
  cleanDisplayName(name) {
    return name.trim().replace(/\s+/g, ' ');
  },

  // Generate unique identifier from name if email not available
  generateIdentifier(displayName, email = null) {
    if (email) return email;
    return displayName.toLowerCase().replace(/\s+/g, '_');
  },

  // Create note element for display
  createNoteElement(noteText) {
    const noteSpan = document.createElement('span');
    noteSpan.className = 'meeting-note-display';
    noteSpan.textContent = noteText ? ` (${noteText})` : '';
    noteSpan.style.cssText = `
      color: #5f6368;
      font-size: 0.85em;
      font-style: italic;
      margin-left: 4px;
      cursor: pointer;
    `;
    return noteSpan;
  },

  // Create inline editor
  createInlineEditor(currentNote, onSave, onCancel) {
    const container = document.createElement('div');
    container.className = 'meeting-note-editor';
    container.style.cssText = `
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-left: 4px;
    `;

    const input = document.createElement('input');
    input.type = 'text';
    input.value = currentNote || '';
    input.placeholder = 'Add note...';
    input.className = 'meeting-note-input';
    input.style.cssText = `
      padding: 2px 6px;
      border: 1px solid #dadce0;
      border-radius: 4px;
      font-size: 0.85em;
      width: 150px;
      outline: none;
    `;

    const saveBtn = document.createElement('button');
    saveBtn.textContent = '✓';
    saveBtn.className = 'meeting-note-save';
    saveBtn.style.cssText = `
      background: #1a73e8;
      color: white;
      border: none;
      border-radius: 3px;
      padding: 2px 6px;
      cursor: pointer;
      font-size: 0.9em;
    `;

    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = '✕';
    cancelBtn.className = 'meeting-note-cancel';
    cancelBtn.style.cssText = `
      background: #dadce0;
      color: #5f6368;
      border: none;
      border-radius: 3px;
      padding: 2px 6px;
      cursor: pointer;
      font-size: 0.9em;
    `;

    saveBtn.onclick = (e) => {
      e.stopPropagation();
      onSave(input.value);
    };

    cancelBtn.onclick = (e) => {
      e.stopPropagation();
      onCancel();
    };

    input.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.stopPropagation();
        onSave(input.value);
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        onCancel();
      }
    };

    container.appendChild(input);
    container.appendChild(saveBtn);
    container.appendChild(cancelBtn);

    // Focus input after a short delay
    setTimeout(() => input.focus(), 10);

    return container;
  },

  // Fuzzy match name with stored persons
  async findBestMatch(displayName, persons) {
    const cleanName = this.cleanDisplayName(displayName);
    const lowerName = cleanName.toLowerCase();

    // Try exact match first
    for (const [key, person] of Object.entries(persons)) {
      if (person.displayName.toLowerCase() === lowerName) {
        return { identifier: key, ...person };
      }
    }

    // Try alias match
    for (const [key, person] of Object.entries(persons)) {
      if (person.aliases && person.aliases.some(alias => 
        alias.toLowerCase() === lowerName
      )) {
        return { identifier: key, ...person };
      }
    }

    // Try partial match
    for (const [key, person] of Object.entries(persons)) {
      if (lowerName.includes(person.displayName.toLowerCase()) ||
          person.displayName.toLowerCase().includes(lowerName)) {
        return { identifier: key, ...person };
      }
    }

    return null;
  },

  // Wait for element to appear in DOM
  waitForElement(selector, timeout = 10000) {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      
      const checkElement = () => {
        const element = document.querySelector(selector);
        if (element) {
          resolve(element);
          return;
        }
        
        if (Date.now() - startTime > timeout) {
          reject(new Error(`Element ${selector} not found within ${timeout}ms`));
          return;
        }
        
        requestAnimationFrame(checkElement);
      };
      
      checkElement();
    });
  },

  // Log with extension prefix
  log(...args) {
    console.log('[Meeting Notes]', ...args);
  },

  // Error log
  error(...args) {
    console.error('[Meeting Notes]', ...args);
  }
};
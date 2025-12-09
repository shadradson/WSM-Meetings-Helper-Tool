// Options page JavaScript
let currentEditingIdentifier = null;
let allPersons = {};

// Initialize on page load
document.addEventListener('DOMContentLoaded', async () => {
  setupTabs();
  setupEventListeners();
  await loadData();
});

// Setup tab switching
function setupTabs() {
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabButtons.forEach(button => {
    button.addEventListener('click', () => {
      const targetTab = button.dataset.tab;

      // Remove active class from all tabs
      tabButtons.forEach(btn => btn.classList.remove('active'));
      tabContents.forEach(content => content.classList.remove('active'));

      // Add active class to clicked tab
      button.classList.add('active');
      document.getElementById(`${targetTab}-tab`).classList.add('active');
    });
  });
}

// Setup event listeners
function setupEventListeners() {
  // Search
  document.getElementById('searchInput').addEventListener('input', (e) => {
    filterContacts(e.target.value);
  });

  // Add contact
  document.getElementById('addContactBtn').addEventListener('click', () => {
    openContactModal();
  });

  // Modal controls
  document.querySelector('.modal-close').addEventListener('click', closeContactModal);
  document.getElementById('cancelBtn').addEventListener('click', closeContactModal);
  document.getElementById('saveContactBtn').addEventListener('click', saveContact);

  // Settings
  document.getElementById('meetEnabledSetting').addEventListener('change', (e) => {
    savePlatformSetting('meet', 'enabled', e.target.checked);
  });

  document.getElementById('teamsEnabledSetting').addEventListener('change', (e) => {
    savePlatformSetting('teams', 'enabled', e.target.checked);
  });

  document.getElementById('zoomEnabledSetting').addEventListener('change', (e) => {
    savePlatformSetting('zoom', 'enabled', e.target.checked);
  });

  document.getElementById('teamsGuestName').addEventListener('change', (e) => {
    savePlatformSetting('teams', 'defaultGuestName', e.target.value);
  });

  // Data management
  document.getElementById('exportDataBtn').addEventListener('click', exportData);
  document.getElementById('importDataBtn').addEventListener('click', () => {
    document.getElementById('importFileInput').click();
  });
  document.getElementById('importFileInput').addEventListener('change', importData);
}

// Load all data
async function loadData() {
  await loadContacts();
  await loadSettings();
}

// Load contacts
async function loadContacts() {
  try {
    const data = await chrome.storage.local.get('persons');
    allPersons = data.persons || {};
    renderContacts(allPersons);
  } catch (error) {
    console.error('Error loading contacts:', error);
  }
}

// Render contacts
function renderContacts(persons) {
  const contactsList = document.getElementById('contactsList');
  const emptyState = document.getElementById('emptyState');
  const entries = Object.entries(persons);

  if (entries.length === 0) {
    contactsList.style.display = 'none';
    emptyState.style.display = 'block';
    return;
  }

  contactsList.style.display = 'flex';
  emptyState.style.display = 'none';

  contactsList.innerHTML = entries.map(([identifier, person]) => `
    <div class="contact-card" data-identifier="${identifier}">
      <div class="contact-info">
        <div class="contact-name">${person.displayName}</div>
        <div class="contact-identifier">${identifier}</div>
        <div class="contact-note">${person.note || 'No note'}</div>
      </div>
      <div class="contact-actions">
        <button class="btn-icon btn-edit" data-identifier="${identifier}">
          ✏️ Edit
        </button>
        <button class="btn-icon btn-delete" data-identifier="${identifier}">
          🗑️ Delete
        </button>
      </div>
    </div>
  `).join('');

  // Add event listeners to action buttons
  document.querySelectorAll('.btn-edit').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const identifier = e.target.dataset.identifier;
      editContact(identifier);
    });
  });

  document.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const identifier = e.target.dataset.identifier;
      deleteContact(identifier);
    });
  });
}

// Filter contacts
function filterContacts(query) {
  if (!query) {
    renderContacts(allPersons);
    return;
  }

  const lowerQuery = query.toLowerCase();
  const filtered = {};

  Object.entries(allPersons).forEach(([identifier, person]) => {
    if (
      identifier.toLowerCase().includes(lowerQuery) ||
      person.displayName.toLowerCase().includes(lowerQuery) ||
      person.note.toLowerCase().includes(lowerQuery)
    ) {
      filtered[identifier] = person;
    }
  });

  renderContacts(filtered);
}

// Open contact modal
function openContactModal(identifier = null) {
  const modal = document.getElementById('contactModal');
  const modalTitle = document.getElementById('modalTitle');
  
  currentEditingIdentifier = identifier;

  if (identifier && allPersons[identifier]) {
    // Edit mode
    const person = allPersons[identifier];
    modalTitle.textContent = 'Edit Contact';
    document.getElementById('contactName').value = person.displayName;
    document.getElementById('contactEmail').value = identifier.includes('@') ? identifier : '';
    document.getElementById('contactNote').value = person.note || '';
    document.getElementById('contactAliases').value = person.aliases ? person.aliases.join(', ') : '';
  } else {
    // Add mode
    modalTitle.textContent = 'Add Contact';
    document.getElementById('contactName').value = '';
    document.getElementById('contactEmail').value = '';
    document.getElementById('contactNote').value = '';
    document.getElementById('contactAliases').value = '';
  }

  modal.style.display = 'flex';
}

// Close contact modal
function closeContactModal() {
  document.getElementById('contactModal').style.display = 'none';
  currentEditingIdentifier = null;
}

// Save contact
async function saveContact() {
  const name = document.getElementById('contactName').value.trim();
  const email = document.getElementById('contactEmail').value.trim();
  const note = document.getElementById('contactNote').value.trim();
  const aliasesText = document.getElementById('contactAliases').value.trim();

  if (!name || !note) {
    alert('Please fill in the required fields (Name and Note)');
    return;
  }

  const aliases = aliasesText 
    ? aliasesText.split(',').map(a => a.trim()).filter(a => a)
    : [];

  const identifier = email || name.toLowerCase().replace(/\s+/g, '_');

  try {
    const data = await chrome.storage.local.get('persons');
    const persons = data.persons || {};

    persons[identifier] = {
      displayName: name,
      note: note,
      aliases: aliases,
      lastUpdated: new Date().toISOString()
    };

    await chrome.storage.local.set({ persons });
    
    allPersons = persons;
    renderContacts(allPersons);
    closeContactModal();
  } catch (error) {
    console.error('Error saving contact:', error);
    alert('Failed to save contact');
  }
}

// Edit contact
function editContact(identifier) {
  openContactModal(identifier);
}

// Delete contact
async function deleteContact(identifier) {
  if (!confirm('Are you sure you want to delete this contact?')) {
    return;
  }

  try {
    const data = await chrome.storage.local.get('persons');
    const persons = data.persons || {};
    
    delete persons[identifier];
    
    await chrome.storage.local.set({ persons });
    
    allPersons = persons;
    renderContacts(allPersons);
  } catch (error) {
    console.error('Error deleting contact:', error);
    alert('Failed to delete contact');
  }
}

// Load settings
async function loadSettings() {
  try {
    const data = await chrome.storage.local.get('settings');
    const settings = data.settings || {};

    document.getElementById('meetEnabledSetting').checked = 
      settings.meet?.enabled !== false;
    document.getElementById('teamsEnabledSetting').checked = 
      settings.teams?.enabled !== false;
    document.getElementById('zoomEnabledSetting').checked = 
      settings.zoom?.enabled !== false;
    document.getElementById('teamsGuestName').value = 
      settings.teams?.defaultGuestName || '';
  } catch (error) {
    console.error('Error loading settings:', error);
  }
}

// Save platform setting
async function savePlatformSetting(platform, key, value) {
  try {
    const data = await chrome.storage.local.get('settings');
    const settings = data.settings || {};

    if (!settings[platform]) {
      settings[platform] = {};
    }

    settings[platform][key] = value;

    await chrome.storage.local.set({ settings });
    console.log(`Saved ${platform}.${key} = ${value}`);
  } catch (error) {
    console.error('Error saving setting:', error);
  }
}

// Export data
async function exportData() {
  try {
    const [personsData, settingsData] = await Promise.all([
      chrome.storage.local.get('persons'),
      chrome.storage.local.get('settings')
    ]);

    const exportData = {
      version: '1.0',
      exportDate: new Date().toISOString(),
      persons: personsData.persons || {},
      settings: settingsData.settings || {}
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { 
      type: 'application/json' 
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meeting-notes-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error exporting data:', error);
    alert('Failed to export data');
  }
}

// Import data
async function importData(event) {
  const file = event.target.files[0];
  if (!file) return;

  try {
    const text = await file.text();
    const data = JSON.parse(text);

    if (!data.persons || !data.settings) {
      alert('Invalid backup file format');
      return;
    }

    if (!confirm('This will replace all existing data. Continue?')) {
      return;
    }

    await chrome.storage.local.set({
      persons: data.persons,
      settings: data.settings
    });

    alert('Data imported successfully!');
    await loadData();
  } catch (error) {
    console.error('Error importing data:', error);
    alert('Failed to import data');
  } finally {
    event.target.value = '';
  }
}

// Listen for storage changes
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local') {
    if (changes.persons) {
      allPersons = changes.persons.newValue || {};
      renderContacts(allPersons);
    }
    if (changes.settings) {
      loadSettings();
    }
  }
});
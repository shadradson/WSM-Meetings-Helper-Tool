// Popup JavaScript
document.addEventListener('DOMContentLoaded', async () => {
  // Load contact count
  loadContactCount();
  
  // Load platform settings
  loadPlatformSettings();
  
  // Setup event listeners
  setupEventListeners();
});

// Load and display contact count
async function loadContactCount() {
  try {
    const data = await chrome.storage.local.get('persons');
    const persons = data.persons || {};
    const count = Object.keys(persons).length;
    
    document.getElementById('contactCount').textContent = count;
  } catch (error) {
    console.error('Error loading contact count:', error);
    document.getElementById('contactCount').textContent = '—';
  }
}

// Load platform toggle states
async function loadPlatformSettings() {
  try {
    const data = await chrome.storage.local.get('settings');
    const settings = data.settings || {};
    
    // Set toggle states
    document.getElementById('meetEnabled').checked = 
      settings.meet?.enabled !== false;
    document.getElementById('teamsEnabled').checked = 
      settings.teams?.enabled !== false;
    document.getElementById('zoomEnabled').checked = 
      settings.zoom?.enabled !== false;
  } catch (error) {
    console.error('Error loading platform settings:', error);
  }
}

// Save platform setting
async function savePlatformSetting(platform, enabled) {
  try {
    const data = await chrome.storage.local.get('settings');
    const settings = data.settings || {};
    
    if (!settings[platform]) {
      settings[platform] = {};
    }
    
    settings[platform].enabled = enabled;
    
    await chrome.storage.local.set({ settings });
    console.log(`${platform} ${enabled ? 'enabled' : 'disabled'}`);
  } catch (error) {
    console.error('Error saving platform setting:', error);
  }
}

// Setup event listeners
function setupEventListeners() {
  // Open options page button
  document.getElementById('openOptions').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
  
  // Platform toggles
  document.getElementById('meetEnabled').addEventListener('change', (e) => {
    savePlatformSetting('meet', e.target.checked);
  });
  
  document.getElementById('teamsEnabled').addEventListener('change', (e) => {
    savePlatformSetting('teams', e.target.checked);
  });
  
  document.getElementById('zoomEnabled').addEventListener('change', (e) => {
    savePlatformSetting('zoom', e.target.checked);
  });
}

// Listen for storage changes
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local') {
    if (changes.persons) {
      loadContactCount();
    }
    if (changes.settings) {
      loadPlatformSettings();
    }
  }
});
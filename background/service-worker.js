// Background service worker for Meeting Notes extension

// Initialize storage on extension install
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('[Meeting Notes] Extension installed/updated:', details.reason);
  
  // Initialize storage if not already done
  const data = await chrome.storage.local.get(['persons', 'settings']);
  
  if (!data.persons) {
    await chrome.storage.local.set({ persons: {} });
    console.log('[Meeting Notes] Initialized persons storage');
  }
  
  if (!data.settings) {
    await chrome.storage.local.set({
      settings: {
        teams: {
          defaultGuestName: '',
          enabled: true
        },
        meet: {
          enabled: true
        },
        zoom: {
          enabled: true
        }
      }
    });
    console.log('[Meeting Notes] Initialized settings storage');
  }
});

// Handle messages from content scripts or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[Meeting Notes] Received message:', message);
  
  switch (message.type) {
    case 'GET_PERSONS':
      chrome.storage.local.get('persons').then(data => {
        sendResponse({ success: true, persons: data.persons || {} });
      });
      return true; // Keep channel open for async response
      
    case 'GET_PERSON':
      chrome.storage.local.get('persons').then(data => {
        const persons = data.persons || {};
        const person = persons[message.identifier] || null;
        sendResponse({ success: true, person });
      });
      return true;
      
    case 'SAVE_PERSON':
      chrome.storage.local.get('persons').then(async data => {
        const persons = data.persons || {};
        persons[message.identifier] = {
          displayName: message.personData.displayName,
          note: message.personData.note || '',
          aliases: message.personData.aliases || [],
          lastUpdated: new Date().toISOString()
        };
        await chrome.storage.local.set({ persons });
        sendResponse({ success: true, person: persons[message.identifier] });
      });
      return true;
      
    case 'DELETE_PERSON':
      chrome.storage.local.get('persons').then(async data => {
        const persons = data.persons || {};
        delete persons[message.identifier];
        await chrome.storage.local.set({ persons });
        sendResponse({ success: true });
      });
      return true;
      
    case 'GET_SETTINGS':
      chrome.storage.local.get('settings').then(data => {
        sendResponse({ success: true, settings: data.settings || {} });
      });
      return true;
      
    case 'UPDATE_SETTINGS':
      chrome.storage.local.get('settings').then(async data => {
        const currentSettings = data.settings || {};
        const updatedSettings = { ...currentSettings, ...message.settings };
        await chrome.storage.local.set({ settings: updatedSettings });
        sendResponse({ success: true, settings: updatedSettings });
      });
      return true;
      
    case 'EXPORT_DATA':
      Promise.all([
        chrome.storage.local.get('persons'),
        chrome.storage.local.get('settings')
      ]).then(([personsData, settingsData]) => {
        const exportData = {
          version: '1.0',
          exportDate: new Date().toISOString(),
          persons: personsData.persons || {},
          settings: settingsData.settings || {}
        };
        sendResponse({ success: true, data: exportData });
      });
      return true;
      
    case 'IMPORT_DATA':
      chrome.storage.local.set({
        persons: message.data.persons || {},
        settings: message.data.settings || {}
      }).then(() => {
        sendResponse({ success: true });
      });
      return true;
      
    default:
      sendResponse({ success: false, error: 'Unknown message type' });
  }
});

// Monitor storage changes and log them
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local') {
    console.log('[Meeting Notes] Storage changed:', changes);
  }
});

console.log('[Meeting Notes] Background service worker initialized');
// Storage module for managing person notes and settings
const Storage = {
  // Initialize default storage structure
  async initialize() {
    const data = await chrome.storage.local.get(['persons', 'settings']);
    
    if (!data.persons) {
      await chrome.storage.local.set({ persons: {} });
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
    }
  },

  // Get all persons
  async getAllPersons() {
    const data = await chrome.storage.local.get('persons');
    return data.persons || {};
  },

  // Get person by identifier (email or name)
  async getPerson(identifier) {
    const persons = await this.getAllPersons();
    
    // Try exact match first
    if (persons[identifier]) {
      return persons[identifier];
    }
    
    // Try finding by display name or aliases
    for (const [key, person] of Object.entries(persons)) {
      if (person.displayName === identifier) {
        return person;
      }
      if (person.aliases && person.aliases.includes(identifier)) {
        return person;
      }
    }
    
    return null;
  },

  // Save or update person
  async savePerson(identifier, personData) {
    const persons = await this.getAllPersons();
    
    persons[identifier] = {
      displayName: personData.displayName || identifier,
      note: personData.note || '',
      aliases: personData.aliases || [],
      lastUpdated: new Date().toISOString()
    };
    
    await chrome.storage.local.set({ persons });
    return persons[identifier];
  },

  // Delete person
  async deletePerson(identifier) {
    const persons = await this.getAllPersons();
    delete persons[identifier];
    await chrome.storage.local.set({ persons });
  },

  // Get settings
  async getSettings() {
    const data = await chrome.storage.local.get('settings');
    return data.settings || {};
  },

  // Update settings
  async updateSettings(newSettings) {
    const currentSettings = await this.getSettings();
    const updatedSettings = { ...currentSettings, ...newSettings };
    await chrome.storage.local.set({ settings: updatedSettings });
    return updatedSettings;
  },

  // Get platform-specific setting
  async getPlatformSetting(platform) {
    const settings = await this.getSettings();
    return settings[platform] || {};
  },

  // Update platform-specific setting
  async updatePlatformSetting(platform, platformSettings) {
    const settings = await this.getSettings();
    settings[platform] = { ...settings[platform], ...platformSettings };
    await chrome.storage.local.set({ settings });
    return settings[platform];
  },

  // Search persons by name
  async searchPersons(query) {
    const persons = await this.getAllPersons();
    const lowerQuery = query.toLowerCase();
    
    return Object.entries(persons)
      .filter(([key, person]) => {
        return (
          key.toLowerCase().includes(lowerQuery) ||
          person.displayName.toLowerCase().includes(lowerQuery) ||
          person.note.toLowerCase().includes(lowerQuery) ||
          (person.aliases && person.aliases.some(alias => 
            alias.toLowerCase().includes(lowerQuery)
          ))
        );
      })
      .map(([key, person]) => ({ identifier: key, ...person }));
  }
};

// Initialize storage on extension load
if (typeof chrome !== 'undefined' && chrome.storage) {
  Storage.initialize();
}
// Microsoft Teams content script
(async function() {
  'use strict';

  const PLATFORM = 'teams';
  
  let isEnabled = true;
  let persons = {};
  let processedParticipants = new Set();
  let defaultGuestName = '';

  // Initialize
  async function init() {
    Utils.log('Initializing Microsoft Teams integration...');
    
    // Check if platform is enabled
    const settings = await Storage.getPlatformSetting(PLATFORM);
    isEnabled = settings.enabled !== false;
    defaultGuestName = settings.defaultGuestName || '';
    
    if (!isEnabled) {
      Utils.log('Microsoft Teams integration is disabled');
      return;
    }

    // Load all persons
    persons = await Storage.getAllPersons();
    
    // Mark page for platform-specific styling
    document.body.setAttribute('data-meeting-platform', PLATFORM);
    
    // Auto-fill guest name if joining as guest
    autoFillGuestName();
    
    // Start observing for participants
    observeParticipants();
    
    // Process existing participants
    processAllParticipants();
  }

  // Auto-fill guest name when joining as guest
  async function autoFillGuestName() {
    if (!defaultGuestName) return;

    try {
      // Wait for guest name input field (Teams pre-join screen)
      const nameInput = await Utils.waitForElement(
        'input[data-tid="prejoin-display-name-input"], input[placeholder*="name" i], input[aria-label*="name" i]',
        5000
      ).catch(() => null);

      if (nameInput && !nameInput.value) {
        nameInput.value = defaultGuestName;
        nameInput.dispatchEvent(new Event('input', { bubbles: true }));
        nameInput.dispatchEvent(new Event('change', { bubbles: true }));
        Utils.log(`Auto-filled guest name: ${defaultGuestName}`);
      }
    } catch (error) {
      // Silently fail - user might not be joining as guest
    }
  }

  // Process all visible participants
  function processAllParticipants() {
    // Teams participant selectors
    const participantElements = document.querySelectorAll(
      '[data-tid="roster-participant"], [data-tid="participant-item"], .ts-calling-roster-item, [role="listitem"][data-participant-id]'
    );
    
    participantElements.forEach(element => {
      processParticipant(element);
    });
  }

  // Process individual participant
  async function processParticipant(participantElement) {
    try {
      // Find name element within participant container
      const nameElement = participantElement.querySelector(
        '[data-tid="participant-displayname"], .ts-calling-roster-item__displayname, [class*="displayname" i]'
      );
      
      if (!nameElement) {
        return;
      }

      const participantId = participantElement.getAttribute('data-participant-id') || 
                           participantElement.getAttribute('id') ||
                           nameElement.textContent;
      
      // Skip if already processed
      if (processedParticipants.has(participantId)) {
        return;
      }

      // Extract display name
      const displayName = Utils.cleanDisplayName(nameElement.textContent || '');

      if (!displayName || displayName === 'You' || displayName === 'Me') {
        return;
      }

      // Check if note already exists
      if (nameElement.querySelector('.meeting-note-display')) {
        processedParticipants.add(participantId);
        return;
      }

      // Find matching person
      const person = await Utils.findBestMatch(displayName, persons);
      
      // Create note display
      const noteElement = Utils.createNoteElement(person ? person.note : '');
      noteElement.dataset.participantId = participantId;
      noteElement.dataset.displayName = displayName;
      
      // Add click handler for inline editing
      noteElement.addEventListener('click', (e) => {
        e.stopPropagation();
        showInlineEditor(noteElement, displayName, person);
      });
      
      // Insert note element - Teams needs it after the name element
      if (nameElement.parentElement) {
        nameElement.parentElement.style.display = 'flex';
        nameElement.parentElement.style.alignItems = 'center';
        nameElement.parentElement.style.flexWrap = 'wrap';
      }
      nameElement.appendChild(noteElement);
      processedParticipants.add(participantId);
      
      if (person) {
        Utils.log(`Added note for ${displayName}: ${person.note}`);
      }
    } catch (error) {
      Utils.error('Error processing participant:', error);
    }
  }

  // Show inline editor
  function showInlineEditor(noteElement, displayName, person) {
    const currentNote = person ? person.note : '';
    
    // Create editor
    const editor = Utils.createInlineEditor(
      currentNote,
      async (newNote) => {
        // Save note
        const identifier = person ? person.identifier : Utils.generateIdentifier(displayName);
        await Storage.savePerson(identifier, {
          displayName: displayName,
          note: newNote,
          aliases: person ? person.aliases : []
        });
        
        // Update persons cache
        persons = await Storage.getAllPersons();
        
        // Update display
        noteElement.textContent = newNote ? ` (${newNote})` : '';
        noteElement.parentElement.replaceChild(noteElement, editor);
        
        Utils.log(`Saved note for ${displayName}: ${newNote}`);
      },
      () => {
        // Cancel editing
        noteElement.parentElement.replaceChild(noteElement, editor);
      }
    );
    
    // Replace note with editor
    noteElement.parentElement.replaceChild(editor, noteElement);
  }

  // Observe for new participants
  function observeParticipants() {
    const observer = new MutationObserver((mutations) => {
      let shouldProcess = false;
      
      mutations.forEach((mutation) => {
        if (mutation.addedNodes.length > 0) {
          shouldProcess = true;
        }
      });
      
      if (shouldProcess) {
        // Debounced processing
        clearTimeout(observeParticipants.timeout);
        observeParticipants.timeout = setTimeout(() => {
          processAllParticipants();
        }, 500);
      }
    });
    
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
    
    Utils.log('Observing for participant changes...');
  }

  // Listen for storage changes
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local') {
      if (changes.persons) {
        Utils.log('Person data updated, reloading...');
        persons = changes.persons.newValue || {};
        processedParticipants.clear();
        processAllParticipants();
      }
      
      if (changes.settings) {
        const newSettings = changes.settings.newValue;
        if (newSettings && newSettings.teams) {
          defaultGuestName = newSettings.teams.defaultGuestName || '';
        }
      }
    }
  });

  // Start the extension
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
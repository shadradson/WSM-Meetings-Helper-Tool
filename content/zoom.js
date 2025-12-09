// Zoom content script
(async function() {
  'use strict';

  const PLATFORM = 'zoom';
  
  let isEnabled = true;
  let persons = {};
  let processedParticipants = new Set();

  // Initialize
  async function init() {
    Utils.log('Initializing Zoom integration...');
    
    // Check if platform is enabled
    const settings = await Storage.getPlatformSetting(PLATFORM);
    isEnabled = settings.enabled !== false;
    
    if (!isEnabled) {
      Utils.log('Zoom integration is disabled');
      return;
    }

    // Load all persons
    persons = await Storage.getAllPersons();
    
    // Mark page for platform-specific styling
    document.body.setAttribute('data-meeting-platform', PLATFORM);
    
    // Start observing for participants
    observeParticipants();
    
    // Process existing participants
    processAllParticipants();
  }

  // Process all visible participants
  function processAllParticipants() {
    // Zoom participant selectors
    const participantElements = document.querySelectorAll(
      '.participants-item, [class*="participant-item"], .video-avatar__avatar, [class*="video-avatar"]'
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
        '.participants-item__display-name, [class*="display-name"], .video-avatar__avatar-name, [class*="avatar-name"]'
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

      if (!displayName || displayName === 'You' || displayName === '(You)') {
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
      
      // Insert note element - Zoom works best with appending
      if (nameElement.parentElement) {
        nameElement.parentElement.style.display = 'flex';
        nameElement.parentElement.style.flexDirection = 'column';
        nameElement.parentElement.style.alignItems = 'flex-start';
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
    if (areaName === 'local' && changes.persons) {
      Utils.log('Person data updated, reloading...');
      persons = changes.persons.newValue || {};
      processedParticipants.clear();
      processAllParticipants();
    }
  });

  // Start the extension
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
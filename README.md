# Meeting Notes Assistant - Chrome Extension

A Chrome extension that helps you manage personal notes for meeting participants across Google Meet, Microsoft Teams, and Zoom. Never forget how to pronounce someone's name or their preferred nickname again!

## Features

- 📝 **Personal Notes for Participants**: Add notes that appear next to participant names during meetings
- 🎯 **Multi-Platform Support**: Works with Google Meet, Microsoft Teams, and Zoom
- ✏️ **Inline Editing**: Click on any participant's name during a meeting to quickly add or edit notes
- 💾 **Local Storage**: All data is stored locally in your browser for privacy
- ⚙️ **Customizable Settings**: Enable/disable platforms individually
- 👤 **Teams Guest Name Auto-fill**: Automatically fill in your name when joining Teams as a guest
- 📤 **Data Export/Import**: Backup and restore your notes

## Use Cases

- **Name Pronunciation**: "Jason (Pronounced JAY-son, not JAH-son)"
- **Preferred Names**: "James (Prefers Jim)"
- **Important Details**: "Joan (Manager - East Coast division)"
- **Context Reminders**: "Sarah (Met at Q3 conference, works on API team)"

## Installation

### Step 1: Download the Extension

Clone or download this repository to your local machine.

### Step 2: Add Icons (Required)

The extension needs actual PNG icon files. You have two options:

**Option A: Create your own icons**
- Create three PNG images: 16x16, 48x48, and 128x128 pixels
- Save them as `icon16.png`, `icon48.png`, and `icon128.png` in the `icons/` folder
- Recommended design: A notepad or document icon with purple/blue gradient

**Option B: Use a placeholder**
- You can use any PNG images temporarily for testing
- Just ensure they're named correctly and placed in the `icons/` folder

### Step 3: Load the Extension in Chrome

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in the top-right corner)
3. Click "Load unpacked"
4. Select the extension directory (the folder containing `manifest.json`)
5. The extension should now appear in your extensions list

### Step 4: Pin the Extension (Optional)

- Click the puzzle piece icon in Chrome's toolbar
- Find "Meeting Notes Assistant" and click the pin icon
- The extension icon will now appear in your toolbar

## Usage

### Adding Contacts

**Method 1: Using the Options Page**
1. Click the extension icon in your toolbar
2. Click "Manage Contacts & Settings"
3. Click "+ Add Contact"
4. Fill in the person's details:
   - Name (required)
   - Email (optional, but helps with matching)
   - Note (required - this is what appears next to their name)
   - Aliases (optional - alternative names to match)
5. Click "Save"

**Method 2: Inline During Meetings**
1. Join a meeting on Google Meet, Teams, or Zoom
2. Look for participant names - they'll have a clickable note area
3. Click the note area next to any participant's name
4. Type your note and press Enter or click the checkmark

### Managing Notes

- **Edit**: Click the note during a meeting, or use the "Edit" button in the options page
- **Delete**: Use the "Delete" button in the options page
- **Search**: Use the search bar in the options page to find contacts quickly

### Settings

Access settings from the options page:

- **Platform Toggles**: Enable/disable the extension for each platform
- **Teams Guest Name**: Set a default name for joining Teams meetings as a guest
- **Export Data**: Download a JSON backup of all your notes
- **Import Data**: Restore notes from a backup file

## Project Structure

```
meeting-notes-extension/
├── manifest.json              # Extension configuration
├── background/
│   └── service-worker.js     # Background service worker
├── content/
│   ├── meet.js               # Google Meet integration
│   ├── teams.js              # Microsoft Teams integration
│   ├── zoom.js               # Zoom integration
│   └── notes.css             # Shared styles for notes
├── shared/
│   ├── storage.js            # Storage management utilities
│   └── utils.js              # Helper functions
├── popup/
│   ├── popup.html            # Extension popup
│   ├── popup.css             # Popup styles
│   └── popup.js              # Popup logic
├── options/
│   ├── options.html          # Settings page
│   ├── options.css           # Settings page styles
│   └── options.js            # Settings page logic
└── icons/
    ├── icon16.png            # 16x16 icon
    ├── icon48.png            # 48x48 icon
    └── icon128.png           # 128x128 icon
```

## Testing

### Google Meet
1. Go to [Google Meet](https://meet.google.com/)
2. Start or join a meeting
3. Notes should appear next to participant names in the participant list
4. Click on notes to edit them inline

### Microsoft Teams
1. Go to [Microsoft Teams](https://teams.microsoft.com/)
2. Join a meeting
3. If joining as a guest, your default name should auto-fill (if configured)
4. Notes should appear next to participant names in the roster

### Zoom
1. Go to [Zoom](https://zoom.us/)
2. Join a meeting in the browser
3. Notes should appear next to participant names in the participant panel

## Troubleshooting

### Notes not appearing?

1. Check that the platform is enabled in settings
2. Verify the extension is loaded (`chrome://extensions/`)
3. Refresh the meeting page
4. Check the browser console for errors (F12 → Console)

### Name matching not working?

- Try adding the person's email address to improve matching
- Add common variations of their name as aliases
- Names are matched using exact match first, then fuzzy matching

### Extension not loading?

1. Ensure all icon files are actual PNG images (not text placeholders)
2. Check for JavaScript errors in the console
3. Try reloading the extension from `chrome://extensions/`

## Privacy

- All data is stored locally in your browser using Chrome's Storage API
- No data is sent to external servers
- Notes are never shared with meeting platforms
- Export your data anytime for backup purposes

## Development

### Updating Platform Selectors

Meeting platforms frequently update their UI. If notes stop appearing:

1. Open the content script for the affected platform (`content/meet.js`, `content/teams.js`, or `content/zoom.js`)
2. Update the DOM selectors to match the new UI structure
3. Test thoroughly before deploying

### Adding New Platforms

To add support for a new platform:

1. Create a new content script in `content/` (e.g., `content/webex.js`)
2. Add the platform to [`manifest.json`](manifest.json:15) content scripts section
3. Add platform settings to [`shared/storage.js`](shared/storage.js:12) initialization
4. Update the UI in [`popup/popup.html`](popup/popup.html:30) and [`options/options.html`](options/options.html:69)

## Future Enhancements

- Chrome Sync support for cross-device note syncing
- Rich text notes with formatting
- Tags and categories for contacts
- Meeting history tracking
- Quick note templates
- Browser notifications for VIP participants

## License

This project is provided as-is for personal use.

## Support

For issues or questions:
1. Check the Troubleshooting section above
2. Review the browser console for error messages
3. Ensure all files are properly configured

---

**Version**: 1.0.0  
**Last Updated**: 2025-12-09
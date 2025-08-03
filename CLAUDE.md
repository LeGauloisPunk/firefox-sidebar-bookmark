# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Firefox browser extension called "BooKmarK SideBar" that provides a visual bookmark management sidebar with animated glow effects, custom icons, and intelligent tab detection. The extension uses manifest v2 and vanilla JavaScript with modern ES6+ features.

## Development Commands

This project has no build system, package.json, or automated tooling. All development is done directly with the source files:

- **Loading/Testing**: Load the extension in Firefox via `about:debugging` → "This Firefox" → "Load Temporary Add-on" → select `manifest.json`
- **No build step**: Files are served directly from the filesystem
- **No linting/testing**: Manual testing only via Firefox developer tools
- **Debugging**: Use Firefox DevTools console for sidebar (`F12`), and Browser Console (`Ctrl+Shift+J`) for background script

## Architecture Overview

### Core Components

The extension follows a classic WebExtension architecture with three main components:

1. **Background Script** (`background/background.js`)
   - `BackgroundManager` class handles extension lifecycle
   - Manages first-run setup, message passing between components
   - Monitors bookmark and tab changes
   - No automatic folder creation - users must manually select bookmark folders

2. **Sidebar** (`sidebar/sidebar.js`)
   - `BookmarkSidebar` class is the main controller
   - Handles bookmark loading, rendering with sections/groups
   - Manages drag & drop reordering with persistent storage
   - Real-time tab monitoring with animated glow rings (cyan-green for open, gold for active)
   - Advanced URL matching algorithm handles redirects and parameters

3. **Options Page** (`options/options.js`)
   - `OptionsManager` class for settings configuration
   - Folder selection interface with recursive folder tree
   - Theme selection and preference management

### Key Features Implementation

- **Glass-morphism UI**: CSS-based blur effects and translucent backgrounds
- **Theme System**: CSS custom properties with three themes (Default, Dark, Light)
- **Custom Icons**: Persistent storage of user-provided icon URLs per bookmark
- **Section Management**: Bookmarks organized into collapsible sections with custom names
- **Storage Strategy**: Uses `browser.storage.local` for all persistence (settings, custom icons, bookmark order, section states)

### Browser APIs Used

- `browser.bookmarks` - Core bookmark management
- `browser.tabs` - Tab monitoring and control  
- `browser.storage.local` - Persistent settings and state
- `browser.runtime` - Message passing between components
- `browser.sidebar` - Sidebar panel integration

### File Structure

```
├── manifest.json              # Extension manifest (v2)
├── background/background.js   # BackgroundManager class
├── sidebar/
│   ├── sidebar.html          # Main UI structure
│   ├── sidebar.css           # Glass-morphism styles + animations
│   └── sidebar.js            # BookmarkSidebar class (main logic)
├── options/
│   ├── options.html          # Settings page UI
│   ├── options.css           # Settings styling  
│   └── options.js            # OptionsManager class
└── icons/                    # Extension icons (16-96px)
```

## Important Implementation Details

- **No automatic folder creation**: Users must manually select bookmark folders in settings
- **URL matching**: Complex algorithm in `sidebar.js` handles redirects, parameters, and protocol variations
- **Drag & drop**: Custom implementation with visual feedback and persistent ordering
- **Theme application**: Dynamic CSS class switching with stored preferences
- **Message passing**: Background script coordinates between sidebar and options components
- **First-run detection**: Handled in background script, but minimal setup (no folder creation)

## WebExtension Permissions

- `bookmarks` - Read/write bookmark data
- `tabs` - Monitor and control browser tabs
- `storage` - Persist settings and custom data
- `activeTab` - Access current tab information
- `<all_urls>` - Required for favicon detection and tab monitoring

## Development Notes

- Extension uses modern async/await patterns throughout
- Class-based architecture for all main components
- CSS animations for glow rings use keyframe animations
- Storage operations are always async with proper error handling
- No external dependencies - pure vanilla JavaScript and CSS
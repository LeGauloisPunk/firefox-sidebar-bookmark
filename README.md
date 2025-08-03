# BooKmarK SideBar - Visual Bookmark Management

A modern Firefox extension that transforms bookmark management with a beautiful visual sidebar featuring animated glow rings, custom icons, and intelligent tab detection. Experience your bookmarks like never before with a clean, glass-morphism design and powerful features.

## ✨ Key Features

### 🎨 **Modern Visual Design**
- **Glass-morphism UI** with blur effects and translucent backgrounds
- **Animated glow rings** for open and active tabs
- **Three beautiful themes**: Default (colorful), Dark, and Light
- **Material Design** icons and typography
- **Responsive visual hierarchy** - non-open bookmarks fade subtly while open tabs shine

### 🔖 **Smart Bookmark Management**
- **User-selectable folders** - choose any bookmark folder to display
- **Recursive subfolder support** - includes bookmarks from all subfolders
- **Custom icons** - set personalized icons for any bookmark
- **Drag & drop reordering** with persistent order storage
- **Intelligent URL matching** - handles redirects and URL parameters

### 🌟 **Advanced Tab Integration**
- **Animated glow rings**:
  - 💙 **Cyan-green breathing glow**: Open tabs
  - 🧡 **Gold pulsing glow**: Active tab
- **Smart click behavior**: Focus existing tabs or open new ones
- **Real-time tab monitoring** with instant visual updates
- **Redirect handling** - recognizes tabs even after URL changes

### ➕ **Bookmark Creation & Editing**
- **Add bookmarks** via modal with title, URL, and custom icon support
- **Edit existing bookmarks** with right-click context menu
- **Custom icons** persist across browser sessions
- **Auto-fill** current tab information when adding bookmarks
- **Instant deletion** without confirmation dialogs

### 🎛️ **Customization & Settings**
- **Theme selector**: Choose from Default, Dark, or Light themes
- **Folder selection**: Pick any bookmark folder to display
- **Settings modal**: Clean, integrated settings interface
- **Persistent preferences**: All settings saved automatically

### 🔄 **Drag & Drop Reordering**
- **Visual drag feedback** with smooth animations
- **Persistent order** stored per folder
- **Real-time updates** across all extension instances

## 🛠️ Technologies Used

- **HTML5** - Semantic UI structure with accessibility features
- **CSS3** - Glass-morphism design with CSS custom properties and animations
- **JavaScript ES6+** - Modern async/await patterns and class-based architecture
- **Firefox WebExtensions APIs** - bookmarks, tabs, storage, runtime messaging
- **Google Material Icons** - Consistent iconography
- **Google Fonts** - Roboto typography for modern aesthetics

## 📦 Installation

### For Development/Testing:
1. Download or clone this repository
2. Open Firefox and navigate to `about:debugging`
3. Click "This Firefox" in the left sidebar
4. Click "Load Temporary Add-on"
5. Select the `manifest.json` file from the extension directory
6. The extension will be loaded and the sidebar will be available

### For End Users:
1. Install from Firefox Add-ons store (coming soon)
2. Open the sidebar via View > Sidebar > BooKmarK SideBar
3. Configure your preferred bookmark folder in settings

## 🚀 Usage

### First Time Setup
1. The extension automatically creates a "BookmarkSideBar" folder in your bookmarks toolbar
2. A sample bookmark is added to get you started

### Daily Use
- **Click tiles** to open bookmarks (focuses existing tab if already open)
- **Right-click tiles** for edit/delete context menu
- **Drag tiles** to reorder them with visual feedback
- **Add new bookmarks** using the + button (auto-fills current tab)
- **Hover tiles** for 1 second to see detailed tooltip
- **Watch glow rings** indicate open (cyan-green) and active (gold) tabs

## 🎨 Visual Features

- **Animated Glow Rings**: Beautiful breathing and pulsing effects for tab states
- **Glass-morphism Design**: Modern translucent backgrounds with blur effects
- **Theme System**: Three carefully crafted themes for different preferences
- **Visual Hierarchy**: Non-open bookmarks fade subtly while open tabs shine
- **Custom Icons**: Personalize bookmarks with your own icon URLs

## 🔧 Technical Details

### Project Structure
```
BooKmarK-SideBar/
├── manifest.json          # Extension manifest (v2)
├── background/
│   └── background.js      # Background script for tab monitoring
├── sidebar/
│   ├── sidebar.html       # Sidebar UI structure
│   ├── sidebar.css        # Glass-morphism styling & animations
│   └── sidebar.js         # Main sidebar logic & URL matching
├── options/
│   ├── options.html       # Legacy options page
│   ├── options.css        # Options styling
│   └── options.js         # Options logic
└── icons/                 # Extension icons (16px-96px)
```

### Key Features Implementation
- **URL Matching**: Advanced algorithm handles redirects and parameters
- **Theme System**: CSS custom properties with theme classes
- **Storage**: Persistent settings, custom icons, and bookmark order
- **Animations**: CSS keyframes for glow rings and hover effects
- **Responsive**: Adapts to different sidebar widths

## 📋 Version History

### v1.0.0 (Current)
- ✨ Initial release with full feature set
- 🎨 Glass-morphism design with animated glow rings
- 🌈 Three beautiful themes (Default, Dark, Light)
- 🔗 Intelligent URL matching for redirects
- 🖼️ Custom icon support with persistence
- 🎯 Visual hierarchy with opacity-based prominence
- ⚡ Real-time tab monitoring and instant updates

## 📝 License

MIT License - Feel free to use and modify as needed.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## 📁 Project Structure

```
FirefoxSideBarBookmark v2/
├── manifest.json              # Extension manifest
├── sidebar/
│   ├── sidebar.html          # Sidebar UI
│   ├── sidebar.css           # Sidebar styles
│   └── sidebar.js            # Sidebar functionality
├── options/
│   ├── options.html          # Settings page UI
│   ├── options.css           # Settings page styles
│   └── options.js            # Settings page functionality
├── background/
│   └── background.js         # Background script
├── icons/
│   ├── icon-16.png          # Extension icons
│   ├── icon-32.png
│   ├── icon-48.png
│   └── icon-96.png
└── README.md                # This file
```

## 🔧 Development

### Key Classes and Functions

#### `BookmarkSidebar` (sidebar.js)
- Main sidebar controller
- Handles bookmark loading, rendering, and interactions
- Manages drag & drop functionality
- Monitors tab changes for highlighting

#### `OptionsManager` (options.js)
- Settings page controller
- Folder selection and management
- Settings persistence

#### `BackgroundManager` (background.js)
- Background script coordinator
- Message passing between components
- First-run setup and default folder creation

### Browser APIs Used
- `browser.bookmarks` - Bookmark management
- `browser.tabs` - Tab monitoring and control
- `browser.storage.local` - Settings and order persistence
- `browser.runtime` - Message passing

## 🎯 Future Enhancements

- [ ] Enhanced drag & drop from browser tabs
- [ ] Bookmark import/export functionality
- [ ] Custom themes and color schemes
- [ ] Keyboard shortcuts for quick access
- [ ] Search and filter functionality
- [ ] Bookmark categories and tags
- [ ] Sync across devices

## 🐛 Known Issues

- Tab drag & drop from browser requires additional permissions
- Icon files are currently SVG format (may need PNG conversion for some browsers)

## 📄 License

This project is open source and available under the MIT License.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📞 Support

If you encounter any issues or have suggestions, please create an issue in the project repository.

---

**Enjoy your enhanced bookmark management experience!** 🚀

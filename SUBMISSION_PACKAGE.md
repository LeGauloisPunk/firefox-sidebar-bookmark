# Firefox Add-ons Submission Package

## Extension Details

**Name:** BooKmarK SideBar  
**Version:** 1.0.0  
**Category:** Productivity  
**License:** MIT  

## Description for Firefox Add-ons Store

### Short Description (132 characters max)
Transform bookmark management with animated glow rings, custom icons, and intelligent tab detection. Modern glass-morphism design.

### Full Description
Experience bookmarks like never before with BooKmarK SideBar - a revolutionary Firefox extension that transforms bookmark management into a beautiful, intuitive experience.

**🌟 Key Features:**
- **Animated Glow Rings**: Open tabs glow with breathing cyan-green rings, active tabs pulse with gold
- **Glass-morphism Design**: Modern translucent UI with blur effects and smooth animations
- **Three Beautiful Themes**: Choose from Default (colorful), Dark, or Light themes
- **Custom Icons**: Set personalized icons for any bookmark with persistent storage
- **Intelligent Tab Detection**: Handles redirects and URL parameters automatically
- **Visual Hierarchy**: Non-open bookmarks fade subtly while open tabs shine prominently

**🎯 Perfect For:**
- Power users who want quick bookmark access
- Visual learners who prefer icons over text lists
- Anyone who loves modern, beautiful interfaces
- Users with large bookmark collections

**🚀 How It Works:**
1. Select any bookmark folder to display in the sidebar
2. Watch as your bookmarks transform into beautiful visual tiles
3. See real-time glow effects indicating which tabs are open
4. Click tiles to focus existing tabs or open new ones
5. Customize with themes and personal icons

Transform your browsing experience today with BooKmarK SideBar!

## Technical Information

### Permissions Justification
- **bookmarks**: Required to read and manage user's bookmark folders and individual bookmarks
- **tabs**: Needed to monitor open tabs, switch between tabs, and detect active tab state
- **storage**: Essential for saving user preferences (theme, folder selection, custom icons, bookmark order)
- **activeTab**: Required to auto-fill current tab information when adding new bookmarks
- **<all_urls>**: Needed for favicon fetching and URL normalization across all websites

### Privacy Policy
This extension:
- ✅ Stores all data locally in Firefox's storage
- ✅ Does NOT collect or transmit any personal data
- ✅ Does NOT track user behavior
- ✅ Does NOT use analytics or telemetry
- ✅ Only accesses bookmark and tab data for functionality
- ✅ Custom icons are stored locally, not uploaded anywhere

#### Complete Privacy Policy Text for AMO Listing:
```
BooKmarK SideBar is designed with privacy as a core principle. This extension does not collect or transmit any personal information. All data is stored locally on your device using Firefox's secure storage APIs.

What We DO NOT Collect:
- No personal information is collected or transmitted
- No browsing history is tracked or stored externally
- No search terms are monitored or recorded
- No user behavior analytics are collected
- No telemetry or usage statistics are sent to external servers
- No cookies are installed by this extension
- No data is shared with third parties

What Data Stays Local:
The extension stores the following data locally on your device only:
1. User Preferences: Your selected theme (Default, Dark, or Light)
2. Folder Selection: Your chosen bookmark folder to display in the sidebar
3. Custom Icons: Any custom icons you assign to bookmarks
4. Bookmark Order: The arrangement of bookmarks if you drag and drop to reorder them

Bookmark and Tab Access:
The extension accesses your bookmarks and open tabs only to provide its core functionality: reading bookmark information to display tiles, monitoring open tabs to highlight which bookmarks are currently open, and switching focus to existing tabs when you click bookmark tiles.

Data Security:
All data processing occurs locally within your Firefox browser. No network requests are made except for fetching bookmark favicons (standard browser behavior). No external scripts or remote code execution. Complies with Firefox's security standards.

Your Control:
You have complete control over your data. Uninstalling the extension removes all stored preferences. You can reset settings at any time through the extension's settings modal. Custom icons can be removed individually through the bookmark edit interface.

Summary: BooKmarK SideBar stores only essential preferences locally on your device and never transmits any personal data. Your privacy is fully protected.
```

### Security Features
- All user data stored locally using Firefox's secure storage APIs
- No external network requests except for favicon fetching (standard browser behavior)
- No eval() or unsafe code execution
- Content Security Policy compliant
- Manifest v2 with minimal required permissions

## Files Included in Submission

### Core Files
- `manifest.json` - Extension manifest with proper metadata
- `README.md` - Comprehensive documentation
- `SUBMISSION_PACKAGE.md` - This submission guide

### Source Code
- `sidebar/sidebar.html` - Main sidebar interface
- `sidebar/sidebar.css` - Glass-morphism styling and animations
- `sidebar/sidebar.js` - Core functionality and URL matching logic
- `background/background.js` - Background script for tab monitoring
- `options/` - Legacy options page (for compatibility)

### Assets
- `icons/` - Extension icons in multiple sizes (16px, 32px, 48px, 96px)

## Testing Checklist

### Functionality Tests
- ✅ Bookmark folder selection works correctly
- ✅ Visual tiles display with proper favicons
- ✅ Glow rings animate correctly for open/active tabs
- ✅ Click behavior focuses existing tabs or opens new ones
- ✅ URL matching handles redirects and parameters
- ✅ Custom icons save and persist correctly
- ✅ Drag and drop reordering works smoothly
- ✅ Theme switching applies correctly
- ✅ Context menu edit/delete functions work
- ✅ Settings modal saves preferences

### Browser Compatibility
- ✅ Firefox 78+ (minimum required version)
- ✅ Works in private browsing mode
- ✅ Responsive to different sidebar widths
- ✅ Proper cleanup on extension disable/removal

### Performance Tests
- ✅ Smooth animations even with 100+ bookmarks
- ✅ Minimal memory usage
- ✅ Fast tab state updates
- ✅ Efficient URL matching algorithms

## Submission Checklist

### Pre-Submission
- ✅ Code review completed
- ✅ All features tested thoroughly
- ✅ Documentation updated
- ✅ Manifest permissions justified
- ✅ Privacy policy prepared
- ✅ Screenshots prepared (see SCREENSHOTS.md)
- ✅ Version number finalized

### Firefox Add-ons Developer Hub
1. Create developer account at addons.mozilla.org
2. Upload extension package (.zip of entire directory)
3. Fill in metadata using descriptions above
4. Upload screenshots and promotional images
5. Submit for review

### Post-Submission
- Monitor review status
- Respond to reviewer feedback if needed
- Plan future updates and features
- Gather user feedback for improvements

## Support and Maintenance

### Known Issues
- None currently identified

### Future Enhancements
- Bookmark import/export functionality
- Additional theme options
- Keyboard shortcuts
- Search and filtering
- Bookmark tags support

### Contact Information
- GitHub: [Your GitHub Profile]
- Email: [Your Email]
- Support: [Support Channel]

---

**Ready for Firefox Add-ons submission! 🚀**

// Background script for Visual Bookmark Sidebar Extension

class BackgroundManager {
    constructor() {
        this.init();
    }

    init() {
        this.setupMessageListeners();
        this.setupBookmarkListeners();
        this.setupTabListeners();
        this.initializeExtension();
    }

    async initializeExtension() {
        // Check if this is the first run
        const result = await browser.storage.local.get(['firstRun']);
        
        if (!result.firstRun) {
            await this.performFirstRunSetup();
            await browser.storage.local.set({ firstRun: false });
        }
    }

    async performFirstRunSetup() {
        try {
            // First run setup - no automatic folder creation
            // User will need to select a folder manually in settings
            console.log('First run setup completed - no automatic folder creation');
        } catch (error) {
            console.error('Error during first run setup:', error);
        }
    }

    setupMessageListeners() {
        browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
            switch (message.action) {
                case 'settingsUpdated':
                    this.handleSettingsUpdated(message);
                    break;
                case 'addBookmarkFromTab':
                    return this.handleAddBookmarkFromTab(message);
                case 'getTabInfo':
                    return this.handleGetTabInfo();
                case 'switchToTab':
                    return this.handleSwitchToTab(message);
                case 'openNewTab':
                    return this.handleOpenNewTab(message);
                default:
                    console.log('Unknown message action:', message.action);
            }
        });
    }

    setupBookmarkListeners() {
        // Listen for bookmark changes to notify sidebar
        if (browser.bookmarks.onCreated) {
            browser.bookmarks.onCreated.addListener((id, bookmark) => {
                this.notifySidebar('bookmarkCreated', { id, bookmark });
            });
        }

        if (browser.bookmarks.onRemoved) {
            browser.bookmarks.onRemoved.addListener((id, removeInfo) => {
                this.notifySidebar('bookmarkRemoved', { id, removeInfo });
            });
        }

        if (browser.bookmarks.onChanged) {
            browser.bookmarks.onChanged.addListener((id, changeInfo) => {
                this.notifySidebar('bookmarkChanged', { id, changeInfo });
            });
        }

        if (browser.bookmarks.onMoved) {
            browser.bookmarks.onMoved.addListener((id, moveInfo) => {
                this.notifySidebar('bookmarkMoved', { id, moveInfo });
            });
        }
    }

    setupTabListeners() {
        // Listen for tab changes to update sidebar highlighting
        if (browser.tabs.onActivated) {
            browser.tabs.onActivated.addListener((activeInfo) => {
                this.notifySidebar('tabActivated', activeInfo);
            });
        }

        if (browser.tabs.onUpdated) {
            browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
                if (changeInfo.status === 'complete' || changeInfo.url) {
                    this.notifySidebar('tabUpdated', { tabId, changeInfo, tab });
                }
            });
        }

        if (browser.tabs.onRemoved) {
            browser.tabs.onRemoved.addListener((tabId, removeInfo) => {
                this.notifySidebar('tabRemoved', { tabId, removeInfo });
            });
        }

        if (browser.tabs.onCreated) {
            browser.tabs.onCreated.addListener((tab) => {
                this.notifySidebar('tabCreated', { tab });
            });
        }
    }

    async handleSettingsUpdated(message) {
        // Settings were updated in options page
        console.log('Settings updated, folder ID:', message.folderId);
        this.notifySidebar('settingsUpdated', message);
    }

    async handleAddBookmarkFromTab(message) {
        try {
            const { tabId, folderId } = message;
            const tab = await browser.tabs.get(tabId);
            
            const bookmark = await browser.bookmarks.create({
                parentId: folderId,
                title: tab.title,
                url: tab.url
            });
            
            return { success: true, bookmark };
        } catch (error) {
            console.error('Error adding bookmark from tab:', error);
            return { success: false, error: error.message };
        }
    }

    async handleGetTabInfo() {
        try {
            const tabs = await browser.tabs.query({});
            const activeTab = await browser.tabs.query({ active: true, currentWindow: true });
            
            return {
                allTabs: tabs.map(tab => ({ id: tab.id, url: tab.url, title: tab.title })),
                activeTab: activeTab.length > 0 ? activeTab[0] : null
            };
        } catch (error) {
            console.error('Error getting tab info:', error);
            return { allTabs: [], activeTab: null };
        }
    }

    async handleSwitchToTab(message) {
        try {
            const { url } = message;
            const tabs = await browser.tabs.query({ url });
            
            if (tabs.length > 0) {
                const tab = tabs[0];
                await browser.tabs.update(tab.id, { active: true });
                await browser.windows.update(tab.windowId, { focused: true });
                return { success: true, tabId: tab.id };
            } else {
                return { success: false, error: 'Tab not found' };
            }
        } catch (error) {
            console.error('Error switching to tab:', error);
            return { success: false, error: error.message };
        }
    }

    async handleOpenNewTab(message) {
        try {
            const { url } = message;
            const tab = await browser.tabs.create({ url });
            return { success: true, tabId: tab.id };
        } catch (error) {
            console.error('Error opening new tab:', error);
            return { success: false, error: error.message };
        }
    }

    async notifySidebar(action, data) {
        // Try to send message to sidebar (if it's open)
        try {
            await browser.runtime.sendMessage({
                target: 'sidebar',
                action,
                data
            });
        } catch (error) {
            // Sidebar might not be open, which is fine
            console.log('Could not notify sidebar (probably not open):', error.message);
        }
    }

    // Context menu integration (optional enhancement)
    setupContextMenus() {
        try {
            browser.contextMenus.create({
                id: 'add-to-sidebar',
                title: 'Add to Bookmark Sidebar',
                contexts: ['page', 'tab']
            });

            browser.contextMenus.onClicked.addListener(async (info, tab) => {
                if (info.menuItemId === 'add-to-sidebar') {
                    const result = await browser.storage.local.get(['selectedFolderId']);
                    if (result.selectedFolderId) {
                        await this.handleAddBookmarkFromTab({
                            tabId: tab.id,
                            folderId: result.selectedFolderId
                        });
                    }
                }
            });
        } catch (error) {
            console.log('Context menus not supported or error creating:', error);
        }
    }
}

// Initialize background manager
new BackgroundManager();

class BookmarkSidebar {
    constructor() {
        this.bookmarks = []; // Keep for backward compatibility
        this.sections = []; // New: organized bookmark sections
        this.currentFolderId = null;
        this.currentFolderName = '';
        this.openTabs = [];
        this.activeTabUrl = '';
        this.draggedTile = null;
        this.currentTheme = 'default';
        this.customIcons = {}; // Store custom icons by bookmark ID
        this.collapsedSections = {}; // Store collapsed state by section ID
        this.customSectionNames = {}; // Store custom section names by section ID
        this.customSections = {}; // Store custom sections (not from folders)
        this.sectionOrder = []; // Store section display order
        
        this.init();
    }

    async init() {
        await this.loadSettings();
        await this.loadBookmarks();
        await this.loadTabInfo();
        this.setupEventListeners();
        this.startTabMonitoring();
    }

    async loadSettings() {
        try {
            const result = await browser.storage.local.get(['selectedFolderId', 'bookmarkOrder', 'selectedTheme', 'customIcons', 'collapsedSections', 'customSectionNames', 'customSections', 'sectionOrder']);
            
            if (result.selectedFolderId) {
                this.currentFolderId = result.selectedFolderId;
            }
            // No automatic folder creation - user must select folder in settings
            
            this.bookmarkOrder = result.bookmarkOrder || {};
            this.customIcons = result.customIcons || {};
            this.collapsedSections = result.collapsedSections || {};
            this.customSectionNames = result.customSectionNames || {};
            this.customSections = result.customSections || {};
            this.sectionOrder = result.sectionOrder || [];
            
            // Load and apply theme
            this.currentTheme = result.selectedTheme || 'default';
            this.applyTheme(this.currentTheme);
            
            // Listen for messages from background script
            browser.runtime.onMessage.addListener((message) => {
                if (message.type === 'BOOKMARK_ADDED') {
                    this.loadBookmarks();
                } else if (message.type === 'FOLDER_CHANGED') {
                    this.loadBookmarks();
                }
            });
        } catch (error) {
            console.error('Error loading settings:', error);
            // No automatic folder creation on error
        }
    }



    async loadBookmarks() {
        if (!this.currentFolderId) {
            this.showEmptyState();
            return;
        }

        try {
            const folder = await browser.bookmarks.getSubTree(this.currentFolderId);
            this.currentFolderName = folder[0].title;
            
            // Get organized sections from folder
            this.sections = this.extractBookmarksRecursively(folder[0]);
            
            // Add custom sections
            this.addCustomSections();
            
            // Apply section ordering
            this.applySectionOrder();
            
            // Apply collapsed states from storage
            this.applySectionStates();
            
            // Flatten bookmarks for backward compatibility
            this.bookmarks = this.flattenSections();
            
            // Apply custom order if exists
            this.applyCustomOrder();
            
            this.updateFolderInfo();
            this.renderSections();
        } catch (error) {
            console.error('Error loading bookmarks:', error);
            this.showEmptyState();
        }
    }

    extractBookmarksRecursively(node) {
        let sections = [];
        
        if (node.children) {
            // First, collect direct bookmarks (no section)
            const directBookmarks = [];
            
            for (const child of node.children) {
                if (child.url) {
                    // It's a direct bookmark
                    directBookmarks.push(child);
                }
            }
            
            // Add direct bookmarks as "Unsorted" section if any exist
            if (directBookmarks.length > 0) {
                sections.push({
                    id: 'direct',
                    title: 'Unsorted',
                    bookmarks: directBookmarks,
                    isCollapsed: false
                });
            }
            
            // Then, process folders as sections
            for (const child of node.children) {
                if (!child.url && child.children) {
                    // It's a folder - create a section
                    const folderBookmarks = this.extractBookmarksFromFolder(child);
                    if (folderBookmarks.length > 0) {
                        sections.push({
                            id: child.id,
                            title: child.title,
                            bookmarks: folderBookmarks,
                            isCollapsed: false // Default to expanded
                        });
                    }
                }
            }
        }
        
        return sections;
    }
    
    extractBookmarksFromFolder(folder) {
        let bookmarks = [];
        
        if (folder.children) {
            for (const child of folder.children) {
                if (child.url) {
                    // It's a bookmark
                    bookmarks.push(child);
                } else if (child.children) {
                    // It's a subfolder, recurse
                    bookmarks = bookmarks.concat(this.extractBookmarksFromFolder(child));
                }
            }
        }
        
        return bookmarks;
    }

    applySectionStates() {
        // Apply collapsed states from storage to sections
        for (const section of this.sections) {
            if (this.collapsedSections.hasOwnProperty(section.id)) {
                section.isCollapsed = this.collapsedSections[section.id];
            }
        }
    }

    addCustomSections() {
        // Add custom sections to the sections array
        for (const [sectionId, sectionData] of Object.entries(this.customSections)) {
            this.sections.push({
                id: sectionId,
                title: sectionData.title,
                bookmarks: sectionData.bookmarks || [],
                isCollapsed: false,
                isCustom: true
            });
        }
    }

    applySectionOrder() {
        if (this.sectionOrder.length === 0) {
            // Initialize section order if not set
            this.sectionOrder = this.sections.map(s => s.id);
            this.saveSectionOrder();
            return;
        }
        
        // Reorder sections based on saved order
        const orderedSections = [];
        const unorderedSections = [...this.sections];
        
        // Add sections in saved order
        for (const sectionId of this.sectionOrder) {
            const sectionIndex = unorderedSections.findIndex(s => s.id === sectionId);
            if (sectionIndex !== -1) {
                orderedSections.push(unorderedSections[sectionIndex]);
                unorderedSections.splice(sectionIndex, 1);
            }
        }
        
        // Add any new sections that weren't in the saved order (at the end)
        orderedSections.push(...unorderedSections);
        
        this.sections = orderedSections;
        
        // Update section order to include any new sections
        if (unorderedSections.length > 0) {
            this.sectionOrder = this.sections.map(s => s.id);
            this.saveSectionOrder();
        }
    }

    flattenSections() {
        // Flatten sections back to bookmark array for backward compatibility
        let allBookmarks = [];
        for (const section of this.sections) {
            allBookmarks = allBookmarks.concat(section.bookmarks);
        }
        return allBookmarks;
    }

    applyCustomOrder() {
        const orderKey = `order_${this.currentFolderId}`;
        const customOrder = this.bookmarkOrder[orderKey];
        
        if (customOrder && customOrder.length > 0) {
            const orderedBookmarks = [];
            const unorderedBookmarks = [...this.bookmarks];
            
            // Add bookmarks in custom order
            for (const bookmarkId of customOrder) {
                const bookmark = unorderedBookmarks.find(b => b.id === bookmarkId);
                if (bookmark) {
                    orderedBookmarks.push(bookmark);
                    unorderedBookmarks.splice(unorderedBookmarks.indexOf(bookmark), 1);
                }
            }
            
            // Add any remaining bookmarks
            orderedBookmarks.push(...unorderedBookmarks);
            this.bookmarks = orderedBookmarks;
        }
    }

    async loadTabInfo() {
        try {
            const tabs = await browser.tabs.query({});
            this.openTabs = tabs.map(tab => tab.url);
            
            const activeTab = await browser.tabs.query({ active: true, currentWindow: true });
            if (activeTab.length > 0) {
                this.activeTabUrl = activeTab[0].url;
            }
        } catch (error) {
            console.error('Error loading tab info:', error);
        }
    }

    updateFolderInfo() {
        const folderNameElement = document.getElementById('folderName');
        const bookmarkCountElement = document.getElementById('bookmarkCount');
        
        if (folderNameElement) {
            folderNameElement.textContent = this.currentFolderName || 'No folder selected';
        }
        
        if (bookmarkCountElement) {
            const count = this.bookmarks.length;
            bookmarkCountElement.textContent = `${count} bookmark${count !== 1 ? 's' : ''}`;
        }
    }

    renderSections() {
        const container = document.getElementById('bookmarkTiles');
        container.innerHTML = '';
        
        if (this.sections.length === 0) {
            this.showEmptyState();
            return;
        }
        
        let globalIndex = 0;
        
        this.sections.forEach((section) => {
            // Create section header
            const sectionHeader = this.createSectionHeader(section);
            container.appendChild(sectionHeader);
            
            // Create section content container
            const sectionContent = document.createElement('div');
            sectionContent.className = 'section-content';
            sectionContent.id = `section-content-${section.id}`;
            
            if (section.isCollapsed) {
                sectionContent.style.display = 'none';
            }
            
            // Add bookmarks to section
            section.bookmarks.forEach((bookmark) => {
                const tile = this.createBookmarkTile(bookmark, globalIndex);
                sectionContent.appendChild(tile);
                globalIndex++;
            });
            
            container.appendChild(sectionContent);
        });
        
        document.getElementById('emptyState').style.display = 'none';
    }
    
    renderBookmarks() {
        // Keep for backward compatibility - redirect to renderSections
        this.renderSections();
    }

    createSectionHeader(section) {
        const header = document.createElement('div');
        header.className = 'section-header';
        header.dataset.sectionId = section.id;
        header.draggable = true;
        
        const toggleIcon = document.createElement('span');
        toggleIcon.className = 'material-icons section-toggle';
        toggleIcon.textContent = section.isCollapsed ? 'chevron_right' : 'expand_more';
        
        const title = document.createElement('span');
        title.className = 'section-title';
        title.contentEditable = false;
        // Use custom name if available, otherwise use original folder name
        title.textContent = this.customSectionNames[section.id] || section.title;
        title.dataset.originalTitle = section.title;
        
        const count = document.createElement('span');
        count.className = 'section-count';
        count.textContent = `(${section.bookmarks.length})`;
        
        header.appendChild(toggleIcon);
        header.appendChild(title);
        header.appendChild(count);
        
        // Add click handler for collapse/expand (only on toggle icon and count)
        toggleIcon.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleSection(section.id);
        });
        
        count.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleSection(section.id);
        });
        
        // Add right-click context menu for section header
        header.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.showSectionContextMenu(e, section);
        });
        
        // Add drag-and-drop event handlers
        header.addEventListener('dragstart', (e) => {
            this.handleSectionDragStart(e, section);
        });
        
        header.addEventListener('dragover', (e) => {
            this.handleSectionDragOver(e);
        });
        
        header.addEventListener('drop', (e) => {
            this.handleSectionDrop(e, section);
        });
        
        header.addEventListener('dragend', (e) => {
            this.handleSectionDragEnd(e);
        });
        
        return header;
    }

    createAddSectionButton() {
        const button = document.createElement('div');
        button.className = 'add-section-btn';
        button.innerHTML = `
            <span class="material-icons">add</span>
            <span class="btn-text">Add Section</span>
        `;
        
        button.addEventListener('click', () => {
            this.createNewSection();
        });
        
        return button;
    }

    async createNewSection() {
        const sectionId = 'custom_' + Date.now();
        const sectionName = 'New Section';
        
        // Create new custom section
        this.customSections[sectionId] = {
            title: sectionName,
            bookmarks: []
        };
        
        // Add to section order (at the end)
        this.sectionOrder.push(sectionId);
        
        // Save to storage
        await this.saveCustomSections();
        await this.saveSectionOrder();
        
        // Reload sections to display the new one
        await this.loadBookmarks();
        
        // Auto-edit the new section name
        setTimeout(() => {
            this.startEditingSectionName(sectionId);
        }, 100);
    }

    async saveCustomSections() {
        try {
            await browser.storage.local.set({ customSections: this.customSections });
        } catch (error) {
            console.error('Error saving custom sections:', error);
        }
    }

    async saveSectionOrder() {
        try {
            await browser.storage.local.set({ sectionOrder: this.sectionOrder });
        } catch (error) {
            console.error('Error saving section order:', error);
        }
    }

    handleSectionDragStart(e, section) {
        this.draggedSection = section;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/html', e.target.outerHTML);
        
        // Add visual feedback
        e.target.style.opacity = '0.5';
        e.target.classList.add('dragging');
    }

    handleSectionDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        
        // Add visual feedback for drop target
        const header = e.currentTarget;
        if (header !== document.querySelector('.dragging')) {
            header.classList.add('drag-over');
        }
    }

    handleSectionDrop(e, targetSection) {
        e.preventDefault();
        
        if (!this.draggedSection || this.draggedSection.id === targetSection.id) {
            return;
        }
        
        // Find current positions
        const draggedIndex = this.sectionOrder.indexOf(this.draggedSection.id);
        const targetIndex = this.sectionOrder.indexOf(targetSection.id);
        
        if (draggedIndex !== -1 && targetIndex !== -1) {
            // Remove dragged section from its current position
            this.sectionOrder.splice(draggedIndex, 1);
            
            // Insert at new position
            const newTargetIndex = draggedIndex < targetIndex ? targetIndex - 1 : targetIndex;
            this.sectionOrder.splice(newTargetIndex, 0, this.draggedSection.id);
            
            // Save new order and reload
            this.saveSectionOrder();
            this.loadBookmarks();
        }
    }

    handleSectionDragEnd(e) {
        // Clean up visual feedback
        e.target.style.opacity = '';
        e.target.classList.remove('dragging');
        
        // Remove drag-over class from all headers
        document.querySelectorAll('.section-header').forEach(header => {
            header.classList.remove('drag-over');
        });
        
        this.draggedSection = null;
    }

    toggleSection(sectionId) {
        const section = this.sections.find(s => s.id === sectionId);
        if (!section) return;
        
        section.isCollapsed = !section.isCollapsed;
        
        // Update UI
        const content = document.getElementById(`section-content-${sectionId}`);
        const header = document.querySelector(`[data-section-id="${sectionId}"]`);
        const icon = header.querySelector('.section-toggle');
        
        if (section.isCollapsed) {
            content.style.display = 'none';
            icon.textContent = 'chevron_right';
        } else {
            content.style.display = 'grid';
            icon.textContent = 'expand_more';
            
            // Force layout recalculation to fix grid display bug
            setTimeout(() => {
                content.style.gridTemplateColumns = 'repeat(auto-fill, minmax(64px, 1fr))';
            }, 10);
        }
        
        // Save state
        this.saveCollapsedState(sectionId, section.isCollapsed);
    }

    async saveCollapsedState(sectionId, isCollapsed) {
        this.collapsedSections[sectionId] = isCollapsed;
        try {
            await browser.storage.local.set({ collapsedSections: this.collapsedSections });
        } catch (error) {
            console.error('Error saving collapsed state:', error);
        }
    }

    async saveSectionsData() {
        // Save custom sections and section order
        await browser.storage.local.set({ 
            customSections: this.customSections,
            sectionOrder: this.sectionOrder,
            customSectionNames: this.customSectionNames
        });
    }

    createAddSectionButton() {
    const button = document.createElement('div');
    button.className = 'add-section-btn';
    button.innerHTML = `
        <span class="material-icons">add</span>
        <span class="btn-text">Add Section</span>
    `;
    
    button.addEventListener('click', () => {
        this.createNewSection();
    });
    
    return button;
    }

    async createNewSection() {
    const sectionId = 'custom_' + Date.now();
    const sectionName = 'New Section';
    
    // Create new custom section
    this.customSections[sectionId] = {
        title: sectionName,
        bookmarks: []
    };
    
    // Add to section order (at the end)
    this.sectionOrder.push(sectionId);
    
    // Save to storage
    await this.saveCustomSections();
    await this.saveSectionOrder();
    
    // Reload sections to display the new one
    await this.loadBookmarks();
    
    // Auto-edit the new section name
    setTimeout(() => {
        this.startEditingSectionName(sectionId);
    }, 100);
    }

    async saveCustomSections() {
        try {
            await browser.storage.local.set({ customSections: this.customSections });
        } catch (error) {
            console.error('Error saving custom sections:', error);
        }
    }

    async saveSectionOrder() {
        try {
            await browser.storage.local.set({ sectionOrder: this.sectionOrder });
        } catch (error) {
            console.error('Error saving section order:', error);
        }
    }

    handleSectionDragStart(e, section) {
        this.draggedSection = section;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/html', e.target.outerHTML);
        
        // Add visual feedback
        e.target.style.opacity = '0.5';
        e.target.classList.add('dragging');
    }

    handleSectionDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        
        // Add visual feedback for drop target
        const header = e.currentTarget;
        if (header !== document.querySelector('.dragging')) {
            header.classList.add('drag-over');
        }
    }

handleSectionDrop(e, targetSection) {
    e.preventDefault();
    
    if (!this.draggedSection || this.draggedSection.id === targetSection.id) {
        return;
    }
    
    // Find current positions
    const draggedIndex = this.sectionOrder.indexOf(this.draggedSection.id);
    const targetIndex = this.sectionOrder.indexOf(targetSection.id);
    
    if (draggedIndex !== -1 && targetIndex !== -1) {
        // Remove dragged section from its current position
        this.sectionOrder.splice(draggedIndex, 1);
        
        // Insert at new position
        const newTargetIndex = draggedIndex < targetIndex ? targetIndex - 1 : targetIndex;
        this.sectionOrder.splice(newTargetIndex, 0, this.draggedSection.id);
        
        // Save new order and reload
        this.saveSectionOrder();
        this.saveSectionsData();
        this.loadBookmarks();
    }
}

handleSectionDragEnd(e) {
    // Clean up visual feedback
    e.target.style.opacity = '';
    e.target.classList.remove('dragging');
    
    // Remove drag-over class from all headers
    document.querySelectorAll('.section-header').forEach(header => {
        header.classList.remove('drag-over');
    });
    
    this.draggedSection = null;
}

toggleSection(sectionId) {
    const section = this.sections.find(s => s.id === sectionId);
    if (!section) return;
    
    section.isCollapsed = !section.isCollapsed;
    
    // Update UI
    const content = document.getElementById(`section-content-${sectionId}`);
    const header = document.querySelector(`[data-section-id="${sectionId}"]`);
    const icon = header.querySelector('.section-toggle');
    
    if (section.isCollapsed) {
        content.style.display = 'none';
        icon.textContent = 'chevron_right';
    } else {
        content.style.display = 'grid';
        icon.textContent = 'expand_more';
        
        // Force layout recalculation to fix grid display bug
        setTimeout(() => {
            content.style.gridTemplateColumns = 'repeat(auto-fill, minmax(64px, 1fr))';
        }, 10);
    }
    
    // Save state
    this.saveCollapsedState(sectionId, section.isCollapsed);
}

async saveCollapsedState(sectionId, isCollapsed) {
    this.collapsedSections[sectionId] = isCollapsed;
    try {
        await browser.storage.local.set({ collapsedSections: this.collapsedSections });
    } catch (error) {
        console.error('Error saving collapsed state:', error);
    }
}

async saveSectionsData() {
    // Save custom sections and section order
    await browser.storage.local.set({ 
        customSections: this.customSections,
        sectionOrder: this.sectionOrder,
        customSectionNames: this.customSectionNames
    });
}

showSectionContextMenu(event, section) {
    // Hide existing context menu if any
    this.hideContextMenu();
    
    const contextMenu = document.getElementById('contextMenu');
    contextMenu.innerHTML = '';
    
    // Create edit section name option
    const editOption = document.createElement('div');
    editOption.className = 'context-item';
    editOption.innerHTML = `
        <span class="material-icons">edit</span>
        <span>Edit Section Name</span>
    `;
    editOption.addEventListener('click', () => {
        // Hide existing context menu if any
        this.hideContextMenu();
        
        const contextMenu = document.getElementById('contextMenu');
        contextMenu.innerHTML = '';
        
        // Create edit section name option
        const editOption = document.createElement('div');
        editOption.className = 'context-item';
        editOption.innerHTML = `
            <span class="material-icons">edit</span>
            <span>Edit Section Name</span>
        `;
        editOption.addEventListener('click', () => {
            this.hideContextMenu();
            this.startEditingSectionName(section.id);
        });
        
        // Create reset section name option (if custom name exists)
        if (this.customSectionNames[section.id]) {
            const resetOption = document.createElement('div');
            resetOption.className = 'context-item';
            resetOption.innerHTML = `
                <span class="material-icons">refresh</span>
                <span>Reset to Original Name</span>
            `;
            resetOption.addEventListener('click', () => {
                this.hideContextMenu();
                this.resetSectionName(section.id);
            });
            contextMenu.appendChild(resetOption);
        }
        
        contextMenu.appendChild(editOption);
        
        // Position and show context menu
        contextMenu.style.display = 'block';
        contextMenu.style.left = `${event.clientX}px`;
        contextMenu.style.top = `${event.clientY}px`;
        
        // Hide context menu when clicking elsewhere
        setTimeout(() => {
            document.addEventListener('click', this.hideContextMenu.bind(this), { once: true });
        }, 10);
    }

    startEditingSectionName(sectionId) {
        const header = document.querySelector(`[data-section-id="${sectionId}"]`);
        const titleElement = header.querySelector('.section-title');
        
        const currentName = titleElement.textContent;
        const originalName = titleElement.dataset.originalTitle;
        
        // Create input element
        const input = document.createElement('input');
        input.type = 'text';
        input.value = currentName;
        input.className = 'section-name-input';
        input.style.cssText = `
            background: var(--bg-secondary);
            border: 1px solid var(--accent-primary);
            border-radius: 4px;
            padding: 2px 6px;
            font-size: 10px;
            font-weight: 600;
            color: var(--text-primary);
            text-transform: uppercase;
            letter-spacing: 0.3px;
            outline: none;
            width: 80px;
        `;
        
        // Replace title with input
        titleElement.style.display = 'none';
        titleElement.parentNode.insertBefore(input, titleElement);
        
        // Focus and select text
        input.focus();
        input.select();
        
        // Handle save on Enter or blur
        const saveEdit = () => {
            const newName = input.value.trim();
            if (newName && newName !== originalName) {
                this.saveSectionName(sectionId, newName);
                titleElement.textContent = newName;
            } else if (!newName || newName === originalName) {
                // Reset to original if empty or same as original
                this.resetSectionName(sectionId);
            }
            
            // Restore title element
            input.remove();
            titleElement.style.display = '';
        };
        
        const cancelEdit = () => {
            input.remove();
            titleElement.style.display = '';
        };
        
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                saveEdit();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                cancelEdit();
            }
        });
        
        input.addEventListener('blur', saveEdit);
    }

    async saveSectionName(sectionId, customName) {
        this.customSectionNames[sectionId] = customName;
        try {
            await browser.storage.local.set({ customSectionNames: this.customSectionNames });
        } catch (error) {
            console.error('Error saving custom section name:', error);
        }
    }

    async resetSectionName(sectionId) {
        delete this.customSectionNames[sectionId];
        try {
            await browser.storage.local.set({ customSectionNames: this.customSectionNames });
            // Update the display
            const header = document.querySelector(`[data-section-id="${sectionId}"]`);
            const titleElement = header.querySelector('.section-title');
            titleElement.textContent = titleElement.dataset.originalTitle;
        } catch (error) {
            console.error('Error resetting section name:', error);
        }
    }

    createBookmarkTile(bookmark, index) {
        const tile = document.createElement('div');
        tile.className = 'bookmark-tile';
        tile.dataset.bookmarkId = bookmark.id;
        tile.dataset.index = index;
        tile.draggable = true;
        
        // Determine tile state
        const isOpen = this.isBookmarkOpen(bookmark);
        const isActive = this.isBookmarkActive(bookmark);
        
        if (isActive) {
            tile.classList.add('active-tab');
        } else if (isOpen) {
            tile.classList.add('open-tab');
        }
        
        // Create favicon
        const favicon = document.createElement('img');
        favicon.className = 'bookmark-favicon';
        favicon.src = this.getBookmarkIcon(bookmark);
        favicon.alt = bookmark.title;
        favicon.onerror = () => {
            favicon.classList.add('error');
            favicon.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23666"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>';
        };
        
        // Create title
        const title = document.createElement('div');
        title.className = 'bookmark-title';
        title.textContent = bookmark.title;
        title.title = `${bookmark.title}\n${bookmark.url}`;
        
        tile.appendChild(favicon);
        tile.appendChild(title);
        
        // Add event listeners
        tile.addEventListener('click', () => this.handleTileClick(bookmark));
        tile.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            console.log('Right-click on tile, bookmark object:', bookmark);
            console.log('Bookmark ID:', bookmark.id, 'Title:', bookmark.title, 'URL:', bookmark.url);
            this.showContextMenu(e, bookmark);
        });
        tile.addEventListener('dragstart', (e) => this.handleDragStart(e, bookmark, index));
        tile.addEventListener('dragover', (e) => this.handleDragOver(e));
        tile.addEventListener('drop', (e) => this.handleDrop(e, index));
        tile.addEventListener('dragend', () => this.handleDragEnd());
        
        // Add tooltip functionality
        let tooltipTimeout;
        tile.addEventListener('mouseenter', (e) => {
            tooltipTimeout = setTimeout(() => {
                this.showTooltip(e, bookmark);
            }, 1000); // 1 second delay
        });
        
        tile.addEventListener('mouseleave', () => {
            clearTimeout(tooltipTimeout);
            this.hideTooltip();
        });
        
        tile.addEventListener('mousemove', (e) => {
            // Update tooltip position if it's visible
            if (document.getElementById('bookmarkTooltip').classList.contains('show')) {
                this.updateTooltipPosition(e);
            }
        });
        
        return tile;
    }

    getFaviconUrl(url) {
        try {
            const urlObj = new URL(url);
            return `https://www.google.com/s2/favicons?domain=${urlObj.hostname}&sz=32`;
        } catch (error) {
            return 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23666"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>';
        }
    }

    async saveCustomIcon(bookmarkId, iconUrl) {
        try {
            this.customIcons[bookmarkId] = iconUrl;
            await browser.storage.local.set({ customIcons: this.customIcons });
            console.log('Custom icon saved for bookmark:', bookmarkId, iconUrl);
        } catch (error) {
            console.error('Error saving custom icon:', error);
        }
    }

    getBookmarkIcon(bookmark) {
        // Check if there's a custom icon for this bookmark
        if (this.customIcons[bookmark.id]) {
            return this.customIcons[bookmark.id];
        }
        // Fall back to favicon
        return this.getFaviconUrl(bookmark.url);
    }

    isBookmarkOpen(bookmark) {
        // Check if any open tab matches this bookmark using improved URL matching
        return this.openTabs.some(tabUrl => {
            // Exact match first
            if (tabUrl === bookmark.url) {
                return true;
            }
            
            // "Starts with" match for redirects and parameters
            try {
                const bookmarkUrlObj = new URL(bookmark.url);
                const tabUrlObj = new URL(tabUrl);
                
                // Same origin and tab path starts with bookmark path
                if (bookmarkUrlObj.origin === tabUrlObj.origin) {
                    const bookmarkPath = bookmarkUrlObj.pathname.replace(/\/$/, '');
                    const tabPath = tabUrlObj.pathname.replace(/\/$/, '');
                    
                    // If bookmark path is root or tab path starts with bookmark path
                    if (bookmarkPath === '' || tabPath.startsWith(bookmarkPath)) {
                        return true;
                    }
                }
            } catch (e) {
                // Fallback to simple string matching if URL parsing fails
                return tabUrl.startsWith(bookmark.url);
            }
            
            return false;
        });
    }

    isBookmarkActive(bookmark) {
        // Check if the active tab matches this bookmark using improved URL matching
        if (!this.activeTabUrl) {
            return false;
        }
        
        // Exact match first
        if (this.activeTabUrl === bookmark.url) {
            return true;
        }
        
        // "Starts with" match for redirects and parameters
        try {
            const bookmarkUrlObj = new URL(bookmark.url);
            const activeTabUrlObj = new URL(this.activeTabUrl);
            
            // Same origin and active tab path starts with bookmark path
            if (bookmarkUrlObj.origin === activeTabUrlObj.origin) {
                const bookmarkPath = bookmarkUrlObj.pathname.replace(/\/$/, '');
                const activeTabPath = activeTabUrlObj.pathname.replace(/\/$/, '');
                
                // If bookmark path is root or active tab path starts with bookmark path
                if (bookmarkPath === '' || activeTabPath.startsWith(bookmarkPath)) {
                    return true;
                }
            }
        } catch (e) {
            // Fallback to simple string matching if URL parsing fails
            return this.activeTabUrl.startsWith(bookmark.url);
        }
        
        return false;
    }

    async handleTileClick(bookmark) {
        try {
            // Normalize URL for better matching
            const normalizeUrl = (url) => {
                try {
                    const urlObj = new URL(url);
                    // Remove trailing slash, fragment, and common tracking parameters
                    let normalized = urlObj.origin + urlObj.pathname.replace(/\/$/, '');
                    // Add search params but ignore common tracking params
                    const searchParams = new URLSearchParams(urlObj.search);
                    const trackingParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid'];
                    trackingParams.forEach(param => searchParams.delete(param));
                    if (searchParams.toString()) {
                        normalized += '?' + searchParams.toString();
                    }
                    return normalized;
                } catch (e) {
                    return url;
                }
            };
            
            const targetUrl = normalizeUrl(bookmark.url);
            
            // Get all tabs and check for matches
            const allTabs = await browser.tabs.query({});
            const matchingTab = allTabs.find(tab => {
                const tabUrl = normalizeUrl(tab.url);
                
                // Exact match (current logic)
                if (tabUrl === targetUrl || tab.url === bookmark.url) {
                    return true;
                }
                
                // "Starts with" match for redirects and parameters
                // Check if the open tab URL starts with the bookmark URL
                try {
                    const bookmarkUrlObj = new URL(bookmark.url);
                    const tabUrlObj = new URL(tab.url);
                    
                    // Same origin and tab path starts with bookmark path
                    if (bookmarkUrlObj.origin === tabUrlObj.origin) {
                        const bookmarkPath = bookmarkUrlObj.pathname.replace(/\/$/, '');
                        const tabPath = tabUrlObj.pathname.replace(/\/$/, '');
                        
                        // If bookmark path is root or tab path starts with bookmark path
                        if (bookmarkPath === '' || tabPath.startsWith(bookmarkPath)) {
                            return true;
                        }
                    }
                } catch (e) {
                    // Fallback to simple string matching if URL parsing fails
                    return tab.url.startsWith(bookmark.url);
                }
                
                return false;
            });
            
            if (matchingTab) {
                // Switch to existing tab
                await browser.tabs.update(matchingTab.id, { active: true });
                await browser.windows.update(matchingTab.windowId, { focused: true });
            } else {
                // Open new tab
                await browser.tabs.create({ url: bookmark.url });
            }
        } catch (error) {
            console.error('Error handling tile click:', error);
        }
    }

    handleDragStart(e, bookmark, index) {
        // Find which section this bookmark belongs to
        let sourceSection = null;
        let bookmarkIndexInSection = -1;
        
        for (const section of this.sections) {
            const bookmarkIndex = section.bookmarks.findIndex(b => b.id === bookmark.id);
            if (bookmarkIndex !== -1) {
                sourceSection = section;
                bookmarkIndexInSection = bookmarkIndex;
                break;
            }
        }
        
        this.draggedTile = { 
            bookmark, 
            sourceSection, 
            bookmarkIndexInSection,
            originalIndex: index 
        };
        e.target.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/html', e.target.outerHTML);
    }

    handleDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        e.target.closest('.bookmark-tile')?.classList.add('drag-over');
    }

    async handleDrop(e, targetIndex) {
        e.preventDefault();
        
        if (!this.draggedTile) return;
        
        // Find target section and position
        const targetTile = e.target.closest('.bookmark-tile');
        if (!targetTile) return;
        
        const targetBookmarkId = targetTile.dataset.bookmarkId;
        let targetSection = null;
        let targetIndexInSection = -1;
        
        // Find which section the target bookmark belongs to
        for (const section of this.sections) {
            const bookmarkIndex = section.bookmarks.findIndex(b => b.id === targetBookmarkId);
            if (bookmarkIndex !== -1) {
                targetSection = section;
                targetIndexInSection = bookmarkIndex;
                break;
            }
        }
        
        if (!targetSection || !this.draggedTile.sourceSection) return;
        
        const { bookmark, sourceSection, bookmarkIndexInSection } = this.draggedTile;
        
        // Remove from source section
        sourceSection.bookmarks.splice(bookmarkIndexInSection, 1);
        
        // Add to target section at target position
        targetSection.bookmarks.splice(targetIndexInSection, 0, bookmark);
        
        // Save sections data
        await this.saveSectionsData();
        
        // Re-render
        this.renderSections();
    }

    handleDragEnd() {
        document.querySelectorAll('.bookmark-tile').forEach(tile => {
            tile.classList.remove('dragging', 'drag-over');
        });
        document.getElementById('bookmarkTiles').classList.remove('drag-active');
        this.draggedTile = null;
    }

    async saveBookmarkOrder() {
        const orderKey = `order_${this.currentFolderId}`;
        this.bookmarkOrder[orderKey] = this.bookmarks.map(b => b.id);
        await browser.storage.local.set({ bookmarkOrder: this.bookmarkOrder });
    }

    showEmptyState() {
        const container = document.getElementById('bookmarkTiles');
        const emptyState = document.getElementById('emptyState');
        
        container.innerHTML = '';
        emptyState.style.display = 'flex';
    }

    setupEventListeners() {
        // Add bookmark button
        document.getElementById('addBookmarkBtn').addEventListener('click', () => {
            this.openAddBookmarkModal();
        });
        
        // Add section button
        document.getElementById('addSectionBtn').addEventListener('click', () => {
            this.addNewSection();
        });
        
        // Settings button
        document.getElementById('settingsBtn').addEventListener('click', () => {
            this.openSettingsModal();
        });
        
        // Modal events
        document.getElementById('closeModal').addEventListener('click', () => {
            this.hideAddBookmarkModal();
        });
        
        document.getElementById('cancelBtn').addEventListener('click', () => {
            this.hideAddBookmarkModal();
        });
        
        document.getElementById('addBookmarkForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleAddBookmark();
        });
        
        // Click outside modal to close
        document.getElementById('addBookmarkModal').addEventListener('click', (e) => {
            if (e.target.id === 'addBookmarkModal') {
                this.hideAddBookmarkModal();
            }
        });
        
        // Settings modal events
        document.getElementById('closeSettingsModal').addEventListener('click', () => {
            this.hideSettingsModal();
        });
        
        document.getElementById('cancelSettingsBtn').addEventListener('click', () => {
            this.hideSettingsModal();
        });
        
        document.getElementById('settingsForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleSaveSettings();
        });
        
        // Click outside settings modal to close
        document.getElementById('settingsModal').addEventListener('click', (e) => {
            if (e.target.id === 'settingsModal') {
                this.hideSettingsModal();
            }
        });
        
        // Edit bookmark modal events
        document.getElementById('closeEditModal').addEventListener('click', () => {
            this.hideEditBookmarkModal();
        });
        
        document.getElementById('cancelEditBtn').addEventListener('click', () => {
            this.hideEditBookmarkModal();
        });
        
        document.getElementById('editBookmarkForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleEditBookmark();
        });
        
        // Click outside edit modal to close
        document.getElementById('editBookmarkModal').addEventListener('click', (e) => {
            if (e.target.id === 'editBookmarkModal') {
                this.hideEditBookmarkModal();
            }
        });
        
        // Delete confirmation modal events
        document.getElementById('closeDeleteModal').addEventListener('click', () => {
            this.hideDeleteConfirmModal();
        });
        
        document.getElementById('cancelDeleteBtn').addEventListener('click', () => {
            this.hideDeleteConfirmModal();
        });
        
        document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
            this.handleDeleteBookmark();
        });
        
        // Click outside delete modal to close
        document.getElementById('deleteConfirmModal').addEventListener('click', (e) => {
            if (e.target.id === 'deleteConfirmModal') {
                this.hideDeleteConfirmModal();
            }
        });
        
        // Context menu events
        document.getElementById('editBookmarkOption').addEventListener('click', (e) => {
            e.stopPropagation();
            console.log('Edit option clicked, contextBookmark:', this.contextBookmark);
            if (this.contextBookmark) {
                const bookmark = this.contextBookmark; // Store reference before hiding
                this.hideContextMenu();
                this.openEditBookmarkModal(bookmark);
            } else {
                console.error('No context bookmark available for editing');
                alert('Error: No bookmark selected for editing');
            }
        });
        
        document.getElementById('deleteBookmarkOption').addEventListener('click', async (e) => {
            e.stopPropagation();
            console.log('Delete option clicked, contextBookmark:', this.contextBookmark);
            if (this.contextBookmark) {
                const bookmark = this.contextBookmark; // Store reference before hiding
                this.hideContextMenu();
                // Delete immediately without confirmation
                await this.handleDeleteBookmark(bookmark);
            } else {
                console.error('No context bookmark available for deletion');
                alert('Error: No bookmark selected for deletion');
            }
        });
        
        // Prevent context menu from closing when clicking on it
        document.getElementById('contextMenu').addEventListener('click', (e) => {
            e.stopPropagation();
        });
        
        // Tab drag and drop (simplified - would need more complex implementation)
        document.addEventListener('dragover', (e) => {
            e.preventDefault();
        });
        
        document.addEventListener('drop', (e) => {
            e.preventDefault();
            // This would handle tab drops from browser
        });
    }

    showContextMenu(event, bookmark) {
        console.log('Showing context menu for bookmark:', bookmark);
        const contextMenu = document.getElementById('contextMenu');
        this.contextBookmark = bookmark;
        
        // Position the context menu at the mouse position
        const rect = document.body.getBoundingClientRect();
        contextMenu.style.left = `${event.clientX}px`;
        contextMenu.style.top = `${event.clientY}px`;
        contextMenu.style.display = 'block';
        
        // Prevent the context menu from going off-screen
        const menuRect = contextMenu.getBoundingClientRect();
        if (menuRect.right > window.innerWidth) {
            contextMenu.style.left = `${event.clientX - menuRect.width}px`;
        }
        if (menuRect.bottom > window.innerHeight) {
            contextMenu.style.top = `${event.clientY - menuRect.height}px`;
        }
        
        // Hide context menu when clicking elsewhere (but not on the menu itself)
        setTimeout(() => {
            document.addEventListener('click', (e) => {
                if (!contextMenu.contains(e.target)) {
                    this.hideContextMenu();
                }
            }, { once: true });
        }, 0);
    }
    
    hideContextMenu() {
        console.log('Hiding context menu, contextBookmark was:', this.contextBookmark);
        const contextMenu = document.getElementById('contextMenu');
        contextMenu.style.display = 'none';
        this.contextBookmark = null;
    }
    
    showTooltip(event, bookmark) {
        const tooltip = document.getElementById('bookmarkTooltip');
        const titleElement = document.getElementById('tooltipTitle');
        const urlElement = document.getElementById('tooltipUrl');
        
        // Set tooltip content
        titleElement.textContent = bookmark.title;
        urlElement.textContent = bookmark.url;
        
        // Position tooltip
        this.updateTooltipPosition(event);
        
        // Show tooltip with animation
        tooltip.classList.add('show');
    }
    
    hideTooltip() {
        const tooltip = document.getElementById('bookmarkTooltip');
        tooltip.classList.remove('show');
    }
    
    updateTooltipPosition(event) {
        const tooltip = document.getElementById('bookmarkTooltip');
        const offsetX = 15;
        const offsetY = 15;
        
        // Initial position
        let left = event.clientX + offsetX;
        let top = event.clientY + offsetY;
        
        // Get tooltip dimensions (temporarily show to measure)
        const wasVisible = tooltip.classList.contains('show');
        if (!wasVisible) {
            tooltip.style.visibility = 'hidden';
            tooltip.style.opacity = '1';
            tooltip.style.display = 'block';
        }
        
        const rect = tooltip.getBoundingClientRect();
        const tooltipWidth = rect.width;
        const tooltipHeight = rect.height;
        
        // Reset temporary styles
        if (!wasVisible) {
            tooltip.style.visibility = '';
            tooltip.style.opacity = '';
            tooltip.style.display = '';
        }
        
        // Adjust position to prevent going off-screen
        if (left + tooltipWidth > window.innerWidth) {
            left = event.clientX - tooltipWidth - offsetX;
        }
        
        if (top + tooltipHeight > window.innerHeight) {
            top = event.clientY - tooltipHeight - offsetY;
        }
        
        // Ensure tooltip doesn't go off the left or top edges
        left = Math.max(10, left);
        top = Math.max(10, top);
        
        tooltip.style.left = `${left}px`;
        tooltip.style.top = `${top}px`;
    }

    async openAddBookmarkModal() {
        const modal = document.getElementById('addBookmarkModal');
        modal.style.display = 'flex';
        
        try {
            // Get current active tab information
            const tabs = await browser.tabs.query({ active: true, currentWindow: true });
            const currentTab = tabs[0];
            
            if (currentTab) {
                // Pre-fill form with current tab info
                document.getElementById('bookmarkTitle').value = currentTab.title || '';
                document.getElementById('bookmarkUrl').value = currentTab.url || '';
                console.log('Pre-filled add bookmark modal with:', { title: currentTab.title, url: currentTab.url });
            } else {
                // Clear form if no tab info available
                document.getElementById('bookmarkTitle').value = '';
                document.getElementById('bookmarkUrl').value = '';
            }
        } catch (error) {
            console.error('Error getting current tab info:', error);
            // Clear form on error
            document.getElementById('bookmarkTitle').value = '';
            document.getElementById('bookmarkUrl').value = '';
        }
        
        // Clear custom icon field
        document.getElementById('customIcon').value = '';
        
        // Focus on title field
        document.getElementById('bookmarkTitle').focus();
    }

    hideAddBookmarkModal() {
        document.getElementById('addBookmarkModal').style.display = 'none';
        document.getElementById('addBookmarkForm').reset();
    }

    async handleAddBookmark() {
        const title = document.getElementById('bookmarkTitle').value.trim();
        const url = document.getElementById('bookmarkUrl').value.trim();
        const customIcon = document.getElementById('customIcon').value.trim();
        
        if (!title || !url) {
            alert('Please enter both title and URL');
            return;
        }
        
        if (!this.currentFolderId) {
            alert('Please select a bookmark folder in settings first');
            return;
        }
        
        try {
            console.log('Creating bookmark:', { title, url, parentId: this.currentFolderId });
            
            const newBookmark = await browser.bookmarks.create({
                parentId: this.currentFolderId,
                title: title,
                url: url
            });
            
            console.log('Bookmark created successfully:', newBookmark);
            
            this.hideAddBookmarkModal();
            await this.loadBookmarks();
            
            // Send message to background script (non-critical)
            try {
                browser.runtime.sendMessage({
                    type: 'BOOKMARK_ADDED',
                    bookmark: { id: newBookmark.id, title, url, customIcon }
                });
            } catch (msgError) {
                console.log('Background script message failed (non-critical):', msgError);
            }
        } catch (error) {
            console.error('Error adding bookmark:', error);
            alert('Error adding bookmark. Please try again.');
        }
    }



    startTabMonitoring() {
        // Listen for tab changes
        if (browser.tabs.onActivated) {
            browser.tabs.onActivated.addListener(async () => {
                await this.loadTabInfo();
                this.renderBookmarks();
            });
        }
        
        if (browser.tabs.onUpdated) {
            browser.tabs.onUpdated.addListener(async () => {
                await this.loadTabInfo();
                this.renderBookmarks();
            });
        }
        
        if (browser.tabs.onRemoved) {
            browser.tabs.onRemoved.addListener(async () => {
                await this.loadTabInfo();
                this.renderBookmarks();
            });
        }
        
        // Listen for bookmark changes
        if (browser.bookmarks.onCreated) {
            browser.bookmarks.onCreated.addListener(() => {
                this.loadBookmarks();
            });
        }
        
        if (browser.bookmarks.onRemoved) {
            browser.bookmarks.onRemoved.addListener(() => {
                this.loadBookmarks();
            });
        }
        
        if (browser.bookmarks.onChanged) {
            browser.bookmarks.onChanged.addListener(() => {
                this.loadBookmarks();
            });
        }
    }

    async openSettingsModal() {
        const modal = document.getElementById('settingsModal');
        modal.style.display = 'flex';
        
        // Load available folders
        await this.loadFolderOptions();
        
        // Set current folder as selected
        const folderSelect = document.getElementById('folderSelect');
        folderSelect.value = this.currentFolderId;
        
        // Load current theme
        this.loadCurrentTheme();
    }

    hideSettingsModal() {
        const modal = document.getElementById('settingsModal');
        modal.style.display = 'none';
    }

    async loadFolderOptions() {
        try {
            const bookmarkTree = await browser.bookmarks.getTree();
            const folderSelect = document.getElementById('folderSelect');
            
            // Clear existing options
            folderSelect.innerHTML = '';
            
            // Add folders recursively
            this.addFolderOptions(bookmarkTree[0], folderSelect, '');
        } catch (error) {
            console.error('Error loading folder options:', error);
        }
    }

    addFolderOptions(node, selectElement, prefix) {
        if (node.children) {
            for (const child of node.children) {
                if (!child.url) { // It's a folder
                    const option = document.createElement('option');
                    option.value = child.id;
                    option.textContent = prefix + child.title;
                    selectElement.appendChild(option);
                    
                    // Add subfolders with indentation
                    this.addFolderOptions(child, selectElement, prefix + '  ');
                }
            }
        }
    }

    async handleSaveSettings() {
        const folderSelect = document.getElementById('folderSelect');
        const themeSelect = document.getElementById('themeSelect');
        const selectedFolderId = folderSelect.value;
        const selectedTheme = themeSelect.value;
        
        if (!selectedFolderId) {
            alert('Please select a folder');
            return;
        }
        
        try {
            // Save the selected folder and theme
            await browser.storage.local.set({ 
                selectedFolderId: selectedFolderId,
                selectedTheme: selectedTheme
            });
            
            // Update current folder
            this.currentFolderId = selectedFolderId;
            
            // Apply the selected theme
            this.applyTheme(selectedTheme);
            
            // Reload bookmarks
            await this.loadBookmarks();
            
            // Hide modal
            this.hideSettingsModal();
            
            // Send message to update sidebar
            browser.runtime.sendMessage({
                type: 'FOLDER_CHANGED',
                folderId: selectedFolderId
            });
        } catch (error) {
            console.error('Error saving settings:', error);
            alert('Failed to save settings. Please try again.');
        }
    }

    async openEditBookmarkModal(bookmark) {
        console.log('Opening edit modal for bookmark:', bookmark);
        
        if (!bookmark) {
            console.error('No bookmark provided to edit modal');
            alert('Error: No bookmark selected for editing');
            return;
        }
        
        const modal = document.getElementById('editBookmarkModal');
        modal.style.display = 'flex';
        
        // Store the bookmark being edited
        this.editingBookmark = bookmark;
        
        // Pre-fill with bookmark information
        const titleInput = document.getElementById('editBookmarkTitle');
        const urlInput = document.getElementById('editBookmarkUrl');
        const iconInput = document.getElementById('editCustomIcon');
        
        if (titleInput) titleInput.value = bookmark.title || '';
        if (urlInput) urlInput.value = bookmark.url || '';
        if (iconInput) iconInput.value = this.customIcons[bookmark.id] || '';
        
        // Focus on title input
        if (titleInput) titleInput.focus();
    }

    hideEditBookmarkModal() {
        const modal = document.getElementById('editBookmarkModal');
        modal.style.display = 'none';
        
        // Clear form and editing reference
        document.getElementById('editBookmarkForm').reset();
        this.editingBookmark = null;
    }

    async handleEditBookmark() {
        const title = document.getElementById('editBookmarkTitle').value.trim();
        const url = document.getElementById('editBookmarkUrl').value.trim();
        const customIcon = document.getElementById('editCustomIcon').value.trim();
        
        if (!title || !url) {
            alert('Please enter both title and URL');
            return;
        }
        
        if (!this.editingBookmark) {
            alert('No bookmark selected for editing');
            return;
        }
        
        try {
            // Update the bookmark
            const result = await browser.bookmarks.update(this.editingBookmark.id, {
                title: title,
                url: url
            });
            
            // Save custom icon if provided
            if (customIcon) {
                await this.saveCustomIcon(this.editingBookmark.id, customIcon);
            } else {
                // Remove custom icon if field is empty
                if (this.customIcons[this.editingBookmark.id]) {
                    delete this.customIcons[this.editingBookmark.id];
                    await browser.storage.local.set({ customIcons: this.customIcons });
                }
            }
            
            console.log('Bookmark updated successfully:', result);
            
            this.hideEditBookmarkModal();
            await this.loadBookmarks();
            
            // Send message to background script (don't await this as it might fail)
            try {
                browser.runtime.sendMessage({
                    type: 'BOOKMARK_UPDATED',
                    bookmark: { id: this.editingBookmark.id, title, url, customIcon }
                });
            } catch (msgError) {
                console.log('Background script message failed (non-critical):', msgError);
            }
        } catch (error) {
            console.error('Error updating bookmark:', error);
            alert('Failed to update bookmark. Please try again.');
        }
    }

    openDeleteConfirmModal(bookmark) {
        console.log('Opening delete modal for bookmark:', bookmark);
        
        if (!bookmark) {
            console.error('No bookmark provided to delete modal');
            alert('Error: No bookmark selected for deletion');
            return;
        }
        
        const modal = document.getElementById('deleteConfirmModal');
        modal.style.display = 'flex';
        
        // Store the bookmark being deleted
        this.deletingBookmark = bookmark;
        
        // Show bookmark info in confirmation
        const bookmarkInfo = document.getElementById('deleteBookmarkInfo');
        if (bookmarkInfo) {
            bookmarkInfo.textContent = `"${bookmark.title}" - ${bookmark.url}`;
        }
    }

    hideDeleteConfirmModal() {
        const modal = document.getElementById('deleteConfirmModal');
        modal.style.display = 'none';
        
        // Clear deleting reference
        this.deletingBookmark = null;
    }

    async handleDeleteBookmark(bookmark) {
        if (!bookmark) {
            alert('No bookmark selected for deletion');
            return;
        }
        
        try {
            // Delete the bookmark
            await browser.bookmarks.remove(bookmark.id);
            
            console.log('Bookmark deleted successfully:', bookmark.title);
            
            await this.loadBookmarks();
            
            // Send message to background script (don't await this as it might fail)
            try {
                browser.runtime.sendMessage({
                    type: 'BOOKMARK_DELETED',
                    bookmark: { id: bookmark.id, title: bookmark.title }
                });
            } catch (msgError) {
                console.log('Background script message failed (non-critical):', msgError);
            }
        } catch (error) {
            console.error('Error deleting bookmark:', error);
            alert('Failed to delete bookmark. Please try again.');
        }
    }

    // Theme Management Methods
    applyTheme(theme) {
        const body = document.body;
        
        // Remove existing theme classes
        body.classList.remove('theme-default', 'theme-dark', 'theme-light');
        
        // Apply new theme class
        if (theme === 'dark') {
            body.classList.add('theme-dark');
        } else if (theme === 'light') {
            body.classList.add('theme-light');
        }
        // Default theme doesn't need a class as it uses :root variables
        
        this.currentTheme = theme;
        console.log('Theme applied:', theme);
    }

    async saveTheme(theme) {
        try {
            await browser.storage.local.set({ selectedTheme: theme });
            this.applyTheme(theme);
            console.log('Theme saved:', theme);
        } catch (error) {
            console.error('Error saving theme:', error);
        }
    }

    loadCurrentTheme() {
        // Set the theme selector to current theme when opening settings
        const themeSelect = document.getElementById('themeSelect');
        if (themeSelect) {
            themeSelect.value = this.currentTheme;
        }
    }
}

// Initialize the sidebar when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new BookmarkSidebar();
});

class OptionsManager {
    constructor() {
        this.folders = [];
        this.selectedFolderId = null;
        this.settings = {
            showTooltips: true,
            autoRefresh: true
        };
        
        this.init();
    }

    async init() {
        await this.loadSettings();
        await this.loadFolders();
        this.setupEventListeners();
        this.updateUI();
    }

    async loadSettings() {
        try {
            const result = await browser.storage.local.get([
                'selectedFolderId', 
                'showTooltips', 
                'autoRefresh'
            ]);
            
            this.selectedFolderId = result.selectedFolderId;
            this.settings.showTooltips = result.showTooltips !== false;
            this.settings.autoRefresh = result.autoRefresh !== false;
        } catch (error) {
            console.error('Error loading settings:', error);
        }
    }

    async loadFolders() {
        try {
            const bookmarkTree = await browser.bookmarks.getTree();
            this.folders = this.extractFoldersRecursively(bookmarkTree[0]);
            this.populateFolderDropdown();
        } catch (error) {
            console.error('Error loading folders:', error);
            this.showStatus('Error loading bookmark folders', 'error');
        }
    }

    extractFoldersRecursively(node, depth = 0) {
        let folders = [];
        
        if (node.children) {
            for (const child of node.children) {
                if (!child.url) { // It's a folder
                    folders.push({
                        id: child.id,
                        title: child.title,
                        depth: depth,
                        parentId: node.id
                    });
                    
                    // Recursively get subfolders
                    folders = folders.concat(
                        this.extractFoldersRecursively(child, depth + 1)
                    );
                }
            }
        }
        
        return folders;
    }

    populateFolderDropdown() {
        const select = document.getElementById('folderSelect');
        const parentSelect = document.getElementById('parentFolder');
        
        // Clear existing options
        select.innerHTML = '<option value="">Select a folder...</option>';
        parentSelect.innerHTML = '<option value="toolbar_____">Bookmarks Toolbar</option>';
        
        this.folders.forEach(folder => {
            const option = document.createElement('option');
            option.value = folder.id;
            
            // Add indentation for subfolders
            const indent = '  '.repeat(folder.depth);
            option.textContent = indent + folder.title;
            
            if (folder.id === this.selectedFolderId) {
                option.selected = true;
            }
            
            select.appendChild(option);
            
            // Also add to parent folder dropdown (for creating new folders)
            const parentOption = option.cloneNode(true);
            parentSelect.appendChild(parentOption);
        });
        
        // Update folder info if a folder is selected
        if (this.selectedFolderId) {
            this.updateFolderInfo();
        }
    }

    async updateFolderInfo() {
        const infoDiv = document.getElementById('currentFolderInfo');
        const folderNameDiv = document.getElementById('selectedFolderName');
        const bookmarkCountSpan = document.getElementById('bookmarkCount');
        
        if (!this.selectedFolderId) {
            infoDiv.style.display = 'none';
            return;
        }
        
        try {
            const folder = this.folders.find(f => f.id === this.selectedFolderId);
            if (!folder) return;
            
            // Get bookmark count
            const subtree = await browser.bookmarks.getSubTree(this.selectedFolderId);
            const bookmarkCount = this.countBookmarksRecursively(subtree[0]);
            
            folderNameDiv.textContent = folder.title;
            bookmarkCountSpan.textContent = bookmarkCount;
            infoDiv.style.display = 'block';
        } catch (error) {
            console.error('Error updating folder info:', error);
        }
    }

    countBookmarksRecursively(node) {
        let count = 0;
        
        if (node.children) {
            for (const child of node.children) {
                if (child.url) {
                    count++;
                } else if (child.children) {
                    count += this.countBookmarksRecursively(child);
                }
            }
        }
        
        return count;
    }

    updateUI() {
        // Update checkboxes
        document.getElementById('showTooltips').checked = this.settings.showTooltips;
        document.getElementById('autoRefresh').checked = this.settings.autoRefresh;
    }

    setupEventListeners() {
        // Folder selection change
        document.getElementById('folderSelect').addEventListener('change', (e) => {
            this.selectedFolderId = e.target.value;
            this.updateFolderInfo();
        });

        // Refresh folders button
        document.getElementById('refreshFolders').addEventListener('click', () => {
            this.loadFolders();
            this.showStatus('Folder list refreshed', 'success');
        });

        // Save settings button
        document.getElementById('saveSettingsBtn').addEventListener('click', () => {
            this.saveSettings();
        });

        // Create folder button
        document.getElementById('createFolderBtn').addEventListener('click', () => {
            this.showCreateFolderModal();
        });

        // Settings checkboxes
        document.getElementById('showTooltips').addEventListener('change', (e) => {
            this.settings.showTooltips = e.target.checked;
        });

        document.getElementById('autoRefresh').addEventListener('change', (e) => {
            this.settings.autoRefresh = e.target.checked;
        });

        // Create folder modal events
        document.getElementById('closeCreateModal').addEventListener('click', () => {
            this.hideCreateFolderModal();
        });

        document.getElementById('cancelCreateBtn').addEventListener('click', () => {
            this.hideCreateFolderModal();
        });

        document.getElementById('createFolderForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleCreateFolder();
        });

        // Click outside modal to close
        document.getElementById('createFolderModal').addEventListener('click', (e) => {
            if (e.target.id === 'createFolderModal') {
                this.hideCreateFolderModal();
            }
        });
    }

    async saveSettings() {
        try {
            await browser.storage.local.set({
                selectedFolderId: this.selectedFolderId,
                showTooltips: this.settings.showTooltips,
                autoRefresh: this.settings.autoRefresh
            });
            
            this.showStatus('Settings saved successfully!', 'success');
            
            // Notify sidebar to refresh if it's open
            try {
                await browser.runtime.sendMessage({
                    type: 'FOLDER_CHANGED',
                    folderId: this.selectedFolderId
                });
            } catch (error) {
                // Sidebar might not be open, ignore error
            }
        } catch (error) {
            console.error('Error saving settings:', error);
            this.showStatus('Error saving settings', 'error');
        }
    }

    showCreateFolderModal() {
        document.getElementById('createFolderModal').style.display = 'flex';
        document.getElementById('newFolderName').focus();
    }

    hideCreateFolderModal() {
        document.getElementById('createFolderModal').style.display = 'none';
        document.getElementById('createFolderForm').reset();
    }

    async handleCreateFolder() {
        const folderName = document.getElementById('newFolderName').value.trim();
        const parentId = document.getElementById('parentFolder').value;
        
        if (!folderName) {
            this.showStatus('Please enter a folder name', 'error');
            return;
        }
        
        try {
            const newFolder = await browser.bookmarks.create({
                parentId: parentId,
                title: folderName
            });
            
            this.hideCreateFolderModal();
            await this.loadFolders();
            
            // Select the newly created folder
            this.selectedFolderId = newFolder.id;
            document.getElementById('folderSelect').value = newFolder.id;
            await this.updateFolderInfo();
            
            this.showStatus(`Folder "${folderName}" created successfully!`, 'success');
        } catch (error) {
            console.error('Error creating folder:', error);
            this.showStatus('Error creating folder', 'error');
        }
    }

    showStatus(message, type = 'success') {
        const statusDiv = document.getElementById('statusMessage');
        statusDiv.textContent = message;
        statusDiv.className = `status-message ${type}`;
        statusDiv.style.display = 'block';
        
        // Auto-hide after 3 seconds
        setTimeout(() => {
            statusDiv.style.display = 'none';
        }, 3000);
    }
}

// Initialize options page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new OptionsManager();
});

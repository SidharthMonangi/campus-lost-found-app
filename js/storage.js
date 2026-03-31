/**
 * js/storage.js
 * Data Access Layer (DAL).
 * Handles reading from and writing to localStorage safely. Includes error boundaries.
 */

window.Storage = {
    // Array of seed data for first initialization
    SEED_DATA: [
        { id: 1, type: 'lost', category: 'Electronics', name: 'iPhone 13 Pro - Blue', desc: 'Lost my iPhone with a clear case near the back windows.', location: 'SJT, 2nd Floor', date: '2023-10-24', img: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=600', reportedBy: 'Sambu', status: 'Pending Match' },
        { id: 2, type: 'found', category: 'Wallets & IDs', name: 'Brown Leather Wallet', desc: 'Found near the line in the food court. Turned in to security.', location: 'PRP Food Court', date: '2023-10-24', img: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=600', reportedBy: 'Admin', status: 'Claimed' },
        { id: 3, type: 'lost', category: 'Bags & Backpacks', name: 'North Face Backpack', desc: 'Black backpack containing notebooks and a charger.', location: 'TT Rm 102', date: '2023-10-23', img: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600', reportedBy: 'John', status: 'Pending Match' },
        { id: 4, type: 'found', category: 'Keys', name: 'Keys with Lanyard', desc: 'Standard dorm keys on a blue VIT lanyard.', location: 'SJT Ground Floor', date: '2023-10-23', img: 'https://images.unsplash.com/photo-1585298723682-7115561c51b7?w=600', reportedBy: 'Admin', status: 'Pending Match' },
        { id: 5, type: 'lost', category: 'Electronics', name: 'Sony WH-1000XM4 Headphones', desc: 'Black noise cancelling headphones left on a desk.', location: 'SJT Library', date: '2023-10-25', img: 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=600', reportedBy: 'Sidhu', status: 'Pending Match' },
        { id: 6, type: 'found', category: 'Electronics', name: 'Casio Scientific Calculator', desc: 'Found under a desk after the 10AM math class.', location: 'PRP 3rd Floor', date: '2023-10-26', img: 'https://images.unsplash.com/photo-1601614271813-f9350485d4cb?w=600', reportedBy: 'Admin', status: 'Pending Match' }
    ],

    // Ensure data exists in localStorage
    initData: function() {
        try {
            let items = JSON.parse(localStorage.getItem('lf_items'));
            if (!items) {
                // Initialize Seed Data and inject history to each object
                items = this.SEED_DATA.map(i => {
                    i.history = [{ action: 'Reported', date: i.date, user: i.reportedBy }];
                    if (i.status !== 'Pending Match') {
                        i.history.push({ action: `Marked as ${i.status}`, date: i.date, user: 'System' });
                    }
                    return i;
                });
                this.saveItems(items);
            } else {
                // Migrates existing data if history array is missing
                let modified = false;
                items.forEach(i => {
                    if (!i.history) {
                        i.history = [{ action: 'Reported', date: i.date, user: i.reportedBy }];
                        if (i.status !== 'Pending Match') {
                            i.history.push({ action: `Marked as ${i.status}`, date: i.date, user: 'System' });
                        }
                        modified = true;
                    }
                });
                if (modified) this.saveItems(items);
            }
        } catch (error) {
            console.error('Data initialization failed:', error);
            // Fallback strategy: reset local storage to clear malformed data
            this.saveItems(this.SEED_DATA);
        }
    },

    // Get all items array
    getItems: function() {
        try {
            return JSON.parse(localStorage.getItem('lf_items')) || [];
        } catch (e) {
            console.error('Failed parsing lf_items, returning empty array.', e);
            return [];
        }
    },

    // Save item array
    saveItems: function(itemsArray) {
        localStorage.setItem('lf_items', JSON.stringify(itemsArray));
    },

    // Retrieve specific item
    getItemById: function(id) {
        return this.getItems().find(i => i.id == id) || null; // Force null on undef edge case
    },

    // Add a brand new item
    addItem: function(itemData, currentUser) {
        const items = this.getItems();
        
        // Use Utils to format generic fields
        itemData.id = window.Utils.generateId();
        itemData.status = 'Pending Match';
        itemData.reportedBy = currentUser;
        itemData.date = window.Utils.getTodayDate();
        itemData.history = [{ action: 'Reported', date: itemData.date, user: itemData.reportedBy }];
        itemData.img = window.Utils.getCategoryImage(itemData.category);

        items.unshift(itemData);
        this.saveItems(items);
        return itemData;
    },

    // Update workflow status safely
    updateItemStatus: function(id, newStatus, actingUser) {
        const items = this.getItems();
        const itemIndex = items.findIndex(i => i.id == id);
        
        if (itemIndex > -1) {
            items[itemIndex].status = newStatus;
            items[itemIndex].history.push({
                action: `Marked as ${newStatus}`,
                date: window.Utils.getTodayDate(),
                user: actingUser || 'System'
            });
            this.saveItems(items);
            return true;
        }
        return false;
    },

    // ---- Bookmarks Domain Logic ----
    
    // Get array of favorite IDs for current user
    getBookmarks: function(username) {
        if (!username) return [];
        try {
            return JSON.parse(localStorage.getItem(`lf_bookmarks_${username}`)) || [];
        } catch (e) {
            return [];
        }
    },

    // Checks if ID is bookmarked
    isBookmarked: function(username, id) {
        return this.getBookmarks(username).includes(id);
    },

    // Toggle logic for favoring
    toggleBookmark: function(username, id) {
        if (!username) return false;
        
        let bookmarks = this.getBookmarks(username);
        if (bookmarks.includes(id)) {
            // Remove
            bookmarks = bookmarks.filter(b => b !== id);
        } else {
            // Add
            bookmarks.push(id);
        }
        
        localStorage.setItem(`lf_bookmarks_${username}`, JSON.stringify(bookmarks));
        return true;
    }
};

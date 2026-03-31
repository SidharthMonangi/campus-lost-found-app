/**
 * js/ui.js
 * Domain: User Interface.
 * Handles DOM manipulation, generating HTML string templates, managing themes,
 * displaying toasts, rendering item grids, and parsing UI state.
 */

window.UI = {
    ITEMS_PER_PAGE: 6,
    currentPage: 1,
    currentRenderFn: null,
    searchBound: false,

    // Setup global UI components
    initGlobal: function() {
        this.createToastContainer();
        this.initTheme();
        this.updateNavbars();
    },

    // Inject Username into navbar if logged in
    updateNavbars: function() {
        const usernameDisplay = document.querySelector('.username-display') || document.querySelector('.user-controls > div');
        if (usernameDisplay) {
            usernameDisplay.textContent = window.Auth.getCurrentUser() || 'Demo User';
        }
    },

    // --- Theme Control ---
    initTheme: function() {
        const isDarkMode = localStorage.getItem('lf_theme') === 'dark';
        if (isDarkMode) {
            document.body.classList.add('dark-mode');
        } else {
            document.body.classList.remove('dark-mode');
        }

        const themeToggles = document.querySelectorAll('.theme-toggle');
        themeToggles.forEach(toggle => {
            toggle.textContent = isDarkMode ? '☀️' : '🌙';
            // Need to remove old listeners by cloning if re-inited, or just use onclick
            toggle.onclick = () => this.toggleTheme();
        });
    },

    toggleTheme: function() {
        const isDark = document.body.classList.toggle('dark-mode');
        localStorage.setItem('lf_theme', isDark ? 'dark' : 'light');
        const themeToggles = document.querySelectorAll('.theme-toggle');
        themeToggles.forEach(toggle => {
            toggle.textContent = isDark ? '☀️' : '🌙';
        });
    },

    // --- Toast System ---
    createToastContainer: function() {
        if (!document.getElementById('toast-container')) {
            const container = document.createElement('div');
            container.id = 'toast-container';
            document.body.appendChild(container);
        }
    },

    showToast: function(message, type = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return; // Fail safe

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        
        container.appendChild(toast);
        setTimeout(() => toast.classList.add('show'), 10); // Animate in
        
        // Auto-kill
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    // --- Components & Grids ---

    // Top-level proxy for inline HTML bookmark click handlers
    handleToggleBookmark: function(id) {
        const user = window.Auth.getCurrentUser();
        if (!user) {
            this.showToast('Please log in to bookmark items.', 'error');
            return;
        }

        window.Storage.toggleBookmark(user, id);
        this.showToast('Bookmarks updated.', 'success');
        
        // Re-execute current view mapping logic to refresh UI live
        if (this.currentRenderFn) this.currentRenderFn();
    },

    // Transform an Item ID object into an HTML template
    renderItemCard: function(item) {
        let statusBadgeClass = '';
        let statusIcon = '';
        
        if (item.status === 'Resolved' || item.status === 'Claimed') {
            statusBadgeClass = 'badge-resolved';
            statusIcon = '✅';
        } else if (item.status === 'Pending Match') {
            statusBadgeClass = 'badge-pending';
            statusIcon = '⏳';
        }

        let typeBadgeClass = item.type === 'lost' ? 'badge-lost' : 'badge-found';
        let typeIcon = item.type === 'lost' ? '🔍' : '📍';
        let typeText = item.type === 'lost' ? 'Lost' : 'Found';

        const statusHtml = item.status !== 'Pending Match' 
            ? `<span class="item-badge ${statusBadgeClass} status-badge-absolute">${statusIcon} ${item.status}</span>`
            : `<span class="item-badge ${typeBadgeClass} status-badge-absolute">${typeIcon} ${typeText}</span>`;

        const user = window.Auth.getCurrentUser();
        const isBookmarked = window.Storage.isBookmarked(user, item.id);
        const bookmarkClass = isBookmarked ? 'bookmarked' : '';
        const bookmarkIcon = isBookmarked ? '⭐' : '✩';

        // Escaping output data to prevent basic layout breaking
        const safeName = (item.name || '').replace(/"/g, '&quot;');
        
        return `
            <div class="glass-panel item-card js-card" data-category="${item.category}" data-name="${item.name.toLowerCase()}" data-status="${item.status}" data-date="${item.date}">
                <div class="item-image-wrapper">
                    <button class="bookmark-btn ${bookmarkClass}" onclick="UI.handleToggleBookmark(${item.id}); event.stopPropagation();" aria-label="Toggle Bookmark">${bookmarkIcon}</button>
                    ${statusHtml}
                    <img src="${item.img}" alt="${safeName}" class="item-image" loading="lazy">
                </div>
                <div class="item-content">
                    <div class="item-category">🏷️ ${item.category}</div>
                    <h3 class="item-title">${safeName}</h3>
                    <div class="item-meta">
                        <div class="meta-row"><span>👤</span> <span>${item.reportedBy}</span></div>
                        <div class="meta-row"><span>📍</span> <span style="display:-webkit-box; -webkit-line-clamp:1; -webkit-box-orient:vertical; overflow:hidden;">${item.location}</span></div>
                        <div class="meta-row"><span>📅</span> <span>${item.date}</span></div>
                    </div>
                    <a href="details.html?id=${item.id}" class="btn btn-primary" style="margin-top: auto; width: 100%;">View Details</a>
                </div>
            </div>
        `;
    },

    // Inject KPIs to the dashboard
    renderStats: function() {
        const items = window.Storage.getItems();
        const lostCount = items.filter(i => i.type === 'lost' && i.status === 'Pending Match').length;
        const foundCount = items.filter(i => i.type === 'found' && i.status === 'Pending Match').length;
        const resolvedCount = items.filter(i => i.status === 'Resolved' || i.status === 'Claimed').length;

        const statLost = document.getElementById('statLost');
        const statFound = document.getElementById('statFound');
        const statResolved = document.getElementById('statResolved');

        if (statLost) statLost.textContent = lostCount;
        if (statFound) statFound.textContent = foundCount;
        if (statResolved) statResolved.textContent = resolvedCount;
    },

    // Handle paginated injection to CSS Grid
    renderGrid: function(items, containerId, keepExisting = false) {
        const grid = document.getElementById(containerId);
        if (!grid) return;

        if (!keepExisting) {
            this.currentPage = 1;
        }

        const startIndex = (this.currentPage - 1) * this.ITEMS_PER_PAGE;
        const endIndex = this.currentPage * this.ITEMS_PER_PAGE;
        const pageItems = items.slice(startIndex, endIndex);

        const html = pageItems.map(i => this.renderItemCard(i)).join('');
        
        if (keepExisting) {
            grid.insertAdjacentHTML('beforeend', html);
        } else {
            const fallbackHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 3rem;">No items found matching your criteria.</p>';
            grid.innerHTML = html || fallbackHTML;
        }

        // Setup load more lazy loading
        let loadBtn = document.getElementById('loadMoreBtn');
        if (!loadBtn) {
            loadBtn = document.createElement('button');
            loadBtn.id = 'loadMoreBtn';
            loadBtn.className = 'btn btn-secondary';
            loadBtn.style.margin = '3rem auto';
            loadBtn.style.display = 'block';
            loadBtn.textContent = 'Load More';
            grid.parentNode.appendChild(loadBtn);
        }

        if (endIndex >= items.length || items.length === 0) {
            loadBtn.style.display = 'none';
        } else {
            loadBtn.style.display = 'block';
            // De-duplicate listeners by replacing node
            const newBtn = loadBtn.cloneNode(true);
            loadBtn.parentNode.replaceChild(newBtn, loadBtn);
            newBtn.addEventListener('click', () => {
                this.currentPage++;
                this.renderGrid(items, containerId, true);
            });
        }
    },

    // Advanced search event binding
    bindSearchAndRender: function(baseItems, containerId) {
        const searchInput = document.getElementById('searchQuery');
        const categorySelect = document.getElementById('searchCategory');
        const statusSelect = document.getElementById('searchStatus');
        const dateInput = document.getElementById('searchDate');
        const sortOrder = document.getElementById('sortOrder');
        
        const filterAndSortArray = () => {
            const query = searchInput ? searchInput.value.toLowerCase() : '';
            const category = categorySelect ? categorySelect.value : 'All Categories';
            const status = statusSelect ? statusSelect.value : 'All';
            const date = dateInput ? dateInput.value : '';
            const sort = sortOrder ? sortOrder.value : 'Latest';

            let filteredItems = baseItems.filter(item => {
                const matchesQuery = item.name.toLowerCase().includes(query) || item.desc.toLowerCase().includes(query);
                const matchesCat = category === 'All Categories' || item.category === category;
                const matchesStatus = status === 'All' || 
                    (status === 'Pending' && item.status === 'Pending Match') || 
                    (status === 'Resolved' && (item.status === 'Resolved' || item.status === 'Claimed'));
                const matchesDate = !date || item.date === date;
                
                return matchesQuery && matchesCat && matchesStatus && matchesDate;
            });

            // Sort chronology dynamically
            filteredItems.sort((a, b) => {
                const dateA = new Date(a.date).getTime();
                const dateB = new Date(b.date).getTime();
                return sort === 'Latest' ? dateB - dateA : dateA - dateB;
            });

            this.renderGrid(filteredItems, containerId);
        };

        // First paint initialization
        filterAndSortArray();

        // Bind events if not globally bound yet
        if (!this.searchBound) {
            if (searchInput) searchInput.addEventListener('input', filterAndSortArray);
            if (categorySelect) categorySelect.addEventListener('change', filterAndSortArray);
            if (statusSelect) statusSelect.addEventListener('change', filterAndSortArray);
            if (dateInput) dateInput.addEventListener('change', filterAndSortArray);
            if (sortOrder) sortOrder.addEventListener('change', filterAndSortArray);
            this.searchBound = true;
        }
    },

    // --- Page Level Injectors ---

    renderLostItems: function() {
        this.renderStats();
        this.currentRenderFn = this.renderLostItems.bind(this);
        const baseItems = window.Storage.getItems().filter(i => i.type === 'lost');
        this.bindSearchAndRender(baseItems, 'lostItemsGrid');
    },

    renderFoundItems: function() {
        this.renderStats();
        this.currentRenderFn = this.renderFoundItems.bind(this);
        const baseItems = window.Storage.getItems().filter(i => i.type === 'found');
        this.bindSearchAndRender(baseItems, 'foundItemsGrid');
    },

    renderMyReports: function() {
        this.currentRenderFn = this.renderMyReports.bind(this);
        const user = window.Auth.getCurrentUser();
        const baseItems = window.Storage.getItems().filter(i => i.reportedBy === user);
        this.renderGrid(baseItems, 'myReportsGrid');
        
        this.renderBookmarks();
    },

    renderBookmarks: function() {
        const user = window.Auth.getCurrentUser();
        const bookmarkedIds = window.Storage.getBookmarks(user);
        const grid = document.getElementById('myBookmarksGrid');
        
        if (bookmarkedIds.length === 0) {
            if(grid) grid.innerHTML = '<p style="grid-column: 1/-1; color: var(--text-muted); padding: 2rem;">You have no bookmarked items.</p>';
            return;
        }
        
        const items = window.Storage.getItems().filter(i => bookmarkedIds.includes(i.id));
        this.renderGrid(items, 'myBookmarksGrid');
    }
};

/**
 * js/main.js
 * Application Bootstrap & Event Router
 * Ties together Auth, Storage, and UI layers implementing Controller Architecture.
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Storage bootstrapping first
    window.Storage.initData();

    // 2. Auth checks
    if (!window.Auth.requireAuth()) return;
    window.Auth.redirectIfLogged();

    // 3. UI Initialization
    window.UI.initGlobal();

    // 4. Router Simulation (Page-Specific Logic)
    const path = window.location.pathname;

    if (path.includes('dashboard.html')) {
        window.UI.renderLostItems();
    } else if (path.includes('found.html')) {
        window.UI.renderFoundItems();
    } else if (path.includes('myreports.html')) {
        window.UI.renderMyReports();
    } else if (path.includes('details.html')) {
        initDetailsController();
    }

    // 5. Global Event Listeners
    initGlobalForms();
});

// Dedicated controller for the details page
function initDetailsController() {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');
    
    // Edge case: manual navigation without ID parameter
    if (!id) {
        window.location.href = 'dashboard.html';
        return;
    }

    const item = window.Storage.getItemById(id);
    if (!item) {
        window.UI.showToast('Item not found in Database', 'error');
        // Render simple fallback layout automatically
        document.querySelector('.details-wrapper').innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; margin: 4rem;">
                <h2>⚠️ Error: Item Tracking Terminated</h2>
                <p style="color: var(--text-muted); margin-top: 1rem;">This item ID (${id}) could not be resolved in the database. It may have been permanently purged.</p>
                <a href="dashboard.html" class="btn btn-primary" style="margin-top:2rem;">Return to Dashboard</a>
            </div>
        `;
        return;
    }

    // Populate the UI safely
    document.getElementById('detailImage').src = item.img;
    document.getElementById('detailImage').alt = item.name.replace(/"/g, '&quot;');
    
    const badgeClass = item.type === 'lost' ? 'badge-lost' : 'badge-found';
    const typeText = item.type === 'lost' ? 'Lost' : 'Found';
    
    document.getElementById('detailBadge').className = `status-badge ${badgeClass}`;
    document.getElementById('detailBadge').textContent = typeText;
    
    document.getElementById('detailTitle').textContent = item.name;
    document.getElementById('detailLocation').textContent = `📍 ${item.location}`;
    document.getElementById('detailDate').textContent = `📅 ${item.date}`;
    document.getElementById('detailCategory').textContent = `🏷️ ${item.category}`;
    document.getElementById('detailDesc').textContent = item.desc;
    
    document.getElementById('detailAvatar').textContent = item.reportedBy.substring(0, 2).toUpperCase();
    document.getElementById('detailReportedBy').textContent = `Reported by ${item.reportedBy}`;
    
    const statusSpan = document.getElementById('detailStatusSpan');
    if (statusSpan) {
        statusSpan.textContent = `Current Status: ${item.status}`;
        statusSpan.style.color = item.status === 'Pending Match' ? 'var(--text-muted)' : 'var(--primary-color)';
    }

    const updateBtn = document.getElementById('updateStatusBtn');
    if (updateBtn) {
        // Logic constraint: Can't interact if previously resolved completely
        if (item.status === 'Resolved' || item.status === 'Claimed') {
            updateBtn.style.display = 'none';
        } else {
            updateBtn.textContent = item.type === 'lost' ? 'Mark as Resolved' : 'Claim Item';
            updateBtn.addEventListener('click', () => {
                const newStatus = item.type === 'lost' ? 'Resolved' : 'Claimed';
                if (window.Storage.updateItemStatus(item.id, newStatus, window.Auth.getCurrentUser())) {
                    window.UI.showToast(`Item marked as ${newStatus}`, 'success');
                    setTimeout(() => window.location.reload(), 1500);
                } else {
                    window.UI.showToast('Failed to update status', 'error');
                }
            });
        }
    }

    // Process Activity Timeline
    const historyContainer = document.getElementById('detailHistory');
    if (historyContainer && item.history) {
        historyContainer.innerHTML = item.history.map(h => `
            <div class="timeline-item">
                <div class="timeline-dot"></div>
                <div class="timeline-content">
                    <strong>${h.action}</strong>
                    <div class="timeline-meta">${h.date} by ${h.user}</div>
                </div>
            </div>
        `).join('');
    }
}

// Binds form submissions preventing multiple logic leaks
function initGlobalForms() {
    // 1. Logout Controller
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            window.Auth.logout();
        });
    }

    // 2. Login Form Controller
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value.trim();
            if (!email) {
                window.UI.showToast('Please enter an email address', 'error');
                return;
            }
            try {
                window.Auth.login(email);
                window.UI.showToast('Login successful!', 'success');
                setTimeout(() => window.location.href = 'dashboard.html', 1000);
            } catch (err) {
                window.UI.showToast(err.message, 'error');
            }
        });
    }

    // 3. Document Processing (Image Preview)
    const fileInput = document.getElementById('imageInput');
    const previewImg = document.getElementById('imagePreview');

    if (fileInput && previewImg) {
        fileInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(event) {
                    previewImg.src = event.target.result;
                    previewImg.style.display = 'block';
                }
                reader.onerror = function() {
                    window.UI.showToast('Error parsing file data.', 'error');
                }
                reader.readAsDataURL(file);
            }
        });
    }

    // 4. Report Form Controller
    const reportForm = document.getElementById('reportForm');
    if (reportForm) {
        reportForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const category = document.getElementById('reportCategory').value;
            if (!category || category === "Select Category...") {
                window.UI.showToast('Please select a valid category', 'error');
                return;
            }

            const itemData = {
                type: document.getElementById('reportType').value,
                category: category,
                name: document.getElementById('reportName').value.trim(),
                desc: document.getElementById('reportDesc').value.trim(),
                location: document.getElementById('reportLocation').value.trim(),
                date: document.getElementById('reportDate').value
            };
            
            if(!itemData.name || !itemData.location) {
                window.UI.showToast('Please specify name and location parameters', 'error');
                return;
            }

            window.Storage.addItem(itemData, window.Auth.getCurrentUser());
            window.UI.showToast('Information processed and mapped successfully!', 'success');
            
            setTimeout(() => {
                window.location.href = itemData.type === 'lost' ? 'dashboard.html' : 'found.html';
            }, 1200);
        });
    }
}

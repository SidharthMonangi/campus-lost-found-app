/**
 * js/auth.js
 * Domain for handling user sessions and authentication logic.
 * Encapsulates the logic so UI isn't directly interacting with storage headers.
 */

window.Auth = {
    // Setup a user session based on an email input
    login: function(email) {
        if (!email || !email.includes('@')) {
            throw new Error('Invalid email format');
        }
        
        // Extract basic username from email dynamically
        const username = email.split('@')[0];
        const formattedName = username.charAt(0).toUpperCase() + username.slice(1);
        
        localStorage.setItem('lf_user', formattedName);
        return formattedName;
    },

    // Destroy session and enforce redirect
    logout: function() {
        localStorage.removeItem('lf_user');
        window.location.href = 'index.html';
    },

    // Get the active username
    getCurrentUser: function() {
        const user = localStorage.getItem('lf_user');
        return user ? user : null;
    },

    // Guard route: Only allow if session exists
    requireAuth: function() {
        const user = this.getCurrentUser();
        const path = window.location.pathname;
        const publicPages = ['index.html', '/'];
        
        // If string ends with index.html or empty trailing slash
        const isPublic = publicPages.some(p => path.endsWith(p));

        if (!user && !isPublic) {
            window.location.href = 'index.html';
            return false;
        }
        return true;
    },

    // Helper: Prevent logged in users from seeing the login screen
    redirectIfLogged: function() {
        const user = this.getCurrentUser();
        const path = window.location.pathname;
        
        if (user && (path.includes('index.html') || path.endsWith('/'))) {
            window.location.href = 'dashboard.html';
            return true;
        }
        return false;
    }
};

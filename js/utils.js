/**
 * js/utils.js
 * Contains pure helper functions for generating data, formatting dates, 
 * and handling generic utilities that don't depend on DOM or state.
 */

window.Utils = {
    
    // Generate a unique ID based on timestamp
    generateId: function() {
        return Date.now();
    },

    // Return today's date formatted as YYYY-MM-DD
    getTodayDate: function() {
        return new Date().toISOString().split('T')[0];
    },

    // Fetch predetermined high-quality images based on item category
    // This avoids storing base64 strings in localStorage to prevent 5MB quota errors.
    getCategoryImage: function(category) {
        const categoryMap = {
            'Electronics': 'https://images.unsplash.com/photo-1526406915894-7bc5cc8bc0b8?w=600',
            'Wallets & IDs': 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=600',
            'Bags & Backpacks': 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600',
            'Keys': 'https://images.unsplash.com/photo-1585298723682-7115561c51b7?w=600',
            'Other': 'https://images.unsplash.com/photo-1584824486509-f8c6ebfdeb10?w=600'
        };
        return categoryMap[category] || categoryMap['Other'];
    }
};

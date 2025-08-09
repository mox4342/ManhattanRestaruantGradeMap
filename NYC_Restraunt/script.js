// Main Application Logic
class RestaurantApp {
    constructor() {
        this.currentRestaurants = [];
        this.isLoading = false;
        
        // Initialize the application when DOM is loaded
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.init());
        } else {
            this.init();
        }
    }

    /**
     * Initialize the application
     */
    async init() {
        console.log('Starting NYC Restaurant Inspection App...');
        
        try {
            // Initialize the map
            restaurantMap.initializeMap();
            
            // Set up event listeners
            this.setupEventListeners();
            
            // Load initial data
            await this.loadRestaurantData();
            
            // Load cuisine options for filter dropdown
            await this.loadCuisineOptions();
            
            console.log('Application initialized successfully');
            
        } catch (error) {
            console.error('Error initializing application:', error);
            this.showError('Failed to initialize the application. Please reload the page.');
        }
    }

    /**
     * Set up event listeners for user interactions
     */
    setupEventListeners() {
        // Search button
        const searchBtn = document.getElementById('searchBtn');
        searchBtn.addEventListener('click', () => this.handleSearch());
        
        // Clear button
        const clearBtn = document.getElementById('clearBtn');
        clearBtn.addEventListener('click', () => this.handleClear());
        
        // Search input - trigger search on Enter key
        const searchInput = document.getElementById('restaurantSearch');
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleSearch();
            }
        });
        
        // Cuisine filter dropdown
        const cuisineFilter = document.getElementById('cuisineFilter');
        cuisineFilter.addEventListener('change', () => this.handleSearch());
        
        // Modal close button
        const modalCloseBtn = document.querySelector('.close');
        modalCloseBtn.addEventListener('click', () => this.closeModal());
        
        // Close modal when clicking outside
        const modal = document.getElementById('restaurantModal');
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeModal();
            }
        });
        
        // Escape key to close modal
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
            }
        });
    }

    /**
     * Load restaurant data from the API
     * @param {Object} filters - Search/filter parameters
     */
    async loadRestaurantData(filters = {}) {
        if (this.isLoading) return;
        
        this.showLoading(true);
        this.isLoading = true;
        
        try {
            console.log('🚀 Starting to load restaurant data with filters:', filters);
            
            // Fetch data from API
            console.log('📞 Calling restaurantAPI.fetchRestaurants...');
            this.currentRestaurants = await restaurantAPI.fetchRestaurants(filters);
            console.log('✅ Data received from API:', this.currentRestaurants.length, 'restaurants');
            
            // Add markers to map
            console.log('🗺️ Adding markers to map...');
            restaurantMap.addRestaurantMarkers(this.currentRestaurants);
            console.log('✅ Markers added to map');
            
            console.log(`🎉 Successfully loaded ${this.currentRestaurants.length} restaurants`);
            
            // Show success message if no restaurants found
            if (this.currentRestaurants.length === 0) {
                console.log('⚠️ No restaurants found - showing message to user');
                this.showMessage('No restaurants found matching your criteria. Try adjusting your search.');
            }
            
        } catch (error) {
            console.error('❌ Error loading restaurant data:', error);
            this.showError('Failed to load restaurant data. Please try again.');
        } finally {
            this.showLoading(false);
            this.isLoading = false;
        }
    }

    /**
     * Load cuisine options for the filter dropdown
     */
    async loadCuisineOptions() {
        try {
            const cuisineFilter = document.getElementById('cuisineFilter');
            const cuisines = await restaurantAPI.getCuisineTypes();
            
            // Clear existing options (except "All Cuisines")
            cuisineFilter.innerHTML = '<option value="">All Cuisines</option>';
            
            // Add cuisine options
            cuisines.forEach(cuisine => {
                const option = document.createElement('option');
                option.value = cuisine;
                option.textContent = cuisine;
                cuisineFilter.appendChild(option);
            });
            
            console.log(`Loaded ${cuisines.length} cuisine types`);
            
        } catch (error) {
            console.error('Error loading cuisine options:', error);
        }
    }

    /**
     * Handle search button click
     */
    async handleSearch() {
        const searchTerm = document.getElementById('restaurantSearch').value.trim();
        const cuisineType = document.getElementById('cuisineFilter').value;
        
        const filters = {};
        
        if (searchTerm) {
            filters.restaurantName = searchTerm;
        }
        
        if (cuisineType) {
            filters.cuisine = cuisineType;
        }
        
        await this.loadRestaurantData(filters);
    }

    /**
     * Handle clear button click
     */
    async handleClear() {
        // Clear form inputs
        document.getElementById('restaurantSearch').value = '';
        document.getElementById('cuisineFilter').value = '';
        
        // Reload all data
        await this.loadRestaurantData();
        
        // Reset map view
        restaurantMap.resetMapView();
    }

    /**
     * Close the restaurant details modal
     */
    closeModal() {
        const modal = document.getElementById('restaurantModal');
        modal.classList.add('hidden');
    }

    /**
     * Show/hide loading indicator
     * @param {boolean} show - Whether to show loading indicator
     */
    showLoading(show) {
        const loading = document.getElementById('loading');
        if (show) {
            loading.classList.remove('hidden');
        } else {
            loading.classList.add('hidden');
        }
    }

    /**
     * Show error message to user
     * @param {string} message - Error message to display
     */
    showError(message) {
        alert(`Error: ${message}`);
        // In a production app, you'd want a more elegant error display
    }

    /**
     * Show informational message to user
     * @param {string} message - Message to display
     */
    showMessage(message) {
        alert(message);
        // In a production app, you'd want a more elegant message display
    }

    /**
     * Get current restaurant data (for debugging or external access)
     * @returns {Array} Current restaurant data
     */
    getCurrentRestaurants() {
        return this.currentRestaurants;
    }
}

// Initialize the application
const restaurantApp = new RestaurantApp();

// Make restaurantMap globally accessible for popup buttons
window.restaurantMap = restaurantMap;
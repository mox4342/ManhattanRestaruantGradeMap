// Map Management and Marker Functions
class RestaurantMap {
    constructor() {
        this.map = null;
        this.markers = new Map(); // Store markers by restaurant CAMIS ID
        this.markerCluster = null; // MarkerCluster group for performance
        this.performanceStats = { markersRendered: 0, clustersRendered: 0 }; // Performance tracking
        
        // Manhattan center coordinates for full borough view
        this.mapCenter = [40.7589, -73.9851]; // Central Manhattan
        this.mapZoom = 13; // Good zoom level to see all Manhattan restaurants
        
        // Custom marker icons for different grades
        this.icons = {
            gradeA: this.createCustomIcon('#27ae60'), // Green
            gradeB: this.createCustomIcon('#f39c12'), // Orange/Yellow
            gradeC: this.createCustomIcon('#e74c3c'), // Red
            noGrade: this.createCustomIcon('#95a5a6') // Gray
        };
    }

    /**
     * Initialize the Leaflet map
     */
    initializeMap() {
        console.log('🗺️ Initializing map with clustering for optimal performance...');
        
        // Create map instance
        this.map = L.map('map').setView(this.mapCenter, this.mapZoom);

        // Add OpenStreetMap tile layer
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 19
        }).addTo(this.map);

        // Initialize marker clustering with performance optimizations
        this.markerCluster = L.markerClusterGroup({
            // Clustering configuration for better performance
            chunkedLoading: true, // Load markers in chunks for better performance
            chunkInterval: 200, // Milliseconds between chunk processing
            chunkDelay: 50, // Delay between chunks
            maxClusterRadius: 60, // Smaller radius for tighter clusters
            spiderfyOnMaxZoom: true, // Show all markers when max zoom reached
            showCoverageOnHover: false, // Disable coverage polygons for performance
            zoomToBoundsOnClick: true, // Zoom to cluster bounds on click
            disableClusteringAtZoom: 16, // Show individual markers at high zoom levels
            
            // Custom cluster icon creation
            iconCreateFunction: this.createClusterIcon.bind(this)
        });

        // Add cluster group to map
        this.map.addLayer(this.markerCluster);

        // Add performance info panel
        const info = L.control({position: 'topright'});
        info.onAdd = () => {
            const div = L.DomUtil.create('div', 'map-info');
            div.innerHTML = '<strong>Manhattan</strong><br>Restaurant Health Inspections<br><span class="performance-info">Loading...</span>';
            div.style.background = 'white';
            div.style.padding = '8px';
            div.style.borderRadius = '5px';
            div.style.boxShadow = '0 2px 4px rgba(0,0,0,0.2)';
            div.style.fontSize = '12px';
            this.performanceInfoDiv = div.querySelector('.performance-info');
            return div;
        };
        info.addTo(this.map);

        // Add zoom event listeners for performance monitoring
        this.map.on('zoomend', this.onZoomChange.bind(this));
        this.map.on('moveend', this.onMapMove.bind(this));

        console.log('✅ Map initialized with clustering successfully');
    }

    /**
     * Creates custom cluster icons showing restaurant count and grade mix
     * @param {L.MarkerCluster} cluster - The cluster object
     * @returns {L.DivIcon} Custom cluster icon
     */
    createClusterIcon(cluster) {
        const markers = cluster.getAllChildMarkers();
        const count = markers.length;
        
        // Analyze grade distribution in cluster
        const gradeCount = { A: 0, B: 0, C: 0, none: 0 };
        markers.forEach(marker => {
            const grade = marker.restaurantData?.currentGrade;
            if (grade === 'A') gradeCount.A++;
            else if (grade === 'B') gradeCount.B++;
            else if (grade === 'C') gradeCount.C++;
            else gradeCount.none++;
        });
        
        // Determine dominant grade for cluster color
        const maxGrade = Object.entries(gradeCount).reduce((a, b) => gradeCount[a[0]] > gradeCount[b[0]] ? a : b)[0];
        const clusterColor = this.getClusterColor(maxGrade);
        
        // Size cluster based on restaurant count
        const size = count < 10 ? 'small' : count < 50 ? 'medium' : 'large';
        const diameter = size === 'small' ? 30 : size === 'medium' ? 40 : 50;
        
        return L.divIcon({
            html: `<div class="cluster-icon cluster-${size}" style="
                background-color: ${clusterColor};
                width: ${diameter}px;
                height: ${diameter}px;
                border-radius: 50%;
                border: 3px solid white;
                display: flex;
                align-items: center;
                justify-content: center;
                font-weight: bold;
                color: white;
                text-shadow: 1px 1px 1px rgba(0,0,0,0.5);
                box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                font-size: ${size === 'small' ? '10px' : size === 'medium' ? '12px' : '14px'};
            ">${count}</div>`,
            className: 'custom-cluster-icon',
            iconSize: [diameter, diameter],
            iconAnchor: [diameter/2, diameter/2]
        });
    }

    /**
     * Gets cluster color based on dominant grade
     * @param {string} grade - Dominant grade in cluster
     * @returns {string} Color for cluster
     */
    getClusterColor(grade) {
        switch(grade) {
            case 'A': return '#27ae60'; // Green
            case 'B': return '#f39c12'; // Orange
            case 'C': return '#e74c3c'; // Red
            default: return '#95a5a6'; // Gray
        }
    }

    /**
     * Creates custom colored marker icons
     * @param {string} color - Hex color code for the marker
     * @returns {L.Icon} Leaflet icon object
     */
    createCustomIcon(color) {
        return L.divIcon({
            className: 'custom-marker',
            html: `<div style="
                background-color: ${color};
                width: 20px;
                height: 20px;
                border-radius: 50%;
                border: 2px solid white;
                box-shadow: 0 2px 4px rgba(0,0,0,0.3);
            "></div>`,
            iconSize: [20, 20],
            iconAnchor: [10, 10],
            popupAnchor: [0, -10]
        });
    }

    /**
     * Gets the appropriate icon based on restaurant grade
     * @param {string|null} grade - Restaurant grade (A, B, C, or null)
     * @returns {L.Icon} Appropriate marker icon
     */
    getMarkerIcon(grade) {
        switch(grade) {
            case 'A':
                return this.icons.gradeA;
            case 'B':
                return this.icons.gradeB;
            case 'C':
                return this.icons.gradeC;
            case 'Z': // Grade pending
            case 'P': // Grade pending
                return this.icons.noGrade;
            default:
                return this.icons.noGrade;
        }
    }

    /**
     * Adds restaurant markers to the map
     * @param {Array} restaurants - Array of restaurant data
     */
    addRestaurantMarkers(restaurants) {
        console.log(`🚀 Adding ${restaurants.length} restaurant markers with clustering optimization...`);
        const startTime = performance.now();
        
        // Clear existing markers
        this.clearMarkers();
        
        if (restaurants.length === 0) {
            console.log('⚠️ No restaurants to add markers for!');
            this.updatePerformanceInfo(0, 0);
            return;
        }

        let validMarkers = 0;
        let invalidCoordinates = 0;
        const markersToAdd = [];

        // Process restaurants in batches for better performance
        restaurants.forEach((restaurant, index) => {
            // Skip restaurants without valid coordinates
            if (!restaurant.latitude || !restaurant.longitude || 
                isNaN(restaurant.latitude) || isNaN(restaurant.longitude)) {
                invalidCoordinates++;
                return;
            }

            const icon = this.getMarkerIcon(restaurant.currentGrade);
            
            const marker = L.marker([restaurant.latitude, restaurant.longitude], {
                icon: icon
            });

            // Store restaurant data with marker for cluster analysis
            marker.restaurantData = restaurant;

            // Create popup content
            const popupContent = this.createPopupContent(restaurant);
            marker.bindPopup(popupContent);

            // Add click event for detailed modal
            marker.on('click', () => {
                this.showRestaurantDetails(restaurant);
            });

            // Store marker reference
            this.markers.set(restaurant.camis, marker);
            markersToAdd.push(marker);
            validMarkers++;
        });

        // Add all markers to cluster group at once for better performance
        if (markersToAdd.length > 0) {
            console.log(`📦 Adding ${markersToAdd.length} markers to cluster group...`);
            this.markerCluster.addLayers(markersToAdd);
        }

        // Analyze grade distribution for performance info
        const gradeDistribution = {};
        restaurants.forEach(restaurant => {
            const grade = restaurant.currentGrade || 'No Grade';
            gradeDistribution[grade] = (gradeDistribution[grade] || 0) + 1;
        });
        
        const endTime = performance.now();
        const loadTime = Math.round(endTime - startTime);
        
        console.log(`📊 Clustering Performance Summary:`);
        console.log(`   ✅ ${validMarkers} markers added to clusters`);
        console.log(`   ❌ ${invalidCoordinates} skipped (invalid coordinates)`);
        console.log(`   ⚡ Load time: ${loadTime}ms`);
        console.log(`   🎨 Grade distribution:`, gradeDistribution);

        // Update performance info display
        this.updatePerformanceInfo(validMarkers, loadTime);
        this.performanceStats.markersRendered = validMarkers;
        this.performanceStats.lastLoadTime = loadTime;

        // Fit map bounds if we have markers
        if (validMarkers > 0) {
            console.log('🔍 Adjusting map view to fit clustered markers');
            // Use cluster group bounds instead of individual markers
            setTimeout(() => {
                this.map.fitBounds(this.markerCluster.getBounds().pad(0.05));
            }, 100); // Small delay to ensure clusters are ready
        }
    }

    /**
     * Creates popup content for restaurant markers
     * @param {Object} restaurant - Restaurant data
     * @returns {string} HTML content for popup
     */
    createPopupContent(restaurant) {
        const grade = restaurant.currentGrade || 'Not Graded';
        const gradeClass = restaurant.currentGrade ? 
            `grade-${restaurant.currentGrade.toLowerCase()}` : 'no-grade';
        
        const lastInspection = restaurant.lastInspectionDate ? 
            new Date(restaurant.lastInspectionDate).toLocaleDateString() : 'Unknown';

        return `
            <div class="marker-popup">
                <h3>${restaurant.name}</h3>
                <p><strong>Address:</strong> ${restaurant.address}</p>
                <p><strong>Cuisine:</strong> ${restaurant.cuisine}</p>
                <p><strong>Grade:</strong> <span class="grade-display ${gradeClass}">${grade}</span></p>
                <p><strong>Last Inspection:</strong> ${lastInspection}</p>
                <button onclick="window.restaurantMap.showRestaurantDetails(${JSON.stringify(restaurant).replace(/"/g, '&quot;')})">
                    View Details
                </button>
            </div>
        `;
    }

    /**
     * Shows detailed restaurant information in modal
     * @param {Object} restaurant - Restaurant data
     */
    showRestaurantDetails(restaurant) {
        const modal = document.getElementById('restaurantModal');
        const detailsContainer = document.getElementById('restaurantDetails');
        
        const grade = restaurant.currentGrade || 'Not Graded';
        const gradeClass = restaurant.currentGrade ? 
            `grade-${restaurant.currentGrade.toLowerCase()}` : 'no-grade';

        let inspectionHistory = '';
        if (restaurant.inspections && restaurant.inspections.length > 0) {
            inspectionHistory = restaurant.inspections.slice(0, 5).map(inspection => {
                const date = new Date(inspection.date).toLocaleDateString();
                const grade = inspection.grade || 'No Grade';
                const score = inspection.score || 'No Score';
                return `
                    <div class="inspection-record">
                        <p><strong>Date:</strong> ${date}</p>
                        <p><strong>Grade:</strong> ${grade} ${inspection.score ? `(Score: ${score})` : ''}</p>
                        ${inspection.violationDescription ? 
                            `<p><strong>Violation:</strong> ${inspection.violationDescription}</p>` : ''
                        }
                        <p><strong>Critical:</strong> ${inspection.criticalFlag || 'Unknown'}</p>
                        <hr>
                    </div>
                `;
            }).join('');
        } else {
            inspectionHistory = '<p>No recent inspection data available.</p>';
        }

        detailsContainer.innerHTML = `
            <h2>${restaurant.name}</h2>
            
            <div class="detail-section">
                <h3>Restaurant Information</h3>
                <p><strong>Address:</strong> ${restaurant.address}, ${restaurant.zipcode}</p>
                <p><strong>Phone:</strong> ${restaurant.phone || 'Not available'}</p>
                <p><strong>Cuisine Type:</strong> ${restaurant.cuisine}</p>
                <p><strong>Current Grade:</strong> <span class="grade-display ${gradeClass}">${grade}</span></p>
                ${restaurant.currentScore ? `<p><strong>Current Score:</strong> ${restaurant.currentScore}</p>` : ''}
            </div>

            <div class="detail-section">
                <h3>Recent Inspection History</h3>
                ${inspectionHistory}
            </div>

            <div class="detail-section">
                <h3>About Inspection Grades</h3>
                <p><strong>Grade A:</strong> 0-13 points (Excellent)</p>
                <p><strong>Grade B:</strong> 14-27 points (Good)</p>
                <p><strong>Grade C:</strong> 28+ points (Fair - needs improvement)</p>
                <p><em>Lower scores indicate fewer violations and better food safety practices.</em></p>
            </div>
        `;

        modal.classList.remove('hidden');
    }

    /**
     * Updates performance information display
     * @param {number} markerCount - Number of markers loaded
     * @param {number} loadTime - Load time in milliseconds
     */
    updatePerformanceInfo(markerCount, loadTime) {
        if (this.performanceInfoDiv) {
            const zoom = this.map.getZoom();
            this.performanceInfoDiv.innerHTML = `${markerCount.toLocaleString()} restaurants<br>Zoom: ${zoom}<br>Load: ${loadTime}ms`;
        }
    }

    /**
     * Handles zoom change events for performance monitoring
     */
    onZoomChange() {
        const zoom = this.map.getZoom();
        const visibleClusters = this.markerCluster.getLayers().length;
        
        console.log(`🔍 Zoom changed to ${zoom} - Visible clusters/markers: ${visibleClusters}`);
        
        // Update performance info
        if (this.performanceInfoDiv) {
            const loadTime = this.performanceStats.lastLoadTime || 0;
            this.performanceInfoDiv.innerHTML = `${this.performanceStats.markersRendered.toLocaleString()} restaurants<br>Zoom: ${zoom}<br>Load: ${loadTime}ms`;
        }
    }

    /**
     * Handles map move events
     */
    onMapMove() {
        // Debounced performance logging for move events
        clearTimeout(this.moveTimeout);
        this.moveTimeout = setTimeout(() => {
            const bounds = this.map.getBounds();
            const zoom = this.map.getZoom();
            console.log(`📍 Map moved - Zoom: ${zoom}, Bounds: ${bounds.toString()}`);
        }, 500);
    }

    /**
     * Clears all markers from the map
     */
    clearMarkers() {
        console.log('🧹 Clearing existing markers and clusters...');
        
        // Clear cluster group
        if (this.markerCluster) {
            this.markerCluster.clearLayers();
        }
        
        // Clear individual marker references
        this.markers.clear();
        
        // Reset performance stats
        this.performanceStats.markersRendered = 0;
    }

    /**
     * Filters visible markers based on search criteria
     * @param {string} searchTerm - Restaurant name search term
     * @param {string} cuisineType - Cuisine type filter
     */
    filterMarkers(searchTerm, cuisineType) {
        this.markers.forEach((marker, camis) => {
            // Get restaurant data from marker
            // Note: In a real implementation, you'd store restaurant data with markers
            // For now, we'll rely on re-fetching filtered data
            marker.setOpacity(1);
        });
    }

    /**
     * Centers map on Upper East Side
     */
    resetMapView() {
        this.map.setView(this.mapCenter, this.mapZoom);
    }
}

// Create global map instance
const restaurantMap = new RestaurantMap();
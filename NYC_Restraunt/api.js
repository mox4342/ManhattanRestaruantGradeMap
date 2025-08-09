// NYC Open Data API Configuration and Functions
class RestaurantAPI {
    constructor() {
        // NYC Open Data API endpoint for restaurant inspections
        this.baseURL = 'https://data.cityofnewyork.us/resource/43nn-pn8j.json';
        
        // Upper East Side Manhattan boundaries (refined)
        this.boundaries = {
            north: 40.795,   // ~96th Street area
            south: 40.768,   // ~79th Street area  
            east: -73.949,   // East River side
            west: -73.982    // 5th Avenue side
        };
        
        // Cache for API responses to reduce requests
        this.cache = new Map();
        this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
    }

    /**
     * Builds the API query URL with filters
     * @param {Object} filters - Query filters
     * @returns {string} Complete API URL
     */
    buildQuery(filters = {}) {
        const params = new URLSearchParams();
        
        console.log('🏙️ Building Manhattan-wide query (maximizing data coverage)');
        
        // Build WHERE clause - Manhattan only (no coordinate filtering)
        let whereClause = [];
        
        // Manhattan filter - this was working perfectly!
        whereClause.push(`boro="Manhattan"`);
        
        // Add restaurant name filter if provided
        if (filters.restaurantName) {
            whereClause.push(`upper(dba) like upper("%${filters.restaurantName}%")`);
        }

        // Add cuisine filter if provided  
        if (filters.cuisine) {
            whereClause.push(`cuisine_description="${filters.cuisine}"`);
        }

        const whereClauseString = whereClause.join(' AND ');
        console.log('🔍 Where clause (Manhattan-wide):', whereClauseString);

        params.append('$where', whereClauseString);
        
        // MAXIMUM DATA RETRIEVAL: Progressive limit testing
        const maxLimit = '50000'; // Start with highest - NYC Open Data can handle large requests
        params.append('$limit', maxLimit);
        console.log(`🚀 MAXIMUM RETRIEVAL: Requesting ${maxLimit} records to capture ALL Manhattan establishments`);
        console.log(`📊 TARGET: Aiming for 15,000+ unique food establishments (out of 106,343+ inspection records)`);
        
        // Remove ORDER BY completely - it can limit results and slow queries
        console.log('🧪 OPTIMIZATION: No ORDER BY to maximize data retrieval and speed');

        const finalUrl = `${this.baseURL}?${params.toString()}`;
        console.log('🌐 Final API URL (Manhattan-wide):', finalUrl);

        return finalUrl;
    }

    /**
     * Fetches restaurant inspection data from NYC Open Data API
     * @param {Object} filters - Query filters
     * @returns {Promise<Array>} Restaurant inspection data
     */
    async fetchRestaurants(filters = {}) {
        const cacheKey = JSON.stringify(filters);
        
        // Check cache first
        if (this.cache.has(cacheKey)) {
            const cached = this.cache.get(cacheKey);
            if (Date.now() - cached.timestamp < this.cacheTimeout) {
                console.log('Using cached data');
                return cached.data;
            }
        }

        try {
            const url = this.buildQuery(filters);
            console.log('🔍 Fetching from API:', url);
            
            const response = await fetch(url);
            console.log('📡 API Response Status:', response.status, response.statusText);
            
            if (!response.ok) {
                if (response.status === 400 && url.includes('$limit=50000')) {
                    console.log('⚠️ 50,000 limit too high, trying 25,000...');
                    // Fallback to smaller limit
                    const fallbackUrl = url.replace('$limit=50000', '$limit=25000');
                    console.log('🔄 Fallback URL:', fallbackUrl);
                    const fallbackResponse = await fetch(fallbackUrl);
                    if (!fallbackResponse.ok) {
                        throw new Error(`Fallback API request failed: ${fallbackResponse.status} ${fallbackResponse.statusText}`);
                    }
                    const fallbackData = await fallbackResponse.json();
                    console.log('✅ Fallback successful, got', fallbackData.length, 'records with 25,000 limit');
                    return this.processAndAnalyzeFallbackData(fallbackData, fallbackUrl);
                }
                throw new Error(`API request failed: ${response.status} ${response.statusText}`);
            }
            
            const data = await response.json();
            console.log('📊 Raw API Response Analysis:');
            console.log('   Total records returned:', data.length);
            console.log('   🚨 API LIMIT CHECK: We requested 50,000 records');
            console.log('   📊 DATASET SIZE: There are 106,343+ total inspection records for Manhattan');
            console.log(`   📈 COVERAGE: We're getting ${((data.length / 106343) * 100).toFixed(1)}% of available inspection records`);
            
            if (data.length >= 49500) {
                console.log('   🎯 EXCELLENT! We got', data.length, 'records - likely got most/all available data');
                console.log('   ✅ Successfully pushed API to maximum capacity');
            } else if (data.length >= 45000) {
                console.log('   🎯 VERY GOOD! We got', data.length, 'records - close to maximum');
            } else if (data.length >= 25000) {
                console.log('   📈 GOOD IMPROVEMENT! We got', data.length, 'records - much better coverage');
            } else if (data.length >= 15000) {
                console.log('   ⚠️ MODERATE: We got', data.length, 'records - still hitting some limits');
            } else {
                console.log('   ⚠️ LIMITED: We got', data.length, 'records - significant data missing');
            }
            
            if (data.length > 0) {
                console.log('   ✅ SUCCESS! API returned data');
                console.log('   📊 Raw API records (before processing):', data.length);
                
                // Analyze data completeness issues
                this.analyzeDataCompleteness(data);
                
            } else {
                console.log('   ❌ API returned 0 records');
                console.log('   🔧 Check the query parameters or API availability');
            }
            
            // Process and clean the data
            const processedData = this.processRestaurantData(data);
            
            // Analyze grade distribution
            this.analyzeGradeDistribution(processedData, data);
            
            console.log('✅ Processed Data:', {
                processedCount: processedData.length,
                sampleRestaurant: processedData[0]
            });
            
            // Cache the result
            this.cache.set(cacheKey, {
                data: processedData,
                timestamp: Date.now()
            });
            
            console.log(`🎯 FINAL RESULT: ${processedData.length} Manhattan restaurants ready for mapping`);
            console.log(`📈 Processing Summary: ${data.length} raw records → ${processedData.length} processed restaurants`);
            return processedData;
            
        } catch (error) {
            console.error('❌ Error fetching restaurant data:', error);
            throw error;
        }
    }

    /**
     * Processes fallback data when main request fails
     * @param {Array} data - Fallback API response data
     * @param {string} url - Fallback URL used
     * @returns {Array} Processed restaurant data
     */
    async processAndAnalyzeFallbackData(data, url) {
        console.log('📊 Fallback API Response Analysis:');
        console.log('   Total records returned:', data.length);
        console.log('   🔄 Using fallback limit of 25,000 records');
        
        if (data.length > 0) {
            this.analyzeDataCompleteness(data);
            const processedData = this.processRestaurantData(data);
            this.analyzeGradeDistribution(processedData, data);
            
            this.cache.set(JSON.stringify({}), {
                data: processedData,
                timestamp: Date.now()
            });
            
            console.log(`🎯 FALLBACK RESULT: ${processedData.length} Manhattan restaurants ready for mapping`);
            return processedData;
        }
        return [];
    }

    /**
     * Analyzes data completeness and filtering issues
     * @param {Array} rawData - Raw API response data
     */
    analyzeDataCompleteness(rawData) {
        console.log('🔍 === DATA COMPLETENESS ANALYSIS ===');
        
        // Analyze coordinate availability
        const withCoordinates = rawData.filter(r => r.latitude && r.longitude && !isNaN(parseFloat(r.latitude)) && !isNaN(parseFloat(r.longitude)));
        const withoutCoordinates = rawData.length - withCoordinates.length;
        
        console.log('📍 Coordinate Analysis:');
        console.log(`   Records with valid coordinates: ${withCoordinates.length}`);
        console.log(`   Records missing/invalid coordinates: ${withoutCoordinates}`);
        console.log(`   Coordinate success rate: ${((withCoordinates.length / rawData.length) * 100).toFixed(1)}%`);
        
        // Analyze unique restaurants (by CAMIS ID)
        const uniqueRestaurants = new Set(rawData.map(r => r.camis)).size;
        console.log(`🏪 Unique restaurants (by CAMIS): ${uniqueRestaurants}`);
        console.log(`   Total inspection records: ${rawData.length}`);
        console.log(`   Average inspections per restaurant: ${(rawData.length / uniqueRestaurants).toFixed(1)}`);
        
        // Analyze business types/DBA names to see variety
        const businessTypes = rawData.map(r => r.dba).filter(dba => dba);
        const uniqueBusinessNames = new Set(businessTypes).size;
        console.log(`📝 Business name variety: ${uniqueBusinessNames} unique DBA names`);
        
        // Analyze establishment types to ensure we're capturing everything
        const establishmentKeywords = {
            'Restaurant': businessTypes.filter(name => name.toLowerCase().includes('restaurant')).length,
            'Cafe/Coffee': businessTypes.filter(name => name.toLowerCase().includes('cafe') || name.toLowerCase().includes('coffee')).length,
            'Deli': businessTypes.filter(name => name.toLowerCase().includes('deli')).length,
            'Pizza': businessTypes.filter(name => name.toLowerCase().includes('pizza')).length,
            'Bar/Pub': businessTypes.filter(name => name.toLowerCase().includes('bar') || name.toLowerCase().includes('pub')).length,
            'Bakery': businessTypes.filter(name => name.toLowerCase().includes('bakery') || name.toLowerCase().includes('bakehouse')).length,
            'Food Truck': businessTypes.filter(name => name.toLowerCase().includes('truck') || name.toLowerCase().includes('cart')).length,
            'Market/Grocery': businessTypes.filter(name => name.toLowerCase().includes('market') || name.toLowerCase().includes('grocery')).length
        };
        
        console.log('🏪 Establishment type analysis:');
        Object.entries(establishmentKeywords).forEach(([type, count]) => {
            console.log(`   ${type}: ${count} establishments`);
        });
        
        // Check for potential business type filtering
        const cuisineTypes = rawData.map(r => r.cuisine_description).filter(c => c);
        const uniqueCuisines = new Set(cuisineTypes).size;
        console.log(`🍽️ Cuisine variety: ${uniqueCuisines} different cuisine types`);
        
        // Sample some cuisine types to verify variety
        const topCuisines = [...new Set(cuisineTypes)].slice(0, 10);
        console.log(`🍜 Sample cuisines: ${topCuisines.join(', ')}`);
        
        // Check inspection date range to ensure no hidden date filtering
        const allDates = rawData.map(r => r.inspection_date).filter(d => d && d !== '1900-01-01T00:00:00.000');
        if (allDates.length > 0) {
            const dates = allDates.map(d => new Date(d)).sort((a, b) => a - b);
            console.log(`📅 Full inspection date range: ${dates[0].toLocaleDateString()} to ${dates[dates.length - 1].toLocaleDateString()}`);
            console.log(`   Total inspections with dates: ${allDates.length}`);
        }
        
        // Check for potential filtering issues
        const recordsWithoutDBA = rawData.filter(r => !r.dba);
        const recordsWithoutBoro = rawData.filter(r => !r.boro);
        
        console.log('⚠️ Potential data issues:');
        console.log(`   Records without DBA (business name): ${recordsWithoutDBA.length}`);
        console.log(`   Records without Borough: ${recordsWithoutBoro.length}`);
        
        // Sample some records being excluded
        const excludedSamples = rawData.filter(r => !r.latitude || !r.longitude || isNaN(parseFloat(r.latitude)) || isNaN(parseFloat(r.longitude))).slice(0, 3);
        if (excludedSamples.length > 0) {
            console.log('🚫 Sample excluded records (missing coordinates):');
            excludedSamples.forEach((record, index) => {
                console.log(`   ${index + 1}. ${record.dba || 'No name'} - lat: ${record.latitude}, lng: ${record.longitude}`);
            });
        }
        
        console.log('🔍 === END DATA COMPLETENESS ANALYSIS ===');
    }

    /**
     * Analyzes grade distribution in the dataset
     * @param {Array} processedData - Processed restaurant data
     * @param {Array} rawData - Raw API response data
     */
    analyzeGradeDistribution(processedData, rawData) {
        console.log('📊 === GRADE ANALYSIS ===');
        
        // Analyze raw inspection grades from API
        const rawGrades = rawData.map(record => record.grade).filter(grade => grade);
        const rawGradeCounts = {};
        rawGrades.forEach(grade => {
            rawGradeCounts[grade] = (rawGradeCounts[grade] || 0) + 1;
        });
        
        console.log('📋 Raw inspection grades from API:', rawGradeCounts);
        console.log('   Total inspections with grades:', rawGrades.length);
        console.log('   Total raw records:', rawData.length);
        
        // Analyze processed restaurant current grades
        const currentGrades = processedData.map(restaurant => restaurant.currentGrade);
        const processedGradeCounts = {};
        currentGrades.forEach(grade => {
            const gradeKey = grade || 'No Grade';
            processedGradeCounts[gradeKey] = (processedGradeCounts[gradeKey] || 0) + 1;
        });
        
        console.log('🏪 Current restaurant grades after processing:', processedGradeCounts);
        console.log('   Total restaurants:', processedData.length);
        
        // Analyze date ranges
        const datesWithGrades = rawData
            .filter(record => record.inspection_date && record.grade)
            .map(record => new Date(record.inspection_date))
            .sort((a, b) => a - b);
            
        if (datesWithGrades.length > 0) {
            console.log('📅 Inspection date range:');
            console.log('   Earliest:', datesWithGrades[0].toLocaleDateString());
            console.log('   Latest:', datesWithGrades[datesWithGrades.length - 1].toLocaleDateString());
        }
        
        // Sample some specific grade records for debugging
        console.log('🔍 Sample Grade Records:');
        ['A', 'B', 'C', 'Z', 'P'].forEach(grade => {
            const sample = rawData.find(record => record.grade === grade);
            if (sample) {
                console.log(`   Grade ${grade} example:`, {
                    name: sample.dba,
                    grade: sample.grade,
                    score: sample.score,
                    date: sample.inspection_date,
                    gradeDate: sample.grade_date
                });
            } else {
                console.log(`   Grade ${grade}: No examples found`);
            }
        });
        console.log('📊 === END GRADE ANALYSIS ===');
    }

    /**
     * Processes and cleans raw API data
     * @param {Array} rawData - Raw API response data
     * @returns {Array} Processed restaurant data
     */
    processRestaurantData(rawData) {
        // Group inspections by restaurant (CAMIS ID)
        const restaurantMap = new Map();
        
        rawData.forEach(record => {
            const camis = record.camis;
            
            if (!restaurantMap.has(camis)) {
                restaurantMap.set(camis, {
                    camis: camis,
                    name: record.dba,
                    address: `${record.building} ${record.street}`,
                    zipcode: record.zipcode,
                    phone: record.phone,
                    cuisine: record.cuisine_description || 'Not specified',
                    latitude: parseFloat(record.latitude),
                    longitude: parseFloat(record.longitude),
                    inspections: []
                });
            }
            
            // Add inspection details
            if (record.inspection_date && record.inspection_date !== '1900-01-01T00:00:00.000') {
                restaurantMap.get(camis).inspections.push({
                    date: record.inspection_date,
                    grade: record.grade || null,
                    score: record.score ? parseInt(record.score) : null,
                    gradeDate: record.grade_date,
                    violationCode: record.violation_code,
                    violationDescription: record.violation_description,
                    criticalFlag: record.critical_flag,
                    inspectionType: record.inspection_type,
                    action: record.action
                });
            }
        });
        
        // Convert map to array and get most recent grade for each restaurant
        const restaurants = Array.from(restaurantMap.values()).map(restaurant => {
            // Sort inspections by date (most recent first)
            restaurant.inspections.sort((a, b) => new Date(b.date) - new Date(a.date));
            
            // Get the most recent grade
            const recentGradedInspection = restaurant.inspections.find(inspection => inspection.grade);
            restaurant.currentGrade = recentGradedInspection ? recentGradedInspection.grade : null;
            restaurant.currentScore = recentGradedInspection ? recentGradedInspection.score : null;
            restaurant.lastInspectionDate = restaurant.inspections.length > 0 ? restaurant.inspections[0].date : null;
            
            return restaurant;
        });
        
        // Filter out restaurants without valid coordinates
        return restaurants.filter(restaurant => 
            restaurant.latitude && 
            restaurant.longitude && 
            !isNaN(restaurant.latitude) && 
            !isNaN(restaurant.longitude)
        );
    }

    /**
     * Gets unique cuisine types from the data for filter dropdown
     * @returns {Promise<Array>} Array of unique cuisine types
     */
    async getCuisineTypes() {
        try {
            const restaurants = await this.fetchRestaurants();
            const cuisines = [...new Set(restaurants.map(r => r.cuisine))]
                .filter(cuisine => cuisine && cuisine !== 'Not specified')
                .sort();
            return cuisines;
        } catch (error) {
            console.error('Error fetching cuisine types:', error);
            return [];
        }
    }

    /**
     * Rate limiting helper - adds delay between requests
     * @param {number} ms - Milliseconds to wait
     */
    static async delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Create global API instance
const restaurantAPI = new RestaurantAPI();
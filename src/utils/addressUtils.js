// Enhanced address resolution with multiple strategies
// This file provides robust address resolution using multiple fallback methods

/**
 * Try to get address from various sources in priority order
 * @param {Object} location - Location object with potential address fields
 * @returns {string} - Best available address
 */
export const getBestAvailableAddress = (location) => {
  if (!location) return 'Address not available';

  // Priority 1: Direct address field
  if (location.address && location.address.trim() && location.address !== 'Address not available') {
    return location.address;
  }

  // Priority 2: Location name field
  if (location.locationName && location.locationName.trim()) {
    return location.locationName;
  }

  // Priority 3: Location field
  if (location.location && location.location.trim()) {
    return location.location;
  }

  // Priority 4: Area/region info if available
  if (location.area && location.area.trim()) {
    return location.area;
  }

  // Priority 5: City/state combination
  if (location.city || location.state) {
    const parts = [];
    if (location.city) parts.push(location.city);
    if (location.state) parts.push(location.state);
    if (parts.length > 0) return parts.join(', ');
  }

  // Fallback: coordinates
  return null; // Will show coordinates as final fallback
};

/**
 * Enhanced reverse geocoding with better error handling and retries
 * @param {Object} location - Location object with latitude and longitude
 * @param {number} retries - Number of retry attempts (default: 2)
 * @returns {Promise<string>} - Formatted address
 */
export const enhancedReverseGeocode = async (location, retries = 2) => {
  // First try to get address from existing data
  const existingAddress = getBestAvailableAddress(location);
  if (existingAddress) {
    return existingAddress;
  }

  if (!location || !location.latitude || !location.longitude) {
    throw new Error('No coordinates available');
  }

  // Check if Google Maps API is available
  if (!window.google || !window.google.maps || !window.google.maps.Geocoder) {
    throw new Error('Google Maps API not available');
  }

  const attempt = async (attemptNumber) => {
    try {
      const geocoder = new window.google.maps.Geocoder();
      const latLng = {
        lat: parseFloat(location.latitude),
        lng: parseFloat(location.longitude)
      };

      return new Promise((resolve, reject) => {
        // Add a timeout to prevent hanging
        const timeout = setTimeout(() => {
          reject(new Error('Geocoding timeout'));
        }, 10000); // 10 second timeout

        geocoder.geocode({ location: latLng }, (results, status) => {
          clearTimeout(timeout);
          
          if (status === 'OK' && results && results.length > 0) {
            // Try to get the best address from results
            for (let result of results) {
              const address = result.formatted_address;
              
              // Make sure we got a real address, not just coordinates
              if (address && 
                  address.trim() && 
                  !address.includes(location.latitude.toString()) &&
                  !address.includes('Unnamed Road') &&
                  address.length > 10) {
                resolve(address);
                return;
              }
            }
            reject(new Error('No meaningful address found in results'));
          } else if (status === 'OVER_QUERY_LIMIT') {
            reject(new Error('Geocoding quota exceeded'));
          } else if (status === 'REQUEST_DENIED') {
            reject(new Error('Geocoding request denied'));
          } else {
            reject(new Error(`Geocoding failed: ${status}`));
          }
        });
      });
    } catch (error) {
      throw new Error(`Geocoding attempt ${attemptNumber} failed: ${error.message}`);
    }
  };

  // Try with retries
  for (let i = 0; i < retries; i++) {
    try {
      const result = await attempt(i + 1);
      return result;
    } catch (error) {
      if (i === retries - 1) {
        // Last attempt failed
        throw error;
      }
      // Wait before retry (exponential backoff)
      await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 1000));
    }
  }
};

/**
 * Get formatted coordinates as fallback
 * @param {Object} location - Location object with latitude and longitude
 * @returns {string} - Formatted coordinates
 */
export const formatCoordinatesOnly = (location) => {
  if (!location || !location.latitude || !location.longitude) {
    return 'Location not available';
  }
  
  const lat = parseFloat(location.latitude).toFixed(6);
  const lng = parseFloat(location.longitude).toFixed(6);
  return `${lat}, ${lng}`;
};

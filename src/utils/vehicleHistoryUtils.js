import { API_BASE_URL } from "../services/api";
// Utility functions for vehicle history operations

export const fetchVehicleHistory = async (vehicleNumber, startDate, endDate) => {
  try {
    const params = new URLSearchParams({
      vehicleNumber,
      startDate,
      endDate,
    });

    // const response = await fetch(`https://api.veyza.in/veyza-api/v0/vehicle-history?${params}`);
    const response = await fetch(`${API_BASE_URL}/vehicle-history?${params}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      },
    });
    const data = await response.json();

    if (!data.success) {
      throw new Error(data.message || 'Failed to fetch vehicle history');
    }

    return data.data;
  } catch (error) {
    console.error('Error fetching vehicle history:', error);
    throw error;
  }
};

// Professional route rendering using Google Directions API with server-side optimization
export const createHistoryPolyline = async (locations, map) => {
  console.log('createHistoryPolyline called with:', { locations, map });
  if (!locations || locations.length === 0) {
    console.log('No locations provided for route');
    return null;
  }

  // Create route segments using server-side Google Directions API for better performance
  const routeRenderers = [];
  const routeMarkers = [];
  
  try {
    // Try server-side Directions API first for better performance and rate limiting
    console.log('Attempting server-side directions API...');
    const serverDirections = await getServerSideDirections(locations);
    
    if (serverDirections && serverDirections.length > 0) {
      console.log(`Created ${serverDirections.length} professional route segments using server-side API`);
      const renderers = await createDirectionsFromServerData(serverDirections, map);
      routeRenderers.push(...renderers);
    } else {
      throw new Error('Server-side directions failed, trying client-side');
    }
    
  } catch (error) {
    console.warn('Server-side directions failed, using client-side fallback:', error.message);
    
    try {
      // Fallback to client-side Directions API
      const directionsService = new window.google.maps.DirectionsService();
      const segments = await createRouteSegments(locations, directionsService, map);
      
      if (segments.length > 0) {
        console.log(`Created ${segments.length} professional route segments using client-side Directions API`);
        routeRenderers.push(...segments);
      } else {
        throw new Error('Client-side directions also failed, using polyline fallback');
      }
      
    } catch (clientError) {
      console.warn('Client-side Directions API also failed, using enhanced polyline:', clientError.message);
      // Final fallback to enhanced polyline
      const fallbackPolyline = createFallbackPolyline(locations, map);
      if (fallbackPolyline) {
        routeRenderers.push(fallbackPolyline);
      }
    }
  }

  // Add enhanced start and end markers
  const markers = createRouteMarkers(locations, map);
  routeMarkers.push(...markers);

  return {
    renderers: routeRenderers,
    markers: routeMarkers,
    cleanup: () => {
      routeRenderers.forEach(renderer => {
        if (renderer.setMap) {
          renderer.setMap(null);
        }
      });
      routeMarkers.forEach(marker => {
        if (marker.setMap) {
          marker.setMap(null);
        }
      });
    }
  };
};

// Get directions from server-side API
const getServerSideDirections = async (locations) => {
  try {
    const response = await fetch('https://api.veyza.in/veyza-api/v0/directions/route', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        locations: locations.map(loc => ({ lat: loc.lat, lng: loc.lng })),
        options: {
          travelMode: 'DRIVING',
          avoidHighways: false,
          avoidTolls: false,
          optimizeWaypoints: false
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Server response: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.success && data.data.segments) {
      return data.data.segments;
    } else {
      throw new Error('Invalid server response format');
    }
  } catch (error) {
    console.error('Server-side directions request failed:', error);
    return null;
  }
};

// Create DirectionsRenderer from server-provided data
const createDirectionsFromServerData = async (serverSegments, map) => {
  const renderers = [];
  
  for (const segment of serverSegments) {
    try {
      // Decode the polyline points from server response
      const path = decodePolyline(segment.overview_polyline);
      
      if (path && path.length > 0) {
        const polyline = new window.google.maps.Polyline({
          path: path,
          geodesic: true,
          strokeColor: '#1976d2',
          strokeWeight: 4,
          strokeOpacity: 0.8,
          map: map,
          zIndex: 1000,
          icons: [{
            icon: {
              path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
              scale: 3,
              strokeColor: '#1976d2'
            },
            offset: '100%',
            repeat: '30px'
          }]
        });
        
        renderers.push(polyline);
      }
    } catch (error) {
      console.warn('Failed to create renderer from server segment:', error);
    }
  }
  
  return renderers;
};

// Decode Google polyline encoding
const decodePolyline = (encoded) => {
  if (!encoded) return [];
  
  const points = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  
  while (index < encoded.length) {
    let b;
    let shift = 0;
    let result = 0;
    
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    
    const dlat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lat += dlat;
    
    shift = 0;
    result = 0;
    
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    
    const dlng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lng += dlng;
    
    points.push({
      lat: lat / 1e5,
      lng: lng / 1e5
    });
  }
  
  return points;
};

// Create professional route segments using Google Directions API
const createRouteSegments = async (locations, directionsService, map) => {
  const segments = [];
  const maxWaypoints = 23; // Google Maps limit for waypoints
  const segmentSize = maxWaypoints + 2; // +2 for origin and destination
  
  // Split locations into manageable segments for Directions API
  for (let i = 0; i < locations.length - 1; i += maxWaypoints) {
    const segmentLocations = locations.slice(i, Math.min(i + segmentSize, locations.length));
    
    if (segmentLocations.length < 2) continue;
    
    const origin = segmentLocations[0];
    const destination = segmentLocations[segmentLocations.length - 1];
    const waypoints = segmentLocations.slice(1, -1).map(loc => ({
      location: { lat: loc.lat, lng: loc.lng },
      stopover: false
    }));

    try {
      const result = await new Promise((resolve, reject) => {
        directionsService.route({
          origin: { lat: origin.lat, lng: origin.lng },
          destination: { lat: destination.lat, lng: destination.lng },
          waypoints: waypoints.slice(0, maxWaypoints), // Ensure we don't exceed limit
          travelMode: window.google.maps.TravelMode.DRIVING,
          optimizeWaypoints: false,
          avoidHighways: false,
          avoidTolls: false
        }, (result, status) => {
          if (status === 'OK') {
            resolve(result);
          } else {
            reject(new Error(`Directions request failed: ${status}`));
          }
        });
      });

      // Create DirectionsRenderer for this segment
      const directionsRenderer = new window.google.maps.DirectionsRenderer({
        map: map,
        directions: result,
        polylineOptions: {
          strokeColor: '#1976d2',
          strokeWeight: 4,
          strokeOpacity: 0.8,
          zIndex: 1000
        },
        suppressMarkers: true, // We'll add our own markers
        preserveViewport: true
      });

      segments.push(directionsRenderer);
      
      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));
      
    } catch (error) {
      console.warn(`Failed to create directions for segment ${i}:`, error);
      // Create fallback polyline for this segment
      const fallbackSegment = createFallbackPolyline(segmentLocations, map);
      if (fallbackSegment) {
        segments.push(fallbackSegment);
      }
    }
  }
  
  return segments;
};

// Enhanced fallback polyline with better styling
const createFallbackPolyline = (locations, map) => {
  const path = locations.map(location => ({
    lat: location.lat,
    lng: location.lng
  }));

  return new window.google.maps.Polyline({
    path,
    geodesic: true,
    strokeColor: '#1976d2',
    strokeOpacity: 0.8,
    strokeWeight: 4,
    map,
    zIndex: 1000,
    icons: [{
      icon: {
        path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
        scale: 3,
        strokeColor: '#1976d2'
      },
      offset: '100%',
      repeat: '20px'
    }]
  });
};

// Create enhanced route markers
const createRouteMarkers = (locations, map) => {
  const markers = [];
  
  if (locations.length === 0) return markers;
  
  const startLocation = locations[0];
  const endLocation = locations[locations.length - 1];
  
  // Start marker with enhanced styling
  const startMarker = new window.google.maps.Marker({
    position: { lat: startLocation.lat, lng: startLocation.lng },
    map,
    title: `Route Start - ${new Date(startLocation.timestamp).toLocaleString()}`,
    icon: {
      url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
        <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="14" fill="#4CAF50" stroke="#fff" stroke-width="2"/>
          <text x="16" y="20" text-anchor="middle" fill="white" font-size="12" font-weight="bold">S</text>
        </svg>
      `),
      scaledSize: new window.google.maps.Size(32, 32),
      anchor: new window.google.maps.Point(16, 16)
    },
    zIndex: 1002
  });
  
  // End marker with enhanced styling
  const endMarker = new window.google.maps.Marker({
    position: { lat: endLocation.lat, lng: endLocation.lng },
    map,
    title: `Route End - ${new Date(endLocation.timestamp).toLocaleString()}`,
    icon: {
      url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
        <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="14" fill="#f44336" stroke="#fff" stroke-width="2"/>
          <text x="16" y="20" text-anchor="middle" fill="white" font-size="12" font-weight="bold">E</text>
        </svg>
      `),
      scaledSize: new window.google.maps.Size(32, 32),
      anchor: new window.google.maps.Point(16, 16)
    },
    zIndex: 1002
  });

  markers.push(startMarker, endMarker);
  
  console.log('Created enhanced route markers');
  return markers;
};

export const createStoppageMarkers = (stoppages, map) => {
  console.log('createStoppageMarkers called with:', { stoppages, map });
  if (!stoppages || stoppages.length === 0) {
    console.log('No stoppages provided for markers');
    return [];
  }

  return stoppages.map((stoppage, index) => {
    console.log(`Creating stoppage marker ${index + 1}:`, stoppage);
    const marker = new window.google.maps.Marker({
      position: {
        lat: stoppage.location.lat,
        lng: stoppage.location.lng
      },
      map,
      title: `Stoppage ${index + 1}`,
      icon: {
        url: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
        scaledSize: new window.google.maps.Size(40, 40), // Make markers bigger
      },
      zIndex: 1001 // Ensure markers appear above polyline
    });

    const infoWindow = new window.google.maps.InfoWindow({
      content: `
        <div style="padding: 8px;">
          <strong>Stoppage ${index + 1}</strong><br>
          <strong>Location:</strong> ${stoppage.location.address}<br>
          <strong>Duration:</strong> ${formatDuration(stoppage.duration)}<br>
          <strong>Start:</strong> ${formatDateTime(stoppage.startTime)}<br>
          <strong>End:</strong> ${formatDateTime(stoppage.endTime)}
        </div>
      `,
    });

    marker.addListener('click', () => {
      infoWindow.open(map, marker);
    });

    return { marker, infoWindow };
  });
};

export const formatDuration = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (hours > 0) {
    return `${hours}h ${mins}m`;
  }
  return `${mins}m`;
};

export const formatDateTime = (dateString) => {
  return new Date(dateString).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

export const fitMapToHistory = (locations, stoppages, map) => {
  console.log('fitMapToHistory called with:', { locations, stoppages, map });
  if (!map) {
    console.log('No map provided to fitMapToHistory');
    return;
  }

  const bounds = new window.google.maps.LatLngBounds();

  // Add route points to bounds
  if (locations && locations.length > 0) {
    console.log('Adding locations to bounds:', locations.length);
    locations.forEach(location => {
      bounds.extend({ lat: location.lat, lng: location.lng });
    });
  }

  // Add stoppage points to bounds
  if (stoppages && stoppages.length > 0) {
    console.log('Adding stoppages to bounds:', stoppages.length);
    stoppages.forEach(stoppage => {
      bounds.extend({
        lat: stoppage.location.lat,
        lng: stoppage.location.lng
      });
    });
  }

  // Fit map to bounds with some padding
  if (!bounds.isEmpty()) {
    console.log('Fitting map to bounds');
    map.fitBounds(bounds);
    
    // Add some padding and ensure reasonable zoom
    setTimeout(() => {
      const currentZoom = map.getZoom();
      console.log('Current zoom after fitBounds:', currentZoom);
      const center = map.getCenter();
      console.log('Map center after fitBounds:', center?.lat(), center?.lng());
      
      if (currentZoom > 15) {
        map.setZoom(15);
        console.log('Zoom adjusted to 15');
      } else if (currentZoom < 8) {
        map.setZoom(8);
        console.log('Zoom adjusted to 8 (minimum)');
      }
    }, 100);
  } else {
    console.log('Bounds is empty, not fitting map');
  }
};

export const clearHistoryFromMap = (routeData, markers) => {
  console.log('clearHistoryFromMap called with:', { routeData, markers });
  
  // Clear route renderers (either DirectionsRenderer or Polyline)
  if (routeData) {
    if (routeData.cleanup) {
      // New structure with cleanup method
      console.log('Clearing route using cleanup method');
      routeData.cleanup();
    } else if (routeData.setMap) {
      // Legacy polyline structure
      console.log('Clearing legacy polyline');
      routeData.setMap(null);
    }
  }

  // Clear stoppage markers
  if (markers && markers.length > 0) {
    console.log('Clearing markers:', markers.length);
    markers.forEach(({ marker, infoWindow }) => {
      if (marker && marker.setMap) {
        marker.setMap(null);
      }
      if (infoWindow && infoWindow.close) {
        infoWindow.close();
      }
    });
  }
};

export const generateHistoryLegend = () => {
  return `
    <div style="background: white; padding: 10px; border-radius: 5px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); margin: 10px;">
      <h4 style="margin: 0 0 8px 0; color: #333;">Route History Legend</h4>
      <div style="display: flex; flex-direction: column; gap: 5px;">
        <div style="display: flex; align-items: center; gap: 8px;">
          <div style="width: 20px; height: 3px; background: #1976d2;"></div>
          <span style="font-size: 14px; color: #666;">Vehicle Route</span>
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <div style="width: 12px; height: 12px; background: #f44336; border-radius: 50%;"></div>
          <span style="font-size: 14px; color: #666;">Stoppages</span>
        </div>
      </div>
    </div>
  `;
};

// Optimized route fetching with aggressive caching for better performance
const routeCache = new Map();
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes instead of 5
const MAX_CACHE_SIZE = 50; // Limit memory usage

// Create optimized cache key
const createRouteSignature = (locations) => {
  if (!locations || locations.length < 2) return null;
  return locations.map(loc => `${loc.lat.toFixed(4)},${loc.lng.toFixed(4)}`).join('|');
};

// LRU cache management
const getCachedRoute = (signature) => {
  if (!signature) return null;
  const cached = routeCache.get(signature);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    // Move to end (LRU)
    routeCache.delete(signature);
    routeCache.set(signature, cached);
    return cached.data;
  }
  if (cached) routeCache.delete(signature);
  return null;
};

const setCachedRoute = (signature, data) => {
  if (!signature) return;
  
  // Implement LRU eviction
  if (routeCache.size >= MAX_CACHE_SIZE) {
    const firstKey = routeCache.keys().next().value;
    routeCache.delete(firstKey);
  }
  
  routeCache.set(signature, {
    data,
    timestamp: Date.now()
  });
};

export const getOptimizedRoute = async (locations, options = {}) => {
  const signature = createRouteSignature(locations);
  
  // Check cache first for instant response
  const cached = getCachedRoute(signature);
  if (cached) {
    console.log('📱 Route loaded from cache (instant)');
    return cached;
  }

  try {
    console.log('🔄 Fetching optimized route from server...');
    
    // Add timeout for faster fallback
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000); // 6 second timeout
    
    const response = await fetch('https://api.veyza.in/veyza-api/v0/directions/optimize', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        locations: locations.map(loc => ({ lat: loc.lat, lng: loc.lng })),
        options: {
          travelMode: 'DRIVING',
          avoidHighways: false,
          avoidTolls: false,
          optimizeWaypoints: true,
          alternatives: false, // Skip alternatives for speed
          ...options
        }
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      
      if (data.success && data.data.segments) {
        // Cache the result
        setCachedRoute(signature, data.data.segments);
        console.log('✅ Optimized route cached for future use');
        return data.data.segments;
      }
    }
    
    throw new Error('Optimized route request failed');
  } catch (error) {
    if (error.name === 'AbortError') {
      console.warn('⏰ Server timeout, using fallback');
    } else {
      console.warn('Failed to get optimized route:', error);
    }
    // Fast fallback to regular directions
    return getServerSideDirections(locations);
  }
};

// Enhanced route analysis for better insights
export const analyzeRoute = (locations, stoppages = []) => {
  if (!locations || locations.length < 2) {
    return null;
  }

  const analysis = {
    totalPoints: locations.length,
    totalDistance: 0,
    totalDuration: 0,
    averageSpeed: 0,
    maxSpeed: 0,
    stoppageCount: stoppages.length,
    stoppageDuration: 0,
    movingTime: 0,
    efficiency: 0
  };

  // Calculate total distance
  for (let i = 1; i < locations.length; i++) {
    const distance = haversineDistance(
      locations[i - 1].lat, locations[i - 1].lng,
      locations[i].lat, locations[i].lng
    );
    analysis.totalDistance += distance;
  }

  // Calculate time-based metrics
  const startTime = new Date(locations[0].timestamp);
  const endTime = new Date(locations[locations.length - 1].timestamp);
  analysis.totalDuration = (endTime - startTime) / (1000 * 60); // minutes

  // Calculate stoppage duration
  analysis.stoppageDuration = stoppages.reduce((total, stoppage) => 
    total + (stoppage.duration || 0), 0
  );

  // Calculate moving time
  analysis.movingTime = Math.max(0, analysis.totalDuration - analysis.stoppageDuration);

  // Calculate speeds
  if (analysis.movingTime > 0) {
    analysis.averageSpeed = (analysis.totalDistance / (analysis.movingTime / 60)); // km/h
  }

  // Find max speed from location data
  analysis.maxSpeed = Math.max(
    ...locations.map(loc => parseFloat(loc.speed) || 0)
  );

  // Calculate efficiency (moving time vs total time)
  if (analysis.totalDuration > 0) {
    analysis.efficiency = (analysis.movingTime / analysis.totalDuration) * 100;
  }

  return analysis;
};

// Simple haversine distance calculation
const haversineDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

// Enhanced route validation
export const validateRouteData = (historyData) => {
  const errors = [];
  const warnings = [];

  if (!historyData) {
    errors.push('No history data provided');
    return { isValid: false, errors, warnings };
  }

  if (!historyData.locations || !Array.isArray(historyData.locations)) {
    errors.push('Invalid or missing locations data');
  } else if (historyData.locations.length < 2) {
    errors.push('At least 2 location points are required for route visualization');
  } else {
    // Validate location format
    const invalidLocations = historyData.locations.filter(loc => 
      !loc || typeof loc.lat !== 'number' || typeof loc.lng !== 'number'
    );
    
    if (invalidLocations.length > 0) {
      errors.push(`${invalidLocations.length} locations have invalid coordinates`);
    }

    // Check for reasonable coordinate ranges
    const outOfBoundsLocations = historyData.locations.filter(loc => 
      Math.abs(loc.lat) > 90 || Math.abs(loc.lng) > 180
    );
    
    if (outOfBoundsLocations.length > 0) {
      warnings.push(`${outOfBoundsLocations.length} locations have coordinates outside valid ranges`);
    }

    // Check time sequence
    const timeSequenceIssues = [];
    for (let i = 1; i < historyData.locations.length; i++) {
      const prev = new Date(historyData.locations[i - 1].timestamp);
      const curr = new Date(historyData.locations[i].timestamp);
      if (curr < prev) {
        timeSequenceIssues.push(i);
      }
    }
    
    if (timeSequenceIssues.length > 0) {
      warnings.push(`Time sequence issues found at indices: ${timeSequenceIssues.join(', ')}`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
};

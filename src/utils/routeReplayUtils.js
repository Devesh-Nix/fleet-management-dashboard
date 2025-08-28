// Utility functions for route replay animation
import { API_BASE_URL } from "../services/api";

export const createVehicleReplayMarker = (map, vehicleNumber, initialPosition) => {
  // Use the vehicle_truck.png image for route replay
  const carIcon = {
    url: '/vehicle_truck.png',
    scaledSize: new window.google.maps.Size(32, 14), // Size of the icon
    anchor: new window.google.maps.Point(21, 8), // Center the icon
    rotation: 0,
  };

  const marker = new window.google.maps.Marker({
    position: initialPosition,
    map,
    title: `🚗 ${vehicleNumber} - Live Route Replay`,
    icon: carIcon,
    zIndex: 2000,
    animation: window.google.maps.Animation.DROP,
    optimized: false, // Better for custom icons
  });

  // Add a subtle pulsing effect by changing size
  let pulseInterval;
  let isGlowing = false;
  
  const addGlowEffect = () => {
    if (!marker.getMap()) return;
    
    isGlowing = !isGlowing;
    const glowIcon = {
      url: '/vehicle_truck.png',
      scaledSize: new window.google.maps.Size(isGlowing ? 47 : 42, isGlowing ? 21 : 16),
      anchor: new window.google.maps.Point(isGlowing ? 23.5 : 21, isGlowing ? 10.5 : 8),
      rotation: carIcon.rotation || 0,
    };
    
    marker.setIcon(glowIcon);
  };

  // Start pulsing effect
  pulseInterval = setInterval(addGlowEffect, 1500);

  // Update marker rotation based on movement direction
  const updateRotation = (fromPos, toPos) => {
    const deltaLat = toPos.lat - fromPos.lat;
    const deltaLng = toPos.lng - fromPos.lng;
    
    // Calculate bearing (direction) in degrees
    let bearing = Math.atan2(deltaLng, deltaLat) * (180 / Math.PI);
    bearing = (bearing + 90 + 360) % 360; // Adjust for vehicle icon orientation and normalize
    
    // Store rotation in carIcon for use in glow effect
    carIcon.rotation = bearing;
    
    // Update marker icon with rotation (Note: PNG rotation may not be visible in all browsers)
    const rotatedIcon = {
      url: '/vehicle_truck.png',
      scaledSize: new window.google.maps.Size(32, 14),
      anchor: new window.google.maps.Point(21, 8),
      rotation: bearing,
    };
    
    marker.setIcon(rotatedIcon);
  };

  // Clean up function
  const cleanup = () => {
    if (pulseInterval) {
      clearInterval(pulseInterval);
    }
    if (marker) {
      marker.setMap(null);
    }
  };

  // Helper function to update position
  const updatePosition = (position) => {
    marker.setPosition(position);
  };

  return { 
    marker, 
    cleanup,
    updateRotation,
    updatePosition
  };
};

export const animateMarkerMovement = (marker, fromPosition, toPosition, duration = 1000) => {
  return new Promise((resolve) => {
    const startTime = Date.now();
    const startLat = fromPosition.lat;
    const startLng = fromPosition.lng;
    const deltaLat = toPosition.lat - startLat;
    const deltaLng = toPosition.lng - startLng;

    // Use fixed duration to avoid issues
    const fixedDuration = Math.min(duration, 2000); // Max 2 seconds

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / fixedDuration, 1);
      
      // Use simple easing for more reliable movement
      const easeProgress = easeInOutCubic(progress);
      
      const currentLat = startLat + (deltaLat * easeProgress);
      const currentLng = startLng + (deltaLng * easeProgress);
      
      // Update marker position
      try {
        marker.setPosition({ lat: currentLat, lng: currentLng });
      } catch (error) {
        console.warn('Error updating marker position:', error);
        resolve();
        return;
      }
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        resolve();
      }
    };

    animate();
  });
};

// Enhanced easing function for more realistic car movement
const easeInOutCubic = (t) => {
  return t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1;
};

export const calculateRouteDistance = (locations) => {
  if (!locations || locations.length < 2) return 0;
  
  let totalDistance = 0;
  for (let i = 1; i < locations.length; i++) {
    const from = locations[i - 1];
    const to = locations[i];
    totalDistance += haversineDistance(from.lat, from.lng, to.lat, to.lng);
  }
  
  return totalDistance;
};

export const haversineDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

export const formatDistance = (distance) => {
  if (distance < 1) {
    return `${Math.round(distance * 1000)} m`;
  }
  return `${distance.toFixed(1)} km`;
};

export const formatDuration = (seconds) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  
  if (hours > 0) {
    return `${hours}h ${minutes}m ${remainingSeconds}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    return `${remainingSeconds}s`;
  }
};

export const createRouteProgressLine = async (locations, currentIndex, map) => {
  if (currentIndex < 1) return null;
  
  const completedLocations = locations.slice(0, currentIndex + 1);
  
  try {
    // Try to use professional route for progress line if there are enough points
    if (completedLocations.length >= 2) {
      return await createProfessionalProgressLine(completedLocations, map);
    }
  } catch (error) {
    console.warn('Failed to create professional progress line, using fallback:', error);
  }
  
  // Fallback to enhanced simple polyline with gradient effect
  const completedPath = completedLocations.map(location => ({
    lat: location.lat,
    lng: location.lng
  }));
  
  return new window.google.maps.Polyline({
    path: completedPath,
    geodesic: true,
    strokeColor: '#4CAF50', // Green for completed route
    strokeOpacity: 0.8,
    strokeWeight: 8,
    map,
    zIndex: 1001,
    icons: [
      {
        icon: {
          path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
          scale: 3,
          strokeColor: '#2E7D32',
          fillColor: '#4CAF50',
          fillOpacity: 1,
        },
        offset: '100%',
        repeat: '50px'
      },
      {
        icon: {
          path: 'M 0,-1 0,1',
          strokeOpacity: 1,
          strokeColor: '#81C784',
          scale: 4
        },
        offset: '0',
        repeat: '20px'
      }
    ]
  });
};

// Create professional progress line using directions
const createProfessionalProgressLine = async (locations, map) => {
  try {
    // Use the same server-side API as the main route
    const response = await fetch(`${API_BASE_URL}/directions/route`, {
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

    if (response.ok) {
      const data = await response.json();
      
      if (data.success && data.data.segments && data.data.segments.length > 0) {
        // Use the first segment's polyline
        const segment = data.data.segments[0];
        const path = decodePolyline(segment.overview_polyline);
        
        if (path && path.length > 0) {
          return new window.google.maps.Polyline({
            path: path,
            geodesic: true,
            strokeColor: '#4CAF50', // Green for completed route
            strokeOpacity: 0.9,
            strokeWeight: 8,
            map,
            zIndex: 1001,
            icons: [
              {
                icon: {
                  path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
                  scale: 3,
                  strokeColor: '#2E7D32',
                  fillColor: '#4CAF50',
                  fillOpacity: 1,
                },
                offset: '100%',
                repeat: '50px'
              },
              {
                icon: {
                  path: 'M 0,-2 0,2',
                  strokeOpacity: 0.8,
                  strokeColor: '#81C784',
                  scale: 3
                },
                offset: '0',
                repeat: '25px'
              }
            ]
          });
        }
      }
    }
  } catch (error) {
    console.warn('Server-side progress line failed:', error);
  }
  
  // Return null to trigger fallback
  return null;
};

// Polyline decoding utility (reused from vehicleHistoryUtils)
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

export const createStoppageIndicator = (stoppage, map, isActive = false) => {
  const marker = new window.google.maps.Marker({
    position: {
      lat: stoppage.location.lat,
      lng: stoppage.location.lng
    },
    map,
    title: `Stoppage: ${stoppage.location.address}`,
    icon: {
      url: isActive 
        ? 'https://maps.google.com/mapfiles/ms/icons/yellow-dot.png'
        : 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
      scaledSize: new window.google.maps.Size(isActive ? 50 : 40, isActive ? 50 : 40),
    },
    zIndex: isActive ? 1002 : 1001,
  });

  const infoWindow = new window.google.maps.InfoWindow({
    content: `
      <div style="padding: 8px; font-family: Poppins, sans-serif; min-width: 200px;">
        <div style="font-weight: bold; color: #1976d2; margin-bottom: 4px;">
          🛑 Stoppage Point
        </div>
        <div style="font-size: 12px; color: #666; margin-bottom: 2px;">
          📍 ${stoppage.location.address}
        </div>
        <div style="font-size: 11px; color: #999; margin-bottom: 2px;">
          ⏰ Duration: ${Math.round(stoppage.duration)} minutes
        </div>
        <div style="font-size: 11px; color: #999;">
          🕐 ${new Date(stoppage.startTime).toLocaleString()} - ${new Date(stoppage.endTime).toLocaleString()}
        </div>
      </div>
    `,
  });

  marker.addListener('click', () => {
    infoWindow.open(map, marker);
  });

  return { marker, infoWindow };
};

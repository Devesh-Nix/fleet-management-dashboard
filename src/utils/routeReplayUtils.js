// Utility functions for route replay animation

export const createVehicleReplayMarker = (map, vehicleNumber, initialPosition) => {
  const marker = new window.google.maps.Marker({
    position: initialPosition,
    map,
    title: `${vehicleNumber} - Route Replay`,
    icon: {
      url: 'https://cdn-icons-png.flaticon.com/512/3448/3448339.png',
      scaledSize: new window.google.maps.Size(40, 40),
      anchor: new window.google.maps.Point(20, 20),
    },
    zIndex: 2000,
    animation: window.google.maps.Animation.DROP,
  });

  // Add a pulsing animation effect
  const addPulseAnimation = () => {
    if (marker.getMap()) {
      marker.setIcon({
        url: 'https://cdn-icons-png.flaticon.com/512/3448/3448339.png',
        scaledSize: new window.google.maps.Size(44, 44),
        anchor: new window.google.maps.Point(22, 22),
      });
      
      setTimeout(() => {
        if (marker.getMap()) {
          marker.setIcon({
            url: 'https://cdn-icons-png.flaticon.com/512/3448/3448339.png',
            scaledSize: new window.google.maps.Size(40, 40),
            anchor: new window.google.maps.Point(20, 20),
          });
        }
      }, 300);
    }
  };

  // Pulse every 2 seconds
  const pulseInterval = setInterval(addPulseAnimation, 2000);

  // Clean up function
  const cleanup = () => {
    clearInterval(pulseInterval);
    marker.setMap(null);
  };

  return { marker, cleanup };
};

export const animateMarkerMovement = (marker, fromPosition, toPosition, duration = 1000) => {
  return new Promise((resolve) => {
    const startTime = Date.now();
    const startLat = fromPosition.lat;
    const startLng = fromPosition.lng;
    const deltaLat = toPosition.lat - startLat;
    const deltaLng = toPosition.lng - startLng;

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Use easing function for smooth movement
      const easeProgress = easeInOutQuad(progress);
      
      const currentLat = startLat + (deltaLat * easeProgress);
      const currentLng = startLng + (deltaLng * easeProgress);
      
      marker.setPosition({ lat: currentLat, lng: currentLng });
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        resolve();
      }
    };

    animate();
  });
};

// Easing function for smooth animation
const easeInOutQuad = (t) => {
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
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

export const createRouteProgressLine = (locations, currentIndex, map) => {
  if (currentIndex < 1) return null;
  
  const completedPath = locations.slice(0, currentIndex + 1).map(location => ({
    lat: location.lat,
    lng: location.lng
  }));
  
  return new window.google.maps.Polyline({
    path: completedPath,
    geodesic: true,
    strokeColor: '#4CAF50', // Green for completed route
    strokeOpacity: 1.0,
    strokeWeight: 6,
    map,
    zIndex: 1001
  });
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
      <div style="padding: 8px; font-family: Arial, sans-serif; min-width: 200px;">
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

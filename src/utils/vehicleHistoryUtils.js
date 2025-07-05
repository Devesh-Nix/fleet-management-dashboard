// Utility functions for vehicle history operations

export const fetchVehicleHistory = async (vehicleNumber, startDate, endDate) => {
  try {
    const params = new URLSearchParams({
      vehicleNumber,
      startDate,
      endDate,
    });

    const response = await fetch(`https://api.veyza.in/veyza-api/v0/vehicle-history?${params}`);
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

export const createHistoryPolyline = (locations, map) => {
  if (!locations || locations.length === 0) return null;

  const path = locations.map(location => ({
    lat: location.lat,
    lng: location.lng
  }));

  const polyline = new window.google.maps.Polyline({
    path,
    geodesic: true,
    strokeColor: '#1976d2', // Blue color for route
    strokeOpacity: 1.0,
    strokeWeight: 3,
    map
  });

  return polyline;
};

export const createStoppageMarkers = (stoppages, map) => {
  if (!stoppages || stoppages.length === 0) return [];

  return stoppages.map((stoppage, index) => {
    const marker = new window.google.maps.Marker({
      position: {
        lat: stoppage.location.lat,
        lng: stoppage.location.lng
      },
      map,
      title: `Stoppage ${index + 1}`,
      icon: {
        url: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
        scaledSize: new window.google.maps.Size(32, 32),
      },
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
  if (!map) return;

  const bounds = new window.google.maps.LatLngBounds();

  // Add route points to bounds
  if (locations && locations.length > 0) {
    locations.forEach(location => {
      bounds.extend({ lat: location.lat, lng: location.lng });
    });
  }

  // Add stoppage points to bounds
  if (stoppages && stoppages.length > 0) {
    stoppages.forEach(stoppage => {
      bounds.extend({
        lat: stoppage.location.lat,
        lng: stoppage.location.lng
      });
    });
  }

  // Fit map to bounds with some padding
  if (!bounds.isEmpty()) {
    map.fitBounds(bounds);
    
    // Add some padding
    setTimeout(() => {
      const currentZoom = map.getZoom();
      if (currentZoom > 15) {
        map.setZoom(15);
      }
    }, 100);
  }
};

export const clearHistoryFromMap = (polyline, markers) => {
  // Clear polyline
  if (polyline) {
    polyline.setMap(null);
  }

  // Clear stoppage markers
  if (markers && markers.length > 0) {
    markers.forEach(({ marker, infoWindow }) => {
      marker.setMap(null);
      infoWindow.close();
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

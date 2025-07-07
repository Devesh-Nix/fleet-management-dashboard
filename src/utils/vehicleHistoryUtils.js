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
  console.log('createHistoryPolyline called with:', { locations, map });
  if (!locations || locations.length === 0) {
    console.log('No locations provided for polyline');
    return null;
  }

  const path = locations.map((location, index) => {
    const coords = {
      lat: location.lat,
      lng: location.lng
    };
    
    // Log first, middle, and last coordinates for verification
    if (index === 0) {
      console.log('First coordinate:', coords);
    } else if (index === Math.floor(locations.length / 2)) {
      console.log('Middle coordinate:', coords);
    } else if (index === locations.length - 1) {
      console.log('Last coordinate:', coords);
    }
    
    return coords;
  });

  console.log('Creating polyline with path:', path);

  const polyline = new window.google.maps.Polyline({
    path,
    geodesic: true,
    strokeColor: '#1976d2', // Blue color for route
    strokeOpacity: 1.0,
    strokeWeight: 4, // Make it thicker
    map,
    zIndex: 1000 // Ensure it appears above other elements
  });

  // Add start and end markers for visual confirmation
  if (locations.length > 0) {
    const startLocation = locations[0];
    const endLocation = locations[locations.length - 1];
    
    console.log('Adding start marker at:', startLocation);
    new window.google.maps.Marker({
      position: { lat: startLocation.lat, lng: startLocation.lng },
      map,
      title: 'Route Start',
      icon: {
        url: 'https://maps.google.com/mapfiles/ms/icons/green-dot.png',
        scaledSize: new window.google.maps.Size(32, 32)
      },
      zIndex: 1002
    });
    
    console.log('Adding end marker at:', endLocation);
    new window.google.maps.Marker({
      position: { lat: endLocation.lat, lng: endLocation.lng },
      map,
      title: 'Route End',
      icon: {
        url: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png',
        scaledSize: new window.google.maps.Size(32, 32)
      },
      zIndex: 1002
    });
  }

  console.log('Polyline created successfully with red color and thick stroke');
  return polyline;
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

export const clearHistoryFromMap = (polyline, markers) => {
  console.log('clearHistoryFromMap called with:', { polyline, markers });
  // Clear polyline
  if (polyline) {
    console.log('Clearing polyline');
    polyline.setMap(null);
  }

  // Clear stoppage markers
  if (markers && markers.length > 0) {
    console.log('Clearing markers:', markers.length);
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

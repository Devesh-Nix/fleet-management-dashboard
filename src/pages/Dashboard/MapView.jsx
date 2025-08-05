import React, { useEffect, useRef, useState } from "react";
import { 
  createDelayReport, 
  updateDelayReport, 
  fetchDelayReports, 
  generateDelayReasonContent,
  formatDate,
  calculateDuration
} from "../../utils/delayReasonUtils.js";
import {
  createHistoryPolyline,
  createStoppageMarkers,
  fitMapToHistory,
  clearHistoryFromMap,
  validateRouteData,
  analyzeRoute
} from "../../utils/vehicleHistoryUtils.js";
import {
  generateDriverInfoContent,
  getDriverAddressAsync,
  formatCoordinates
} from "../../utils/driverInfoUtils.js";
import RouteReplayControl from "../../components/RouteReplayControl.jsx";

export default function MapView({ 
  vehicles = [], 
  drivers = [], 
  mapRef, 
  activeTab, 
  showAll = false, 
  onVehicleMarkerReady, 
  onDriverMarkerReady,
  historyData = null,
  onHistoryDisplayed,
  autoStartReplay = false,
  onReplayStarted,
  activeFilter = "all" // <-- Add this prop
}) {
  console.log('MapView component rendered with historyData:', historyData);
  const vehicleLocations = vehicles;
  const driverLocations = drivers;
  const vehicleMarkersRef = useRef(new Map());
  const driverMarkersRef = useRef(new Map());
  // State to store delay history for each vehicle
  const [delayHistory, setDelayHistory] = useState({});
  // Vehicle history display state
  const [historyPolyline, setHistoryPolyline] = useState(null);
  const [stoppageMarkers, setStoppageMarkers] = useState([]);
  // Route replay state
  const [showReplayControl, setShowReplayControl] = useState(false);
  const [isReplayActive, setIsReplayActive] = useState(false);
  // Fetch delay reports from database on component mount
  useEffect(() => {
    const loadDelayReports = async () => {
      try {
        const reports = await fetchDelayReports();
        
        // Group delay reports by vehicle number
        const groupedReports = reports.reduce((acc, report) => {
          if (!acc[report.vehicleNumber]) {
            acc[report.vehicleNumber] = [];
          }
          acc[report.vehicleNumber].push({
            reason: report.delayReason,
            timestamp: report.reportedAt,
            id: report._id,
            resolved: report.resolved,
            resolvedAt: report.resolvedAt
          });
          return acc;
        }, {});
        setDelayHistory(groupedReports);
      } catch (error) {
        console.log("Could not fetch delay reports:", error.message);
        // Silently fail, will work with empty state
      }
    };

    loadDelayReports();
  }, []);
  // Function to send delay reason for driver
  const sendDelayReasonToDriver = async (vehicleNumber, delayReason) => {
    if (!delayReason.trim()) {
      alert("Please select a delay reason");
      return;
    }

    try {
      const vehicleLocation = vehicleLocations.find(v => v.vehicleNumber === vehicleNumber);
      const location = vehicleLocation ? {
        latitude: vehicleLocation.latitude,
        longitude: vehicleLocation.longitude,
        address: vehicleLocation.location
      } : null;

      // Use the utility function to create delay report
      const newReport = await createDelayReport(vehicleNumber, delayReason, location);
      
      // Update local delay history
      const reportData = {
        reason: newReport.delayReason,
        timestamp: newReport.reportedAt,
        id: newReport._id,
        resolved: newReport.resolved,
        resolvedAt: newReport.resolvedAt
      };

      setDelayHistory(prev => {
        const updated = {
          ...prev,
          [vehicleNumber]: [...(prev[vehicleNumber] || []), reportData]
        };
        // Refresh InfoWindow content after state update
        setTimeout(() => refreshInfoWindow(vehicleNumber, updated), 100);
        return updated;
      });
      
      alert(`✅ Delay reason "${delayReason}" successfully reported for vehicle ${vehicleNumber}`);
    } catch (error) {
      console.error("Error reporting delay:", error);
      alert(`❌ Failed to report delay: ${error.message}\nPlease try again.`);
    }
  };
  // Function to toggle delay status (resolve/unresolve)
  const toggleDelayStatus = async (reportId, shouldResolve, vehicleNumber) => {
    try {
      // Find the current report to check its status
      const currentReport = delayHistory[vehicleNumber]?.find(report => report.id === reportId);
      
      // Prevent marking resolved delays as pending
      if (currentReport && currentReport.resolved && !shouldResolve) {
        alert("❌ Cannot mark a resolved delay as pending again.");
        return;
      }

      const updates = {
        resolved: shouldResolve,
        ...(shouldResolve && { resolvedAt: new Date() })
      };

      // Use the utility function to update delay report
      const updatedReport = await updateDelayReport(reportId, updates);
      
      // Update local delay history
      setDelayHistory(prev => {
        const updated = { ...prev };
        if (updated[vehicleNumber]) {
          updated[vehicleNumber] = updated[vehicleNumber].map(report => 
            report.id === reportId 
              ? { 
                  ...report, 
                  resolved: updatedReport.resolved,
                  resolvedAt: updatedReport.resolvedAt
                }
              : report
          );
        }
        // Refresh InfoWindow content after state update
        setTimeout(() => refreshInfoWindow(vehicleNumber, updated), 100);
        return updated;
      });
      
      const action = shouldResolve ? "resolved" : "marked as pending";
      alert(`✅ Delay reason successfully ${action}!`);
    } catch (error) {
      console.error("Error updating delay status:", error);
      alert(`❌ Failed to update delay status: ${error.message}\nPlease try again.`);
    }
  };  // Function to refresh InfoWindow content with updated delay history
  const refreshInfoWindow = (vehicleNumber, updatedDelayHistory = null) => {
    // Use provided delay history or current state
    const currentDelayHistory = updatedDelayHistory || delayHistory;
    
    const markerData = vehicleMarkersRef.current.get(vehicleNumber);
    if (!markerData) {
      return;
    }

    const { infoWindow } = markerData;
    const vehicleLocation = vehicleLocations.find(v => v.vehicleNumber === vehicleNumber);
    if (!vehicleLocation) {
      return;
    }

    const vehicleDelayHistory = currentDelayHistory[vehicleNumber] || [];

    // Generate updated InfoWindow content using the utility function
    const updatedContent = generateDelayReasonContent(vehicleLocation, vehicleDelayHistory);

    // Update the InfoWindow content
    infoWindow.setContent(updatedContent);
  };
  useEffect(() => {
    console.log('Main markers useEffect triggered, historyData:', historyData);
    
    // Don't recreate markers if history is being displayed
    if (historyData) {
      console.log('Skipping marker recreation because history is displayed');
      return;
    }

    if (!window.google) {
      return;
    }

    const mapContainer = document.getElementById("map-container");
    if (!mapContainer) {
      return;
    }

    const map = new window.google.maps.Map(mapContainer, {
      center: { lat: 20.5937, lng: 78.9629 },
      zoom: 5,
    });

    // Set map reference for external access
    if (mapRef) {
      mapRef.current = map;
    }

    // Clear previous markers
    vehicleMarkersRef.current.clear();
    driverMarkersRef.current.clear();

    // 🚚 Vehicle Markers - show when vehicles tab is active OR when showAll is true
    if (activeTab === "vehicles" || showAll) {
      vehicleLocations.forEach((location) => {
        const lat = parseFloat(location.latitude);
        const lng = parseFloat(location.longitude);
        if (isNaN(lat) || isNaN(lng)) return;

        // --- Updated icon selection logic ---
        let iconUrl = "/vehicle_truck.png";
        if (activeFilter === "all") {
          const status = location.status?.trim().toLowerCase();
          if (status === "running") iconUrl = "/vehicle_truck_running.png";
          else if (status === "parked") iconUrl = "/vehicle_truck_stopped.png";
          else if (status === "idle") iconUrl = "/vehicle_truck_idle.png";
          else if (status?.includes("no data since")) iconUrl = "/vehicle_truck_disconnected.png";
        } else if (activeFilter === "running") iconUrl = "/vehicle_truck_running.png";
        else if (activeFilter === "stopped") iconUrl = "/vehicle_truck_stopped.png";
        else if (activeFilter === "idle") iconUrl = "/vehicle_truck_idle.png";
        else if (activeFilter === "disconnected") iconUrl = "/vehicle_truck_disconnected.png";

        const marker = new window.google.maps.Marker({
          position: { lat, lng },
          map,
          title: location.vehicleNumber,
          icon: {
            url: iconUrl,
            scaledSize: new window.google.maps.Size(32, 14),
          },
        });        // Get delay history for this vehicle
        const vehicleDelayHistory = delayHistory[location.vehicleNumber] || [];

        // Enhanced InfoWindow content with delay reason dropdown using utility function
        const infoWindowContent = generateDelayReasonContent(location, vehicleDelayHistory);const infoWindow = new window.google.maps.InfoWindow({
          content: infoWindowContent,
        });        // Make global functions available for InfoWindow
        window.sendDelayReason = (vehicleNumber) => {
          const dropdown = document.getElementById(`delay-reason-${vehicleNumber}`);
          if (dropdown) {
            sendDelayReasonToDriver(vehicleNumber, dropdown.value);
            dropdown.value = ''; // Reset dropdown after reporting
          }
        };

        window.toggleDelayHistory = (vehicleNumber) => {
          const content = document.getElementById(`delay-history-content-${vehicleNumber}`);
          const icon = document.getElementById(`delay-history-icon-${vehicleNumber}`);
          
          if (content && icon) {
            const isHidden = content.style.display === 'none';
            content.style.display = isHidden ? 'block' : 'none';
            icon.textContent = isHidden ? '▼️' : '▶️';
          }
        };

        window.toggleDelayStatus = (reportId, shouldResolve, vehicleNumber) => {
          toggleDelayStatus(reportId, shouldResolve, vehicleNumber);
        };

        marker.addListener("click", () => {
          map.setZoom(12);
          map.setCenter(marker.getPosition());
          infoWindow.open(map, marker);
        });

        // Store marker and infoWindow for external access
        vehicleMarkersRef.current.set(location.vehicleNumber, { marker, infoWindow });
      });

      // Notify parent component that vehicle markers are ready
      if (onVehicleMarkerReady) {
        onVehicleMarkerReady(vehicleMarkersRef.current);
      }
    }

    // 👤 Driver Markers - show when drivers tab is active OR when showAll is true
    if (activeTab === "drivers" || showAll) {
      driverLocations.forEach((driver) => {
        const loc = driver.lastKnownLocation;
        if (!loc) return;

        const lat = parseFloat(loc.latitude);
        const lng = parseFloat(loc.longitude);
        if (isNaN(lat) || isNaN(lng)) return;

        const marker = new window.google.maps.Marker({
          position: { lat, lng },
          map,
          title: driver.driverName,
          icon: {
            url: "https://img.icons8.com/color/48/user-location.png",
            scaledSize: new window.google.maps.Size(28, 28),
          },
        });

        // Generate enhanced driver info content
        const infoWindowContent = generateDriverInfoContent(driver, vehicles);

        const infoWindow = new window.google.maps.InfoWindow({
          content: infoWindowContent,
        });

        // Get coordinates text for comparison (do this in the outer scope)
        const coordinatesText = formatCoordinates(driver.lastKnownLocation);
        
        // Asynchronously update the address with reverse geocoding
        const updateAddressAsync = async () => {
          try {
            console.log('updateAddressAsync called for driver:', driver.driverName);
            
            const realAddress = await getDriverAddressAsync(driver.lastKnownLocation);
            const addressElement = document.getElementById(`address-text-${driver._id}`);
            
            // Check if we got a real address (not coordinates or fallback text)
            const isRealAddress = realAddress && 
                                 realAddress !== 'Address not available' && 
                                 !realAddress.includes('not available') &&
                                 !realAddress.includes('Location not available') &&
                                 realAddress !== coordinatesText;
            
            if (addressElement && isRealAddress) {
              // Update with the real address
              addressElement.textContent = realAddress;
              console.log('Updated address for driver:', driver.driverName, 'to:', realAddress);
            }
          } catch (error) {
            console.warn('Failed to update address for driver:', driver.driverName, error);
          }
        };

        // Update address when info window is opened
        infoWindow.addListener('domready', updateAddressAsync);

        marker.addListener("click", () => {
          map.setZoom(12);
          map.setCenter(marker.getPosition());
          infoWindow.open(map, marker);
        });

        // Store marker and infoWindow for external access
        driverMarkersRef.current.set(driver._id, { marker, infoWindow });
      });

      // Notify parent component that driver markers are ready
      if (onDriverMarkerReady) {
        onDriverMarkerReady(driverMarkersRef.current);
      }
    }
  }, [vehicleLocations, driverLocations, mapRef, activeTab, showAll, onVehicleMarkerReady, onDriverMarkerReady, delayHistory, historyData]);

  // Handle vehicle history display
  useEffect(() => {
    console.log('History useEffect triggered:', { historyData, mapRef: mapRef?.current, googleMaps: window.google });
    
    if (!historyData) {
      console.log('No history data provided');
      return;
    }
    
    if (!window.google) {
      console.log('Google Maps not loaded yet, waiting...');
      // Wait for Google Maps to load
      const checkGoogleMaps = setInterval(() => {
        if (window.google) {
          clearInterval(checkGoogleMaps);
          console.log('Google Maps loaded, retrying history processing');
          // Trigger the effect again by updating a dummy state
          setHistoryPolyline(prev => prev);
        }
      }, 100);
      return () => clearInterval(checkGoogleMaps);
    }
    
    if (!mapRef?.current) {
      console.log('Map ref not available yet');
      return;
    }

    // Add a small delay to ensure map is fully initialized
    const timer = setTimeout(async () => {
      const map = mapRef.current;
      console.log('Processing history data after delay:', historyData);

      // Validate route data before processing
      const validation = validateRouteData(historyData);
      if (!validation.isValid) {
        console.error('Route data validation failed:', validation.errors);
        alert(`Route visualization failed: ${validation.errors.join(', ')}`);
        return;
      }

      if (validation.warnings.length > 0) {
        console.warn('Route data warnings:', validation.warnings);
      }

      // Analyze route for insights
      const routeAnalysis = analyzeRoute(historyData.locations, historyData.stoppages);
      if (routeAnalysis) {
        console.log('Route Analysis:', {
          distance: `${routeAnalysis.totalDistance.toFixed(2)} km`,
          duration: `${routeAnalysis.totalDuration.toFixed(0)} minutes`,
          avgSpeed: `${routeAnalysis.averageSpeed.toFixed(1)} km/h`,
          efficiency: `${routeAnalysis.efficiency.toFixed(1)}%`
        });
      }

      // Clear existing history display
      clearHistoryFromMap(historyPolyline, stoppageMarkers);

      // Create new professional route using Directions API
      try {
        console.log('Creating professional route with Directions API...');
        const routeData = await createHistoryPolyline(historyData.locations, map);
        setHistoryPolyline(routeData);
        console.log('Professional route created successfully');
      } catch (error) {
        console.error('Failed to create professional route:', error);
        // This shouldn't happen as we have fallback logic, but just in case
        setHistoryPolyline(null);
      }

      // Create markers for stoppages
      const markers = createStoppageMarkers(historyData.stoppages, map);
      setStoppageMarkers(markers);

      // Hide live vehicle markers when showing history
      console.log('Hiding live vehicle markers, count:', vehicleMarkersRef.current.size);
      vehicleMarkersRef.current.forEach(({ marker }, vehicleNumber) => {
        console.log(`Hiding marker for vehicle: ${vehicleNumber}`);
        marker.setVisible(false);
      });

      // Fit map to show all history data
      fitMapToHistory(historyData.locations, historyData.stoppages, map);

      // Add a temporary visual indicator
      console.log('Adding map type indicator for history view');
      map.setMapTypeId('terrain'); // Change map type to indicate history mode

      // Show replay control when history is loaded
      setShowReplayControl(true);

      // Notify parent that history is displayed
      if (onHistoryDisplayed) {
        onHistoryDisplayed(true);
      }

      console.log('Professional route visualization complete with analysis');
    }, 150);

    return () => {
      clearTimeout(timer);
    };
  }, [historyData, mapRef]);

  // Route replay handlers
  const handleReplayStart = () => {
    setShowReplayControl(true);
    setIsReplayActive(true);
  };

  const handleReplayStop = () => {
    setIsReplayActive(false);
  };

  const handleReplayClose = () => {
    setShowReplayControl(false);
    setIsReplayActive(false);
  };

  const handleReplayComplete = () => {
    setIsReplayActive(false);
    setShowReplayControl(false);
  };

  // Clear history when historyData becomes null
  useEffect(() => {
    if (!historyData && historyPolyline) {
      clearHistoryFromMap(historyPolyline, stoppageMarkers);
      setHistoryPolyline(null);
      setStoppageMarkers([]);
      setShowReplayControl(false);
      setIsReplayActive(false);
      
      // Restore map type
      if (mapRef?.current) {
        mapRef.current.setMapTypeId('roadmap');
        console.log('Restored map type to roadmap');
      }
      
      // Show live markers again
      vehicleMarkersRef.current.forEach(({ marker }) => {
        marker.setVisible(true);
      });
      
      if (onHistoryDisplayed) {
        onHistoryDisplayed(false);
      }
    }
  }, [historyData, historyPolyline, stoppageMarkers, onHistoryDisplayed]);

  return (
    <div style={{ position: 'relative', height: '100%', width: '100%' }}>
      <div id="map-container" style={{ height: "100%", width: "100%" }}></div>
      
      {/* Route Replay Control */}
      {historyData && (
        <RouteReplayControl
          historyData={historyData}
          map={mapRef?.current}
          onReplayComplete={handleReplayComplete}
          onReplayStop={handleReplayStop}
          onClose={handleReplayClose}
          visible={showReplayControl}
          autoStartReplay={autoStartReplay}
          onReplayStarted={onReplayStarted}
        />
      )}
    </div>
  );
}
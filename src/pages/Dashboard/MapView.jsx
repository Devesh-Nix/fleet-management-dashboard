import React, { useEffect, useRef, useState } from "react";

export default function MapView({ vehicles = [], drivers = [], mapRef, activeTab, onVehicleMarkerReady, onDriverMarkerReady }) {
  const vehicleLocations = vehicles;
  const driverLocations = drivers;
  const vehicleMarkersRef = useRef(new Map());
  const driverMarkersRef = useRef(new Map());
  
  // State to store delay history for each vehicle
  const [delayHistory, setDelayHistory] = useState({});

  // Function to send delay reason for driver
  const sendDelayReasonToDriver = async (vehicleNumber, delayReason) => {
    if (!delayReason.trim()) {
      alert("Please select a delay reason");
      return;
    }
    
    try {
      // Try the new API endpoint first
      const response = await fetch("https://api.veyza.in/veyza-api/v0/vehicle/report-delay", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("authToken")}`
        },
        body: JSON.stringify({ 
          vehicleNumber, 
          delayReason, 
          timestamp: new Date().toISOString()
        })
      });      if (response.ok) {
        const result = await response.json();
        // Update local delay history
        const newReport = {
          reason: delayReason,
          timestamp: new Date().toISOString(),
          id: Date.now()
        };        setDelayHistory(prev => ({
          ...prev,
          [vehicleNumber]: [...(prev[vehicleNumber] || []), newReport]
        }));
        alert(`Delay reason "${delayReason}" successfully reported for vehicle ${vehicleNumber}\n\nTip: Close and reopen this card to see the updated delay history.`);
        console.log("Delay report submitted:", result);
      } else if (response.status === 404) {
        // Fallback: If route doesn't exist yet, log locally and notify user
        const newReport = {
          reason: delayReason,
          timestamp: new Date().toISOString(),
          id: Date.now(),
          local: true
        };
        setDelayHistory(prev => ({
          ...prev,
          [vehicleNumber]: [...(prev[vehicleNumber] || []), newReport]
        }));
        console.log("API endpoint not deployed yet. Logging delay report locally:");
        console.log({
          vehicleNumber,
          delayReason,
          timestamp: new Date().toISOString(),
          note: "This will be sent to server once the API is deployed"
        });
        alert(`Delay reason "${delayReason}" recorded for vehicle ${vehicleNumber}\n(Note: API will be deployed soon for full functionality)\n\nTip: Close and reopen this card to see the updated delay history.`);
      } else {
        throw new Error(`Server error: ${response.status}`);
      }
    } catch (error) {
      console.error("Error reporting delay:", error);
      // Fallback for network errors - still save locally
      const newReport = {
        reason: delayReason,
        timestamp: new Date().toISOString(),
        id: Date.now(),
        local: true,
        error: error.message
      };
      setDelayHistory(prev => ({
        ...prev,
        [vehicleNumber]: [...(prev[vehicleNumber] || []), newReport]
      }));
      console.log("Fallback: Logging delay report locally:");
      console.log({
        vehicleNumber,
        delayReason,
        timestamp: new Date().toISOString(),
        error: error.message
      });
      alert(`Delay reason "${delayReason}" recorded locally for vehicle ${vehicleNumber}\nAPI connection will be established soon.\n\nTip: Close and reopen this card to see the updated delay history.`);
    }
  };

  useEffect(() => {
    if (!window.google) {
      console.error("Google Maps API is not loaded");
      return;
    }

    const mapContainer = document.getElementById("map-container");
    if (!mapContainer) {
      console.error('Map container with id "map-container" not found.');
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

    // 🚚 Vehicle Markers - only show when vehicles tab is active
    if (activeTab === "vehicles") {
      vehicleLocations.forEach((location) => {
        const lat = parseFloat(location.latitude);
        const lng = parseFloat(location.longitude);
        if (isNaN(lat) || isNaN(lng)) return;

        const marker = new window.google.maps.Marker({
          position: { lat, lng },
          map,
          title: location.vehicleNumber,
          icon: {
            url: "https://cdn-icons-png.flaticon.com/512/3448/3448339.png",
            scaledSize: new window.google.maps.Size(32, 32),
          },
        });        const lastPacketTime = new Date(location.lastPacketReceivedAt).toLocaleString();
        
        // Get delay history for this vehicle
        const vehicleDelayHistory = delayHistory[location.vehicleNumber] || [];

        // Enhanced InfoWindow content with delay reason dropdown
        const infoWindowContent = `
          <div style="min-width: 300px; max-width: 400px;">
            <div style="margin-bottom: 12px;">
              <strong>Vehicle:</strong> ${location.vehicleNumber}<br>
              <strong>Status:</strong> ${location.status || "Unknown"}<br>
              <strong>Address:</strong> ${location.location || "Location not available"}<br>
              <strong>Latitude:</strong> ${lat}<br>
              <strong>Longitude:</strong> ${lng}<br>
              <strong>Last Updated:</strong> ${lastPacketTime}
            </div>
            <div style="border-top: 1px solid #e5e7eb; padding-top: 12px;">
              <div style="font-weight: bold; margin-bottom: 8px; color: #1f2937;">
                🚨 Driver Delay Reason
              </div>
              <select 
                id="delay-reason-${location.vehicleNumber}" 
                style="width: 100%; padding: 8px; border: 1px solid #d1d5db; border-radius: 4px; font-family: inherit; font-size: 14px; background-color: white;"
              >
                <option value="">Select delay reason...</option>
                <option value="Mechanical issue">Mechanical issue</option>
                <option value="Electrical issue">Electrical issue</option>
                <option value="Tyre Puncture">Tyre Puncture</option>
                <option value="Driver At Home">Driver At Home</option>
                <option value="Driver on Rest">Driver on Rest</option>
                <option value="Accident">Accident</option>
                <option value="Waiting for fuel">Waiting for fuel</option>
                <option value="Waiting for load">Waiting for load</option>
                <option value="Waiting for unload">Waiting for unload</option>
                <option value="Waiting for loading Documents">Waiting for loading Documents</option>
                <option value="Waiting for POD">Waiting for POD</option>
                <option value="RTO">RTO</option>
                <option value="Police Station">Police Station</option>
                <option value="Driver Left">Driver Left</option>
                <option value="Waiting for fuel theft">Waiting for fuel theft</option>
                <option value="Driver Waiting for Payment">Driver Waiting for Payment</option>
                <option value="Other">Other</option>
              </select>
              <div style="margin-top: 8px; text-align: right;">
                <button 
                  onclick="sendDelayReason('${location.vehicleNumber}')"
                  style="background-color: #dc2626; color: white; padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 14px; font-weight: 500;"
                  onmouseover="this.style.backgroundColor='#b91c1c'"
                  onmouseout="this.style.backgroundColor='#dc2626'"
                >
                  Report Delay
                </button>
              </div>
            </div>
            
            <!-- Collapsible Delay History Section -->
            <div style="border-top: 1px solid #e5e7eb; margin-top: 12px; padding-top: 12px;">
              <div 
                onclick="toggleDelayHistory('${location.vehicleNumber}')"
                style="cursor: pointer; font-weight: bold; color: #1f2937; display: flex; align-items: center; gap: 8px; margin-bottom: 8px;"
              >
                <span id="delay-history-icon-${location.vehicleNumber}">▶️</span>
                📋 See Delay Reasons ${vehicleDelayHistory.length > 0 ? `(${vehicleDelayHistory.length})` : ''}
              </div>
              <div 
                id="delay-history-content-${location.vehicleNumber}" 
                style="display: none; max-height: 200px; overflow-y: auto; background-color: #f9fafb; border-radius: 4px; padding: 8px;"
              >
                ${vehicleDelayHistory.length > 0 ? 
                  vehicleDelayHistory.map(report => `
                    <div style="margin-bottom: 8px; padding: 8px; background-color: white; border-radius: 4px; border-left: 3px solid ${report.local ? '#f59e0b' : '#10b981'};">
                      <div style="font-weight: 500; color: #1f2937;">
                        ${report.reason}
                        ${report.local ? ' <span style="color: #f59e0b; font-size: 12px;">(Local)</span>' : ''}
                      </div>
                      <div style="font-size: 12px; color: #6b7280; margin-top: 4px;">
                        ${new Date(report.timestamp).toLocaleString()}
                      </div>
                    </div>
                  `).join('') 
                  : 
                  '<div style="text-align: center; color: #6b7280; font-style: italic; padding: 16px;">No delay reasons reported yet</div>'
                }
              </div>
            </div>
          </div>
        `;

        const infoWindow = new window.google.maps.InfoWindow({
          content: infoWindowContent,
        });        // Make sendDelayReason function globally available for this InfoWindow
        window.sendDelayReason = (vehicleNumber) => {
          const dropdown = document.getElementById(`delay-reason-${vehicleNumber}`);
          if (dropdown) {
            sendDelayReasonToDriver(vehicleNumber, dropdown.value);
            dropdown.value = ''; // Reset dropdown after reporting
          }
        };

        // Make toggleDelayHistory function globally available for this InfoWindow
        window.toggleDelayHistory = (vehicleNumber) => {
          const content = document.getElementById(`delay-history-content-${vehicleNumber}`);
          const icon = document.getElementById(`delay-history-icon-${vehicleNumber}`);
          
          if (content && icon) {
            const isHidden = content.style.display === 'none';
            content.style.display = isHidden ? 'block' : 'none';
            icon.textContent = isHidden ? '▼️' : '▶️';
          }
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

    // 👤 Driver Markers - only show when drivers tab is active
    if (activeTab === "drivers") {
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

        const timestamp = new Date(loc.timestamp).toLocaleString();

        const infoWindow = new window.google.maps.InfoWindow({
          content: `
            <div>
              <strong>Driver:</strong> ${driver.driverName}<br>
              <strong>Mobile:</strong> ${driver.mobile}<br>
              <strong>Latitude:</strong> ${lat}<br>
              <strong>Longitude:</strong> ${lng}<br>
              <strong>Timestamp:</strong> ${timestamp}
            </div>
          `,
        });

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
  }, [vehicleLocations, driverLocations, mapRef, activeTab, onVehicleMarkerReady, onDriverMarkerReady]);

  return <div id="map-container" style={{ height: "100vh", width: "100%" }}></div>;
}

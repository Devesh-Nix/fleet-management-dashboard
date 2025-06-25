import React, { useEffect, useRef, useState } from "react";

export default function MapView({ vehicles = [], drivers = [], mapRef, activeTab, showAll = false, onVehicleMarkerReady, onDriverMarkerReady }) {
  const vehicleLocations = vehicles;
  const driverLocations = drivers;
  const vehicleMarkersRef = useRef(new Map());
  const driverMarkersRef = useRef(new Map());
  // State to store delay history for each vehicle
  const [delayHistory, setDelayHistory] = useState({});

  // Fetch delay reports from database on component mount
  useEffect(() => {
    const fetchDelayReports = async () => {
      try {
        const response = await fetch("https://api.veyza.in/veyza-api/v0/vehicle-delay-reports", {
          headers: {
            "Authorization": `Bearer ${localStorage.getItem("authToken")}`
          }
        });
        
        if (response.ok) {
          const result = await response.json();
          if (result.success) {
            // Group delay reports by vehicle number
            const groupedReports = result.data.reduce((acc, report) => {
              if (!acc[report.vehicleNumber]) {
                acc[report.vehicleNumber] = [];
              }
              acc[report.vehicleNumber].push({
                reason: report.delayReason,
                timestamp: report.reportedAt,
                id: report._id,
                resolved: report.resolved
              });
              return acc;
            }, {});
            setDelayHistory(groupedReports);
          }
        }
      } catch (error) {
        console.log("Could not fetch delay reports:", error.message);
        // Silently fail, will work with empty state
      }
    };

    fetchDelayReports();
  }, []);

  // Function to send delay reason for driver
  const sendDelayReasonToDriver = async (vehicleNumber, delayReason) => {
    if (!delayReason.trim()) {
      alert("Please select a delay reason");
      return;
    }

    try {
      // Use the new database API endpoint
      const response = await fetch("https://api.veyza.in/veyza-api/v0/vehicle-delay-reports", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("authToken")}`
        },
        body: JSON.stringify({ 
          vehicleNumber, 
          delayReason,
          location: {
            // Try to get current location from vehicle data
            latitude: vehicleLocations.find(v => v.vehicleNumber === vehicleNumber)?.latitude,
            longitude: vehicleLocations.find(v => v.vehicleNumber === vehicleNumber)?.longitude,
            address: vehicleLocations.find(v => v.vehicleNumber === vehicleNumber)?.location
          }
        })
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          // Update local delay history with the new report from database
          const newReport = {
            reason: result.data.delayReason,
            timestamp: result.data.reportedAt,
            id: result.data._id,
            resolved: result.data.resolved
          };

          setDelayHistory(prev => {
            const updated = {
              ...prev,
              [vehicleNumber]: [...(prev[vehicleNumber] || []), newReport]
            };
            // Refresh InfoWindow content after state update with the new data
            setTimeout(() => refreshInfoWindow(vehicleNumber, updated), 100);
            return updated;
          });
          
          alert(`✅ Delay reason "${delayReason}" successfully reported for vehicle ${vehicleNumber}`);
        } else {
          throw new Error(result.message || "Failed to save delay report");
        }
      } else {
        throw new Error(`Server error: ${response.status}`);
      }
    } catch (error) {
      console.error("Error reporting delay:", error);
      alert(`❌ Failed to report delay: ${error.message}\nPlease try again.`);
    }
  };
  // Function to refresh InfoWindow content with updated delay history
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
    }    const lat = parseFloat(vehicleLocation.latitude);
    const lng = parseFloat(vehicleLocation.longitude);
    const lastPacketTime = new Date(vehicleLocation.lastPacketReceivedAt).toLocaleString();
    const vehicleDelayHistory = currentDelayHistory[vehicleNumber] || [];

    // Generate updated InfoWindow content
    const updatedContent = `
      <div style="min-width: 300px; max-width: 400px;">
        <div style="margin-bottom: 12px;">
          <strong>Vehicle:</strong> ${vehicleLocation.vehicleNumber}<br>
          <strong>Status:</strong> ${vehicleLocation.status || "Unknown"}<br>          <strong>Address:</strong> ${vehicleLocation.location || "Location not available"}<br>
          <strong>Latitude:</strong> ${lat}<br>
          <strong>Longitude:</strong> ${lng}<br>
          <strong>Last Updated:</strong> ${lastPacketTime}<br>
          <small style="color: #10b981; font-weight: bold;">🔄 Updated: ${new Date().toLocaleTimeString()}</small>
        </div>
        <div style="border-top: 1px solid #e5e7eb; padding-top: 12px;">
          <div style="font-weight: bold; margin-bottom: 8px; color: #1f2937;">
            🚨 Driver Delay Reason
          </div>
          <select 
            id="delay-reason-${vehicleLocation.vehicleNumber}" 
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
              onclick="sendDelayReason('${vehicleLocation.vehicleNumber}')"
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
            onclick="toggleDelayHistory('${vehicleLocation.vehicleNumber}')"
            style="cursor: pointer; font-weight: bold; color: #1f2937; display: flex; align-items: center; gap: 8px; margin-bottom: 8px;"
          >
            <span id="delay-history-icon-${vehicleLocation.vehicleNumber}">▶️</span>
            📋 See Delay Reasons ${vehicleDelayHistory.length > 0 ? `(${vehicleDelayHistory.length})` : ''}
          </div>
          <div 
            id="delay-history-content-${vehicleLocation.vehicleNumber}"            style="display: none; max-height: 200px; overflow-y: auto; background-color: #f9fafb; border-radius: 4px; padding: 8px;"
          >
            ${vehicleDelayHistory.length > 0 ? 
              vehicleDelayHistory.map(report => `
                <div style="margin-bottom: 8px; padding: 8px; background-color: white; border-radius: 4px; border-left: 3px solid ${report.resolved ? '#10b981' : '#f59e0b'};">
                  <div style="font-weight: 500; color: #1f2937;">
                    ${report.reason}
                    ${report.resolved ? ' <span style="color: #10b981; font-size: 12px;">(Resolved)</span>' : ' <span style="color: #f59e0b; font-size: 12px;">(Active)</span>'}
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
      </div>    `;

    // Update the InfoWindow content
    infoWindow.setContent(updatedContent);
  };
  useEffect(() => {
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
              >                ${vehicleDelayHistory.length > 0 ? 
                  vehicleDelayHistory.map(report => `
                    <div style="margin-bottom: 8px; padding: 8px; background-color: white; border-radius: 4px; border-left: 3px solid ${report.resolved ? '#10b981' : '#f59e0b'};">
                      <div style="font-weight: 500; color: #1f2937;">
                        ${report.reason}
                        ${report.resolved ? ' <span style="color: #10b981; font-size: 12px;">(Resolved)</span>' : ' <span style="color: #f59e0b; font-size: 12px;">(Active)</span>'}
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
        `;        const infoWindow = new window.google.maps.InfoWindow({
          content: infoWindowContent,
        });

        // Make sendDelayReason function globally available for this InfoWindow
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
  }, [vehicleLocations, driverLocations, mapRef, activeTab, showAll, onVehicleMarkerReady, onDriverMarkerReady, delayHistory]);

  return <div id="map-container" style={{ height: "100vh", width: "100%" }}></div>;
}
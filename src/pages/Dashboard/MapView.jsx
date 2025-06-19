import React, { useEffect, useRef } from "react";

export default function MapView({ vehicles = [], drivers = [], mapRef, activeTab, onVehicleMarkerReady, onDriverMarkerReady }) {
  const vehicleLocations = vehicles;
  const driverLocations = drivers;
  const vehicleMarkersRef = useRef(new Map());
  const driverMarkersRef = useRef(new Map());

  // Function to send comment/alert to driver
  const sendCommentToDriver = async (vehicleNumber, comment) => {
    if (!comment.trim()) {
      alert("Please enter a comment");
      return;
    }
    
    try {
      // This is a placeholder API call - replace with actual endpoint
      console.log(`Sending comment to vehicle ${vehicleNumber}: ${comment}`);
      alert("Comment sent successfully! (Under Development)");
    } catch (error) {
      console.error("Error sending comment:", error);
      alert("Failed to send comment");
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
        });

        const lastPacketTime = new Date(location.lastPacketReceivedAt).toLocaleString();

        // Enhanced InfoWindow content with comment feature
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
                💬 Send Alert/Update to Driver
              </div>
              <textarea 
                id="comment-${location.vehicleNumber}" 
                placeholder="Type your message to the driver..."
                style="width: 100%; min-height: 60px; padding: 8px; border: 1px solid #d1d5db; border-radius: 4px; resize: vertical; font-family: inherit; font-size: 14px;"
              ></textarea>
              <div style="margin-top: 8px; text-align: right;">
                <button 
                  onclick="sendComment('${location.vehicleNumber}')"
                  style="background-color: #3b82f6; color: white; padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 14px; font-weight: 500;"
                  onmouseover="this.style.backgroundColor='#2563eb'"
                  onmouseout="this.style.backgroundColor='#3b82f6'"
                >
                  Send Message
                </button>
              </div>
              <div style="margin-top: 6px; font-size: 12px; color: #6b7280; font-style: italic;">
                ⚠️ Feature under development
              </div>
            </div>
          </div>
        `;

        const infoWindow = new window.google.maps.InfoWindow({
          content: infoWindowContent,
        });

        // Make sendComment function globally available for this InfoWindow
        window.sendComment = (vehicleNumber) => {
          const textarea = document.getElementById(`comment-${vehicleNumber}`);
          if (textarea) {
            sendCommentToDriver(vehicleNumber, textarea.value);
            textarea.value = ''; // Clear after sending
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
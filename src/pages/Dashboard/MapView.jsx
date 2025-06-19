import React, { useEffect, useRef } from "react";

export default function MapView({ vehicles = [], drivers = [], mapRef, activeTab, onVehicleMarkerReady, onDriverMarkerReady }) {
  const vehicleLocations = vehicles;
  const driverLocations = drivers;
  const vehicleMarkersRef = useRef(new Map());
  const driverMarkersRef = useRef(new Map());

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

        const infoWindow = new window.google.maps.InfoWindow({
          content: `
            <div style="min-width: 200px;">
              <strong>Vehicle:</strong> ${location.vehicleNumber}<br>
              <strong>Status:</strong> ${location.status || "Unknown"}<br>
              <strong>Address:</strong> ${location.location || "Location not available"}<br>
              <strong>Latitude:</strong> ${lat}<br>
              <strong>Longitude:</strong> ${lng}<br>
              <strong>Last Updated:</strong> ${lastPacketTime}
            </div>
          `,
        });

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
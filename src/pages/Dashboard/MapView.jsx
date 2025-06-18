  // src/components/MapView.jsx
  import React, { useEffect, useState } from "react";

  export default function MapView() {
    const [driverLocations, setDriverLocations] = useState([]); // ✅ New state for drivers

    const [vehicleLocations, setVehicleLocations] = useState([]);
    const token = localStorage.getItem("authToken");

    // Fetch vehicle locations from the API on mount
    useEffect(() => {
      async function fetchLocations() {
        try {
          const response = await fetch(
            `https://api.veyza.in/veyza-api/v0/get-live-location`,
            {
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
              },
            }
          );
          if (!response.ok) {
            throw new Error("Failed to fetch vehicle locations");
          }
          const data = await response.json();
          setVehicleLocations(data); // Expects an array of objects: { vehicleNumber, latitude, longitude, lastPacketReceivedAt }
        } catch (error) {
          console.error("Error fetching locations:", error);
        }
      }
      fetchLocations();
    }, [token]);

    useEffect(() => {
      async function fetchDriverLocations() {
        try {
          const response = await fetch(
            `https://api.veyza.in/veyza-api/v0/driver/all-locations`
          );
          const data = await response.json();
          if (data?.status) {
            setDriverLocations(data.data); // assuming `data.data` is array of drivers
          } else {
            console.error("Driver location fetch error:", data.message);
          }
        } catch (error) {
          console.error("Error fetching driver locations:", error);
        }
      }
      fetchDriverLocations();
    }, []);

    // Initialize Google Map and add markers when vehicleLocations are available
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

      // 🚚 Vehicle Markers
      vehicleLocations.forEach((location) => {
        const lat = parseFloat(location.latitude);
        const lng = parseFloat(location.longitude);
        if (isNaN(lat) || isNaN(lng)) return;

        const marker = new window.google.maps.Marker({
          position: { lat, lng },
          map,
          title: location.vehicleNumber,
          icon: {
            url: "https://cdn-icons-png.flaticon.com/512/3448/3448339.png", // Blue truck icon URL
            scaledSize: new window.google.maps.Size(32, 32),
          },
        });

        const lastPacketTime = new Date(location.lastPacketReceivedAt).toLocaleString();

        const infoWindow = new window.google.maps.InfoWindow({
          content: `
            <div>
              <strong>Vehicle:</strong> ${location.vehicleNumber}<br>
              <strong>Latitude:</strong> ${lat}<br>
              <strong>Longitude:</strong> ${lng}<br>
              <strong>Timestamp:</strong> ${lastPacketTime}
            </div>
          `,
        });

        marker.addListener("click", () => {
          map.setZoom(12);
          map.setCenter(marker.getPosition());
          infoWindow.open(map, marker);
        });
      });

      // 👤 Driver Markers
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
            url: "https://img.icons8.com/color/48/user-location.png", // ✅ Driver icon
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
      });

    }, [vehicleLocations, driverLocations]);

    return <div id="map-container" style={{ height: "100vh", width: "100%" }}></div>;
  }
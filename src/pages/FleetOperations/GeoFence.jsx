import React, { Fragment, useEffect, useState, useCallback } from "react";
import {
  Button,
  Input,
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
  Tabs,
  TabsHeader,
  Tab,
  Typography,
  Card,
  CardBody,
  CardHeader,
  Select,
  Option,
} from "@material-tailwind/react";
import { GoogleMap, Polygon, Marker, InfoWindow } from "@react-google-maps/api";
import { useNavigate } from "react-router-dom";

const containerStyle = {
  width: "100%",
  height: "100%",
};

const serverUrl = import.meta.env.VITE_SERVER_URL;
const localBaseUrl = import.meta.env.VITE_LOCAL_BASE_URL;
const token = localStorage.getItem("authToken");
const accountID = localStorage.getItem("accountId");

const defaultCenter = { lat: 20.5937, lng: 78.9629 };

// Creates a circle polygon for the map
const createCircle = (center, radiusInKm, numPoints = 64) => {
  if (
    window.google &&
    window.google.maps &&
    window.google.maps.geometry &&
    window.google.maps.geometry.spherical &&
    typeof window.google.maps.geometry.spherical.computeOffset === "function"
  ) {
    const centerLatLng = new window.google.maps.LatLng(center.lat, center.lng);
    const points = [];
    for (let i = 0; i <= numPoints; i++) {
      const heading = i * (360 / numPoints);
      const point = window.google.maps.geometry.spherical.computeOffset(
        centerLatLng,
        radiusInKm * 1000,
        heading
      );
      points.push({ lat: point.lat(), lng: point.lng() });
    }
    return points;
  } else {
    // Fallback if Google Maps geometry library isn't loaded
    const earthRadius = 6371;
    const points = [];
    for (let i = 0; i <= numPoints; i++) {
      const angle = (i * 360) / numPoints;
      const radians = (Math.PI / 180) * angle;
      const dx = (radiusInKm / earthRadius) * Math.cos(radians);
      const dy = (radiusInKm / earthRadius) * Math.sin(radians);
      const newLat = center.lat + (dy * 180) / Math.PI;
      const newLng =
        center.lng +
        (dx * 180) / (Math.PI * Math.cos((center.lat * Math.PI) / 180));
      points.push({ lat: newLat, lng: newLng });
    }
    return points;
  }
};

// Function to check if a point is inside a circular geofence using the Haversine formula
const isPointInGeofence = (vehicleLat, vehicleLng, geofenceLat, geofenceLng, radiusKm) => {
  const R = 6371; // Earth's radius in km
  const dLat = ((geofenceLat - vehicleLat) * Math.PI) / 180;
  const dLng = ((geofenceLng - vehicleLng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((vehicleLat * Math.PI) / 180) *
    Math.cos((geofenceLat * Math.PI) / 180) *
    Math.sin(dLng / 2) *
    Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return distance <= radiusKm;
};

// Function to calculate duration between two times
const calculateDuration = (entryTime, exitTime) => {
  if (!entryTime || !exitTime) return "N/A";
  const entry = new Date(entryTime);
  const exit = new Date(exitTime);
  if (isNaN(entry.getTime()) || isNaN(exit.getTime())) return "N/A";
  let diffMs = exit - entry;
  if (diffMs < 0) diffMs = 0;
  const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const diffSecs = Math.floor((diffMs % (1000 * 60)) / 1000);
  return `${diffHrs}h ${diffMins}m ${diffSecs}s`;
};

// Function to format date to DD/MM/YYYY
const formatDate = (date) => {
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString('en-GB');
};

// Function to format time to 12-hour format with AM/PM
const formatTime = (date) => {
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "";
  const hours = d.getHours() % 12 || 12;
  const minutes = d.getMinutes().toString().padStart(2, '0');
  const seconds = d.getSeconds().toString().padStart(2, '0');
  const ampm = d.getHours() < 12 ? 'AM' : 'PM';
  return `${hours}:${minutes}:${seconds} ${ampm}`;
};

// Function to format time to 24-hour format (HH:MM:SS)
const formatTime24 = (date) => {
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "";
  const hours = d.getHours().toString().padStart(2, '0');
  const minutes = d.getMinutes().toString().padStart(2, '0');
  const seconds = d.getSeconds().toString().padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
};

export default function GeofenceTrackingSystem() {
  const [geofencesData, setGeofencesData] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [geofenceEvents, setGeofenceEvents] = useState([]);
  const [vehicleGeofenceStatus, setVehicleGeofenceStatus] = useState(new Map());
  const [openCreateModal, setOpenCreateModal] = useState(false);
  const [newGeofenceName, setNewGeofenceName] = useState("");
  const [newGeofenceLatitude, setNewGeofenceLatitude] = useState("");
  const [newGeofenceLongitude, setNewGeofenceLongitude] = useState("");
  const [newGeofenceRadius, setNewGeofenceRadius] = useState("");
  const [mapRef, setMapRef] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("geofences");
  const [loadingVehicles, setLoadingVehicles] = useState(true);
  const navigate = useNavigate();

  // Function to send geofence event to the backend API
  const sendGeofenceEventToAPI = async (eventData) => {
    try {
      const token = localStorage.getItem("authToken");

      const apiEventData = {
        vehicleNumber: eventData.vehicleNumber,
        geofenceName: eventData.geofenceName,
        geofenceId: eventData.geofenceId,
        eventType: eventData.eventType,
        timestamp: eventData.timestamp,
        entryDate: eventData.entryDate,
        entryTime: eventData.entryTime,
        entryTime24: eventData.entryTime24,
        exitDate: eventData.exitDate,
        exitTime: eventData.exitTime,
        exitTime24: eventData.exitTime24,
        stopDuration: eventData.stopDuration,
        status: eventData.status
      };

      const response = await fetch(
        `https://api.veyza.in/veyza-api/v0/geofence-events`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(apiEventData),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to save geofence event: ${response.status} ${errorText}`);
      }

      const result = await response.json();
      // Success log removed for cleaner console
      return result;
    } catch (error) {
      console.error("Error saving geofence event to API:", error);
      throw error;
    }
  };

  // Checks geofence status for vehicles and triggers entry/exit events
  const checkGeofenceStatus = useCallback(() => {
    if (vehicles.length === 0 || geofencesData.length === 0) return;

    setVehicleGeofenceStatus(prevStatus => {
      const newStatus = new Map(prevStatus);
      const eventsToAdd = [];

      const firstFiveVehicles = vehicles.slice(0, 5);

      firstFiveVehicles.forEach(vehicle => {
        const vehicleLat = parseFloat(vehicle.latitude);
        const vehicleLng = parseFloat(vehicle.longitude);
        if (isNaN(vehicleLat) || isNaN(vehicleLng)) return;

        geofencesData.forEach(geofence => {
          const radiusKm = geofence.distance_unit === "m" ? geofence.radius / 1000 : geofence.radius;
          const isInside = isPointInGeofence(vehicleLat, vehicleLng, geofence.lat, geofence.lng, radiusKm);

          const statusKey = `${vehicle.vehicleNumber}-${geofence._id}`;
          const previousStatus = prevStatus.get(statusKey);
          const wasInside = previousStatus?.isInside;

          // **Only act if the status has changed from inside to outside or vice-versa**
          if (isInside !== wasInside) {
            // Vehicle has entered
            if (isInside) {
              const entryTime = new Date();
              
              const entryEvent = {
                vehicleNumber: vehicle.vehicleNumber,
                geofenceName: geofence.name,
                geofenceId: geofence._id,
                eventType: 'entry',
                timestamp: entryTime.toISOString(),
              };
              console.log('GEOFENCE ENTRY:', entryEvent);

              newStatus.set(statusKey, {
                isInside: true,
                entryTime,
                vehicleNumber: vehicle.vehicleNumber,
                geofenceId: geofence._id,
                geofenceName: geofence.name
              });
            } 
            // Vehicle has exited
            else {
              // We only log an exit if there was a corresponding entry
              if (previousStatus?.entryTime) {
                const exitTime = new Date();
                const stopDuration = calculateDuration(previousStatus.entryTime, exitTime);

                const exitEvent = {
                  vehicleNumber: previousStatus.vehicleNumber,
                  geofenceName: previousStatus.geofenceName,
                  geofenceId: previousStatus.geofenceId,
                  entryDate: formatDate(previousStatus.entryTime),
                  entryTime: formatTime(previousStatus.entryTime),
                  entryTime24: formatTime24(previousStatus.entryTime),
                  exitDate: formatDate(exitTime),
                  exitTime: formatTime(exitTime),
                  exitTime24: formatTime24(exitTime),
                  timestamp: exitTime,
                  stopDuration,
                  status: "completed",
                  eventType: "exit"
                };

                console.log('GEOFENCE EXIT:', exitEvent);

                sendGeofenceEventToAPI(exitEvent).catch(console.error);
                eventsToAdd.push(exitEvent);

                newStatus.set(statusKey, {
                  isInside: false,
                  entryTime: null,
                });
              }
            }
          } 
          // This handles the initial state for each vehicle-geofence pair
          else if (previousStatus === undefined) {
              newStatus.set(statusKey, {
                  isInside: isInside,
                  entryTime: null, // No entry time yet
                  vehicleNumber: vehicle.vehicleNumber,
                  geofenceId: geofence._id,
                  geofenceName: geofence.name
              });
          }
        });
      });

      if (eventsToAdd.length > 0) {
        setGeofenceEvents(prev => [...prev, ...eventsToAdd]);
      }

      return newStatus;
    });
  }, [vehicles, geofencesData]);

  // Fetch geofences on component mount
  useEffect(() => {
    const fetchGeofences = async () => {
      try {
        const token = localStorage.getItem("authToken");
        const response = await fetch(
          `https://api.veyza.in/veyza-api/v0/geofences`, {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error(`Failed to fetch geofences: ${response.status}`);
        }

        const geofences = await response.json();
        if (Array.isArray(geofences)) {
          const formatted = geofences.map((gf) => ({
            _id: gf._id,
            name: gf.name,
            lat: Number(gf.lat),
            lng: Number(gf.long),
            radius: Number(gf.radius),
            distance_unit: gf.distance_unit,
          }));
          setGeofencesData(formatted);
        }
      } catch (error) {
        console.error("Failed to fetch geofences:", error);
      }
    };
    fetchGeofences();
  }, []);

  // Fetch vehicle data on component mount and set up a polling interval
  useEffect(() => {
    async function fetchVehicles() {
      try {
        const response = await fetch(`${serverUrl}accounts/${accountID}/fetch-live-locations`, {
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
          },
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch vehicle data: ${response.status}`);
        }

        const data = await response.json();
        setVehicles(data);
      } catch (err) {
        console.error("Error fetching vehicles:", err);
      } finally {
        setLoadingVehicles(false);
      }
    }

    fetchVehicles();
    const interval = setInterval(fetchVehicles, 30000); // Refresh every 30 seconds (reduced from 4 seconds)
    return () => clearInterval(interval);
  }, []);

  // Run the geofence check whenever vehicle or geofence data changes
  useEffect(() => {
    if (vehicles.length > 0 && geofencesData.length > 0) {
      checkGeofenceStatus();
    }
  }, [vehicles, geofencesData, checkGeofenceStatus]);

  // Handler for creating a new geofence via the modal
  const handleCreateGeofence = async () => {
    if (!newGeofenceName || !newGeofenceLatitude || !newGeofenceLongitude || !newGeofenceRadius) {
      alert("Please provide valid geofence details.");
      return;
    }

    const newGf = {
      lat: newGeofenceLatitude.toString(),
      long: newGeofenceLongitude.toString(),
      radius: newGeofenceRadius.toString(),
      name: newGeofenceName,
    };

    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch(
        `https://api.veyza.in/veyza-api/v0/create-geofence`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          credentials: "include",
          body: JSON.stringify(newGf),
        }
      );
      if (!response.ok) throw new Error("Failed to create geofence");
      const createdGf = await response.json();
      setGeofencesData((prev) => [
        ...prev, {
          _id: createdGf._id,
          name: createdGf.name,
          lat: Number(createdGf.lat),
          lng: Number(createdGf.long),
          radius: Number(createdGf.radius),
          distance_unit: createdGf.distance_unit,
        },
      ]);
      setNewGeofenceName("");
      setNewGeofenceLatitude("");
      setNewGeofenceLongitude("");
      setNewGeofenceRadius("");
      setOpenCreateModal(false);
    } catch (error) {
      console.error("Error creating geofence:", error);
      alert("Error creating geofence");
    }
  };

  // Pans the map to the selected geofence
  const handleGeofenceCardClick = (gf) => {
    if (mapRef) {
      mapRef.panTo({ lat: gf.lat, lng: gf.lng });
      mapRef.setZoom(12);
    }
  };

  // Filter geofences based on search term
  const filteredGeofences = geofencesData.filter((gf) =>
    gf.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Fragment>
      <div className="flex h-screen w-full overflow-hidden">
        {/* Left Panel */}
        <div className="w-full md:w-1/3 lg:w-1/4 border-r p-2 overflow-y-auto">
          
          <div className="mb-6">
            <Tabs value="geofences">
              <TabsHeader indicatorProps={{ className: "bg-white" }}>
                <Tab value="geofences" onClick={() => setActiveTab("geofences")}>
                  Geofences ({geofencesData.length})
                </Tab>
              </TabsHeader>
            </Tabs>
          </div>

          <div className="mb-6">
            <Input
              type="text"
              placeholder={`Search for ${activeTab}`}
              className="w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex flex-row gap-2 sm:gap-3 mb-6">
            <Button 
              size="md"
              onClick={() => navigate("/bulk-upload-geofences")}
              className="flex-1 px-2 sm:px-3 md:px-4 py-2.5 sm:py-3 text-xs bg-gradient-to-r from-purple-400 to-purple-500 text-white font-medium rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
              style={{ 
                backgroundColor: 'rgb(125, 0, 255)',
                minWidth: '100px'
              }}
            >
              <span className="truncate">Bulk Upload</span>
            </Button>
            <Button 
              size="md"
              onClick={() => setOpenCreateModal(true)}
              className="flex-1 px-2 sm:px-3 md:px-4 py-2.5 sm:py-3 text-xs bg-gradient-to-r from-purple-400 to-purple-500 text-white font-medium rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
              style={{ 
                backgroundColor: 'rgb(125, 0, 255)',
                minWidth: '120px'
              }}
            >
              <span className="truncate">Create Geofence</span>
            </Button>
          </div>
          
          {filteredGeofences.length === 0 ? (
            <p className="text-gray-500">No Geofences present</p>
          ) : (
            <div className="space-y-2">
              {filteredGeofences.map((gf) => (
                <div
                  key={gf._id}
                  className="border rounded p-2 shadow-sm hover:bg-gray-50 cursor-pointer"
                  onClick={() => handleGeofenceCardClick(gf)}
                >
                  <div className="flex flex-col gap-1">
                    <span className="font-semibold">{gf.name}</span>
                    <div className="flex flex-wrap gap-2 text-sm text-gray-600">
                      <span>Lat: {gf.lat}</span>
                      <span>Lng: {gf.lng}</span>
                      <span>
                        Radius: {gf.radius} {gf.distance_unit || "km"}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right side: Google Map */}
        <div className="flex-1 relative">
          <GoogleMap
            mapContainerStyle={containerStyle}
            center={defaultCenter}
            zoom={5}
            onLoad={(map) => setMapRef(map)}
          >
            {/* Render geofence circles */}
            {geofencesData.map((gf) => (
              <Polygon
                key={gf._id}
                paths={createCircle({ lat: gf.lat, lng: gf.lng }, gf.radius / (gf.distance_unit === 'm' ? 1000 : 1))}
                options={{
                  fillColor: "#FF0000",
                  fillOpacity: 0.2,
                  strokeColor: "#FF0000",
                  strokeOpacity: 0.5,
                  strokeWeight: 2,
                }}
              />
            ))}

            {/* Vehicle markers and InfoWindow have been removed */}

          </GoogleMap>
        </div>
      </div>

      {/* Create Geofence Modal */}
      <Dialog open={openCreateModal} handler={() => setOpenCreateModal(!openCreateModal)}>
        <DialogHeader>Create New Geofence</DialogHeader>
        <DialogBody>
          <div className="space-y-4">
            <Input
              label="Geofence Name"
              value={newGeofenceName}
              onChange={(e) => setNewGeofenceName(e.target.value)}
            />
            <Input
              label="Latitude"
              type="number"
              value={newGeofenceLatitude}
              onChange={(e) => setNewGeofenceLatitude(e.target.value)}
            />
            <Input
              label="Longitude"
              type="number"
              value={newGeofenceLongitude}
              onChange={(e) => setNewGeofenceLongitude(e.target.value)}
            />
            <Input
              label="Radius (km)"
              type="number"
              value={newGeofenceRadius}
              onChange={(e) => setNewGeofenceRadius(e.target.value)}
            />
          </div>
        </DialogBody>
        <DialogFooter className="flex flex-row gap-2 sm:gap-3 md:gap-4 p-4 sm:p-6">
          <Button 
            size="md"
            variant="outlined" 
            onClick={() => setOpenCreateModal(false)}
            className="flex-1 px-3 sm:px-4 md:px-6 py-2.5 sm:py-3 text-xs border-2 bg-gradient-to-r from-purple-200 to-purple-300 text-purple-700 border-purple-300 font-medium rounded-lg hover:shadow-md transition-all duration-200"
            style={{ 
              minWidth: '100px'
            }}
          >
            Cancel
          </Button>
          <Button 
            size="md"
            onClick={handleCreateGeofence}
            className="flex-1 px-3 sm:px-4 md:px-6 py-2.5 sm:py-3 text-xs bg-gradient-to-r from-purple-400 to-purple-500 text-white font-medium rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
            style={{ 
              backgroundColor: 'rgb(125, 0, 255)',
              minWidth: '100px'
            }}
          >
            Create
          </Button>
        </DialogFooter>
      </Dialog>
    </Fragment>
  );
}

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
import { GoogleMap, Polygon, InfoWindow, Marker } from "@react-google-maps/api";
import { useNavigate } from "react-router-dom";

const containerStyle = {
  width: "100%",
  height: "100%",
};

const defaultCenter = { lat: 20.5937, lng: 78.9629 };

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

// Function to check if a point is inside a circle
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

// Function to get vehicle icon based on status
const getVehicleIcon = (status, isInGeofence = false) => {
  const statusLower = status?.trim().toLowerCase();
  let color = "gray";
  
  switch (statusLower) {
    case "running":
      color = isInGeofence ? "lime" : "green";
      break;
    case "parked":
      color = isInGeofence ? "pink" : "red";
      break;
    case "idle":
      color = isInGeofence ? "yellow" : "orange";
      break;
    default:
      color = isInGeofence ? "lightblue" : "gray";
  }

  return {
    url: "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="${color}" stroke="black" stroke-width="1"><circle cx="12" cy="12" r="8"/></svg>`
    ),
    scaledSize: new window.google.maps.Size(24, 24),
  };
};

// Function to calculate stop duration
const calculateDuration = (entryTime, exitTime) => {
  if (!entryTime || !exitTime) return "N/A";
  const diffMs = new Date(exitTime) - new Date(entryTime);
  const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const diffSecs = Math.floor((diffMs % (1000 * 60)) / 1000);
  return `${diffHrs}h ${diffMins}m ${diffSecs}s`;
};

// Function to format date
const formatDate = (date) => {
  return date.toLocaleDateString('en-GB'); // DD/MM/YYYY format
};

// Function to format time
const formatTime = (date) => {
  return date.toLocaleTimeString('en-GB', { 
    hour12: false, 
    hour: '2-digit', 
    minute: '2-digit', 
    second: '2-digit' 
  });
};

export default function GeofenceTrackingSystem() {
  const [geofencesData, setGeofencesData] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [geofenceEvents, setGeofenceEvents] = useState([]);
  const [vehicleGeofenceStatus, setVehicleGeofenceStatus] = useState(new Map());
  const [selectedInfo, setSelectedInfo] = useState(null);
  const [selectedVehicleInfo, setSelectedVehicleInfo] = useState(null);
  const [openCreateModal, setOpenCreateModal] = useState(false);
  const [newGeofenceName, setNewGeofenceName] = useState("");
  const [newGeofenceLatitude, setNewGeofenceLatitude] = useState("");
  const [newGeofenceLongitude, setNewGeofenceLongitude] = useState("");
  const [newGeofenceRadius, setNewGeofenceRadius] = useState("");
  const [mapRef, setMapRef] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("geofences");
  const [loadingVehicles, setLoadingVehicles] = useState(true);
  const [vehicleFilter, setVehicleFilter] = useState("all");
  const [eventFilter, setEventFilter] = useState("all");
  const navigate = useNavigate();

  // Enhanced geofence event handler
  const handleGeofenceEvent = useCallback((vehicleNumber, geofenceName, geofenceId, eventType, timestamp) => {
    const eventData = {
      vehicleNumber,
      geofenceName,
      geofenceId,
      eventType, // 'entry' or 'exit'
      timestamp,
      entryDate: eventType === 'entry' ? formatDate(timestamp) : null,
      entryTime: eventType === 'entry' ? formatTime(timestamp) : null,
      exitDate: eventType === 'exit' ? formatDate(timestamp) : null,
      exitTime: eventType === 'exit' ? formatTime(timestamp) : null,
    };

    // Log the event data (you can replace this with API call to save to database)
    console.log('Geofence Event:', eventData);
    
    // You can also send this data to your backend API
    // sendGeofenceEventToAPI(eventData);
    
    return eventData;
  }, []);

  // Function to send geofence event to API (implement as needed)
  const sendGeofenceEventToAPI = async (eventData) => {
  try {
    const token = localStorage.getItem("authToken");
    const response = await fetch(
      `https://api.veyza.in/veyza-api/v0/geofence-events`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(eventData),
      }
    );
    
    if (!response.ok) {
      throw new Error("Failed to save geofence event");
    }
    
    const result = await response.json();
    console.log("Geofence event saved successfully:", result);
  } catch (error) {
    console.error("Error saving geofence event:", error);
  }
};

  // Fix: Avoid infinite update loop by using functional updates and removing vehicleGeofenceStatus from checkGeofenceStatus dependencies.
  const checkGeofenceStatus = useCallback(() => {
    setVehicleGeofenceStatus(prevStatus => {
      const newStatus = new Map(prevStatus);
      const currentTime = new Date();
      let eventsToAdd = [];
      let eventsToUpdate = [];

      vehicles.forEach(vehicle => {
        if (!vehicle.latitude || !vehicle.longitude) return;
        const vehicleLat = parseFloat(vehicle.latitude);
        const vehicleLng = parseFloat(vehicle.longitude);
        if (isNaN(vehicleLat) || isNaN(vehicleLng)) return;

        geofencesData.forEach(geofence => {
          const radiusKm = geofence.distance_unit === "m" ? geofence.radius / 1000 : geofence.radius;
          const isInside = isPointInGeofence(vehicleLat, vehicleLng, geofence.lat, geofence.lng, radiusKm);

          const statusKey = `${vehicle.vehicleNumber}-${geofence._id}`;
          const previousStatus = prevStatus.get(statusKey);

          if (isInside && (!previousStatus || !previousStatus.isInside)) {
            // Vehicle entered geofence
            const entryEventData = handleGeofenceEvent(
              vehicle.vehicleNumber,
              geofence.name,
              geofence._id,
              'entry',
              currentTime
            );
            const entryEvent = {
              id: Date.now() + Math.random(),
              vehicleNumber: vehicle.vehicleNumber,
              geofenceName: geofence.name,
              geofenceId: geofence._id,
              entryDate: entryEventData.entryDate,
              entryTime: entryEventData.entryTime,
              exitDate: null,
              exitTime: null,
              stopDuration: null,
              status: 'active'
            };
            eventsToAdd.push(entryEvent);
            newStatus.set(statusKey, {
              isInside: true,
              entryTime: currentTime,
              eventId: entryEvent.id
            });            // AUTOMATE: Send entry event to API
            sendGeofenceEventToAPI({
              vehicleNumber: vehicle.vehicleNumber,
              geofenceName: geofence.name,
              geofenceId: geofence._id,
              eventType: 'entry',
              timestamp: currentTime,
              entryDate: entryEventData.entryDate,
              entryTime: entryEventData.entryTime,
              latitude: vehicleLat,
              longitude: vehicleLng,
              exitDate: null,
              exitTime: null,
              stopDuration: null,
              status: 'active'
            });
          } else if (!isInside && previousStatus?.isInside) {
            // Vehicle exited geofence
            const exitEventData = handleGeofenceEvent(
              vehicle.vehicleNumber,
              geofence.name,
              geofence._id,
              'exit',
              currentTime
            );
            const duration = calculateDuration(previousStatus.entryTime, currentTime);
            eventsToUpdate.push({
              eventId: previousStatus.eventId,
              exitDate: exitEventData.exitDate,
              exitTime: exitEventData.exitTime,
              stopDuration: duration
            });
            newStatus.set(statusKey, { isInside: false, entryTime: null, eventId: null });            // AUTOMATE: Send exit event to API
            sendGeofenceEventToAPI({
              vehicleNumber: vehicle.vehicleNumber,
              geofenceName: geofence.name,
              geofenceId: geofence._id,
              eventType: 'exit',
              timestamp: currentTime,
              latitude: vehicleLat,
              longitude: vehicleLng,
              entryDate: null,
              entryTime: null,
              exitDate: exitEventData.exitDate,
              exitTime: exitEventData.exitTime,
              stopDuration: duration,
              status: 'completed'
            });
          } else if (isInside && previousStatus?.isInside) {
            newStatus.set(statusKey, previousStatus);
          }
        });
      });

      // Batch update geofenceEvents only once
      if (eventsToAdd.length > 0 || eventsToUpdate.length > 0) {
        setGeofenceEvents(prevEvents => {
          let updatedEvents = prevEvents;
          if (eventsToAdd.length > 0) {
            updatedEvents = [...updatedEvents, ...eventsToAdd];
          }
          if (eventsToUpdate.length > 0) {
            updatedEvents = updatedEvents.map(event => {
              const update = eventsToUpdate.find(eu => eu.eventId === event.id);
              if (update) {
                return {
                  ...event,
                  exitDate: update.exitDate,
                  exitTime: update.exitTime,
                  stopDuration: update.stopDuration,
                  status: 'completed'
                };
              }
              return event;
            });
          }
          return updatedEvents;
        });
      }

      return newStatus;
    });
  // Remove vehicleGeofenceStatus from dependency array to avoid infinite loop
  }, [vehicles, geofencesData, handleGeofenceEvent]);

  // Function to get geofence event data for export/API
  const getGeofenceEventData = (vehicleNumber, geofenceName) => {
    const event = geofenceEvents.find(e => 
      e.vehicleNumber === vehicleNumber && e.geofenceName === geofenceName
    );
    
    if (event) {
      return {
        vehicleNumber: event.vehicleNumber,
        geofenceName: event.geofenceName,
        entryDate: event.entryDate,
        entryTime: event.entryTime,
        exitDate: event.exitDate,
        exitTime: event.exitTime,
        stopDuration: event.stopDuration
      };
    }
    return null;
  };

  // Function to export all geofence events
  const exportGeofenceEvents = () => {
    // Only use events for the first 5 vehicles
    const vehicleNumbers = firstFiveVehicles.map(v => v.vehicleNumber);
    const eventsData = geofenceEvents
      .filter(event => vehicleNumbers.includes(event.vehicleNumber))
      .map(event => ({
        vehicleNumber: event.vehicleNumber,
        geofenceName: event.geofenceName,
        entryDate: event.entryDate,
        entryTime: event.entryTime,
        exitDate: event.exitDate || 'Still Inside',
        exitTime: event.exitTime || 'Still Inside',
        stopDuration: event.stopDuration || 'Ongoing'
      }));

    console.log('All Geofence Events :', eventsData);
    return eventsData;
  };

  // Check if vehicle is currently in any geofence
  const isVehicleInAnyGeofence = (vehicle) => {
    if (!vehicle.latitude || !vehicle.longitude) return false;
    
    const vehicleLat = parseFloat(vehicle.latitude);
    const vehicleLng = parseFloat(vehicle.longitude);
    
    return geofencesData.some(geofence => {
      const radiusKm = geofence.distance_unit === "m" ? geofence.radius / 1000 : geofence.radius;
      return isPointInGeofence(vehicleLat, vehicleLng, geofence.lat, geofence.lng, radiusKm);
    });
  };

  // Fetch geofences
  useEffect(() => {
    const fetchGeofences = async () => {
      try {
        const token = localStorage.getItem("authToken");
        const response = await fetch(
          `https://api.veyza.in/veyza-api/v0/geofences`,
          {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );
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

  // Fetch vehicle data
  useEffect(() => {
    async function fetchVehicles() {
      try {
        const response = await fetch("https://api.veyza.in/veyza-api/v0/get-live-location", {
          headers: { "Content-Type": "application/json" },
        });
        if (!response.ok) throw new Error("Failed to fetch vehicle data");
        const data = await response.json();
        setVehicles(data);
      } catch (err) {
        console.error("Error fetching vehicles:", err);
      } finally {
        setLoadingVehicles(false);
      }
    }
    fetchVehicles();
    // Refresh vehicle data every 30 seconds
    const interval = setInterval(fetchVehicles, 30000);
    return () => clearInterval(interval);
  }, []);

  // Check geofence status when vehicles or geofences change
  useEffect(() => {
    if (vehicles.length > 0 && geofencesData.length > 0) {
      checkGeofenceStatus();
    }
  }, [vehicles, geofencesData, checkGeofenceStatus]);

  const handleCreateGeofence = async () => {
    if (
      !newGeofenceName ||
      !newGeofenceLatitude ||
      !newGeofenceLongitude ||
      !newGeofenceRadius
    ) {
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
        `${import.meta.env.VITE_SERVER_URL}/v0/create-geofence`,
        {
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
        ...prev,
        {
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

  const handleGeofenceCardClick = (gf) => {
    if (mapRef) {
      mapRef.panTo({ lat: gf.lat, lng: gf.lng });
      mapRef.setZoom(12);
    }
  };

  const handleVehicleCardClick = (vehicle) => {
    if (mapRef && vehicle.latitude && vehicle.longitude) {
      const lat = parseFloat(vehicle.latitude);
      const lng = parseFloat(vehicle.longitude);
      if (!isNaN(lat) && !isNaN(lng)) {
        mapRef.panTo({ lat, lng });
        mapRef.setZoom(15);
      }
    }
  };

  // Filter functions
  const filteredGeofences = geofencesData.filter((gf) =>
    gf.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Only use the first 5 vehicles for vehicles and events tabs
  const firstFiveVehicles = vehicles.slice(0, 5);

  // Helper to get filtered vehicles for each tab
  const getFilteredVehicles = () => {
    let filtered = firstFiveVehicles;
    if (vehicleFilter !== "all") {
      filtered = firstFiveVehicles.filter((veh) => {
        const status = veh.status?.trim().toLowerCase();
        switch (vehicleFilter) {
          case "running":
            return status === "running";
          case "stopped":
            return status === "parked";
          case "idle":
            return status === "idle";
          case "disconnected":
            return status?.includes("no data since");
          case "in-geofence":
            return isVehicleInAnyGeofence(veh);
          case "out-geofence":
            return !isVehicleInAnyGeofence(veh);
          default:
            return true;
        }
      });
    }
    return filtered.filter((veh) =>
      veh.vehicleNumber?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  // Counts for each filter, only for first 5 vehicles
  const allCount = firstFiveVehicles.length;
  const runningCount = firstFiveVehicles.filter((veh) => veh.status?.trim().toLowerCase() === "running").length;
  const stoppedCount = firstFiveVehicles.filter((veh) => veh.status?.trim().toLowerCase() === "parked").length;
  const idleCount = firstFiveVehicles.filter((veh) => veh.status?.trim().toLowerCase() === "idle").length;
  const inGeofenceCount = firstFiveVehicles.filter(veh => isVehicleInAnyGeofence(veh)).length;
  const outGeofenceCount = allCount - inGeofenceCount;

  const filteredVehicles = getFilteredVehicles();

  // Filter events: only for first 5 vehicles
  const getFilteredEvents = () => {
    // Only use events for the first 5 vehicles
    const vehicleNumbers = firstFiveVehicles.map(v => v.vehicleNumber);
    let filtered = geofenceEvents.filter(event =>
      vehicleNumbers.includes(event.vehicleNumber)
    );

    if (eventFilter !== "all") {
      filtered = filtered.filter(event => {
        switch (eventFilter) {
          case "active":
            return event.status === "active";
          case "completed":
            return event.status === "completed";
          case "today":
            return event.entryDate === formatDate(new Date());
          default:
            return true;
        }
      });
    }
    return filtered.filter(event =>
      event.vehicleNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.geofenceName?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const filteredEvents = getFilteredEvents();

  // Log only events for the first 5 vehicles in the console, regardless of search/filter
  useEffect(() => {
    const vehicleNumbers = firstFiveVehicles.map(v => v.vehicleNumber);
    const onlyFirstFiveEvents = geofenceEvents.filter(event =>
      vehicleNumbers.includes(event.vehicleNumber)
    );
    console.log("Events for first 5 vehicles only:", onlyFirstFiveEvents);
  }, [geofenceEvents, firstFiveVehicles]);

  return (
    <Fragment>
      <div className="flex h-screen w-full overflow-hidden">
        <div className="w-full md:w-1/3 lg:w-1/4 border-r p-2 overflow-y-auto">
          {/* Tabs */}
          <div className="mb-6">
            <Tabs value={activeTab}>
              <TabsHeader>
                <Tab value="geofences" onClick={() => setActiveTab("geofences")}>
                  Geofences ({geofencesData.length})
                </Tab>
                <Tab value="vehicles" onClick={() => setActiveTab("vehicles")}>
                  Vehicles ({filteredVehicles.length})
                </Tab>
                <Tab value="events" onClick={() => setActiveTab("events")}>
                  Events ({filteredEvents.length})
                </Tab>
              </TabsHeader>
            </Tabs>
          </div>

          {/* Search Input */}
          <div className="mb-6">
            <Input
              type="text"
              placeholder={`Search for ${activeTab}`}
              className="w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Tab Content */}
          <div className="space-y-8">
            {activeTab === "geofences" ? (
              <>
                <div className="flex gap-2 mb-6">
                  <Button color="blue" onClick={() => navigate("/bulk-upload-geofences")}>
                    Bulk Upload
                  </Button>
                  <Button color="green" onClick={() => setOpenCreateModal(true)}>
                    Create new Geofence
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
              </>
            ) : activeTab === "vehicles" ? (
              <>
                {/* Vehicle Status Filter Buttons */}
                <div className="grid grid-cols-2 gap-2 mb-6 text-xs">
                  <Button
                    size="sm"
                    variant={vehicleFilter === "all" ? "filled" : "outlined"}
                    onClick={() => setVehicleFilter("all")}
                  >
                    All ({allCount})
                  </Button>
                  <Button
                    size="sm"
                    variant={vehicleFilter === "running" ? "filled" : "outlined"}
                    color="green"
                    onClick={() => setVehicleFilter("running")}
                  >
                    Running ({runningCount})
                  </Button>
                  <Button
                    size="sm"
                    variant={vehicleFilter === "stopped" ? "filled" : "outlined"}
                    color="red"
                    onClick={() => setVehicleFilter("stopped")}
                  >
                    Stopped ({stoppedCount})
                  </Button>
                  <Button
                    size="sm"
                    variant={vehicleFilter === "idle" ? "filled" : "outlined"}
                    color="orange"
                    onClick={() => setVehicleFilter("idle")}
                  >
                    Idle ({idleCount})
                  </Button>
                  <Button
                    size="sm"
                    variant={vehicleFilter === "in-geofence" ? "filled" : "outlined"}
                    color="blue"
                    onClick={() => setVehicleFilter("in-geofence")}
                  >
                    In Zone ({inGeofenceCount})
                  </Button>
                  <Button
                    size="sm"
                    variant={vehicleFilter === "out-geofence" ? "filled" : "outlined"}
                    color="gray"
                    onClick={() => setVehicleFilter("out-geofence")}
                  >
                    Out Zone ({outGeofenceCount})
                  </Button>
                </div>

                {/* Vehicles List */}
                {loadingVehicles ? (
                  <Typography>Loading vehicles...</Typography>
                ) : filteredVehicles.length === 0 ? (
                  <p className="text-gray-500">No vehicles found</p>
                ) : (
                  <div className="space-y-2">
                    {filteredVehicles.map((vehicle) => {
                      const inGeofence = isVehicleInAnyGeofence(vehicle);
                      return (
                        <div
                          key={vehicle._id}
                          className={`border rounded p-2 shadow-sm hover:bg-gray-50 cursor-pointer ${
                            inGeofence ? "border-blue-300 bg-blue-50" : ""
                          }`}
                          onClick={() => handleVehicleCardClick(vehicle)}
                        >
                          <div className="flex flex-col gap-1">
                            <div className="flex justify-between items-center">
                              <span className="font-semibold">{vehicle.vehicleNumber}</span>
                              {inGeofence && (
                                <span className="text-xs bg-blue-500 text-white px-1 rounded">
                                  IN ZONE
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-2 text-sm">
                              <span
                                className={`font-medium ${
                                  vehicle.status?.toLowerCase() === "running"
                                    ? "text-green-600"
                                    : vehicle.status?.toLowerCase() === "parked"
                                    ? "text-red-600"
                                    : vehicle.status?.toLowerCase() === "idle"
                                    ? "text-orange-600"
                                    : "text-gray-600"
                                }`}
                              >
                                {vehicle.status || "Unknown"}
                              </span>
                              <span className="text-gray-600">
                                {vehicle.location || "No location"}
                              </span>
                            </div>
                            <span className="text-xs text-gray-400">
                              Last: {new Date(vehicle.lastPacketReceivedAt).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <>
                {/* Events List */}
                {filteredEvents.length === 0 ? (
                  <p className="text-gray-500">No geofence events</p>
                ) : (
                  <div className="space-y-2">
                    {filteredEvents.map((event) => (
                      <Card
                        key={event.id}
                        className="shadow-sm cursor-pointer"
                        onClick={() => {
                          // Enable mapping: center map on geofence and show vehicle info
                          const gf = geofencesData.find(g => g._id === event.geofenceId);
                          const veh = vehicles.find(v => v.vehicleNumber === event.vehicleNumber);
                          if (mapRef && gf) {
                            mapRef.panTo({ lat: gf.lat, lng: gf.lng });
                            mapRef.setZoom(14);
                          }
                          if (veh) {
                            setSelectedVehicleInfo(veh);
                          }
                        }}
                      >
                        <CardBody className="p-3">
                          <div className="flex flex-col gap-1">
                            <div className="flex justify-between items-center mb-1">
                              <Typography className="font-semibold text-sm">
                                {event.vehicleNumber}
                              </Typography>
                              <span
                                className={`text-xs px-2 py-1 rounded ${
                                  event.status === "active"
                                    ? "bg-green-100 text-green-700"
                                    : "bg-gray-100 text-gray-700"
                                }`}
                              >
                                {event.status === "active" ? "IN ZONE" : "COMPLETED"}
                              </span>
                            </div>
                            <Typography variant="small" className="text-blue-600 font-medium">
                              {event.geofenceName}
                            </Typography>
                            <div className="flex flex-wrap gap-4 text-xs text-gray-600 mt-1">
                              <span>Entry: {event.entryDate} at {event.entryTime}</span>
                              {event.exitDate && (
                                <span>Exit: {event.exitDate} at {event.exitTime}</span>
                              )}
                              {event.stopDuration && (
                                <span>Stop Duration: {event.stopDuration}</span>
                              )}
                            </div>
                          </div>
                        </CardBody>
                      </Card>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Google Map */}
        <div className="w-full md:w-2/3 lg:w-3/4 h-full relative">
          <GoogleMap
            mapContainerStyle={containerStyle}
            center={defaultCenter}
            zoom={5}
            onLoad={(map) => setMapRef(map)}
          >
            {/* Render Geofences */}
            {geofencesData.map((gf) => (
              <Polygon
                key={gf._id}
                paths={createCircle(
                  { lat: gf.lat, lng: gf.lng },
                  gf.distance_unit === "m" ? gf.radius / 1000 : gf.radius
                )}
                options={{
                  strokeColor: "#FF0000", // red
                  strokeOpacity: 0.9,
                  strokeWeight: 2,
                  fillColor: "#FF0000",
                  fillOpacity: 0.08,
                }}
              />
            ))}

            {/* Render Vehicles */}
            {vehicles.slice(0, 5).map((vehicle) => {
              const lat = parseFloat(vehicle.latitude);
              const lng = parseFloat(vehicle.longitude);
              if (isNaN(lat) || isNaN(lng)) return null;

              const inGeofence = isVehicleInAnyGeofence(vehicle);

              return (
                <Marker
                  key={vehicle._id}
                  position={{ lat, lng }}
                  icon={getVehicleIcon(vehicle.status, inGeofence)}
                  onClick={() => setSelectedVehicleInfo(vehicle)}
                />
              );
            })}

            {/* Vehicle InfoWindow */}
            {selectedVehicleInfo && (
              <InfoWindow
                position={{
                  lat: parseFloat(selectedVehicleInfo.latitude),
                  lng: parseFloat(selectedVehicleInfo.longitude),
                }}
                onCloseClick={() => setSelectedVehicleInfo(null)}
              >
                <div>
                  <h3 className="font-semibold">{selectedVehicleInfo.vehicleNumber}</h3>
                  <p>Status: {selectedVehicleInfo.status || "Unknown"}</p>
                  <p>Location: {selectedVehicleInfo.location || "Unknown"}</p>
                  <p>
                    Last Packet:{" "}
                    {new Date(selectedVehicleInfo.lastPacketReceivedAt).toLocaleString()}
                  </p>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        </div>
      </div>

      {/* Create Geofence Modal */}
      <Dialog open={openCreateModal} handler={setOpenCreateModal}>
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
              label="Radius (in meters)"
              type="number"
              value={newGeofenceRadius}
              onChange={(e) => setNewGeofenceRadius(e.target.value)}
            />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="text" color="red" onClick={() => setOpenCreateModal(false)}>
            Cancel
          </Button>
          <Button color="green" onClick={handleCreateGeofence}>
            Save
          </Button>
        </DialogFooter>
      </Dialog>
    </Fragment>
  );
}



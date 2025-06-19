import React, { useState, useEffect, useRef } from "react";
import {
  Input,
  Typography,
  Card,
  CardBody,
  Tabs,
  TabsHeader,
  Tab,
  Button,
} from "@material-tailwind/react";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import KpiCard from "./KpiCard";
import MapView from "./MapView";

export default function DashboardMain() {
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loadingVehicles, setLoadingVehicles] = useState(true);
  const [loadingDrivers, setLoadingDrivers] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("vehicles");
  const [activeFilter, setActiveFilter] = useState("all");
  const mapRef = useRef(null);
  const vehicleMarkersRef = useRef(new Map());
  const driverMarkersRef = useRef(new Map());

  // Fetch vehicle data
  useEffect(() => {
    async function fetchVehicles() {
      try {
        const response = await fetch("https://api.veyza.in/veyza-api/v0/get-live-location", {
          headers: { "Content-Type": "application/json" },
        });
        if (!response.ok) throw new Error("Failed to fetch vehicle data");
        const data = await response.json();
        // Limit to first 5 vehicles
        setVehicles(data.slice(0, 5));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingVehicles(false);
      }
    }
    fetchVehicles();
  }, []);

  // Fetch driver data
  useEffect(() => {
    async function fetchDrivers() {
      try {
        const response = await fetch("https://api.veyza.in/veyza-api/v0/driver/all-locations");
        const data = await response.json();
        if (data?.status) {
          setDrivers(data.data);
        } else {
          setError(data.message || "Failed to fetch driver data");
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingDrivers(false);
      }
    }
    fetchDrivers();
  }, []);

  // Derived counts (based on first 5 vehicles only)
  const allCount = vehicles.length;
  const runningCount = vehicles.filter((veh) => veh.status?.trim().toLowerCase() === "running").length;
  const stoppedCount = vehicles.filter((veh) => veh.status?.trim().toLowerCase() === "parked").length;
  const idleCount = vehicles.filter((veh) => veh.status?.trim().toLowerCase() === "idle").length;
  const disconnectedCount = vehicles.filter((veh) =>
    veh.status?.toLowerCase().includes("no data since")
  ).length;

  // Filter vehicles based on status and search term
  const getFilteredVehicles = () => {
    let filtered = vehicles;
    
    // Apply status filter
    if (activeFilter !== "all") {
      filtered = vehicles.filter((veh) => {
        const status = veh.status?.trim().toLowerCase();
        switch (activeFilter) {
          case "running":
            return status === "running";
          case "stopped":
            return status === "parked";
          case "idle":
            return status === "idle";
          case "disconnected":
            return status?.includes("no data since");
          default:
            return true;
        }
      });
    }
    
    // Apply search filter
    return filtered.filter((veh) =>
      veh.vehicleNumber?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const filteredVehicles = getFilteredVehicles();
  const filteredDrivers = drivers.filter((driver) =>
    driver.driverName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Handle KPI card clicks
  const handleKpiClick = (filterType) => {
    setActiveFilter(activeFilter === filterType ? "all" : filterType);
  };

  // Handle vehicle tile click - zoom to vehicle location and show InfoWindow
  const handleVehicleClick = (vehicle) => {
    if (mapRef.current && vehicle.latitude && vehicle.longitude) {
      const lat = parseFloat(vehicle.latitude);
      const lng = parseFloat(vehicle.longitude);
      if (!isNaN(lat) && !isNaN(lng)) {
        mapRef.current.panTo({ lat, lng });
        mapRef.current.setZoom(15);

        // Open InfoWindow if marker exists
        const markerData = vehicleMarkersRef.current.get(vehicle.vehicleNumber);
        if (markerData) {
          markerData.infoWindow.open(mapRef.current, markerData.marker);
        }
      }
    }
  };

  // Handle driver tile click - zoom to driver location and show InfoWindow
  const handleDriverClick = (driver) => {
    if (mapRef.current && driver.lastKnownLocation) {
      const lat = parseFloat(driver.lastKnownLocation.latitude);
      const lng = parseFloat(driver.lastKnownLocation.longitude);
      if (!isNaN(lat) && !isNaN(lng)) {
        mapRef.current.panTo({ lat, lng });
        mapRef.current.setZoom(15);

        // Open InfoWindow if marker exists
        const markerData = driverMarkersRef.current.get(driver._id);
        if (markerData) {
          markerData.infoWindow.open(mapRef.current, markerData.marker);
        }
      }
    }
  };

  // Callback when vehicle markers are ready
  const handleVehicleMarkersReady = (markers) => {
    vehicleMarkersRef.current = markers;
  };

  // Callback when driver markers are ready
  const handleDriverMarkersReady = (markers) => {
    driverMarkersRef.current = markers;
  };

  return (
    <div className="flex flex-col h-screen">
      {/* TOP: KPI Indicators */}
      <div className="p-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
          <KpiCard 
            title="All Vehicles" 
            value={allCount.toString()} 
            percentage={0} 
            onClick={() => handleKpiClick("all")}
            isActive={activeFilter === "all"}
          />
          <KpiCard 
            title="Running" 
            value={runningCount.toString()} 
            percentage={0} 
            onClick={() => handleKpiClick("running")}
            isActive={activeFilter === "running"}
          />
          <KpiCard 
            title="Stopped" 
            value={stoppedCount.toString()} 
            percentage={0} 
            onClick={() => handleKpiClick("stopped")}
            isActive={activeFilter === "stopped"}
          />
          <KpiCard 
            title="Idle" 
            value={idleCount.toString()} 
            percentage={0} 
            onClick={() => handleKpiClick("idle")}
            isActive={activeFilter === "idle"}
          />
          <KpiCard 
            title="Disconnected" 
            value={disconnectedCount.toString()} 
            percentage={0} 
            onClick={() => handleKpiClick("disconnected")}
            isActive={activeFilter === "disconnected"}
          />
        </div>
      </div>

      {/* List and Map Section */}
      <div className="flex flex-1">
        {/* Left List Panel */}
        <div className="w-full md:w-1/4 border-r p-4 overflow-y-auto bg-white">
          {/* Tabs */}
          <div className="mb-4">
            <Tabs value={activeTab}>
              <TabsHeader>
                <Tab value="vehicles" onClick={() => setActiveTab("vehicles")}>Vehicles</Tab>
                <Tab value="drivers" onClick={() => setActiveTab("drivers")}>Drivers</Tab>
              </TabsHeader>
            </Tabs>
          </div>

          {/* Search Bar */}
          <div className="mb-4">
            <Input
              label={`Search ${activeTab === "vehicles" ? "Vehicles" : "Drivers"}`}
              icon={<MagnifyingGlassIcon className="w-5 h-5 text-blue-gray-500" />}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* List Heading with filter info */}
          <div className="flex justify-between items-center mb-2">
            <Typography variant="h6">
              {activeTab === "vehicles" ? "Vehicles" : "Drivers"}
            </Typography>
            {activeFilter !== "all" && (
              <Typography variant="small" className="text-blue-500 capitalize">
                {activeFilter} ({filteredVehicles.length})
              </Typography>
            )}
          </div>

          {/* Conditionally Render List */}
          {activeTab === "vehicles" ? (
            loadingVehicles ? (
              <Typography>Loading...</Typography>
            ) : error ? (
              <Typography color="red">{error}</Typography>
            ) : filteredVehicles.length === 0 ? (
              <Typography>No Vehicles</Typography>
            ) : (
              <div className="space-y-2">
                {filteredVehicles.map((veh) => (
                  <Card 
                    key={veh._id} 
                    className="shadow-sm hover:shadow-md cursor-pointer"
                    onClick={() => handleVehicleClick(veh)}
                  >
                    <CardBody className="p-3">
                      <Typography className="font-semibold">{veh.vehicleNumber}</Typography>
                      <Typography variant="small" className="text-gray-600">
                        {veh.status || "Unknown status"}
                      </Typography>
                      <Typography variant="small" className="text-gray-500">
                        {veh.location || "No location data"}
                      </Typography>
                      <Typography variant="small" className="text-gray-400">
                        Last Updated: {new Date(veh.lastPacketReceivedAt).toLocaleString()}
                      </Typography>
                    </CardBody>
                  </Card>
                ))}
              </div>
            )
          ) : (
            loadingDrivers ? (
              <Typography>Loading...</Typography>
            ) : error ? (
              <Typography color="red">{error}</Typography>
            ) : filteredDrivers.length === 0 ? (
              <Typography>No Drivers</Typography>
            ) : (
              <div className="space-y-2">
                {filteredDrivers.map((driver) => (
                  <Card 
                    key={driver._id} 
                    className="shadow-sm hover:shadow-md cursor-pointer"
                    onClick={() => handleDriverClick(driver)}
                  >
                    <CardBody className="p-3">
                      <Typography className="font-semibold">{driver.driverName}</Typography>
                      <Typography variant="small" className="text-gray-600">
                        {driver.mobile}
                      </Typography>
                      {driver.lastKnownLocation && (
                        <>
                          <Typography variant="small" className="text-gray-500">
                            Lat: {driver.lastKnownLocation.latitude}, Lng: {driver.lastKnownLocation.longitude}
                          </Typography>
                          <Typography variant="small" className="text-gray-400">
                            Last Updated: {new Date(driver.lastKnownLocation.timestamp).toLocaleString()}
                          </Typography>
                        </>
                      )}
                    </CardBody>
                  </Card>
                ))}
              </div>
            )
          )}
        </div>

        {/* Right Map Panel */}
        <div className="flex-1 relative">
          <MapView 
            vehicles={filteredVehicles} 
            drivers={drivers.slice(0, 5)} 
            mapRef={mapRef} 
            activeTab={activeTab}
            onVehicleMarkerReady={handleVehicleMarkersReady}
            onDriverMarkerReady={handleDriverMarkersReady}
          />
        </div>
      </div>
    </div>
  );
}
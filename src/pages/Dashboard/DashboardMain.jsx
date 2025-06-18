  import React, { useState, useEffect } from "react";
  import {
    Input,
    Button,
    Typography,
    Card,
    CardBody,
    Tabs,
    TabsHeader,
    TabsBody,
    Tab,
    TabPanel,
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

    // Filtered data
    const filteredVehicles = vehicles.filter((veh) =>
      veh.vehicleNumber?.toLowerCase().includes(searchTerm.toLowerCase())
    );

  return (
    <div className="flex flex-col h-screen">
      {/* TOP: KPI Indicators */}
      <div className="p-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
          <KpiCard title="All Vehicles" value={allCount.toString()} percentage={0} />
          <KpiCard title="Running" value={runningCount.toString()} percentage={0} />
          <KpiCard title="Stopped" value={stoppedCount.toString()} percentage={0} />
          <KpiCard title="Idle" value={idleCount.toString()} percentage={0} />
          <KpiCard title="Disconnected" value={disconnectedCount.toString()} percentage={0} />
        </div>
      </div>
    const filteredDrivers = drivers.filter((driver) =>
      driver.driverName?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Status counts
    const allCount = vehicles.length;
    const runningCount = vehicles.filter((veh) => veh.status?.trim().toLowerCase() === "running").length;
    const stoppedCount = vehicles.filter((veh) => veh.status?.trim().toLowerCase() === "parked").length;
    const idleCount = vehicles.filter((veh) => veh.status?.trim().toLowerCase() === "idle").length;
    const disconnectedCount = vehicles.filter((veh) =>
      veh.status?.toLowerCase().includes("no data since")
    ).length;

    return (
      <div className="flex flex-col h-screen">
        {/* TOP: KPI */}
        <div className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
            <KpiCard title="All Vehicles" value={allCount.toString()} percentage={0} />
            <KpiCard title="Running" value={runningCount.toString()} percentage={0} />
            <KpiCard title="Stopped" value={stoppedCount.toString()} percentage={0} />
            <KpiCard title="Idle" value={idleCount.toString()} percentage={0} />
            <KpiCard title="Disconnected" value={disconnectedCount.toString()} percentage={0} />
          </div>
        </div>

        {/* Tabs */}

        {/* BOTTOM: List + Map */}
        <div className="flex flex-1">
          {/* LEFT COLUMN: List */}
          <div className="w-full md:w-1/4 border-r p-4 overflow-y-auto bg-white">
            <div className="mb-4">
              <Tabs value={activeTab}>
                <TabsHeader>
                  <Tab value="vehicles" onClick={() => setActiveTab("vehicles")}>
                    Vehicles
                  </Tab>
                  <Tab value="drivers" onClick={() => setActiveTab("drivers")}>
                    Drivers
                  </Tab>
                </TabsHeader>
              </Tabs>
            </div>
            <div className="mb-4">
              <Input
                label={`Search ${activeTab === "vehicles" ? "Vehicles" : "Drivers"}`}
                icon={<MagnifyingGlassIcon className="w-5 h-5 text-blue-gray-500" />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <Typography variant="h6" className="mb-2">
              {activeTab === "vehicles" ? "Vehicles" : "Drivers"}
            </Typography>

            {/* VEHICLES LIST */}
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
                    <Card key={veh._id} className="shadow-sm hover:shadow-md cursor-pointer">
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
              // DRIVERS LIST
              loadingDrivers ? (
                <Typography>Loading...</Typography>
              ) : error ? (
                <Typography color="red">{error}</Typography>
              ) : filteredDrivers.length === 0 ? (
                <Typography>No Drivers</Typography>
              ) : (
                <div className="space-y-2">
                  {filteredDrivers.map((driver) => (
                    <Card key={driver._id} className="shadow-sm hover:shadow-md cursor-pointer">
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

          {/* RIGHT COLUMN: Map */}
          <div className="flex-1 relative">
            <MapView />
          </div>
        </div>
      </div>
    ); 
  }
  
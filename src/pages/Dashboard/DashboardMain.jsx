import React, { useState, useEffect, useRef } from "react";
import {
  Input,
  Typography,
  Card,
  CardBody,
  Dialog,
} from "@material-tailwind/react";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { useTranslation } from 'react-i18next';
import Button from "../../components/common/Button";
import KpiCard from "./KpiCard";
import MapView from "./MapView";
import VehicleHistoryModal from "../../components/VehicleHistoryModal";
import { 
  getEnhancedDriverCardData,
  getEnhancedDriverCardDataAsync,
  isDriverOnline,
  getDriverStatus
} from "../../utils/driverInfoUtils.js";
import { XMarkIcon } from "@heroicons/react/24/solid";

export default function DashboardMain() {
  const { t } = useTranslation();
  // Use localStorage to persist tab
  const getInitialTab = () => localStorage.getItem("dashboardActiveTab") || "vehicles";
  const [activeTab, setActiveTab] = useState(getInitialTab());
  
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [enhancedDrivers, setEnhancedDrivers] = useState([]);
  const [loadingVehicles, setLoadingVehicles] = useState(true);
  const [loadingDrivers, setLoadingDrivers] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [showAll, setShowAll] = useState(false);
  const mapRef = useRef(null);
  const vehicleMarkersRef = useRef(new Map());
  const driverMarkersRef = useRef(new Map());

  const serverUrl = import.meta.env.VITE_SERVER_URL;
  const localBaseUrl = import.meta.env.VITE_LOCAL_BASE_URL;
  const token = localStorage.getItem("authToken");
  const accountID = localStorage.getItem("accountId");
  // Vehicle history state
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedVehicleForHistory, setSelectedVehicleForHistory] = useState(null);
  const [vehicleHistoryData, setVehicleHistoryData] = useState(null);
  const [isHistoryDisplayed, setIsHistoryDisplayed] = useState(false);
  const [shouldAutoStartReplay, setShouldAutoStartReplay] = useState(false);

  // Function to get battery health status
  const getBatteryHealthStatus = (health) => {
    if (health >= 80) return { status: 'Excellent', color: 'green' };
    if (health >= 60) return { status: 'Good', color: 'blue' };
    if (health >= 40) return { status: 'Fair', color: 'yellow' };
    if (health >= 20) return { status: 'Poor', color: 'orange' };
    return { status: 'Critical', color: 'red' };
  };

  // Function to get engine health status
  const getEngineHealthStatus = (health) => {
    if (health >= 80) return { status: 'Excellent', color: 'green' };
    if (health >= 60) return { status: 'Good', color: 'blue' };
    if (health >= 40) return { status: 'Fair', color: 'yellow' };
    if (health >= 20) return { status: 'Poor', color: 'orange' };
    return { status: 'Critical', color: 'red' };
  };

  // Function to get battery charge status
  const getBatteryChargeStatus = (charge) => {
    if (charge >= 75) return { status: 'High', color: 'green' };
    if (charge >= 50) return { status: 'Medium', color: 'blue' };
    if (charge >= 25) return { status: 'Low', color: 'yellow' };
    if (charge >= 10) return { status: 'Very Low', color: 'orange' };
    return { status: 'Critical', color: 'red' };
  };

  // Mock battery data generator (replace with real API data)
  const generateBatteryData = (vehicleNumber) => {
    const hash = vehicleNumber.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
    return {
      health: 20 + (hash % 80), // Random health between 20-100%
      charge: 10 + (hash % 90), // Random charge between 10-100%
    };
  };

  // Mock engine data generator (replace with real API data)
  const generateEngineData = (vehicleNumber) => {
    const hash = vehicleNumber.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
    return {
      health: 30 + ((hash * 2) % 70), // Random health between 30-100%
      temperature: 80 + (hash % 40), // Random temperature 80-120°C
      oilPressure: 20 + (hash % 30), // Random oil pressure
    };
  };

  // Handle battery health button click
  const handleBatteryHealth = (vehicle) => {
    const batteryData = generateBatteryData(vehicle.vehicleNumber);
    setSelectedVehicleBattery({
      vehicleNumber: vehicle.vehicleNumber,
      type: 'health',
      data: batteryData
    });
    setBatteryModalOpen(true);
  };

  // Handle battery status button click
  const handleBatteryStatus = (vehicle) => {
    const batteryData = generateBatteryData(vehicle.vehicleNumber);
    setSelectedVehicleBattery({
      vehicleNumber: vehicle.vehicleNumber,
      type: 'status',
      data: batteryData
    });
    setBatteryModalOpen(true);
  };

  // Fetch vehicle data with driver assignments
  useEffect(() => {
    async function fetchVehicles() {
      try {
        // 1. First, trigger the fetch-live-locations endpoint to update live locations in the DB
        await fetch(`https://api.veyza.in/veyza-api/v0/accounts/${accountID}/fetch-live-locations`, {
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
          },
          credentials: "include",
        });
// comments for push
        // 2. Now, get the updated live location data
        const liveLocationResponse = await fetch(`https://api.veyza.in/veyza-api/v0/accounts/${accountID}/live-locations`, {
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
          },
          credentials: "include",
        });
        if (!liveLocationResponse.ok) throw new Error("Failed to fetch vehicle data");
        const liveLocationData = await liveLocationResponse.json();
        
        // Get vehicle driver assignments
        let driverAssignments = {};
        if (token) {
          try {
            const assignmentsResponse = await fetch("https://api.veyza.in/veyza-api/v0/vehicle-driver-assignments", {
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
              },
              credentials: "include",
            });
            
            if (assignmentsResponse.ok) {
              const assignmentsData = await assignmentsResponse.json();
              console.log('Vehicle driver assignments response:', assignmentsData);
              
              if (assignmentsData.success && assignmentsData.data) {
                // Create a map of vehicle number to driver info from the correct API structure
                assignmentsData.data.forEach(vehicleAssignment => {
                  const vehicleNumber = vehicleAssignment.vehicleNumber;
                  console.log('Processing vehicle assignment for:', vehicleNumber, vehicleAssignment);
                  
                  // Check if this vehicle has assigned drivers
                  if (vehicleAssignment.hasDriver && vehicleAssignment.assignedDrivers && vehicleAssignment.assignedDrivers.length > 0) {
                    // Take the first assigned driver (in case there are multiple)
                    const driver = vehicleAssignment.assignedDrivers[0];
                    console.log('Found driver for', vehicleNumber, ':', driver);
                    driverAssignments[vehicleNumber] = {
                      driverName: driver.driverName,
                      driverContact: driver.mobile,
                      dlNumber: driver.dlNumber,
                      driverId: driver.driverId
                    };
                  } else {
                    console.log('No driver assigned for vehicle:', vehicleNumber);
                  }
                });
                console.log('Driver assignments mapped:', driverAssignments);
              } else {
                console.error('Invalid response structure:', assignmentsData);
              }
            } else {
              console.error('Failed to fetch driver assignments:', assignmentsResponse.status, assignmentsResponse.statusText);
            }
          } catch (assignmentError) {
            console.warn("Could not fetch driver assignments:", assignmentError);
          }
        }
        
        // Combine live location data with driver assignments
        const vehiclesArray = Array.isArray(liveLocationData.locations) ? liveLocationData.locations : [];
        // Remove the .slice(0, 5) to show all vehicles
        const vehiclesWithDrivers = vehiclesArray.map(vehicle => ({
          ...vehicle,
          assignedDriver: driverAssignments[vehicle.vehicleNumber] || null
        }));
        
        setVehicles(vehiclesWithDrivers);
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
        const response = await fetch("https://api.veyza.in/veyza-api/v0/driver/all-locations",{
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
          },
          credentials: "include",
        });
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

  // Enhance driver data with proper addresses
  useEffect(() => {
    const enhanceDriverData = async () => {
      if (drivers.length === 0) {
        setEnhancedDrivers([]);
        return;
      }

      // Initially set basic enhanced data
      const basicEnhanced = drivers.map(driver => getEnhancedDriverCardData(driver, vehicles, t));
      setEnhancedDrivers(basicEnhanced);

      // Then update with proper addresses asynchronously
      const enhancedPromises = drivers.map(async (driver) => {
        try {
          return await getEnhancedDriverCardDataAsync(driver, vehicles, t);
        } catch (error) {
          console.warn('Failed to enhance driver data:', driver.driverName, error);
          return getEnhancedDriverCardData(driver, vehicles, t);
        }
      });

      try {
        const fullyEnhanced = await Promise.all(enhancedPromises);
        setEnhancedDrivers(fullyEnhanced);
      } catch (error) {
        console.warn('Failed to enhance some driver data:', error);
      }
    };

    enhanceDriverData();
  }, [drivers, vehicles, t]);

  // Reset filter when switching tabs
  useEffect(() => {
    setActiveFilter("all");
    // Clear vehicle history data when switching tabs
    if (vehicleHistoryData) {
      setVehicleHistoryData(null);
    }
  }, [activeTab]);

  // Save tab to localStorage on change
  useEffect(() => {
    localStorage.setItem("dashboardActiveTab", activeTab);
  }, [activeTab]);

  // Vehicle counts (based on first 5 vehicles only)
  const allVehiclesCount = vehicles.length;
  const runningCount = vehicles.filter((veh) => veh.status?.trim().toLowerCase() === "running").length;
  const stoppedCount = vehicles.filter((veh) => veh.status?.trim().toLowerCase() === "parked").length;
  const idleCount = vehicles.filter((veh) => veh.status?.trim().toLowerCase() === "idle").length;
  const disconnectedCount = vehicles.filter((veh) =>
    veh.status?.toLowerCase().includes("no data since")
  ).length;

  // Add EV/NON-EV counts (dummy data for now - can be enhanced with real vehicle type data)
  const evCount = 0; // Assume 30% are EV
  const nonEvCount = allVehiclesCount - evCount;

  // Add environmental impact metrics (calculated based on vehicle activity)
  const totalCarbonSaved = Math.floor(runningCount * 2.5 + allVehiclesCount * 1.2); // kg CO2 saved
  const totalTreesSaved = Math.floor(totalCarbonSaved / 5); // 1 tree = ~22kg CO2/year

  // Driver counts
  const totalDriversCount = drivers.length;
  const onlineDriversCount = drivers.filter(driver => isDriverOnline(driver)).length;
  const offlineDriversCount = totalDriversCount - onlineDriversCount;

  // --- Add SIM and GPS counts ---
  // SIM: dummy count (e.g. 42)
  const simCount = 0;
  // GPS: count of drivers with valid live location (latitude & longitude present)
  const gpsCount = drivers.filter(
    (driver) =>
      driver.lastKnownLocation &&
      driver.lastKnownLocation.latitude &&
      driver.lastKnownLocation.longitude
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

  // Filter drivers based on status and search term
  const getFilteredDrivers = () => {
    let filtered = enhancedDrivers;
    
    // Apply status filter
    if (activeFilter !== "all") {
      filtered = enhancedDrivers.filter((driver) => {
        if (activeFilter === "gps") {
          // GPS filter: driver has valid lat/lng
          return (
            driver.lastKnownLocation &&
            driver.lastKnownLocation.latitude &&
            driver.lastKnownLocation.longitude
          );
        }
        
        const online = isDriverOnline(driver);
        
        switch (activeFilter) {
          case "online":
            return online;
          case "offline":
            return !online;
          default:
            return true;
        }
      });
    }
    
    // Apply search filter
    return filtered.filter((driver) =>
      driver.driverName?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const filteredVehicles = getFilteredVehicles();
  const filteredDrivers = getFilteredDrivers();

  // Handle KPI card clicks
  const handleKpiClick = (filterType) => {
    setActiveFilter(activeFilter === filterType ? "all" : filterType);
    // Clear vehicle history data when changing filters
    if (vehicleHistoryData) {
      setVehicleHistoryData(null);
    }
  };

  // Handle vehicle tile click - zoom to vehicle location and show InfoWindow
  const handleVehicleClick = (vehicle) => {
    // Clear any existing vehicle history data when clicking on a different vehicle
    if (vehicleHistoryData) {
      setVehicleHistoryData(null);
    }
    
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
    // Clear any existing vehicle history data when clicking on a driver
    if (vehicleHistoryData) {
      setVehicleHistoryData(null);
    }
    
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

  // Vehicle history handlers
  const handleShowVehicleHistory = (vehicleNumber = null) => {
    // Clear any existing history data when opening modal for a new vehicle
    setVehicleHistoryData(null);
    setSelectedVehicleForHistory(vehicleNumber);
    setHistoryModalOpen(true);
  };

  const handleHistoryModalClose = () => {
    setHistoryModalOpen(false);
    setSelectedVehicleForHistory(null);
    // Don't clear vehicleHistoryData here - let it stay for the map to process
    // setVehicleHistoryData(null);
  };

  const handleShowHistoryOnMap = (historyData) => {
    console.log('handleShowHistoryOnMap called with:', historyData);
    console.log('Setting vehicleHistoryData state');
    setVehicleHistoryData(historyData);
    setShouldAutoStartReplay(false); // Just show the route, don't auto-start replay
    console.log('Closing modal');
    setHistoryModalOpen(false);
  };

  const handleReplayRoute = (historyData) => {
    console.log('handleReplayRoute called with:', historyData);
    console.log('Setting vehicleHistoryData state and enabling replay');
    setVehicleHistoryData(historyData);
    setShouldAutoStartReplay(true); // Auto-start the replay
    console.log('Closing modal');
    setHistoryModalOpen(false);
    // Note: The replay control will be shown automatically when historyData is set
  };

  const handleClearHistory = () => {
    setVehicleHistoryData(null);
    setShouldAutoStartReplay(false);
  };

  const handleHistoryDisplayed = (displayed) => {
    setIsHistoryDisplayed(displayed);
  };

  return (
    <div className="flex flex-col h-screen">
      {/* TOP: KPI Indicators */}
      <div className="p-2">
        {activeTab === "vehicles" ? (
          // Vehicle KPIs - 8 columns layout
          <div className="grid grid-cols-8 gap-2 mb-4 max-w-full mx-auto">
            <KpiCard 
              title={t("dashboard.all_vehicles")} 
              value={allVehiclesCount.toString()} 
              percentage={0} 
              onClick={() => handleKpiClick("all")}
              isActive={activeFilter === "all"}
              size="small"
              color="default"
            />
            <KpiCard 
              title={t("dashboard.ev_non_ev")} 
              value={evCount.toString()}
              dualValue={nonEvCount.toString()}
              percentage={0} 
              size="small"
              color="purple"
            />
            <KpiCard 
              title={t("dashboard.running")} 
              value={runningCount.toString()} 
              percentage={0} 
              onClick={() => handleKpiClick("running")}
              isActive={activeFilter === "running"}
              size="small"
              color="green"
            />
            <KpiCard 
              title={t("dashboard.stopped")} 
              value={stoppedCount.toString()} 
              percentage={0} 
              onClick={() => handleKpiClick("stopped")}
              isActive={activeFilter === "stopped"}
              size="small"
              color="red"
            />
            <KpiCard 
              title={t("dashboard.idle")} 
              value={idleCount.toString()} 
              percentage={0} 
              onClick={() => handleKpiClick("idle")}
              isActive={activeFilter === "idle"}
              size="small"
              color="orange"
            />
            <KpiCard 
              title={t("dashboard.disconnected")} 
              value={disconnectedCount.toString()} 
              percentage={0} 
              onClick={() => handleKpiClick("disconnected")}
              isActive={activeFilter === "disconnected"}
              size="small"
              color="purple"
            />
            <KpiCard 
              title={t("dashboard.carbon_saved")} 
              value={`${totalCarbonSaved}kg`} 
              percentage={0} 
              size="small"
              color="green"
            />
            <KpiCard 
              title={t("dashboard.trees_saved")} 
              value={totalTreesSaved.toString()} 
              percentage={0} 
              size="small"
              color="green"
            />
          </div>
        ) : (
          // Driver KPIs - 5 columns layout (proper spacing)
          <div className="grid grid-cols-5 gap-3 mb-4 max-w-6xl mx-auto">
            <KpiCard 
              title={t("dashboard.total_drivers")} 
              value={totalDriversCount.toString()} 
              percentage={0} 
              onClick={() => handleKpiClick("all")}
              isActive={activeFilter === "all"}
              size="small"
              color="default"
            />
            <KpiCard 
              title={t("dashboard.online")} 
              value={onlineDriversCount.toString()} 
              percentage={0} 
              onClick={() => handleKpiClick("online")}
              isActive={activeFilter === "online"}
              size="small"
              color="green"
            />
            <KpiCard 
              title={t("dashboard.offline")} 
              value={offlineDriversCount.toString()} 
              percentage={0} 
              onClick={() => handleKpiClick("offline")}
              isActive={activeFilter === "offline"}
              size="small"
              color="red"
            />
            <KpiCard
              title={t("dashboard.sim")}
              value={simCount.toString()}
              percentage={0}
              size="small"
              color="orange"
            />
            <KpiCard
              title={t("dashboard.app")}
              value={gpsCount.toString()}
              percentage={0}
              onClick={() => handleKpiClick("gps")}
              isActive={activeFilter === "gps"}
              size="small"
              color="purple"
            />
          </div>
        )}
      </div>      {/* List and Map Section */}
      <div className="flex flex-1" style={{ height: 'calc(100vh - 200px)' }}>
        {/* Left List Panel */}
        <div className="w-full md:w-1/4 border-r bg-white flex flex-col h-full">
          {/* Show All Button and Tabs in one line */}
          <div className="p-4 border-b bg-white">
            <div className="flex items-center gap-2">
              {/* Show All Button */}
              <Button
                variant={showAll ? "primary" : "ghost"}
                size="sm"
                onClick={() => {
                  setShowAll(!showAll);
                  // Clear vehicle history data when toggling Show All
                  if (vehicleHistoryData) {
                    setVehicleHistoryData(null);
                  }
                }}
                className="px-3 py-2 text-xs whitespace-nowrap"
              >
                🌍 {t("common.all")}
              </Button>
              
              {/* Custom Tab Navigation */}
              <div className="bg-gray-50 rounded-lg p-1 flex items-center">
                <Button
                  variant={activeTab === "vehicles" ? "primary" : "ghost"}
                  size="sm"
                  onClick={() => {
                    setActiveTab("vehicles");
                    // Clear vehicle history data when switching to vehicles tab
                    if (vehicleHistoryData) {
                      setVehicleHistoryData(null);
                    }
                  }}
                  className={`text-xs px-3 py-2 min-w-[80px] ${
                    activeTab === "vehicles" 
                      ? "shadow-md" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t("dashboard.vehicles")}
                </Button>
                <Button
                  variant={activeTab === "drivers" ? "primary" : "ghost"}
                  size="sm"
                  onClick={() => {
                    setActiveTab("drivers");
                    // Clear vehicle history data when switching to drivers tab
                    if (vehicleHistoryData) {
                      setVehicleHistoryData(null);
                    }
                  }}
                  className={`text-xs px-3 py-2 min-w-[80px] ${
                    activeTab === "drivers" 
                      ? "shadow-md" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t("dashboard.drivers")}
                </Button>
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="p-4 border-b bg-white">
            <Input
              label={`${t("common.search")} ${activeTab === "vehicles" ? t("dashboard.vehicles") : t("dashboard.drivers")}`}
              icon={<MagnifyingGlassIcon className="w-5 h-5 text-blue-gray-500" />}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                // Clear vehicle history data when searching
                if (vehicleHistoryData) {
                  setVehicleHistoryData(null);
                }
              }}
            />
          </div>

          {/* List Heading with filter info */}
          
            <div className="flex justify-between items-center">
              {activeFilter !== "all" && (
                <Typography variant="small" className="text-blue-500 capitalize">
                  {activeFilter} ({activeTab === "vehicles" ? filteredVehicles.length : filteredDrivers.length})
                </Typography>
              )}
            </div>
          

          {/* Scrollable Content Area */}
          <div className="flex-1 overflow-y-auto p-4">
            {/* Conditionally Render List */}
            {activeTab === "vehicles" ? (
              loadingVehicles ? (
                <Typography>{t("common.loading")}</Typography>
              ) : error ? (
                <Typography color="red">{error}</Typography>
              ) : filteredVehicles.length === 0 ? (
                <Typography>{t("dashboard.no_vehicles")}</Typography>
              ) : (
                <div className="space-y-2">
                  {filteredVehicles.map((veh) => (
                    <Card 
                      key={veh._id} 
                      className="shadow-sm hover:shadow-md cursor-pointer"
                      onClick={() => handleVehicleClick(veh)}
                    >
                      <CardBody className="p-3">
                        <div className="flex justify-between items-start mb-2">
                          <Typography className="font-semibold">{veh.vehicleNumber}</Typography>
                          {(() => {
                            const status = veh.status?.trim().toLowerCase();
                            // Only show badge for active statuses
                            if (status === "running") {
                              return (
                                <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                  {t("dashboard.status.running")}
                                </span>
                              );
                            }
                            if (status === "parked") {
                              return (
                                <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                  {t("dashboard.status.stopped")}
                                </span>
                              );
                            }
                            if (status === "idle") {
                              return (
                                <span className="px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                  {t("dashboard.status.idle")}
                                </span>
                              );
                            }
                            return null; // No badge for disconnected/unknown
                          })()}
                        </div>
                        
                        {(() => {
                          const status = veh.status?.trim().toLowerCase();
                          // Show as normal text for disconnected/unknown statuses
                          if (status?.includes("no data since") || !status || status === "unknown") {
                            return (
                              <Typography variant="small" className="text-gray-600 mb-2">
                                {veh.status || t("dashboard.unknownStatus")}
                              </Typography>
                            );
                          }
                          return null;                        })()}
                        
                        {/* Driver Information */}
                        <div className="mb-2">
                          {veh.assignedDriver ? (
                            <div className="bg-blue-50 p-2 rounded-md">
                              <Typography variant="small" className="text-blue-800 font-medium">
                                {t("dashboard.driver")} {veh.assignedDriver.driverName}
                              </Typography>
                              <Typography variant="small" className="text-blue-600">
                                📞 {veh.assignedDriver.driverContact}
                              </Typography>
                            </div>
                          ) : (
                            <div className="bg-gray-50 p-2 rounded-md">
                              <Typography variant="small" className="text-gray-500 italic">
                                {t("dashboard.driverNotAssigned")}
                              </Typography>
                            </div>
                          )}
                        </div>
                        
                        <Typography variant="small" className="text-gray-500 mb-2">
                          {veh.location || t("dashboard.noLocationData")}
                        </Typography>
                        <Typography variant="small" className="text-gray-400 mb-3">
                          {t("dashboard.lastUpdated")} {new Date(veh.lastPacketReceivedAt).toLocaleString()}
                        </Typography>
                        
                        {/* Action Buttons */}
                        <div className="flex gap-1 mt-2 overflow-x-auto scrollbar-hide">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleShowVehicleHistory(veh.vehicleNumber);
                            }}
                            className="px-2 py-1 text-xs flex items-center gap-1 whitespace-nowrap flex-shrink-0 border-none shadow-none bg-transparent hover:bg-gray-100"
                            title={t("dashboard.buttons.history")}
                          >
                            <img
                              src="/vehicle_history.png"
                              alt="History"
                              className="w-4 h-4"
                            />
                          </Button>
                          
                          {/* Battery Health Button */}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="px-2 py-1 text-xs flex items-center gap-1 whitespace-nowrap flex-shrink-0 border-none shadow-none bg-transparent hover:bg-gray-100"
                            title={t("dashboard.buttons.batteryHealth")}
                          >
                            <img 
                              src="/battery_health.png" 
                              alt="Battery Health" 
                              className="w-4 h-4"
                            />
                            {(() => {
                              const batteryData = generateBatteryData(veh.vehicleNumber);
                              const healthStatus = getBatteryHealthStatus(batteryData.health);
                              return (
                                <span className={`text-${healthStatus.color}-600 font-semibold`}>
                                  {batteryData.health}%
                                </span>
                              );
                            })()}
                          </Button>

                          {/* Battery Status Button */}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="px-2 py-1 text-xs flex items-center gap-1 whitespace-nowrap flex-shrink-0 border-none shadow-none bg-transparent hover:bg-gray-100"
                            title={t("dashboard.buttons.batteryStatus")}
                          >
                            <img 
                              src="/battery_status.png" 
                              alt="Battery Status" 
                              className="w-4 h-4"
                            />
                            {(() => {
                              const batteryData = generateBatteryData(veh.vehicleNumber);
                              const chargeStatus = getBatteryChargeStatus(batteryData.charge);
                              return (
                                <span className={`text-${chargeStatus.color}-600 font-semibold`}>
                                  {batteryData.charge}%
                                </span>
                              );
                            })()}
                          </Button>
                          
                          {/* Engine Health Button */}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="px-2 py-1 text-xs flex items-center gap-1 whitespace-nowrap flex-shrink-0 border-none shadow-none bg-transparent hover:bg-gray-100"
                            title={t("dashboard.buttons.engineHealth")}
                          >
                            <img 
                              src="/engine_health.png" 
                              alt="Engine Health" 
                              className="w-4 h-4"
                            />
                            {(() => {
                              const engineData = generateEngineData(veh.vehicleNumber);
                              const healthStatus = getEngineHealthStatus(engineData.health);
                              return (
                                <span className={`text-${healthStatus.color}-600 font-semibold`}>
                                  {engineData.health}%
                                </span>
                              );
                            })()}
                          </Button>
                        </div>
                      </CardBody>
                    </Card>
                  ))}
                </div>
              )
            ) : (
              loadingDrivers ? (
                <Typography>{t("common.loading")}</Typography>
              ) : error ? (
                <Typography color="red">{error}</Typography>
              ) : filteredDrivers.length === 0 ? (
                <Typography>{t("dashboard.no_drivers")}</Typography>
              ) : (
                <div className="space-y-2">
                  {filteredDrivers.map((enhancedDriver) => {
                    const status = enhancedDriver.status;
                    
                    return (
                      <Card 
                        key={enhancedDriver._id} 
                        className="shadow-sm hover:shadow-md cursor-pointer"
                        onClick={() => handleDriverClick(enhancedDriver)}
                      >
                        <CardBody className="p-3">
                          <div className="flex justify-between items-start mb-2">
                            <Typography className="font-semibold">{enhancedDriver.driverName}</Typography>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              status.status === 'online' 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {status.text}
                            </span>
                          </div>
                          
                          {/* Status details */}
                          <Typography variant="small" className="text-gray-500 mb-2">
                            {status.details}
                          </Typography>
                          
                          {/* Mobile number */}
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-blue-500">📱</span>
                            <Typography variant="small" className="text-gray-700">
                              {enhancedDriver.mobile || t("dashboard.driverStatus.noMobileNumber")}
                            </Typography>
                          </div>
                          
                          {/* Assigned Vehicle */}
                          <div className="flex items-center gap-2 mb-2">
                            <span className={enhancedDriver.assignedVehicle ? "text-green-500" : "text-gray-400"}>🚗</span>
                            <Typography variant="small" className={enhancedDriver.assignedVehicle ? "text-gray-700" : "text-gray-400 italic"}>
                              {enhancedDriver.assignedVehicle || t("dashboard.driverStatus.noVehicleAssigned")}
                            </Typography>
                          </div>
                          
                          {/* Address */}
                          {enhancedDriver.address && 
                           enhancedDriver.address !== 'Address not available' && 
                           !enhancedDriver.address.includes('not available') &&
                           enhancedDriver.address !== enhancedDriver.formattedCoordinates && (
                            <div className="flex items-start gap-2 mb-2">
                              <span className="text-orange-500 mt-0.5">📍</span>
                              <Typography variant="small" className="text-gray-600 flex-1 leading-tight">
                                {enhancedDriver.address}
                              </Typography>
                            </div>
                          )}
                          
                          {/* Coordinates */}
                          {enhancedDriver.lastKnownLocation && (
                            <Typography variant="small" className="text-gray-400 font-mono text-xs">
                              {enhancedDriver.formattedCoordinates}
                            </Typography>
                          )}
                          
                          {/* Last Updated */}
                          {enhancedDriver.lastKnownLocation?.timestamp && (
                            <Typography variant="small" className="text-gray-400 text-xs mt-1">
                              {t("dashboard.lastUpdated")} {new Date(enhancedDriver.lastKnownLocation.timestamp).toLocaleString()}
                            </Typography>
                          )}
                        </CardBody>
                      </Card>
                    );
                  })}
                </div>
              )
            )}
          </div>
        </div>        {/* Right Map Panel */}
        <div className="flex-1 relative h-full">
          <MapView 
            vehicles={activeTab === "vehicles" ? filteredVehicles : vehicles} 
            drivers={drivers.slice(0, 5)} 
            mapRef={mapRef} 
            activeTab={activeTab}
            showAll={showAll}
            onVehicleMarkerReady={handleVehicleMarkersReady}
            onDriverMarkerReady={handleDriverMarkersReady}
            historyData={vehicleHistoryData}
            onHistoryDisplayed={handleHistoryDisplayed}
            autoStartReplay={shouldAutoStartReplay}
            onReplayStarted={() => setShouldAutoStartReplay(false)}
            activeFilter={activeFilter} // <-- Add this line
          />
        </div>
      </div>

      {/* Vehicle History Modal */}
      <VehicleHistoryModal
        open={historyModalOpen}
        onClose={handleHistoryModalClose}
        onShowHistory={handleShowHistoryOnMap}
        onReplayRoute={handleReplayRoute}
        selectedVehicle={selectedVehicleForHistory}
      />
    </div>
  );
}
import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
  Button,
  Input,
  Typography,
  Card,
  CardBody,
  Chip,
  Spinner,
} from "@material-tailwind/react";
import { XMarkIcon, ClockIcon, MapPinIcon } from "@heroicons/react/24/outline";
import { API_BASE_URL } from "../services/api";
export default function VehicleHistoryModal({ 
  open, 
  onClose, 
  onShowHistory, 
  onReplayRoute,
  selectedVehicle = null 
}) {
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleNumber, setSelectedVehicleNumber] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [startTime, setStartTime] = useState("00:00");
  const [endTime, setEndTime] = useState("23:59");
  const [loading, setLoading] = useState(false);
  const [vehiclesLoading, setVehiclesLoading] = useState(false);
  const [historyData, setHistoryData] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false); // New loading state for route processing
  const [error, setError] = useState(null);
  // Add these state variables
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [allRouteData, setAllRouteData] = useState([]);

  // Set default dates (last 24 hours)
  useEffect(() => {
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    
    setEndDate(now.toISOString().split('T')[0]);
    setStartDate(yesterday.toISOString().split('T')[0]);
  }, []);

  // Fetch available vehicles
  useEffect(() => {
    if (open) {
      fetchVehicles();
    }
  }, [open]);

  // Set selected vehicle if passed as prop
  useEffect(() => {
    if (selectedVehicle && open) {
      setSelectedVehicleNumber(selectedVehicle);
    }
  }, [selectedVehicle, open]);

  const fetchVehicles = async () => {
    setVehiclesLoading(true);
    console.log("🚀 Starting to fetch vehicles...");
    
    try {
      // Try the vehicle-numbers endpoint first
      console.log("📡 Trying vehicle-numbers endpoint...");
      const response = await fetch(`${API_BASE_URL}/vehicle-numbers`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
        },
      });
      const data = await response.json();
      
      console.log("📊 Vehicle-numbers response:", data);
      
      if (data.success && data.data && data.data.length > 0) {
        console.log("✅ Got vehicles from vehicle-numbers:", data.data);
        setVehicles(data.data);
      } else {
        // Fallback to live location endpoint
        console.log("⚠️ Falling back to live location endpoint for vehicles");
        const liveLocationResponse = await fetch(`${API_BASE_URL}/live-locations`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
          },
        });
        const liveLocationData = await liveLocationResponse.json();
        
        console.log("📊 Live location response:", liveLocationData);
        
        if (Array.isArray(liveLocationData)) {
          const vehicleNumbers = liveLocationData.map(vehicle => vehicle.vehicleNumber).filter(Boolean);
          const uniqueVehicleNumbers = [...new Set(vehicleNumbers)].sort();
          console.log("✅ Got vehicles from live location:", uniqueVehicleNumbers);
          setVehicles(uniqueVehicleNumbers);
        } else {
          console.error("❌ Failed to fetch vehicles from both endpoints");
          setVehicles([]);
        }
      }
    } catch (error) {
      console.error("❌ Error fetching vehicles:", error);
      // Try fallback endpoint
      try {
        console.log("🔄 Attempting fallback...");
        const { API_BASE_URL } = await import('../services/api');
        const liveLocationResponse = await fetch(`${API_BASE_URL}/get-live-location`);
        const liveLocationData = await liveLocationResponse.json();
        
        if (Array.isArray(liveLocationData)) {
          const vehicleNumbers = liveLocationData.map(vehicle => vehicle.vehicleNumber).filter(Boolean);
          const uniqueVehicleNumbers = [...new Set(vehicleNumbers)].sort();
          console.log("✅ Fallback successful:", uniqueVehicleNumbers);
          setVehicles(uniqueVehicleNumbers);
        } else {
          console.log("❌ Fallback failed");
          setVehicles([]);
        }
      } catch (fallbackError) {
        console.error("❌ Fallback also failed:", fallbackError);
        setVehicles([]);
      }
    } finally {
      setVehiclesLoading(false);
      console.log("🏁 Vehicle fetching completed");
    }
  };

  // Modify fetchVehicleHistory to support pagination
  const fetchVehicleHistory = async (page = 1, isLoadMore = false) => {
    if (!selectedVehicleNumber) return;
    
    setLoading(true);
    try {
      const startDateTime = `${startDate}T${startTime}`;
      const endDateTime = `${endDate}T${endTime}`;
      
      const response = await fetch(
        `/api/vehicle-history?vehicleNumber=${selectedVehicleNumber}&startDate=${startDateTime}&endDate=${endDateTime}&page=${page}&limit=1000`
      );
      
      const data = await response.json();
      
      if (data.success) {
        if (isLoadMore) {
          setAllRouteData(prev => [...prev, ...data.data.locations]);
        } else {
          setAllRouteData(data.data.locations);
        }
        
        setHasMore(data.data.locations.length === 1000);
        setHistoryData({
          ...data.data,
          locations: isLoadMore ? [...allRouteData, ...data.data.locations] : data.data.locations
        });
      }
    } catch (error) {
      setError("Failed to fetch vehicle history");
    } finally {
      setLoading(false);
    }
  };

  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const handleClose = () => {
    setHistoryData(null);
    onClose();
  };

  const handleViewOnMap = async () => {
    if (!historyData) return;
    
    setRouteLoading(true);
    try {
      // Process route data in chunks
      const chunkSize = 100;
      const locations = historyData.locations;
      const chunks = [];
      
      // Split locations into smaller chunks
      for (let i = 0; i < locations.length; i += chunkSize) {
        chunks.push(locations.slice(i, i + chunkSize));
      }
      
      // Process chunks sequentially and update UI progressively
      const processedLocations = [];
      for (const chunk of chunks) {
        const processed = await processRouteChunk(chunk);
        processedLocations.push(...processed);
        
        // Update map view progressively
        onShowHistory({
          ...historyData,
          locations: processedLocations
        });
      }
    } catch (error) {
      setError('Failed to process route');
    } finally {
      setRouteLoading(false);
    }
  };

  const processRouteChunk = async (locations) => {
    // Implement route simplification if needed
    return locations.map(loc => ({
      ...loc,
      // Add any optimization logic here
    }));
  };

  const handleReplayRoute = () => {
    console.log('handleReplayRoute called, historyData:', historyData);
    if (historyData && onReplayRoute) {
      console.log('Calling onReplayRoute with data to start replay');
      onReplayRoute(historyData);
    } else {
      console.log('No history data available to replay or no onReplayRoute handler');
    }
  };

  const quickDateFilters = [
    { label: "Last 24 Hours", days: 1 },
    { label: "Last 3 Days", days: 3 },
    { label: "Last Week", days: 7 },
    { label: "Last Month", days: 30 },
  ];

  const setQuickFilter = (days) => {
    const now = new Date();
    const past = new Date(now);
    past.setDate(past.getDate() - days);
    
    setEndDate(now.toISOString().split('T')[0]);
    setStartDate(past.toISOString().split('T')[0]);
    setStartTime("00:00");
    setEndTime("23:59");
  };

  return (
    <Dialog open={open} handler={handleClose} size="lg" className="max-h-[90vh] overflow-y-auto">
      <DialogHeader className="flex items-center justify-between">
        <Typography variant="h5" color="blue-gray">
          Vehicle Route History
        </Typography>
        <Button
          variant="text"
          color="blue-gray"
          onClick={handleClose}
          className="p-2"
        >
          <XMarkIcon className="h-5 w-5" />
        </Button>
      </DialogHeader>
      
      <DialogBody className="space-y-6">
        {/* Vehicle Selection */}
        <div>
          <Typography variant="h6" color="blue-gray" className="mb-2">
            Select Vehicle
          </Typography>
          {vehiclesLoading ? (
            <div className="flex items-center gap-2 p-3 border rounded-lg">
              <Spinner className="h-4 w-4" />
              <Typography variant="small" color="gray">
                Loading vehicles...
              </Typography>
            </div>
          ) : vehicles.length === 0 ? (
            <div className="p-3 border rounded-lg bg-red-50">
              <Typography variant="small" color="red">
                No vehicles found. Please try refreshing the page.
              </Typography>
            </div>
          ) : (
            <div className="w-full">
              <select
                value={selectedVehicleNumber}
                onChange={(e) => setSelectedVehicleNumber(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Choose Vehicle</option>
                {vehicles.map((vehicleNumber) => (
                  <option key={vehicleNumber} value={vehicleNumber}>
                    {vehicleNumber}
                  </option>
                ))}
              </select>
            </div>
          )}
          
          {/* Debug info */}
          {!vehiclesLoading && (
            <div className="flex items-center justify-between mt-1">
              <Typography variant="small" color="gray">
                {vehicles.length} vehicle(s) available
                {vehicles.length > 0 && (
                  <span className="ml-2 text-blue-600">
                    [{vehicles.slice(0, 3).join(", ")}{vehicles.length > 3 ? "..." : ""}]
                  </span>
                )}
              </Typography>
              <Button
                size="sm"
                variant="text"
                color="blue"
                onClick={fetchVehicles}
                className="px-2 py-1 text-xs"
              >
                🔄 Refresh
              </Button>
            </div>
          )}
          
          {/* Debug section - show current selection */}
          {selectedVehicleNumber && (
            <div className="mt-2 p-2 bg-blue-50 rounded">
              <Typography variant="small" color="blue">
                Selected: {selectedVehicleNumber}
              </Typography>
            </div>
          )}
        </div>

        {/* Quick Date Filters */}
        <div>
          <Typography variant="h6" color="blue-gray" className="mb-2">
            Quick Filters
          </Typography>
          <div className="flex flex-wrap gap-2">
            {quickDateFilters.map((filter) => (
              <Button
                key={filter.days}
                size="sm"
                variant="outlined"
                color="blue"
                onClick={() => setQuickFilter(filter.days)}
              >
                {filter.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Date & Time Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Typography variant="h6" color="blue-gray" className="mb-2">
              Start Date & Time
            </Typography>
            <div className="space-y-2">
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                label="Start Date"
              />
              <Input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                label="Start Time"
              />
            </div>
          </div>
          
          <div>
            <Typography variant="h6" color="blue-gray" className="mb-2">
              End Date & Time
            </Typography>
            <div className="space-y-2">
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                label="End Date"
              />
              <Input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                label="End Time"
              />
            </div>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <Typography color="red" className="text-sm flex items-center gap-2">
              ⚠️ {error}
            </Typography>
          </div>
        )}

        {/* Route Processing Indicator */}
        {routeLoading && (
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <Typography color="blue" className="text-sm flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              Processing professional route with Google Directions API...
            </Typography>
          </div>
        )}

        {/* History Summary */}
        {historyData && (
          <Card className="border-2 border-green-200 bg-green-50">
            <CardBody>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <Typography variant="h6" color="green" className="font-bold">
                  ✅ Professional Route Data Loaded!
                </Typography>
              </div>
              
              <div className="mb-2 p-2 bg-gradient-to-r from-blue-50 to-green-50 rounded border border-blue-200">
                <Typography variant="small" color="blue-gray" className="font-medium">
                  🚗 Using Google Directions API for professional route visualization
                </Typography>
                <Typography variant="small" color="gray">
                  Routes follow actual roads instead of straight lines
                </Typography>
              </div>
              
              <Typography variant="h6" color="blue-gray" className="mb-4">
                Route Summary for {historyData.vehicleNumber}
              </Typography>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="text-center">
                  <Typography color="blue-gray" className="font-semibold">
                    {historyData.totalPoints}
                  </Typography>
                  <Typography variant="small" color="gray">
                    Total Points
                  </Typography>
                </div>
                
                <div className="text-center">
                  <Typography color="blue-gray" className="font-semibold">
                    {historyData.stoppages.length}
                  </Typography>
                  <Typography variant="small" color="gray">
                    Stoppages
                  </Typography>
                </div>
                
                <div className="text-center">
                  <Typography color="blue-gray" className="font-semibold">
                    {historyData.summary.startTime ? formatDate(historyData.summary.startTime) : 'N/A'}
                  </Typography>
                  <Typography variant="small" color="gray">
                    Start Time
                  </Typography>
                </div>
                
                <div className="text-center">
                  <Typography color="blue-gray" className="font-semibold">
                    {historyData.summary.endTime ? formatDate(historyData.summary.endTime) : 'N/A'}
                  </Typography>
                  <Typography variant="small" color="gray">
                    End Time
                  </Typography>
                </div>
              </div>

              {/* Stoppages List */}
              {historyData.stoppages.length > 0 && (
                <div>
                  <Typography variant="h6" color="blue-gray" className="mb-3 flex items-center gap-2">
                    <MapPinIcon className="h-5 w-5" />
                    Stoppages
                  </Typography>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {historyData.stoppages.map((stoppage, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex-1">
                          <Typography variant="small" color="blue-gray" className="font-medium">
                            {stoppage.location.address}
                          </Typography>
                          <Typography variant="small" color="gray">
                            {formatDate(stoppage.startTime)} - {formatDate(stoppage.endTime)}
                          </Typography>
                        </div>
                        <Chip
                          value={formatDuration(stoppage.duration)}
                          color="red"
                          size="sm"
                          icon={<ClockIcon className="h-3 w-3" />}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        )}
      </DialogBody>
      
      <DialogFooter className="space-x-2">
        <Button variant="text" color="red" onClick={handleClose}>
          Close
        </Button>
        
        {!historyData ? (
          <Button
            color="blue"
            onClick={fetchVehicleHistory}
            disabled={loading || !selectedVehicleNumber}
            className="flex items-center gap-2"
          >
            {loading && <Spinner className="h-4 w-4" />}
            {loading ? "Loading..." : "Show Route History"}
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button
              variant="outlined"
              color="blue"
              onClick={fetchVehicleHistory}
              disabled={loading || !selectedVehicleNumber}
              className="flex items-center gap-2"
            >
              🔄 Refresh Data
            </Button>
            <Button
              color="green"
              onClick={handleViewOnMap}
              disabled={routeLoading}
              className="flex items-center gap-2"
            >
              {routeLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Processing Route...
                </>
              ) : (
                "📍 View Professional Route"
              )}
            </Button>
            <Button
              color="purple"
              onClick={handleReplayRoute}
              className="flex items-center gap-2"
            >
              ▶️ Replay Route
            </Button>
          </div>
        )}
      </DialogFooter>
    </Dialog>
  );
}

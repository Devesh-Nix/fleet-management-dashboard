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
import { fetchGoogleSheetsData, fetchFilteredGoogleSheetsData } from "../services/googleSheetsService";

// Google Sheets URL - Vehicle data sheet (updated link)
const GOOGLE_SHEETS_URL = "https://docs.google.com/spreadsheets/d/19XrvovLDJsG7sip2Xx8K8ldBuu038scHyCBkyO91ebE/edit?gid=0#gid=0";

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

  const fetchVehicleHistory = async () => {
    if (!selectedVehicleNumber) {
      alert("Please select a vehicle");
      return;
    }

    setLoading(true);
    try {
      // Fetch route history exclusively from Google Sheets
      console.log('� Fetching route history exclusively from Google Sheets...');
      console.log('🎯 Vehicle:', selectedVehicleNumber);
      console.log('📅 Date range:', startDate, 'to', endDate);
      
      const sheetsHistoryData = await createHistoryFromGoogleSheets(selectedVehicleNumber, startDate, endDate);
      
      if (sheetsHistoryData) {
        console.log('✅ Successfully created route history from Google Sheets');
        setHistoryData(sheetsHistoryData);
        console.log('📋 Route history data loaded for user display');
      } else {
        throw new Error(`No trip data found in Google Sheets for vehicle ${selectedVehicleNumber} in the selected date range`);
      }
    } catch (error) {
      console.error("❌ Error fetching route history from Google Sheets:", error);
      alert(`Failed to fetch route history: ${error.message}`);
      setHistoryData(null);
    } finally {
      setLoading(false);
    }
  };

  // Function to create route history exclusively from Google Sheets data
  const createHistoryFromGoogleSheets = async (vehicleNumber, startDateStr, endDateStr) => {
    try {
      console.log('🔄 Creating route history from Google Sheets data...');
      
      // Fetch ALL columns from Google Sheets
      const { headers, data } = await fetchGoogleSheetsData(GOOGLE_SHEETS_URL);
      
      console.log('📊 Fetching trip data from Google Sheets...');
      const headerLower = headers.map(h => (h || '').toString().toLowerCase().trim());
      
      // Find all relevant column indices
      let endDateIndex = headerLower.indexOf('end date');
      let vehicleNumberIndex = headerLower.indexOf('vehicle number');
      let distanceIndex = headerLower.indexOf('distance');
      let startLocationIndex = headerLower.indexOf('start location');
      let endLocationIndex = headerLower.indexOf('end location');
      let startLatIndex = headerLower.indexOf('start location latitude');
      let startLngIndex = headerLower.indexOf('start location longitude');
      let endLatIndex = headerLower.indexOf('end location latitude');
      let endLngIndex = headerLower.indexOf('end location longitude');
      let statusIndex = headerLower.indexOf('status');
      let durationIndex = headerLower.indexOf('duration');

      // Find checkpoint columns dynamically
      const checkpointIndices = [];
      headerLower.forEach((header, index) => {
        if (header.startsWith('checkpoint')) {
          checkpointIndices.push({
            index: index,
            name: headers[index],
            key: header
          });
        }
      });

      console.log('📍 Found column indices:', {
        endDate: endDateIndex,
        vehicleNumber: vehicleNumberIndex,
        distance: distanceIndex,
        startLocation: startLocationIndex,
        endLocation: endLocationIndex,
        startLat: startLatIndex,
        startLng: startLngIndex,
        endLat: endLatIndex,
        endLng: endLngIndex,
        status: statusIndex,
        duration: durationIndex,
        checkpoints: checkpointIndices
      });

      if (endDateIndex === -1 || vehicleNumberIndex === -1) {
        console.warn('❌ Required columns not found');
        return null;
      }

      // Parse date range
      const startDateObj = new Date(startDateStr + 'T00:00:00');
      const endDateObj = new Date(endDateStr + 'T23:59:59');

      // Find matching trips
      const matchingTrips = [];
      let totalDistance = 0;
      let totalDuration = 0; // Add total duration calculation

      data.forEach((row, index) => {
        const rowVehicleNumber = (row[vehicleNumberIndex] || '').toString().trim();
        const rowEndDate = row[endDateIndex];

        // Match vehicle number
        const normalizedRowVehicle = rowVehicleNumber.toLowerCase().replace(/\s+/g, '');
        const normalizedSearchVehicle = vehicleNumber.toLowerCase().replace(/\s+/g, '');
        
        if (normalizedRowVehicle !== normalizedSearchVehicle) {
          return;
        }

        // Parse date
        let rowDate;
        try {
          const dateStr = (rowEndDate || '').toString().trim();
          
          if (dateStr.includes('/')) {
            const parts = dateStr.split(',')[0].split('/');
            if (parts.length === 3) {
              const day = parseInt(parts[0]);
              const month = parseInt(parts[1]) - 1;
              const year = parseInt(parts[2]);
              rowDate = new Date(year, month, day);
            }
          } else if (!isNaN(dateStr) && parseFloat(dateStr) > 25569) {
            const excelDate = parseFloat(dateStr);
            rowDate = new Date(Math.round((excelDate - 25569) * 86400 * 1000));
          } else {
            rowDate = new Date(dateStr);
          }

          if (!rowDate || isNaN(rowDate.getTime())) {
            return;
          }

          rowDate.setHours(0, 0, 0, 0);
          const compareStart = new Date(startDateObj);
          compareStart.setHours(0, 0, 0, 0);
          const compareEnd = new Date(endDateObj);
          compareEnd.setHours(23, 59, 59, 999);

          if (rowDate >= compareStart && rowDate <= compareEnd) {
            // Parse distance
            const distanceStr = (row[distanceIndex] || '').toString().trim();
            const distanceValue = parseFloat(distanceStr.replace(/[^0-9.]/g, ''));
            
            if (!isNaN(distanceValue) && distanceValue > 0) {
              totalDistance += distanceValue;
            }

            // Parse duration and add to total
            const durationStr = (row[durationIndex] || '').toString().trim();
            let durationValue = 0;
            
            // Handle different duration formats (e.g., "5:30HRS", "2:15", "3.5", "180 minutes")
            if (durationStr) {
              // Remove non-numeric characters except : and .
              let cleanDuration = durationStr.replace(/[^0-9:.]/g, '');
              
              if (cleanDuration.includes(':')) {
                // Handle "HH:MM" format
                const parts = cleanDuration.split(':');
                if (parts.length >= 2) {
                  const hours = parseFloat(parts[0]) || 0;
                  const minutes = parseFloat(parts[1]) || 0;
                  durationValue = hours + (minutes / 60); // Convert to hours
                }
              } else if (cleanDuration) {
                // Handle decimal hours or minutes
                const numValue = parseFloat(cleanDuration);
                if (!isNaN(numValue)) {
                  // Assume it's in hours if value is reasonable, otherwise minutes
                  durationValue = numValue > 24 ? numValue / 60 : numValue;
                }
              }
              
              if (!isNaN(durationValue) && durationValue > 0) {
                totalDuration += durationValue;
              }
            }

            // Parse checkpoints
            const checkpoints = [];
            checkpointIndices.forEach(checkpoint => {
              const checkpointData = (row[checkpoint.index] || '').toString().trim();
              if (checkpointData) {
                // Parse "lat,lng" format
                const coords = checkpointData.split(',');
                if (coords.length === 2) {
                  const lat = parseFloat(coords[0].trim());
                  const lng = parseFloat(coords[1].trim());
                  if (!isNaN(lat) && !isNaN(lng)) {
                    checkpoints.push({
                      name: checkpoint.name,
                      lat: lat,
                      lng: lng,
                      order: checkpoints.length + 1
                    });
                  }
                }
              }
            });

            // Create trip data
            const trip = {
              date: rowDate,
              distance: distanceValue || 0,
              startLocation: row[startLocationIndex] || 'Unknown',
              endLocation: row[endLocationIndex] || 'Unknown',
              startLat: parseFloat(row[startLatIndex]) || null,
              startLng: parseFloat(row[startLngIndex]) || null,
              endLat: parseFloat(row[endLatIndex]) || null,
              endLng: parseFloat(row[endLngIndex]) || null,
              status: row[statusIndex] || 'Unknown',
              duration: row[durationIndex] || 'Unknown',
              durationValue: durationValue, // Store parsed duration value
              checkpoints: checkpoints
            };

            matchingTrips.push(trip);
            console.log(`✅ Found trip ${matchingTrips.length}:`, {
              date: rowDate.toLocaleDateString(),
              from: trip.startLocation,
              to: trip.endLocation,
              distance: distanceValue + ' km',
              checkpoints: checkpoints.length > 0 ? checkpoints.map(cp => `${cp.name}: ${cp.lat},${cp.lng}`).join(' | ') : 'None'
            });
          }
        } catch (error) {
          console.warn(`⚠️ Error parsing row ${index}:`, error);
        }
      });

      if (matchingTrips.length === 0) {
        console.log('❌ No matching trips found in Google Sheets');
        return null;
      }

      console.log(`🎯 Found ${matchingTrips.length} trips with total distance: ${totalDistance.toFixed(2)} km and total duration: ${totalDuration.toFixed(2)} hours`);

      // Create synthetic GPS locations from trip data including checkpoints
      const locations = [];
      const stoppages = [];
      const checkpointMarkers = []; // Store checkpoint info for later use
      let locationId = 1;

      matchingTrips.forEach((trip, tripIndex) => {
        const baseTime = trip.date.getTime() + (tripIndex * 4 * 60 * 60 * 1000); // 4 hours apart between trips
        let currentTime = baseTime;
        const timeIncrement = 30 * 60 * 1000; // 30 minutes between each point

        // Add start location
        if (trip.startLat && trip.startLng) {
          locations.push({
            lat: trip.startLat,
            lng: trip.startLng,
            timestamp: new Date(currentTime).toISOString(),
            locationAt: trip.startLocation,
            speed: 0,
            id: locationId++,
            isStartPoint: true
          });
          currentTime += timeIncrement;
        }

        // Add checkpoints in order
        if (trip.checkpoints && trip.checkpoints.length > 0) {
          trip.checkpoints.forEach((checkpoint, checkpointIndex) => {
            locations.push({
              lat: checkpoint.lat,
              lng: checkpoint.lng,
              timestamp: new Date(currentTime).toISOString(),
              locationAt: `Checkpoint ${checkpoint.order} (${checkpoint.name})`,
              speed: 0,
              id: locationId++,
              isCheckpoint: true,
              checkpointName: checkpoint.name,
              checkpointOrder: checkpoint.order
            });
            
            // Store checkpoint marker info
            checkpointMarkers.push({
              ...checkpoint,
              tripIndex: tripIndex,
              timestamp: new Date(currentTime).toISOString()
            });
            
            currentTime += timeIncrement;
          });
        }

        // Add end location
        if (trip.endLat && trip.endLng) {
          locations.push({
            lat: trip.endLat,
            lng: trip.endLng,
            timestamp: new Date(currentTime).toISOString(),
            locationAt: trip.endLocation,
            speed: 0,
            id: locationId++,
            isEndPoint: true
          });
          currentTime += timeIncrement;
        }
      });

      // Total distance is now stored in the history data structure below

      // Create history data structure similar to what comes from API
      const historyData = {
        vehicleNumber: vehicleNumber,
        locations: locations,
        stoppages: stoppages,
        checkpoints: checkpointMarkers, // Add checkpoint information
        totalPoints: locations.length,
        summary: {
          startTime: locations.length > 0 ? locations[0].timestamp : null,
          endTime: locations.length > 0 ? locations[locations.length - 1].timestamp : null,
          totalDistance: totalDistance,
          totalCheckpoints: checkpointMarkers.length,
          totalTrips: matchingTrips.length
        },
        totalDistanceFromSheets: totalDistance,
        totalDurationFromSheets: totalDuration, // Add total duration from sheets
        dataSource: 'google-sheets', // Flag to indicate data source
        trips: matchingTrips // Store original trip data for reference
      };

      console.log('📋 Created synthetic history data:', {
        vehicle: historyData.vehicleNumber,
        totalLocations: historyData.totalPoints,
        totalCheckpoints: historyData.summary.totalCheckpoints,
        totalTrips: historyData.summary.totalTrips,
        totalDistance: historyData.summary.totalDistance + ' km',
        timeRange: `${historyData.summary.startTime} to ${historyData.summary.endTime}`
      });
      
      if (checkpointMarkers.length > 0) {
        console.log('🎯 Checkpoint Summary:', checkpointMarkers.map(cp => `${cp.name}: ${cp.lat},${cp.lng}`));
      }
      
      return historyData;

    } catch (error) {
      console.error('❌ Error creating history from Google Sheets:', error);
      return null;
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
    console.log('handleViewOnMap called, historyData:', historyData);
    console.log('onShowHistory function:', onShowHistory);
    
    if (historyData) {
      setRouteLoading(true);
      setError(null);
      
      try {
        console.log('Processing route from Google Sheets data...');
        // Add small delay for user feedback
        await new Promise(resolve => setTimeout(resolve, 500));
        
        console.log('Calling onShowHistory with Google Sheets route data');
        console.log('Total distance from trip reports:', historyData.summary?.totalDistance, 'km');
        onShowHistory(historyData);
        
        // Show success message
        console.log('Route visualization from Google Sheets initiated successfully');
      } catch (error) {
        console.error('Error processing route:', error);
        setError('Failed to process route. Please try again.');
      } finally {
        setRouteLoading(false);
      }
    } else {
      console.log('No history data available to show on map');
      setError('No route data available for visualization');
    }
  };

  const handleReplayRoute = () => {
    console.log('handleReplayRoute called, historyData:', historyData);
    if (historyData && onReplayRoute) {
      console.log('Calling onReplayRoute with Google Sheets data to start replay');
      console.log('Route data includes distance:', historyData.summary?.totalDistance, 'km');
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
                  ✅ Route Data Loaded from Trip Reports!
                </Typography>
              </div>
              
              <div className="mb-2 p-2 bg-gradient-to-r from-blue-50 to-green-50 rounded border border-blue-200">
                <Typography variant="small" color="blue-gray" className="font-medium">
                  📊 Using Trip Reports Data (Google Sheets)
                </Typography>
                <Typography variant="small" color="gray">
                  Route created from trip report data with checkpoints and coordinates
                </Typography>
              </div>
              
              <Typography variant="h6" color="blue-gray" className="mb-4">
                Route Summary for {historyData.vehicleNumber}
              </Typography>
              
              {/* Show total distance */}
              {historyData.summary?.totalDistance > 0 && (
                <div className="mb-4 p-3 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg border border-green-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <Typography variant="small" color="blue-gray" className="font-medium">
                        📊 Total Distance
                      </Typography>
                      <Typography variant="small" color="gray" className="text-xs">
                        Based on selected date range from trip reports
                      </Typography>
                    </div>
                    <Typography variant="h5" color="green" className="font-bold">
                      {historyData.summary.totalDistance.toFixed(2)} km
                    </Typography>
                  </div>
                </div>
              )}
              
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
                    {historyData.summary?.totalCheckpoints || 0}
                  </Typography>
                  <Typography variant="small" color="gray">
                    Checkpoints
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

              {/* Checkpoints List */}
              {historyData.checkpoints && historyData.checkpoints.length > 0 && (
                <div className="mb-4">
                  <Typography variant="h6" color="blue-gray" className="mb-3 flex items-center gap-2">
                    🎯 Route Checkpoints
                  </Typography>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {historyData.checkpoints.map((checkpoint, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200"
                      >
                        <div className="flex-1">
                          <Typography variant="small" color="blue-gray" className="font-medium">
                            {checkpoint.name}
                          </Typography>
                          <Typography variant="small" color="gray">
                            📍 {checkpoint.lat.toFixed(6)}, {checkpoint.lng.toFixed(6)}
                          </Typography>
                        </div>
                        <Chip
                          value={`#${checkpoint.order || (index + 1)}`}
                          color="blue"
                          size="sm"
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

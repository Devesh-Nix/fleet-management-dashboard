import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
    Card,
    CardBody,
    Button,
    Select,
    Option,
    Typography,
    Input,
    Spinner,
} from "@material-tailwind/react";
import { GoogleMap, Polygon, DirectionsRenderer, Marker } from "@react-google-maps/api";

// ----- CONSTANTS -----
const CONTAINER_STYLE = {
    width: "100%",
    height: "100%",
    position: "relative",
};

const DEFAULT_CENTER = { lat: 20.5937, lng: 78.9629 };
const DEFAULT_ZOOM = 5;
const DETAIL_ZOOM = 12;

const COLORS = {
    SOURCE: "#28a745",
    DESTINATION: "#FF0000",
    CHECKPOINT: "#0000FF",
};

const POLYGON_OPTIONS = {
    source: {
        strokeColor: COLORS.SOURCE,
        strokeOpacity: 1,
        strokeWeight: 2,
        fillColor: COLORS.SOURCE,
        fillOpacity: 0.2,
    },
    destination: {
        strokeColor: COLORS.DESTINATION,
        strokeOpacity: 1,
        strokeWeight: 2,
        fillColor: COLORS.DESTINATION,
        fillOpacity: 0.2,
    },
    checkpoint: {
        strokeColor: COLORS.CHECKPOINT,
        strokeOpacity: 1,
        strokeWeight: 2,
        fillColor: COLORS.CHECKPOINT,
        fillOpacity: 0.2,
    },
};

const VEHICLE_OPTIONS = {
    LCV: [{ value: "Pickup truck, Light Commercial Vehicles", label: "Pickup truck, Light Commercial Vehicles", mileage: 7 }],
    Bus: [
        { value: "Bus 2 Axles", label: "Bus 2 Axles", mileage: 3 },
        { value: "Bus 3 Axles", label: "Bus 3 Axles", mileage: 3 },
        { value: "Bus 4 Axles", label: "Bus 4 Axles", mileage: 2 }
    ],
    Truck: [
        { value: "Truck 2 Axles", label: "Truck 2 Axles", mileage: 6 },
        { value: "Truck 3 Axles", label: "Truck 3 Axles", mileage: 5 },
        { value: "Truck 4 Axles", label: "Truck 4 Axles", mileage: 4 },
        { value: "Truck 5 Axles", label: "Truck 5 Axles", mileage: 2 },
        { value: "Truck 6 Axles", label: "Truck 6 Axles", mileage: 2 },
        { value: "Truck 7 Axles", label: "Truck 7 Axles", mileage: 2 }
    ],
};

const FUEL_PRICES = { 
    Petrol: 96, 
    Diesel: 90, 
    LNG: 31, 
    CNG: 76, 
    EV: 10 
};

const FUEL_UNITS = {
    Petrol: "₹/L",
    Diesel: "₹/L", 
    LNG: "₹/kg",
    CNG: "₹/kg",
    EV: "₹/kWh"
};

const INITIAL_STATE = {
    vehicleCategory: "Truck",
    fuelType: "Diesel",
};

// Initialize defaults based on initial state
const getInitialVehicleSubtype = () => VEHICLE_OPTIONS[INITIAL_STATE.vehicleCategory][0].value;
const getInitialMileage = () => String(VEHICLE_OPTIONS[INITIAL_STATE.vehicleCategory][0].mileage);
const getInitialFuelPrice = () => String(FUEL_PRICES[INITIAL_STATE.fuelType]);

// ----- UTILITY FUNCTIONS -----
const createVehicleIcon = (color) => 
    `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="${encodeURIComponent(color)}" d="M22 8h-3V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h14c.55 0 1-.45 1-1v-1h3c.55 0 1-.45 1-1V9c0-.55-.45-1-1-1zM4 7h13.99L18 8v8H4V7zm10 4c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM6 11c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>`;

const VEHICLE_ICONS = Object.values(VEHICLE_OPTIONS).flat().reduce((acc, vehicle) => {
    acc[vehicle.value] = createVehicleIcon(vehicle.value.includes('Bus') ? '#4CAF50' : vehicle.value.includes('Pickup') ? '#FFC107' : '#2196F3');
    return acc;
}, {});

const createCircle = (center, radiusInMeters, numPoints = 64) => {
    if (window.google?.maps?.geometry?.spherical?.computeOffset) {
        const centerLatLng = new window.google.maps.LatLng(center.lat, center.lng);
        const points = [];
        for (let i = 0; i <= numPoints; i++) {
            const heading = i * (360 / numPoints);
            const point = window.google.maps.geometry.spherical.computeOffset(centerLatLng, radiusInMeters, heading);
            points.push({ lat: point.lat(), lng: point.lng() });
        }
        return points;
    }
    
    // Fallback calculation
    const earthRadiusInMeters = 6371000;
    const points = [];
    const latRad = center.lat * Math.PI / 180;
    const radiusLat = (radiusInMeters / earthRadiusInMeters) * 180 / Math.PI;
    const radiusLng = (radiusInMeters / (earthRadiusInMeters * Math.cos(latRad))) * 180 / Math.PI;
    
    for (let i = 0; i <= numPoints; i++) {
        const angle = (i * 360) / numPoints;
        const radians = (Math.PI / 180) * angle;
        points.push({ 
            lat: center.lat + radiusLat * Math.sin(radians), 
            lng: center.lng + radiusLng * Math.cos(radians) 
        });
    }
    return points;
};

const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
};

const formatDistance = (meters) => `${(meters / 1000).toFixed(2)} km`;

const calculateTripCost = (distanceKm, mileage, fuelPrice) => {
    const cost = (distanceKm / parseFloat(mileage)) * parseFloat(fuelPrice);
    return !isNaN(cost) && cost > 0 ? `₹${cost.toFixed(2)}` : null;
};

// ----- CUSTOM HOOKS -----
const useGeofences = (token) => {
    const [geofences, setGeofences] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchGeofences = async () => {
            setIsLoading(true);
            setError("");
            
            try {
                const response = await fetch("https://api.veyza.in/veyza-api/v0/geofences", {
                    headers: { "Authorization": token ? `Bearer ${token}` : "" },
                });
                
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                
                const data = await response.json();
                const formatted = data.map((gf) => ({
                    _id: String(gf._id),
                    name: String(gf.name || gf.group_name || "Unnamed Geofence"),
                    lat: Number(gf.lat),
                    lng: Number(gf.long),
                    radius: Number(gf.radius),
                }));
                
                setGeofences(formatted);
            } catch (err) {
                console.error("Error fetching geofences:", err);
                setError("Failed to load geofences. Please refresh.");
            } finally {
                setIsLoading(false);
            }
        };

        fetchGeofences();
    }, [token]);

    return { geofences, isLoading, error };
};

const useMapMarkers = () => {
    const [markerIcons, setMarkerIcons] = useState({ green: null, red: null, blue: null });

    useEffect(() => {
        if (window.google?.maps) {
            const createIcon = (fillColor) => ({
                url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 6.5 12 6.5s2.5 1.12 2.5 2.5S13.38 11.5 12 11.5z" fill="${fillColor}"/></svg>`)}`,
                scaledSize: new window.google.maps.Size(36, 36),
                anchor: new window.google.maps.Point(18, 36),
            });

            setMarkerIcons({
                green: createIcon(COLORS.SOURCE),
                red: createIcon(COLORS.DESTINATION),
                blue: createIcon(COLORS.CHECKPOINT),
            });
        }
    }, []);

    return markerIcons;
};

// ----- MAIN COMPONENT -----
export default function RouteOptimization() {
    const token = localStorage.getItem("authToken");
    const { geofences, isLoading: isGeofenceLoading, error: geofenceError } = useGeofences(token);
    const markerIcons = useMapMarkers();
    const mapRef = useRef(null);

    // Location state
    const [locations, setLocations] = useState({
        source: "",
        destination: "RETURN_TO_SOURCE",
        checkpoint1: "",
        checkpoint2: "",
        checkpoint3: "",
    });

    // Vehicle and fuel state
    const [vehicleConfig, setVehicleConfig] = useState({
        category: INITIAL_STATE.vehicleCategory,
        subtype: getInitialVehicleSubtype(),
        mileage: getInitialMileage(),
        fuelType: INITIAL_STATE.fuelType,
        fuelPrice: getInitialFuelPrice(),
    });

    // Results state
    const [results, setResults] = useState({
        directionsResponse: null,
        distance: null,
        duration: null,
        cost: null,
    });

    // UI state
    const [isCalculating, setIsCalculating] = useState(false);
    const [error, setError] = useState("");

    // Selected geofences (memoized)
    const selectedGeofences = useMemo(() => {
        const findGeofence = (id) => geofences.find(g => g._id === id) || null;
        return {
            source: findGeofence(locations.source),
            destination: locations.destination === "RETURN_TO_SOURCE" 
                ? findGeofence(locations.source) 
                : findGeofence(locations.destination),
            checkpoint1: findGeofence(locations.checkpoint1),
            checkpoint2: findGeofence(locations.checkpoint2),
            checkpoint3: findGeofence(locations.checkpoint3),
        };
    }, [geofences, locations]);

    // Dropdown options (memoized)
    const dropdownOptions = useMemo(() => {
        const { source, destination, checkpoint1, checkpoint2 } = locations;
        return {
            destination: geofences.filter(gf => gf._id !== source),
            checkpoint1: geofences.filter(gf => ![source, destination].includes(gf._id)),
            checkpoint2: geofences.filter(gf => ![source, destination, checkpoint1].includes(gf._id)),
            checkpoint3: geofences.filter(gf => ![source, destination, checkpoint1, checkpoint2].includes(gf._id)),
        };
    }, [geofences, locations]);

    // Clear results
    const clearResults = useCallback(() => {
        setResults({
            directionsResponse: null,
            distance: null,
            duration: null,
            cost: null,
        });
        setError("");
    }, []);

    // Location change handler
    const handleLocationChange = useCallback((field, value) => {
        setLocations(prev => ({ ...prev, [field]: value || "" }));
        clearResults();
        
        const geofence = geofences.find(g => g._id === value);
        if (mapRef.current && geofence) {
            mapRef.current.panTo({ lat: geofence.lat, lng: geofence.lng });
            mapRef.current.setZoom(DETAIL_ZOOM);
        }
    }, [geofences, clearResults]);

    // Vehicle configuration handlers
    const handleVehicleCategoryChange = useCallback((value) => {
        const options = VEHICLE_OPTIONS[value] || [];
        const firstOption = options[0];
        
        setVehicleConfig(prev => ({
            ...prev,
            category: value,
            subtype: firstOption?.value || "",
            mileage: firstOption ? String(firstOption.mileage) : "",
        }));
        clearResults();
    }, [clearResults]);

    const handleVehicleSubtypeChange = useCallback((value) => {
        const selected = VEHICLE_OPTIONS[vehicleConfig.category]?.find(opt => opt.value === value);
        setVehicleConfig(prev => ({
            ...prev,
            subtype: value,
            mileage: selected ? String(selected.mileage) : prev.mileage,
        }));
        clearResults();
    }, [vehicleConfig.category, clearResults]);

    const handleFuelTypeChange = useCallback((value) => {
        setVehicleConfig(prev => ({
            ...prev,
            fuelType: value,
            fuelPrice: String(FUEL_PRICES[value]),
        }));
        clearResults();
    }, [clearResults]);

    const handleConfigChange = useCallback((field, value) => {
        setVehicleConfig(prev => ({ ...prev, [field]: value }));
        clearResults();
    }, [clearResults]);

    // Reset handler
    const handleReset = useCallback(() => {
        setLocations({
            source: "",
            destination: "RETURN_TO_SOURCE",
            checkpoint1: "",
            checkpoint2: "",
            checkpoint3: "",
        });
        
        setVehicleConfig({
            category: INITIAL_STATE.vehicleCategory,
            subtype: getInitialVehicleSubtype(),
            mileage: getInitialMileage(),
            fuelType: INITIAL_STATE.fuelType,
            fuelPrice: getInitialFuelPrice(),
        });
        
        clearResults();
        
        if (mapRef.current) {
            mapRef.current.panTo(DEFAULT_CENTER);
            mapRef.current.setZoom(DEFAULT_ZOOM);
        }
    }, [clearResults]);

    // Route calculation
    const handleCalculateRoute = useCallback(async () => {
        clearResults();
        
        if (!locations.source) {
            setError("Please select a Source Geofence.");
            return;
        }

        const finalDestinationId = locations.destination === "RETURN_TO_SOURCE" 
            ? locations.source 
            : locations.destination;
            
        if (!finalDestinationId) {
            setError("Please select a Destination or 'Return to Source'.");
            return;
        }

        const { source, destination } = selectedGeofences;
        if (!source || !destination) {
            setError("Could not find selected source or destination.");
            return;
        }

        const waypoints = [
            selectedGeofences.checkpoint1,
            selectedGeofences.checkpoint2,
            selectedGeofences.checkpoint3
        ]
            .filter(Boolean)
            .map(wp => ({ location: { lat: wp.lat, lng: wp.lng } }));

        setIsCalculating(true);

        const directionsService = new window.google.maps.DirectionsService();
        directionsService.route({
            origin: { lat: source.lat, lng: source.lng },
            destination: { lat: destination.lat, lng: destination.lng },
            waypoints,
            travelMode: window.google.maps.TravelMode.DRIVING,
            optimizeWaypoints: true,
        }, async (response, status) => {
            setIsCalculating(false);
            
            if (status === "OK") {
                const route = response.routes[0];
                const totalDistance = route.legs.reduce((sum, leg) => sum + leg.distance.value, 0);
                const totalDuration = route.legs.reduce((sum, leg) => sum + leg.duration.value, 0);
                const distanceKm = totalDistance / 1000;

                const routeResults = {
                    directionsResponse: response,
                    distance: formatDistance(totalDistance),
                    duration: formatDuration(totalDuration),
                    cost: calculateTripCost(distanceKm, vehicleConfig.mileage, vehicleConfig.fuelPrice),
                };

                setResults(routeResults);

                // Save route optimization to backend
                try {
                    const optimizationData = {
                        vehicleCategory: vehicleConfig.category,
                        vehicleType: vehicleConfig.subtype,
                        fuelType: vehicleConfig.fuelType,
                        source: source._id,
                        destination: destination._id,
                        checkpoint1: selectedGeofences.checkpoint1?._id || null,
                        checkpoint2: selectedGeofences.checkpoint2?._id || null,
                        checkpoint3: selectedGeofences.checkpoint3?._id || null,
                        distance: distanceKm,
                        duration: totalDuration,
                        fuelCost: parseFloat(routeResults.cost?.replace('₹', '') || 0)
                    };

                    console.log("Sending optimization data:", optimizationData);

                    const saveResponse = await fetch("https://api.veyza.in/veyza-api/v0/routes/optimize", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": token ? `Bearer ${token}` : "",
                        },
                        body: JSON.stringify(optimizationData),
                    });

                    console.log("Save response status:", saveResponse.status);
                    console.log("Save response headers:", Object.fromEntries(saveResponse.headers));

                    if (saveResponse.ok) {
                        const savedRoute = await saveResponse.json();
                        console.log("Route optimization saved successfully:", savedRoute);
                        // Optional: Show success message to user
                        // You could add a toast notification here
                    } else {
                        const errorText = await saveResponse.text();
                        console.error("Failed to save route optimization:", errorText);
                        console.error("Response status:", saveResponse.status);
                    }
                } catch (saveError) {
                    console.error("Error saving route optimization:", saveError);
                    console.error("Error details:", saveError.message);
                }
            } else {
                setError(`Directions request failed: ${status}`);
            }
        });
    }, [locations, selectedGeofences, vehicleConfig, clearResults, token]);

    // Get current vehicle options
    const currentVehicleOptions = useMemo(() => 
        VEHICLE_OPTIONS[vehicleConfig.category] || [], 
        [vehicleConfig.category]
    );

    // Display error
    const displayError = error || geofenceError;

    return (
        <div className="p-4 font-inter min-h-screen flex flex-col bg-gray-50">
            <Typography variant="h4" className="mb-4 text-gray-800">
                Route Calculator
            </Typography>
            
            <div className="flex flex-col md:flex-row gap-4 flex-grow">
                {/* Control Panel */}
                <Card className="w-full md:w-1/3 rounded-lg shadow-lg">
                    <CardBody className="flex flex-col gap-6 p-6">
                        {/* Vehicle & Fuel Section */}
                        <div>
                            <Typography variant="h6" color="blue-gray" className="mb-4 -mt-2">
                                Vehicle & Fuel
                            </Typography>
                            <div className="flex flex-col gap-4">
                                <Select
                                    variant="outlined"
                                    label="Vehicle Category"
                                    value={vehicleConfig.category}
                                    onChange={handleVehicleCategoryChange}
                                >
                                    {Object.keys(VEHICLE_OPTIONS).map(cat => (
                                        <Option key={cat} value={cat}>{cat}</Option>
                                    ))}
                                </Select>
                                
                                <Select
                                    variant="outlined"
                                    label="Vehicle Type"
                                    value={vehicleConfig.subtype}
                                    onChange={handleVehicleSubtypeChange}
                                    disabled={!vehicleConfig.category}
                                >
                                    {currentVehicleOptions.map(opt => (
                                        <Option key={opt.value} value={opt.value} className="flex items-center gap-2">
                                            <img src={VEHICLE_ICONS[opt.value]} alt="" className="w-6 h-6" />
                                            {opt.label}
                                        </Option>
                                    ))}
                                </Select>
                                
                                <div className="flex flex-col gap-4">
                                    <Input
                                        variant="outlined"
                                        label="Mileage (km/l)"
                                        type="number"
                                        value={vehicleConfig.mileage}
                                        onChange={(e) => handleConfigChange('mileage', e.target.value)}
                                        min="0"
                                    />
                                    
                                    <Select
                                        variant="outlined"
                                        label="Fuel Type"
                                        value={vehicleConfig.fuelType}
                                        onChange={handleFuelTypeChange}
                                    >
                                        {Object.keys(FUEL_PRICES).map(fuel => (
                                            <Option key={fuel} value={fuel}>{fuel}</Option>
                                        ))}
                                    </Select>
                                </div>
                                
                                <Input
                                    variant="outlined"
                                    label={`Fuel Price (${FUEL_PRICES[vehicleConfig.fuelType]}${FUEL_UNITS[vehicleConfig.fuelType]})`}
                                    type="number"
                                    value={vehicleConfig.fuelPrice}
                                    onChange={(e) => handleConfigChange('fuelPrice', e.target.value)}
                                    min="0"
                                />
                            </div>
                        </div>

                        <hr className="border-blue-gray-50" />

                        {/* Route Points Section */}
                        <div>
                            <Typography variant="h6" color="blue-gray" className="mb-4">
                                Route Points
                            </Typography>
                            <div className="flex flex-col gap-4">
                                <Select
                                    variant="outlined"
                                    label="Source Geofence"
                                    value={locations.source}
                                    onChange={(value) => handleLocationChange('source', value)}
                                    disabled={isGeofenceLoading}
                                >
                                    <Option value="">Select Source</Option>
                                    {geofences.map(gf => (
                                        <Option key={gf._id} value={gf._id}>{gf.name}</Option>
                                    ))}
                                </Select>
                                
                                <Select
                                    variant="outlined"
                                    label="Destination Geofence"
                                    value={locations.destination}
                                    onChange={(value) => handleLocationChange('destination', value)}
                                    disabled={isGeofenceLoading}
                                >
                                    <Option value="RETURN_TO_SOURCE">Return to Source</Option>
                                    {dropdownOptions.destination.map(gf => (
                                        <Option key={gf._id} value={gf._id}>{gf.name}</Option>
                                    ))}
                                </Select>
                                
                                <Select
                                    variant="outlined"
                                    label="Checkpoint 1 (Optional)"
                                    value={locations.checkpoint1}
                                    onChange={(value) => handleLocationChange('checkpoint1', value)}
                                    disabled={isGeofenceLoading}
                                >
                                    <Option value="">None</Option>
                                    {dropdownOptions.checkpoint1.map(gf => (
                                        <Option key={gf._id} value={gf._id}>{gf.name}</Option>
                                    ))}
                                </Select>
                                
                                <Select
                                    variant="outlined"
                                    label="Checkpoint 2 (Optional)"
                                    value={locations.checkpoint2}
                                    onChange={(value) => handleLocationChange('checkpoint2', value)}
                                    disabled={isGeofenceLoading}
                                >
                                    <Option value="">None</Option>
                                    {dropdownOptions.checkpoint2.map(gf => (
                                        <Option key={gf._id} value={gf._id}>{gf.name}</Option>
                                    ))}
                                </Select>
                                
                                <Select
                                    variant="outlined"
                                    label="Checkpoint 3 (Optional)"
                                    value={locations.checkpoint3}
                                    onChange={(value) => handleLocationChange('checkpoint3', value)}
                                    disabled={isGeofenceLoading}
                                >
                                    <Option value="">None</Option>
                                    {dropdownOptions.checkpoint3.map(gf => (
                                        <Option key={gf._id} value={gf._id}>{gf.name}</Option>
                                    ))}
                                </Select>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-2 mt-2">
                            <Button onClick={handleReset} color="gray" variant="outlined" fullWidth>
                                Reset
                            </Button>
                            <Button
                                onClick={handleCalculateRoute}
                                color="blue"
                                fullWidth
                                disabled={isCalculating || isGeofenceLoading}
                            >
                                {isCalculating ? <Spinner className="h-4 w-4 mx-auto" /> : "Calculate"}
                            </Button>
                        </div>

                        {/* Error Display */}
                        {displayError && (
                            <div className="p-3 mt-2 text-center text-sm text-red-700 bg-red-100 rounded-lg">
                                {displayError}
                            </div>
                        )}

                        {/* Results Display */}
                        {results.distance && (
                            <div className="mt-2 p-3 bg-gray-100 rounded-lg text-center space-y-1">
                                <Typography variant="h6" color="blue-gray">Trip Summary</Typography>
                                <Typography>Distance: <span className="font-bold">{results.distance}</span></Typography>
                                <Typography>Duration: <span className="font-bold">{results.duration}</span></Typography>
                                {results.cost && (
                                    <Typography>Fuel Cost: <span className="font-bold">{results.cost}</span></Typography>
                                )}
                            </div>
                        )}
                    </CardBody>
                </Card>

                {/* Map Section */}
                <div className="w-full md:w-2/3 rounded-lg shadow-lg overflow-hidden relative">
                    <GoogleMap
                        mapContainerStyle={CONTAINER_STYLE}
                        center={DEFAULT_CENTER}
                        zoom={DEFAULT_ZOOM}
                        onLoad={map => mapRef.current = map}
                        options={{
                            mapTypeControl: false,
                            streetViewControl: false,
                            fullscreenControl: false,
                        }}
                    >
                        {/* Map Overlay */}
                        {!results.directionsResponse && !isCalculating && (
                            <div className="absolute top-0 left-0 w-full h-full flex items-center justify-center bg-gray-500 bg-opacity-20 pointer-events-none">
                                <div className="p-4 bg-white rounded-lg shadow-xl">
                                    <Typography color="blue-gray">
                                        Select route points and click "Calculate"
                                    </Typography>
                                </div>
                            </div>
                        )}

                        {/* Geofence Polygons */}
                        {selectedGeofences.source && (
                            <Polygon
                                paths={createCircle(selectedGeofences.source, selectedGeofences.source.radius)}
                                options={POLYGON_OPTIONS.source}
                            />
                        )}
                        
                        {selectedGeofences.destination && 
                         locations.destination !== "RETURN_TO_SOURCE" && (
                            <Polygon
                                paths={createCircle(selectedGeofences.destination, selectedGeofences.destination.radius)}
                                options={POLYGON_OPTIONS.destination}
                            />
                        )}
                        
                        {selectedGeofences.checkpoint1 && (
                            <Polygon
                                paths={createCircle(selectedGeofences.checkpoint1, selectedGeofences.checkpoint1.radius)}
                                options={POLYGON_OPTIONS.checkpoint}
                            />
                        )}
                        
                        {selectedGeofences.checkpoint2 && (
                            <Polygon
                                paths={createCircle(selectedGeofences.checkpoint2, selectedGeofences.checkpoint2.radius)}
                                options={POLYGON_OPTIONS.checkpoint}
                            />
                        )}
                        
                        {selectedGeofences.checkpoint3 && (
                            <Polygon
                                paths={createCircle(selectedGeofences.checkpoint3, selectedGeofences.checkpoint3.radius)}
                                options={POLYGON_OPTIONS.checkpoint}
                            />
                        )}

                        {/* Route Directions */}
                        {results.directionsResponse && (
                            <DirectionsRenderer
                                directions={results.directionsResponse}
                                options={{
                                    suppressMarkers: true,
                                    polylineOptions: {
                                        strokeColor: "#1a73e8",
                                        strokeWeight: 6,
                                    },
                                }}
                            />
                        )}

                        {/* Custom Markers */}
                        {selectedGeofences.source && markerIcons.green && (
                            <Marker
                                position={selectedGeofences.source}
                                icon={markerIcons.green}
                                label={{ text: "S", color: "white", fontWeight: "bold" }}
                            />
                        )}
                        
                        {selectedGeofences.destination && 
                         markerIcons.red && 
                         (!selectedGeofences.source || selectedGeofences.destination._id !== selectedGeofences.source._id) && (
                            <Marker
                                position={selectedGeofences.destination}
                                icon={markerIcons.red}
                                label={{ text: "D", color: "white", fontWeight: "bold" }}
                            />
                        )}
                        
                        {selectedGeofences.checkpoint1 && markerIcons.blue && (
                            <Marker
                                position={selectedGeofences.checkpoint1}
                                icon={markerIcons.blue}
                                label={{ text: "C1", color: "white", fontWeight: "bold" }}
                            />
                        )}
                        
                        {selectedGeofences.checkpoint2 && markerIcons.blue && (
                            <Marker
                                position={selectedGeofences.checkpoint2}
                                icon={markerIcons.blue}
                                label={{ text: "C2", color: "white", fontWeight: "bold" }}
                            />
                        )}
                        
                        {selectedGeofences.checkpoint3 && markerIcons.blue && (
                            <Marker
                                position={selectedGeofences.checkpoint3}
                                icon={markerIcons.blue}
                                label={{ text: "C3", color: "white", fontWeight: "bold" }}
                            />
                        )}
                    </GoogleMap>
                </div>
            </div>
        </div>
    );
}
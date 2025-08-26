import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
    Card,
    CardBody,
    Select,
    Option,
    Typography,
    Input,
    Spinner,
    Dialog,
    DialogHeader, 
    DialogBody,
    DialogFooter,
    CardHeader,
    IconButton,
} from "@material-tailwind/react";
import { Button } from "../../components/common";
import { GoogleMap, Polygon, DirectionsRenderer, Marker } from "@react-google-maps/api";
import { InformationCircleIcon, ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { useTranslation } from 'react-i18next';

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

// ----- FUEL INFO MODAL COMPONENT -----
const FuelInfoModal = ({ open, onClose, vehicleConfig, onConfigChange, t }) => {
    const [localConfig, setLocalConfig] = useState({
        category: vehicleConfig.category || 'Truck',
        subtype: vehicleConfig.subtype || '',
        mileage: vehicleConfig.mileage || '',
        fuelType: vehicleConfig.fuelType || 'Diesel',
        fuelPrice: vehicleConfig.fuelPrice || '90'
    });

    useEffect(() => {
        if (open) {
            setLocalConfig({
                category: vehicleConfig.category || 'Truck',
                subtype: vehicleConfig.subtype || '',
                mileage: vehicleConfig.mileage || '',
                fuelType: vehicleConfig.fuelType || 'Diesel',
                fuelPrice: vehicleConfig.fuelPrice || '90'
            });
        }
    }, [open, vehicleConfig]);

    const handleLocalChange = (field, value) => {
        setLocalConfig(prev => {
            if (field === 'category') {
                const options = VEHICLE_OPTIONS[value] || [];
                const firstOption = options[0];
                return {
                    ...prev,
                    [field]: value,
                    subtype: firstOption?.value || '',
                    mileage: firstOption ? String(firstOption.mileage) : prev.mileage
                };
            }
            if (field === 'subtype') {
                const selected = VEHICLE_OPTIONS[prev.category]?.find(opt => opt.value === value);
                return {
                    ...prev,
                    [field]: value,
                    mileage: selected ? String(selected.mileage) : prev.mileage
                };
            }
            if (field === 'fuelType') {
                return {
                    ...prev,
                    [field]: value,
                    fuelPrice: String(FUEL_PRICES[value])
                };
            }
            return { ...prev, [field]: value };
        });
    };

    const handleApply = () => {
        onConfigChange('category', localConfig.category);
        onConfigChange('subtype', localConfig.subtype);
        onConfigChange('mileage', localConfig.mileage);
        onConfigChange('fuelType', localConfig.fuelType);
        onConfigChange('fuelPrice', localConfig.fuelPrice);
        onClose();
    };

    const currentVehicleOptions = VEHICLE_OPTIONS[localConfig.category] || [];

    return (
        <Dialog open={open} handler={onClose} size="lg" className="bg-white shadow-2xl">
            <DialogHeader className="flex items-center gap-3 pb-2 border-b border-gray-200">
                <div className="flex items-center justify-center w-10 h-10 bg-blue-50 rounded-full">
                    <InformationCircleIcon className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                    <Typography variant="h5" color="blue-gray" className="font-semibold">
                        {t("fleetOps.routeOptimization.vehicleFuelConfig.title")}
                    </Typography>
                    <Typography variant="small" color="gray" className="font-normal">
                        {t("fleetOps.routeOptimization.vehicleFuelConfig.subtitle")}
                    </Typography>
                </div>
            </DialogHeader>
            
            <DialogBody className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
                {/* Vehicle Information Section */}
                <div className="bg-gradient-to-br from-emerald-50 to-green-50 border border-emerald-200 p-6 rounded-xl shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                        <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
                            <svg className="w-5 h-5 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M8 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM15 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z"/>
                                <path d="M3 4a1 1 0 00-1 1v10a1 1 0 001 1h1.05a2.5 2.5 0 014.9 0H10a1 1 0 001-1V5a1 1 0 00-1-1H3zM14 7a1 1 0 00-1 1v6.05A2.5 2.5 0 0115.95 16H17a1 1 0 001-1V8a1 1 0 00-1-1h-3z"/>
                            </svg>
                        </div>
                        <Typography variant="h6" color="emerald" className="font-semibold">
                            {t("fleetOps.routeOptimization.vehicleFuelConfig.vehicleInfo")}
                        </Typography>
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
                        <div className="space-y-2">
                            <Typography variant="small" color="blue-gray" className="font-medium text-gray-700">
                                {t("fleetOps.routeOptimization.vehicleFuelConfig.vehicleCategory")}
                            </Typography>
                            <Select
                                value={localConfig.category}
                                onChange={(value) => handleLocalChange('category', value)}
                                className="!border-emerald-300 focus:!border-emerald-500"
                                labelProps={{
                                    className: "!text-emerald-600"
                                }}
                            >
                                {Object.keys(VEHICLE_OPTIONS).map(cat => (
                                    <Option key={cat} value={cat} className="flex items-center gap-2">
                                        <span className="font-medium">{cat}</span>
                                    </Option>
                                ))}
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Typography variant="small" color="blue-gray" className="font-medium text-gray-700">
                                {t("fleetOps.routeOptimization.vehicleFuelConfig.vehicleType")}
                            </Typography>
                            <Select
                                value={localConfig.subtype}
                                onChange={(value) => handleLocalChange('subtype', value)}
                                className="!border-emerald-300 focus:!border-emerald-500"
                                disabled={!localConfig.category}
                                labelProps={{
                                    className: "!text-emerald-600"
                                }}
                            >
                                {currentVehicleOptions.map(opt => (
                                    <Option key={opt.value} value={opt.value} className="text-sm">
                                        {opt.label}
                                    </Option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Typography variant="small" color="blue-gray" className="font-medium text-gray-700">
                            {t("fleetOps.routeOptimization.vehicleFuelConfig.mileage")}
                        </Typography>
                        <div className="relative">
                            <Input
                                type="number"
                                value={localConfig.mileage}
                                onChange={(e) => handleLocalChange('mileage', e.target.value)}
                                placeholder="6.0"
                                className="!border-emerald-300 focus:!border-emerald-500 pr-16"
                                min="0"
                                step="0.1"
                                labelProps={{
                                    className: "!text-emerald-600"
                                }}
                            />
                            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                                <Typography variant="small" className="text-emerald-600 font-medium">
                                    km/L
                                </Typography>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Fuel Information Section */}
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 p-6 rounded-xl shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                        <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                            <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V4a2 2 0 00-2-2H6zm1 2a1 1 0 000 2h6a1 1 0 100-2H7zm6 7a1 1 0 011 1v3a1 1 0 11-2 0v-3a1 1 0 011-1zm-3 3a1 1 0 100 2h.01a1 1 0 100-2H10zm-4 1a1 1 0 011-1h.01a1 1 0 110 2H7a1 1 0 01-1-1zm1-4a1 1 0 100 2h.01a1 1 0 100-2H7zm2 1a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1zm4-4a1 1 0 100 2h.01a1 1 0 100-2H13zM9 9a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1zM7 8a1 1 0 000 2h.01a1 1 0 000-2H7z" clipRule="evenodd"/>
                            </svg>
                        </div>
                        <Typography variant="h6" color="blue" className="font-semibold">
                            {t("fleetOps.routeOptimization.vehicleFuelConfig.fuelInfo")}
                        </Typography>
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Typography variant="small" color="blue-gray" className="font-medium text-gray-700">
                                {t("fleetOps.routeOptimization.vehicleFuelConfig.fuelType")}
                            </Typography>
                            <Select
                                value={localConfig.fuelType}
                                onChange={(value) => handleLocalChange('fuelType', value)}
                                className="!border-blue-300 focus:!border-blue-500"
                                labelProps={{
                                    className: "!text-blue-600"
                                }}
                            >
                                {Object.keys(FUEL_PRICES).map(fuel => (
                                    <Option key={fuel} value={fuel} className="flex items-center gap-2">
                                        <span className="font-medium">{fuel}</span>
                                        <span className="text-xs text-gray-500">
                                            ({FUEL_UNITS[fuel]})
                                        </span>
                                    </Option>
                                ))}
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Typography variant="small" color="blue-gray" className="font-medium text-gray-700">
                                {t("fleetOps.routeOptimization.vehicleFuelConfig.fuelPrice")}
                            </Typography>
                            <div className="relative">
                                <Input
                                    type="number"
                                    value={localConfig.fuelPrice}
                                    onChange={(e) => handleLocalChange('fuelPrice', e.target.value)}
                                    placeholder="90.00"
                                    className="!border-blue-300 focus:!border-blue-500 pr-20"
                                    min="0"
                                    step="0.01"
                                    labelProps={{
                                        className: "!text-blue-600"
                                    }}
                                />
                                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                                    <Typography variant="small" className="text-blue-600 font-medium">
                                        {FUEL_UNITS[localConfig.fuelType] || "₹/L"}
                                    </Typography>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Info Banner */}
            </DialogBody>
            
            <DialogFooter className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <Button 
                    size="md"
                    variant="text" 
                    onClick={onClose}
                    className="px-6 py-3 bg-gradient-to-r from-purple-200 to-purple-300"
                    style={{ 
                      color: 'rgb(125, 0, 255)',
                      minWidth: '120px'
                    }}
                >
                    {t("fleetOps.routeOptimization.vehicleFuelConfig.cancel")}
                </Button>
                <Button 
                    size="md"
                    onClick={handleApply}
                    className="px-6 py-3 bg-gradient-to-r from-purple-400 to-purple-500"
                    style={{ 
                      color: 'white',
                      minWidth: '180px'
                    }}
                >
                    {t("fleetOps.routeOptimization.vehicleFuelConfig.applyConfig")}
                </Button>
            </DialogFooter>
        </Dialog>
    );
};

// ----- MAIN COMPONENT -----
export default function RouteOptimization() {
    const { t } = useTranslation();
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
    const [fuelInfoModalOpen, setFuelInfoModalOpen] = useState(false);

    // Routes table state
    const [routes, setRoutes] = useState([]);
    const [isLoadingRoutes, setIsLoadingRoutes] = useState(false);
    const [routesError, setRoutesError] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [routesPerPage] = useState(10);

    // Fetch routes data
    const fetchRoutes = useCallback(async () => {
        setIsLoadingRoutes(true);
        setRoutesError("");
        try {
            const response = await fetch("https://api.veyza.in/veyza-api/v0/routes", {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": token ? `Bearer ${token}` : "",
                },
            });

            if (response.ok) {
                const routesData = await response.json();
                setRoutes(routesData);
            } else {
                const errorText = await response.text();
                setRoutesError(`Failed to fetch routes: ${errorText}`);
            }
        } catch (error) {
            console.error("Error fetching routes:", error);
            setRoutesError(`Error fetching routes: ${error.message}`);
        } finally {
            setIsLoadingRoutes(false);
        }
    }, [token]);

    // Fetch routes on component mount
    useEffect(() => {
        if (token) {
            fetchRoutes();
        }
    }, [token, fetchRoutes]);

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
                        // Refresh the routes table
                        fetchRoutes();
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

    // Pagination logic
    const indexOfLastRoute = currentPage * routesPerPage;
    const indexOfFirstRoute = indexOfLastRoute - routesPerPage;
    const currentRoutes = routes.slice(indexOfFirstRoute, indexOfLastRoute);
    const totalPages = Math.ceil(routes.length / routesPerPage);

    const handlePageChange = (page) => {
        setCurrentPage(page);
    };

    // Format date helper
    const formatDate = (dateString) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Format distance helper
    const formatDistanceKm = (distance) => {
        if (!distance) return '-';
        return `${distance.toFixed(2)} km`;
    };

    // Format duration helper
    const formatDurationMinutes = (duration) => {
        if (!duration) return '-';
        const hours = Math.floor(duration / 3600);
        const minutes = Math.floor((duration % 3600) / 60);
        return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
    };

    // Format fuel cost helper
    const formatFuelCost = (cost) => {
        if (!cost) return '-';
        return `₹${cost.toFixed(2)}`;
    };

    // Display error
    const displayError = error || geofenceError;

    return (
        <div className="p-4 font-inter min-h-screen bg-gray-50">
            <div className="max-w-7xl mx-auto">
                <Typography variant="h4" className="mb-6 text-gray-800 font-semibold">
                    {t("fleetOps.routeOptimization.title")}
                </Typography>
                
                <div className="flex flex-col lg:flex-row gap-6 mb-8">
                    {/* Control Panel */}
                    <Card className="w-full lg:w-1/3 rounded-xl shadow-lg border-0">
                        <CardBody className="flex flex-col gap-6 p-6">
                        {/* Route Points Section */}
                        <div>
                            <Typography variant="h6" color="blue-gray" className="mb-4">
                                {t("fleetOps.routeOptimization.routePoints")}
                            </Typography>
                            <div className="flex flex-col gap-4">
                                <Select
                                    variant="outlined"
                                    label={t("fleetOps.routeOptimization.sourceGeofence")}
                                    value={locations.source || ""}
                                    onChange={(value) => handleLocationChange('source', value)}
                                    disabled={isGeofenceLoading}
                                    selected={(element) => {
                                        if (!locations.source) return t("fleetOps.routeOptimization.selectSource");
                                        const geofence = geofences.find(gf => gf._id === locations.source);
                                        return geofence ? geofence.name : t("fleetOps.routeOptimization.selectSource");
                                    }}
                                >
                                    <Option value="">{t("fleetOps.routeOptimization.selectSource")}</Option>
                                    {geofences.map(gf => (
                                        <Option key={gf._id} value={gf._id}>{gf.name}</Option>
                                    ))}
                                </Select>
                                
                                <Select
                                    variant="outlined"
                                    label={t("fleetOps.routeOptimization.destinationGeofence")}
                                    value={locations.destination || ""}
                                    onChange={(value) => handleLocationChange('destination', value)}
                                    disabled={isGeofenceLoading}
                                    selected={(element) => {
                                        if (locations.destination === "RETURN_TO_SOURCE") return t("fleetOps.routeOptimization.returnToSource");
                                        if (!locations.destination) return t("fleetOps.routeOptimization.selectDestination");
                                        const geofence = geofences.find(gf => gf._id === locations.destination);
                                        return geofence ? geofence.name : t("fleetOps.routeOptimization.selectDestination");
                                    }}
                                >
                                    <Option value="RETURN_TO_SOURCE">{t("fleetOps.routeOptimization.returnToSource")}</Option>
                                    {dropdownOptions.destination.map(gf => (
                                        <Option key={gf._id} value={gf._id}>{gf.name}</Option>
                                    ))}
                                </Select>
                                
                                <Select
                                    variant="outlined"
                                    label={t("fleetOps.routeOptimization.checkpoint1")}
                                    value={locations.checkpoint1 || ""}
                                    onChange={(value) => handleLocationChange('checkpoint1', value)}
                                    disabled={isGeofenceLoading}
                                    selected={(element) => {
                                        if (!locations.checkpoint1) return t("fleetOps.routeOptimization.none");
                                        const geofence = geofences.find(gf => gf._id === locations.checkpoint1);
                                        return geofence ? geofence.name : t("fleetOps.routeOptimization.none");
                                    }}
                                >
                                    <Option value="">{t("fleetOps.routeOptimization.none")}</Option>
                                    {dropdownOptions.checkpoint1.map(gf => (
                                        <Option key={gf._id} value={gf._id}>{gf.name}</Option>
                                    ))}
                                </Select>
                                
                                <Select
                                    variant="outlined"
                                    label={t("fleetOps.routeOptimization.checkpoint2")}
                                    value={locations.checkpoint2 || ""}
                                    onChange={(value) => handleLocationChange('checkpoint2', value)}
                                    disabled={isGeofenceLoading}
                                    selected={(element) => {
                                        if (!locations.checkpoint2) return t("fleetOps.routeOptimization.none");
                                        const geofence = geofences.find(gf => gf._id === locations.checkpoint2);
                                        return geofence ? geofence.name : t("fleetOps.routeOptimization.none");
                                    }}
                                >
                                    <Option value="">{t("fleetOps.routeOptimization.none")}</Option>
                                    {dropdownOptions.checkpoint2.map(gf => (
                                        <Option key={gf._id} value={gf._id}>{gf.name}</Option>
                                    ))}
                                </Select>
                                
                                <Select
                                    variant="outlined"
                                    label={t("fleetOps.routeOptimization.checkpoint3")}
                                    value={locations.checkpoint3 || ""}
                                    onChange={(value) => handleLocationChange('checkpoint3', value)}
                                    disabled={isGeofenceLoading}
                                    selected={(element) => {
                                        if (!locations.checkpoint3) return t("fleetOps.routeOptimization.none");
                                        const geofence = geofences.find(gf => gf._id === locations.checkpoint3);
                                        return geofence ? geofence.name : t("fleetOps.routeOptimization.none");
                                    }}
                                >
                                    <Option value="">{t("fleetOps.routeOptimization.none")}</Option>
                                    {dropdownOptions.checkpoint3.map(gf => (
                                        <Option key={gf._id} value={gf._id}>{gf.name}</Option>
                                    ))}
                                </Select>
                                
                                {/* Optional Fuel Info Button */}
                                <div className="mt-6">
                                    <Button
                                        size="md"
                                        onClick={() => setFuelInfoModalOpen(true)}
                                        className="w-full flex items-center justify-center gap-2"
                                        icon={InformationCircleIcon}
                                    >
                                        <span className="font-medium">{t("fleetOps.routeOptimization.configureVehicleFuel")}</span>
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-2 mt-2">
                            <Button 
                                onClick={handleReset} 
                                variant="outline" 
                                className="flex-1"
                            >
                                {t("fleetOps.routeOptimization.reset")}
                            </Button>
                            <Button
                                onClick={handleCalculateRoute}
                                className="flex-1"
                                disabled={isCalculating || isGeofenceLoading}
                                loading={isCalculating}
                            >
                                {t("fleetOps.routeOptimization.calculate")}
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
                                <Typography variant="h6" color="blue-gray">{t("fleetOps.routeOptimization.tripSummary")}</Typography>
                                <Typography>{t("fleetOps.routeOptimization.distance")}: <span className="font-bold">{results.distance}</span></Typography>
                                <Typography>{t("fleetOps.routeOptimization.duration")}: <span className="font-bold">{results.duration}</span></Typography>
                                {results.cost && (
                                    <Typography>{t("fleetOps.routeOptimization.fuelCost")}: <span className="font-bold">{results.cost}</span></Typography>
                                )}
                            </div>
                        )}
                    </CardBody>
                </Card>

                {/* Map Section */}
                <div className="w-full lg:w-2/3 rounded-xl shadow-lg overflow-hidden">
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

            {/* Routes Table Section */}
            <div className="mt-12">
                <Card className="rounded-xl shadow-lg border-0">
                    <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 border-b border-gray-100">
                        <div className="flex items-center justify-between">
                            <div>
                                <Typography variant="h5" color="blue-gray" className="font-semibold mb-1">
                                    {t("fleetOps.routeOptimization.history.title")}
                                </Typography>
                                <Typography variant="small" color="gray" className="font-normal">
                                    {t("fleetOps.routeOptimization.history.subtitle")}
                                </Typography>
                            </div>
                            <Button
                                size="sm"
                                variant="gradient"
                                color="blue"
                                onClick={fetchRoutes}
                                disabled={isLoadingRoutes}
                                className="flex items-center gap-2 shadow-lg"
                            >
                                {isLoadingRoutes ? (
                                    <Spinner className="h-4 w-4" />
                                ) : (
                                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                    </svg>
                                )}
                                {t("fleetOps.routeOptimization.history.refresh")}
                            </Button>
                        </div>
                    </CardHeader>
                    <CardBody className="p-0">
                        {routesError && (
                            <div className="p-6 text-center text-red-600 bg-red-50 border-b border-red-100 rounded-t-xl">
                                <div className="flex items-center justify-center gap-2 mb-2">
                                    <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd"/>
                                    </svg>
                                    <Typography variant="h6" color="red">{t("fleetOps.routeOptimization.history.errorLoading")}</Typography>
                                </div>
                                <Typography variant="small" color="red" className="opacity-80">
                                    {routesError}
                                </Typography>
                            </div>
                        )}
                        
                        {isLoadingRoutes ? (
                            <div className="flex flex-col items-center justify-center p-12 bg-gray-50">
                                <Spinner className="h-8 w-8 mb-4" color="blue" />
                                <Typography className="text-gray-600 font-medium">{t("fleetOps.routeOptimization.history.loading")}</Typography>
                                <Typography variant="small" className="text-gray-500 mt-1">{t("fleetOps.routeOptimization.history.loadingSubtitle")}</Typography>
                            </div>
                        ) : routes.length === 0 ? (
                            <div className="text-center p-12 bg-gray-50">
                                <div className="mb-4">
                                    <svg className="h-16 w-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-1.447-.894L15 4m0 13V4m-6 3l6-3"/>
                                    </svg>
                                </div>
                                <Typography variant="h6" color="gray" className="mb-2">{t("fleetOps.routeOptimization.history.noRoutes")}</Typography>
                                <Typography variant="small" className="text-gray-500 max-w-md mx-auto">
                                    {t("fleetOps.routeOptimization.history.noRoutesDescription")}
                                </Typography>
                            </div>
                        ) : (
                            <>
                                {/* Table */}
                                <div className="overflow-x-auto">
                                    <table className="w-full border-collapse">
                                        <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                                            <tr>
                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                    {t("fleetOps.routeOptimization.history.routeName")}
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                    {t("fleetOps.routeOptimization.history.vehicleDetails")}
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                    {t("fleetOps.routeOptimization.source")}
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                    {t("fleetOps.routeOptimization.destination")}
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                    {t("fleetOps.routeOptimization.checkpoints")}
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                    {t("fleetOps.routeOptimization.distance")}
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                    {t("fleetOps.routeOptimization.duration")}
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                    {t("fleetOps.routeOptimization.fuelCost")}
                                                </th>
                                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                    {t("fleetOps.routeOptimization.history.createdAt")}
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200">
                                            {currentRoutes.map((route, index) => (
                                                <tr key={route._id} className="hover:bg-blue-50 transition-colors duration-200 border-b border-gray-100">
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="text-sm font-semibold text-gray-900">{route.name || '-'}</div>
                                                        <div className="text-xs text-gray-500 mt-1">ID: {route._id.slice(-8)}</div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="space-y-1">
                                                            <div className="text-sm font-medium text-gray-900">{route.vehicleCategory || '-'}</div>
                                                            <div className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded-full inline-block">{route.vehicleType || '-'}</div>
                                                            <div className="text-xs text-blue-700 bg-blue-100 px-2 py-1 rounded-full inline-block ml-1">{route.fuelType || '-'}</div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="text-sm font-medium text-gray-900">
                                                            {route.source?.name || '-'}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="text-sm font-medium text-gray-900">
                                                            {route.destination?.name || '-'}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className="space-y-1">
                                                            {route.checkpoint1?.name && (
                                                                <div className="text-xs bg-emerald-100 text-emerald-800 px-2 py-1 rounded-full inline-block mr-1 mb-1">
                                                                    C1: {route.checkpoint1.name}
                                                                </div>
                                                            )}
                                                            {route.checkpoint2?.name && (
                                                                <div className="text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded-full inline-block mr-1 mb-1">
                                                                    C2: {route.checkpoint2.name}
                                                                </div>
                                                            )}
                                                            {route.checkpoint3?.name && (
                                                                <div className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded-full inline-block mb-1">
                                                                    C3: {route.checkpoint3.name}
                                                                </div>
                                                            )}
                                                            {!route.checkpoint1?.name && !route.checkpoint2?.name && !route.checkpoint3?.name && (
                                                                <span className="text-sm text-gray-500 italic">No checkpoints</span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="text-sm font-medium text-gray-900">
                                                            {formatDistanceKm(route.distance)}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="text-sm font-medium text-gray-900">
                                                            {formatDurationMinutes(route.duration)}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="text-sm font-semibold text-green-700">
                                                            {formatFuelCost(route.fuelCost)}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="text-sm text-gray-600">
                                                            {formatDate(route.createdAt)}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-gray-50 to-gray-100 border-t border-gray-200">
                                        <div className="flex items-center text-sm text-gray-700">
                                            <span className="font-medium">
                                                Showing {indexOfFirstRoute + 1} to {Math.min(indexOfLastRoute, routes.length)} of {routes.length} routes
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handlePageChange(currentPage - 1)}
                                                disabled={currentPage === 1}
                                                icon={ChevronLeftIcon}
                                                iconPosition="left"
                                            >
                                                {t("fleetOps.routeOptimization.history.previous")}
                                            </Button>
                                            
                                            <div className="flex items-center gap-1">
                                                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                                                    let page;
                                                    if (totalPages <= 5) {
                                                        page = i + 1;
                                                    } else if (currentPage <= 3) {
                                                        page = i + 1;
                                                    } else if (currentPage >= totalPages - 2) {
                                                        page = totalPages - 4 + i;
                                                    } else {
                                                        page = currentPage - 2 + i;
                                                    }
                                                    
                                                    return (
                                                        <Button
                                                            key={page}
                                                            variant={currentPage === page ? "primary" : "outline"}
                                                            size="sm"
                                                            onClick={() => handlePageChange(page)}
                                                            className="w-10 h-10"
                                                        >
                                                            {page}
                                                        </Button>
                                                    );
                                                })}
                                            </div>
                                            
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handlePageChange(currentPage + 1)}
                                                disabled={currentPage === totalPages}
                                                icon={ChevronRightIcon}
                                                iconPosition="right"
                                            >
                                                {t("fleetOps.routeOptimization.history.next")}
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </CardBody>
                </Card>
            </div>

            {/* Fuel Info Modal */}
            <FuelInfoModal
                open={fuelInfoModalOpen}
                onClose={() => setFuelInfoModalOpen(false)}
                vehicleConfig={vehicleConfig}
                onConfigChange={handleConfigChange}
                t={t}
            />
            </div>
        </div>
    );
}
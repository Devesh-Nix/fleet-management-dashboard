import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
    Dialog,
    DialogHeader,
    DialogBody,
    DialogFooter,
    Button,
    Typography,
    Input,
    Select,
    Option,
    Spinner,
    Card,
    CardBody,
} from "@material-tailwind/react";
import { useTranslation } from "react-i18next";

// Define API Base URL for consistency
const API_BASE_URL = "https://api.veyza.in/veyza-api/v0";

export default function CreateTripModal({ open, handleClose, onTripCreated }) {
    const { t } = useTranslation();
    const token = localStorage.getItem("authToken");

    // Memoize the authorization header for API calls
    const authHeaders = useMemo(() => ({
        "Content-Type": "application/json",
        "Authorization": token ? `Bearer ${token}` : "",
    }), [token]);

    // Mock Vendor Data
    const mockVendors = [
        { _id: "vendor101", name: "Alpha Logistics" },
        { _id: "vendor102", name: "Beta Hauliers" },
        { _id: "vendor103", name: "Gamma Transport" },
        { _id: "vendor104", name: "Delta Freight" },
    ];

    // Form state for creating a trip
    const [newTrip, setNewTrip] = useState({
        vehicleId: "",
        vehicleNumber: "",
        driverId: "",
        driverName: "",
        sourceGeofenceId: "",
        destinationGeofenceId: "",
        expected_distance: "",
        calculatedEtaHours: "",
        calculatedEtaMinutes: "",
        freightAmount: "",
        advanceAmount: "",
        loadType: "",
        loadInTons: "",
        quantity: "",
        departureDateTime: "",
        vendorId: "",
        vendorName: "",
    });

    // Data lists for dropdowns
    const [vehicleDriverAssignments, setVehicleDriverAssignments] = useState({});
    const [geofences, setGeofences] = useState([]);

    // Route calculation and ETA states
    const [calculatedRouteInfo, setCalculatedRouteInfo] = useState(null);
    const [calculatingRoute, setCalculatingRoute] = useState(false);
    const [routeCalculationError, setRouteCalculationError] = useState("");

    // Loading & Error states for API fetches
    const [loadingState, setLoadingState] = useState({
        assignments: true,
        geofences: true,
    });
    const [errorState, setErrorState] = useState({
        assignments: "",
        geofences: "",
    });

    // Add state for saved routes
    const [savedRoutes, setSavedRoutes] = useState([]);
    const [isLoadingSavedRoutes, setIsLoadingSavedRoutes] = useState(false);
    const [selectedSavedRoute, setSelectedSavedRoute] = useState("");

    // Add state for selected route display
    const [selectedRouteDisplay, setSelectedRouteDisplay] = useState("");

    /**
     * Generic utility function to fetch data from the API.
     */
    const fetchData = useCallback(async (endpoint, setter, loadingKey, errorKey, dataPath = null) => {
        if (!token) {
            setErrorState(prev => ({ ...prev, [errorKey]: t("fleetOps.createTrip.errors.authTokenNotFound") }));
            setLoadingState(prev => ({ ...prev, [loadingKey]: false }));
            console.error(`Error: ${errorKey} - Authentication token not found.`);
            return;
        }

        setLoadingState(prev => ({ ...prev, [loadingKey]: true }));
        setErrorState(prev => ({ ...prev, [errorKey]: "" }));

        try {
            const response = await fetch(`${API_BASE_URL}/${endpoint}`, {
                headers: authHeaders,
                credentials: "include",
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `Failed to fetch ${endpoint}`);
            }

            const data = await response.json();
            const finalData = dataPath ? (data[dataPath] || []) : data;
            setter(finalData);
            console.log(`Fetched ${endpoint} data:`, finalData);
        } catch (err) {
            console.error(`Error fetching ${endpoint}:`, err);
            setErrorState(prev => ({ ...prev, [errorKey]: `Failed to fetch ${endpoint}: ${err.message}` }));
        } finally {
            setLoadingState(prev => ({ ...prev, [loadingKey]: false }));
        }
    }, [token, authHeaders]);

    // Fetch vehicle-driver assignments
    useEffect(() => {
        const fetchVehicleDriverAssignments = async () => {
            if (!token) {
                setErrorState(prev => ({ ...prev, assignments: t("fleetOps.createTrip.errors.authTokenNotFound") }));
                setLoadingState(prev => ({ ...prev, assignments: false }));
                console.error("Error: assignments - Authentication token not found.");
                return;
            }

            setLoadingState(prev => ({ ...prev, assignments: true }));
            setErrorState(prev => ({ ...prev, assignments: "" }));

            try {
                const response = await fetch("https://api.veyza.in/veyza-api/v0/vehicle-driver-assignments", {
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`,
                    },
                    credentials: "include",
                });

                console.log("=== VEHICLE-DRIVER ASSIGNMENTS DEBUG ===");
                console.log("Request URL:", "https://api.veyza.in/veyza-api/v0/vehicle-driver-assignments");
                console.log("Request Headers:", {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`,
                });
                console.log("Response Status:", response.status);
                console.log("Response OK:", response.ok);

                if (!response.ok) {
                    const errorData = await response.json();
                    console.log("Error Response Data:", errorData);
                    throw new Error(errorData.message || "Failed to fetch vehicle-driver assignments");
                }

                const data = await response.json();
                console.log("Raw API Response Data:", data);

                const mappedAssignments = {};

                if (data.success && data.data && Array.isArray(data.data)) {
                    console.log("Processing assignments from data.data array:", data.data);
                    
                    data.data.forEach((vehicleAssignment, index) => {
                        console.log(`Processing vehicle assignment ${index + 1}:`, vehicleAssignment);
                        
                        const vehicleNumber = vehicleAssignment.vehicleNumber;
                        const vehicleId = vehicleAssignment.vehicleId; // This is the MongoDB _id
                        
                        // Check if this vehicle has assigned drivers
                        if (vehicleAssignment.hasDriver && vehicleAssignment.assignedDrivers && vehicleAssignment.assignedDrivers.length > 0) {
                            // Take the first assigned driver (in case there are multiple)
                            const driver = vehicleAssignment.assignedDrivers[0];
                            console.log(`✅ Found driver for ${vehicleNumber}:`, driver);
                            
                            // Use vehicleNumber as key but store both vehicleId and vehicleNumber
                            mappedAssignments[vehicleNumber] = {
                                vehicleId: vehicleId, // MongoDB ObjectId for the vehicle
                                vehicleNumber: vehicleNumber,
                                driver: {
                                    driverId: driver.driverId, // MongoDB ObjectId for the driver
                                    driverName: driver.driverName,
                                    driverContact: driver.mobile,
                                    dlNumber: driver.dlNumber
                                }
                            };
                        } else {
                            console.log(`❌ No driver assigned for vehicle: ${vehicleNumber}`);
                        }
                    });
                } else {
                    console.error("Expected success:true and data array, but received:", data);
                    setErrorState(prev => ({ ...prev, assignments: "Invalid assignments data format." }));
                }

                console.log("Final mapped assignments:", mappedAssignments);
                console.log("Number of vehicles processed:", Object.keys(mappedAssignments).length);
                console.log("=== END VEHICLE-DRIVER ASSIGNMENTS DEBUG ===");

                setVehicleDriverAssignments(mappedAssignments);

            } catch (err) {
                console.error("Error fetching vehicle-driver assignments:", err);
                setErrorState(prev => ({ ...prev, assignments: `Failed to fetch assignments: ${err.message}` }));
            } finally {
                setLoadingState(prev => ({ ...prev, assignments: false }));
            }
        };

        fetchVehicleDriverAssignments();
    }, [token]);

    // Fetch geofences
    useEffect(() => {
        fetchData("geofences", (geofencesArray) => {
            const formattedGeofences = Array.isArray(geofencesArray) ? geofencesArray.map((gf) => ({
                _id: gf._id,
                name: gf.name || gf.group_name || "Unnamed Geofence",
                lat: Number(gf.lat),
                lng: Number(gf.long),
                radius: Number(gf.radius),
            })) : [];
            setGeofences(formattedGeofences);
            if (!Array.isArray(geofencesArray)) {
                console.error("Expected an array for geofences, but received:", geofencesArray);
                setErrorState(prev => ({ ...prev, geofences: "Invalid geofences data format." }));
            }
        }, 'geofences', 'geofences');
    }, [fetchData]);

    // Fetch saved routes from RouteOptimization
    const fetchSavedRoutes = useCallback(async () => {
        if (!token) return;
        
        setIsLoadingSavedRoutes(true);
        try {
            const response = await fetch(`${API_BASE_URL}/routes`, {
                headers: authHeaders,
            });

            if (response.ok) {
                const routesData = await response.json();
                // Handle both array and object responses
                const routes = Array.isArray(routesData) ? routesData : (routesData.routes || []);
                setSavedRoutes(routes);
                console.log("Fetched saved routes:", routes);
            } else {
                console.error("Failed to fetch saved routes:", response.status, response.statusText);
                setSavedRoutes([]);
            }
        } catch (error) {
            console.error("Error fetching saved routes:", error);
            setSavedRoutes([]);
        } finally {
            setIsLoadingSavedRoutes(false);
        }
    }, [token, authHeaders]);

    // Fetch saved routes when modal opens
    useEffect(() => {
        if (open && token) {
            fetchSavedRoutes();
        }
    }, [open, token, fetchSavedRoutes]);

    // Combined handler for all form field changes (Input and Select)
    const handleChange = useCallback((eOrValue, name) => {
        if (typeof eOrValue === 'object' && eOrValue !== null && eOrValue.target) {
            const { name: inputName, value } = eOrValue.target;
            setNewTrip((prev) => ({ ...prev, [inputName]: value }));
        } else {
            setNewTrip((prev) => ({ ...prev, [name]: eOrValue }));
        }
    }, []);

    // Function to calculate route and ETA using saved route data
    const calculateRouteAndETA = useCallback(async () => {
        setCalculatingRoute(true);
        setRouteCalculationError("");
        
        try {
            // Only calculate if we have a saved route selected
            if (!selectedSavedRoute) {
                setCalculatedRouteInfo(null);
                setNewTrip(prev => ({ 
                    ...prev, 
                    sourceGeofenceId: "",
                    destinationGeofenceId: "",
                    expected_distance: "", 
                    calculatedEtaHours: "", 
                    calculatedEtaMinutes: "" 
                }));
                return;
            }

            const selectedRoute = savedRoutes.find(route => route._id === selectedSavedRoute);
            if (!selectedRoute) {
                setRouteCalculationError(t("fleetOps.createTrip.errors.selectedRouteNotFound"));
                return;
            }

            // Validate route data
            if (!selectedRoute.source?._id || !selectedRoute.destination?._id) {
                setRouteCalculationError(t("fleetOps.createTrip.errors.routeMissingInfo"));
                return;
            }

            const distance = selectedRoute.distance || 0;
            const duration = selectedRoute.duration || selectedRoute.estimatedDuration || 0;
            const hours = Math.floor(duration / 3600);
            const minutes = Math.floor((duration % 3600) / 60);

            // Use the saved route data directly
            setCalculatedRouteInfo({
                distance: `${distance.toFixed(2)} km`,
                calculatedEta: `${hours} hours ${minutes} minutes`,
                fromSavedRoute: true,
                routeName: selectedRoute.name || `${selectedRoute.source.name} → ${selectedRoute.destination.name}`,
            });

            setNewTrip(prev => ({
                ...prev,
                sourceGeofenceId: selectedRoute.source._id,
                destinationGeofenceId: selectedRoute.destination._id,
                expected_distance: distance.toFixed(2),
                calculatedEtaHours: hours.toString(),
                calculatedEtaMinutes: minutes.toString(),
            }));

        } catch (error) {
            console.error("Error calculating route:", error);
            setRouteCalculationError(t("fleetOps.createTrip.errors.routeCalculationFailed") + error.message);
        } finally {
            setCalculatingRoute(false);
        }
    }, [selectedSavedRoute, savedRoutes]);

    // Trigger route calculation when saved route selection changes
    useEffect(() => {
        calculateRouteAndETA();
    }, [selectedSavedRoute, calculateRouteAndETA]);

    // Handle saved route selection
    const handleSavedRouteSelection = useCallback((routeId) => {
        console.log("Selected route ID:", routeId);
        setSelectedSavedRoute(routeId || "");
        
        if (!routeId) {
            // Clear route data when no route is selected
            setSelectedRouteDisplay("");
            setCalculatedRouteInfo(null);
            setRouteCalculationError("");
        } else {
            // Set display value for selected route
            const selectedRoute = savedRoutes.find(route => route._id === routeId);
            if (selectedRoute) {
                setSelectedRouteDisplay(formatRouteDisplayName(selectedRoute));
            }
        }
    }, [savedRoutes]);

    // Helper function to generate mock driver contact
    const generateDriverContact = () => {
        const prefixes = ["+91 98765", "+91 87654", "+91 76543", "+91 65432", "+91 54321"];
        const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
        const randomSuffix = Math.floor(10000 + Math.random() * 90000);
        return `${randomPrefix} ${randomSuffix}`;
    };

    // Helper function to format date and time
    const formatDateTime = (dateTimeString) => {
        if (!dateTimeString) return "-";
        const date = new Date(dateTimeString);
        return date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric', 
            year: 'numeric' 
        }) + ' ' + date.toLocaleTimeString('en-US', { 
            hour: 'numeric', 
            minute: '2-digit', 
            hour12: true 
        });
    };

    // Helper function to format ETA
    const formatETA = (hours, minutes) => {
        if (!hours && !minutes) return "-";
        const h = parseInt(hours) || 0;
        const m = parseInt(minutes) || 0;
        if (h === 0 && m === 0) return "-";
        return `${h}h ${m}m`;
    };

    // Submit trip with document upload
    const handleSubmit = async (e) => {
        e.preventDefault();
        console.log("Submitting trip with data:", newTrip);

        // Enhanced validation with flexible route handling
        if (!newTrip.vehicleId) {
            alert(t("fleetOps.createTrip.validation.selectVehicle"));
            return;
        }
        
        // Check if either saved route is selected OR source/destination are selected
        if (!selectedSavedRoute && (!newTrip.sourceGeofenceId || !newTrip.destinationGeofenceId)) {
            alert(t("fleetOps.createTrip.validation.selectRoute"));
            return;
        }
        
        if (!newTrip.expected_distance || parseFloat(newTrip.expected_distance) <= 0) {
            alert(t("fleetOps.createTrip.validation.routeDistanceRequired"));
            return;
        }
        
        if (routeCalculationError) {
            alert(t("fleetOps.createTrip.validation.routeCalculationError") + routeCalculationError);
            return;
        }

        if (!newTrip.departureDateTime) {
            alert(t("fleetOps.createTrip.validation.selectDepartureTime"));
            return;
        }

        if (!newTrip.vendorId) {
            alert(t("fleetOps.createTrip.validation.selectVendor"));
            return;
        }

        // Validate numeric fields
        const freight = parseFloat(newTrip.freightAmount);
        const advance = parseFloat(newTrip.advanceAmount);
        const tons = parseFloat(newTrip.loadInTons);
        const quantity = parseInt(newTrip.quantity, 10);

        if (isNaN(freight) || freight < 0) {
            alert(t("fleetOps.createTrip.validation.validFreightAmount"));
            return;
        }
        
        if (isNaN(advance) || advance < 0) {
            alert(t("fleetOps.createTrip.validation.validAdvanceAmount"));
            return;
        }
        
        if (!newTrip.loadType.trim()) {
            alert(t("fleetOps.createTrip.validation.enterLoadType"));
            return;
        }
        
        if (isNaN(tons) || tons <= 0) {
            alert(t("fleetOps.createTrip.validation.validLoadWeight"));
            return;
        }
        
        if (isNaN(quantity) || quantity <= 0) {
            alert(t("fleetOps.createTrip.validation.validQuantity"));
            return;
        }

        try {
            // Get geofence names for display
            const sourceGeofence = geofences.find(g => g._id === newTrip.sourceGeofenceId);
            const destinationGeofence = geofences.find(g => g._id === newTrip.destinationGeofenceId);
            const selectedVendor = mockVendors.find(v => v._id === newTrip.vendorId);

            if (!sourceGeofence || !destinationGeofence) {
                alert(t("fleetOps.createTrip.validation.routeNotFound"));
                return;
            }

            // Calculate ETA based on departure time and duration
            const departureDate = new Date(newTrip.departureDateTime);
            const etaDate = new Date(departureDate.getTime() + 
                ((parseInt(newTrip.calculatedEtaHours) || 0) * 60 + (parseInt(newTrip.calculatedEtaMinutes) || 0)) * 60 * 1000);

            // Create the trip data with proper field mapping for backend
            const tripData = {
                // Vehicle and driver data - use proper MongoDB ObjectIds
                vehicleId: newTrip.vehicleId, // MongoDB ObjectId for vehicle
                vehicleNumber: newTrip.vehicleNumber,
                driverId: newTrip.driverId, // MongoDB ObjectId for driver
                driverName: newTrip.driverName,
                
                // Route data - use saved route if selected, otherwise source/destination
                ...(selectedSavedRoute ? 
                    { route: selectedSavedRoute } : 
                    { 
                        sourceGeofenceId: newTrip.sourceGeofenceId,
                        destinationGeofenceId: newTrip.destinationGeofenceId 
                    }
                ),
                
                // Trip details with correct field names
                expected_distance: Number(newTrip.expected_distance),
                estimatedTripDuration: (Number(newTrip.calculatedEtaHours) || 0) * 60 + (Number(newTrip.calculatedEtaMinutes) || 0),
                
                // Financial and load information
                freight_amount: freight,
                advance_amount: advance,
                load_type: newTrip.loadType.trim(),
                load_in_tons: tons,
                quantity: quantity,
                departure_datetime: newTrip.departureDateTime + '+05:30', // Convert to IST
                
                // Vendor information
                vendorId: newTrip.vendorId,
                vendorName: selectedVendor?.name || "N/A",
                
                // Status
                status: "scheduled"
            };

            // Debug logging for departure datetime
            console.log("Frontend departure datetime debug:", {
                raw_input: newTrip.departureDateTime,
                raw_as_date: new Date(newTrip.departureDateTime),
                raw_as_date_iso: new Date(newTrip.departureDateTime).toISOString(),
                user_local_time: new Date(newTrip.departureDateTime).toLocaleString(),
                user_local_time_ist: new Date(newTrip.departureDateTime).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
                what_we_send: newTrip.departureDateTime,
                what_backend_should_get: newTrip.departureDateTime,
                browser_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
            });

            // Submit to backend
            const response = await fetch(`${API_BASE_URL}/trips`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': token ? `Bearer ${token}` : '',
                },
                credentials: 'include',
                body: JSON.stringify(tripData),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to create trip');
            }

            const result = await response.json();
            console.log("Trip created successfully:", result);
            
            // Call the parent component's callback with the trip data
            if (onTripCreated && typeof onTripCreated === 'function') {
                onTripCreated(result.trip || result);
            }
            
            alert(t("fleetOps.createTrip.success.tripCreated"));
            handleClose();
            
        } catch (error) {
            console.error("Error creating trip:", error);
            alert(t("fleetOps.createTrip.errors.createTripFailed") + error.message);
        }
    };

    // Reset form fields and all related states
    const resetForm = useCallback(() => {
        setNewTrip({
            vehicleId: "",
            vehicleNumber: "",
            driverId: "",
            driverName: "",
            sourceGeofenceId: "",
            destinationGeofenceId: "",
            expected_distance: "",
            calculatedEtaHours: "",
            calculatedEtaMinutes: "",
            freightAmount: "",
            advanceAmount: "",
            loadType: "",
            loadInTons: "",
            quantity: "",
            departureDateTime: "",
            vendorId: "",
            vendorName: "",
        });
        setCalculatedRouteInfo(null);
        setCalculatingRoute(false);
        setRouteCalculationError("");
        setSelectedSavedRoute("");
        setSelectedRouteDisplay("");
    }, []);

    // Effect to reset form when modal opens if it was previously closed
    useEffect(() => {
        if (open) {
            resetForm();
        }
    }, [open, resetForm]);

    // Format route display name with better error handling
    const formatRouteDisplayName = (route) => {
        if (!route) return 'Unknown Route';
        
        const sourceName = route.source?.name || 'Unknown Source';
        const destName = route.destination?.name || 'Unknown Destination';
        const distance = route.distance ? `${route.distance.toFixed(1)}km` : '';
        const vehicleType = route.vehicleCategory || route.vehicleType || '';
        
        return `${sourceName} → ${destName}${distance ? ` (${distance})` : ''}${vehicleType ? ` - ${vehicleType}` : ''}`;
    };

    return (
        <Dialog
            open={open}
            handler={handleClose}
            size="xl"
            className="max-h-[90vh] overflow-y-auto"
        >
            <DialogHeader>
                <Typography variant="h5" className="font-bold">
                    {t("fleetOps.createTrip.title")}
                </Typography>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
                <DialogBody divider className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-6">
                    {/* Saved Routes Section */}
                    <div className="sm:col-span-2">
                        <Card className="mb-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200">
                            <CardBody className="p-4">
                                <div className="flex items-center gap-2 mb-3">
                                    <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd"/>
                                    </svg>
                                    <Typography variant="h6" color="blue-gray" className="font-semibold">
                                        {t("fleetOps.createTrip.selectRoute")}
                                    </Typography>
                                </div>
                                
                                <Typography variant="small" color="gray" className="mb-3">
                                    {t("fleetOps.createTrip.selectRouteDescription")}
                                </Typography>

                                <Select
                                    label={selectedSavedRoute && selectedRouteDisplay ? selectedRouteDisplay : t("fleetOps.createTrip.selectRouteLabel")}
                                    value={selectedSavedRoute}
                                    onChange={handleSavedRouteSelection}
                                    disabled={isLoadingSavedRoutes}
                                    className="!border-blue-300 focus:!border-blue-500"
                                    required
                                >
                                    <Option value="">{t("fleetOps.createTrip.pleaseSelectRoute")}</Option>
                                    {isLoadingSavedRoutes ? (
                                        <Option disabled>{t("fleetOps.createTrip.loadingRoutes")}</Option>
                                    ) : savedRoutes.length === 0 ? (
                                        <Option disabled>{t("fleetOps.createTrip.noRoutesAvailable")}</Option>
                                    ) : (
                                        savedRoutes.map((route) => (
                                            <Option key={route._id} value={route._id}>
                                                {formatRouteDisplayName(route)}
                                            </Option>
                                        ))
                                    )}
                                </Select>

                                {selectedSavedRoute && (
                                    <div className="mt-3 p-3 bg-white rounded-lg border border-blue-200">
                                        <Typography variant="small" className="font-semibold text-blue-gray-800">
                                            {t("fleetOps.createTrip.selectedRouteDetails")}
                                        </Typography>
                                        {(() => {
                                            const route = savedRoutes.find(r => r._id === selectedSavedRoute);
                                            return route ? (
                                                <div className="mt-2 space-y-1">
                                                    <Typography variant="small" className="text-gray-700">
                                                        <span className="font-medium">{t("fleetOps.createTrip.route")}:</span> {route.source?.name} → {route.destination?.name}
                                                    </Typography>
                                                    <Typography variant="small" className="text-gray-700">
                                                        <span className="font-medium">{t("fleetOps.createTrip.distance")}:</span> {route.distance?.toFixed(2)} km
                                                    </Typography>
                                                    <Typography variant="small" className="text-gray-700">
                                                        <span className="font-medium">{t("fleetOps.createTrip.vehicle")}:</span> {route.vehicleCategory} - {route.vehicleType}
                                                    </Typography>
                                                    <Typography variant="small" className="text-gray-700">
                                                        <span className="font-medium">{t("fleetOps.createTrip.fuelCost")}:</span> ₹{route.fuelCost?.toFixed(2)}
                                                    </Typography>
                                                    {(route.checkpoint1?.name || route.checkpoint2?.name || route.checkpoint3?.name) && (
                                                        <Typography variant="small" className="text-gray-700">
                                                            <span className="font-medium">{t("fleetOps.createTrip.checkpoints")}:</span> 
                                                            {[route.checkpoint1?.name, route.checkpoint2?.name, route.checkpoint3?.name]
                                                                .filter(Boolean)
                                                                .join(', ')}
                                                        </Typography>
                                                    )}
                                                </div>
                                            ) : null;
                                        })()}
                                    </div>
                                )}
                            </CardBody>
                        </Card>
                    </div>

                    {/* Vendor Selection */}
                    <Select
                        label={t("fleetOps.createTrip.selectVendor")}
                        name="vendorId"
                        value={newTrip.vendorId}
                        onChange={(value) => {
                            const selectedVendor = mockVendors.find(vendor => vendor._id === value);
                            setNewTrip((prev) => ({
                                ...prev,
                                vendorId: value,
                                vendorName: selectedVendor ? selectedVendor.name : "",
                            }));
                        }}
                        required
                    >
                        {mockVendors.map((vendor) => (
                            <Option key={vendor._id} value={vendor._id}>
                                {vendor.name}
                            </Option>
                        ))}
                    </Select>

                    {/* Departure Date and Time */}
                    <Input
                        type="datetime-local"
                        name="departureDateTime"
                        label={t("fleetOps.createTrip.departureDateTime")}
                        value={newTrip.departureDateTime}
                        onChange={handleChange}
                        required
                    />

                    {/* Vehicle Selection */}
                    <Select
                        label={t("fleetOps.createTrip.selectVehicle")}
                        name="vehicleNumber"
                        value={newTrip.vehicleNumber}
                        onChange={(value) => {
                            const selectedAssignment = vehicleDriverAssignments[value];
                            setNewTrip((prev) => ({
                                ...prev,
                                vehicleId: selectedAssignment ? selectedAssignment.vehicleId : "", // Use the MongoDB ObjectId
                                vehicleNumber: value, // This is now the actual vehicleNumber
                                driverId: selectedAssignment ? selectedAssignment.driver.driverId : "",
                                driverName: selectedAssignment ? selectedAssignment.driver.driverName : "",
                            }));
                        }}
                        required
                        disabled={loadingState.assignments}
                    >
                        {loadingState.assignments ? (
                            <Option disabled>{t("fleetOps.createTrip.loadingVehicles")}</Option>
                        ) : errorState.assignments ? (
                            <Option disabled>Error: {errorState.assignments}</Option>
                        ) : Object.keys(vehicleDriverAssignments).length === 0 ? (
                            <Option disabled>{t("fleetOps.createTrip.noVehiclesAvailable")}</Option>
                        ) : (
                            Object.entries(vehicleDriverAssignments).map(([vehicleNumber, assignment]) => (
                                <Option key={vehicleNumber} value={vehicleNumber}>
                                    {assignment.vehicleNumber} (Driver: {assignment.driver.driverName})
                                </Option>
                            ))
                        )}
                    </Select>

                    {/* Display Driver Name (read-only) */}
                    <Input
                        label={t("fleetOps.createTrip.assignedDriverName")}
                        name="driverName"
                        value={newTrip.driverName}
                        readOnly
                        disabled
                        className="pointer-events-none"
                    />

                    {/* Freight Amount */}
                    <Input
                        type="number"
                        name="freightAmount"
                        label={t("fleetOps.createTrip.freightAmount")}
                        placeholder={t("fleetOps.createTrip.placeholders.freightAmount")}
                        value={newTrip.freightAmount}
                        onChange={handleChange}
                        min="0"
                        required
                    />

                    {/* Advance Amount */}
                    <Input
                        type="number"
                        name="advanceAmount"
                        label={t("fleetOps.createTrip.advanceAmount")}
                        placeholder={t("fleetOps.createTrip.placeholders.advanceAmount")}
                        value={newTrip.advanceAmount}
                        onChange={handleChange}
                        min="0"
                        required
                    />

                    {/* Load Type */}
                    <Input
                        type="text"
                        name="loadType"
                        label={t("fleetOps.createTrip.loadType")}
                        placeholder={t("fleetOps.createTrip.placeholders.loadType")}
                        value={newTrip.loadType}
                        onChange={handleChange}
                        required
                    />

                    {/* Load in Tons */}
                    <Input
                        type="number"
                        name="loadInTons"
                        label={t("fleetOps.createTrip.loadInTons")}
                        placeholder={t("fleetOps.createTrip.placeholders.loadInTons")}
                        value={newTrip.loadInTons}
                        onChange={handleChange}
                        min="0"
                        step="0.1"
                        required
                    />
                    
                    {/* Quantity */}
                    <Input
                        type="number"
                        name="quantity"
                        label={t("fleetOps.createTrip.quantity")}
                        placeholder={t("fleetOps.createTrip.placeholders.quantity")}
                        value={newTrip.quantity}
                        onChange={handleChange}
                        min="0"
                        required
                    />

                </DialogBody>
                <DialogFooter className="flex justify-end gap-4 p-6">
                    <Button variant="outlined" color="red" onClick={handleClose}>
                        {t("fleetOps.createTrip.cancel")}
                    </Button>
                    <Button
                        color="green"
                        type="submit"
                        className="w-full sm:w-auto"
                        disabled={calculatingRoute || !!routeCalculationError || Object.values(loadingState).some(Boolean)}
                    >
                        {t("fleetOps.createTrip.submit")}
                    </Button>
                </DialogFooter>
            </form>
        </Dialog>
    );
}
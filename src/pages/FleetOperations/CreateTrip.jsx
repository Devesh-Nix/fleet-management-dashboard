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
} from "@material-tailwind/react";

// Define API Base URL for consistency
const API_BASE_URL = "https://api.veyza.in/veyza-api/v0";

// IMPORTANT: Replace with your actual Google Maps API Key
const Maps_API_KEY = "YOUR_Maps_API_KEY"; // Ensure this is correctly loaded in index.html

export default function CreateTripModal({ open, handleClose, onTripCreated }) {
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
        calculatedEtaHours: "", // NEW: Store calculated ETA hours
        calculatedEtaMinutes: "", // NEW: Store calculated ETA minutes
        freightAmount: "",
        advanceAmount: "",
        loadType: "",
        loadInTons: "",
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

    /**
     * Generic utility function to fetch data from the API.
     * @param {string} endpoint - The API endpoint (e.g., "geofences").
     * @param {function} setter - The state setter function for the fetched data.
     * @param {string} loadingKey - Key in `loadingState` to manage loading status.
     * @param {string} errorKey - Key in `errorState` to manage error messages.
     * @param {string|null} dataPath - Optional. The key in the API response object that contains the actual data array (e.g., 'assignments'). If null, the entire response is used.
     */
    const fetchData = useCallback(async (endpoint, setter, loadingKey, errorKey, dataPath = null) => {
        if (!token) {
            setErrorState(prev => ({ ...prev, [errorKey]: "Authentication token not found. Please log in." }));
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
        fetchData("vehicle-driver-assignments", (assignmentsArray) => {
            const mappedAssignments = {};
            if (Array.isArray(assignmentsArray)) {
                assignmentsArray.forEach(assignment => {
                    const vehicleId = assignment.vehicleId?._id;
                    const vehicleNumber = assignment.vehicleId?.vehicleNumber;
                    const driverInfo = assignment.driverId ? {
                        driverId: assignment.driverId._id,
                        driverName: assignment.driverId.driverName,
                        driverContact: assignment.driverId.mobile,
                        assignedAt: assignment.assignedAt
                    } : null;

                    if (vehicleId && vehicleNumber && driverInfo && assignment.isActive !== false) {
                        mappedAssignments[vehicleId] = { vehicleNumber, driver: driverInfo };
                    } else {
                        console.warn('Skipping assignment due to missing/invalid data or inactive status:', assignment);
                    }
                });
            } else {
                console.error("Expected an array for vehicle-driver assignments, but received:", assignmentsArray);
                setErrorState(prev => ({ ...prev, assignments: "Invalid assignments data format." }));
            }
            setVehicleDriverAssignments(mappedAssignments);
        }, 'assignments', 'assignments', 'assignments');
    }, [fetchData]);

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

    // Combined handler for all form field changes (Input and Select)
    const handleChange = useCallback((eOrValue, name) => {
        if (typeof eOrValue === 'object' && eOrValue !== null && eOrValue.target) {
            const { name: inputName, value } = eOrValue.target;
            setNewTrip((prev) => ({ ...prev, [inputName]: value }));
        } else {
            setNewTrip((prev) => ({ ...prev, [name]: eOrValue }));
        }
    }, []);

    // Function to calculate route and ETA using Google Maps Directions API
    const calculateRouteAndETA = useCallback(async () => {
        const sourceGeofence = geofences.find(gf => gf._id === newTrip.sourceGeofenceId);
        const destinationGeofence = geofences.find(gf => gf._id === newTrip.destinationGeofenceId);

        if (!sourceGeofence || !destinationGeofence) {
            setRouteCalculationError("Please select both source and destination geofences to calculate route.");
            setCalculatedRouteInfo(null);
            setNewTrip(prev => ({ ...prev, expected_distance: "", calculatedEtaHours: "", calculatedEtaMinutes: "" }));
            return;
        }

        setCalculatingRoute(true);
        setRouteCalculationError("");
        setCalculatedRouteInfo(null);
        setNewTrip(prev => ({ ...prev, expected_distance: "", calculatedEtaHours: "", calculatedEtaMinutes: "" }));


        if (!window.google || !window.google.maps || !window.google.maps.DirectionsService) {
            setRouteCalculationError("Google Maps API not loaded. Please check your script tag in index.html.");
            setCalculatingRoute(false);
            return;
        }

        try {
            const directionsService = new window.google.maps.DirectionsService();
            const request = {
                origin: { lat: sourceGeofence.lat, lng: sourceGeofence.lng },
                destination: { lat: destinationGeofence.lat, lng: destinationGeofence.lng },
                travelMode: window.google.maps.TravelMode.DRIVING,
                drivingOptions: {
                    departureTime: new Date(Date.now()),
                    trafficModel: 'bestguess',
                },
            };

            const response = await new Promise((resolve, reject) => {
                directionsService.route(request, (result, status) => {
                    if (status === window.google.maps.DirectionsStatus.OK) {
                        resolve(result);
                    } else {
                        reject(new Error(`Directions request failed: ${status}`));
                    }
                });
            });

            if (response.routes && response.routes.length > 0) {
                const route = response.routes[0];
                const leg = route.legs[0];

                const distanceInMeters = leg.distance.value; // Distance in meters
                const distanceInKm = distanceInMeters / 1000; // Convert to kilometers
                const TRUCK_SPEED_KM_PER_HOUR = 50; // Truck speed in km/hr

                // Calculate ETA in hours based on truck speed
                const etaInHours = distanceInKm / TRUCK_SPEED_KM_PER_HOUR;
                const hours = Math.floor(etaInHours);
                const minutes = Math.round((etaInHours - hours) * 60);

                console.log(`Route calculation: Distance=${distanceInKm.toFixed(2)}km, Speed=${TRUCK_SPEED_KM_PER_HOUR}km/h, ETA=${hours}h ${minutes}m`);

                setCalculatedRouteInfo({
                    distance: leg.distance.text, // e.g., "100 km"
                    googleDuration: leg.duration.text, // Google's estimated duration
                    calculatedEta: `${hours} hours ${minutes} minutes`, // Our custom calculated ETA based on truck speed
                    truckSpeed: TRUCK_SPEED_KM_PER_HOUR, // Include truck speed for display
                });

                setNewTrip(prev => ({
                    ...prev,
                    expected_distance: distanceInKm.toFixed(2), // Store distance in KM
                    calculatedEtaHours: hours,
                    calculatedEtaMinutes: minutes,
                }));

            } else {
                setRouteCalculationError("No route found between selected geofences. Try different locations.");
            }

        } catch (error) {
            console.error("Error calculating route:", error);
            setRouteCalculationError("Error calculating route: " + error.message);
            setCalculatedRouteInfo(null);
        } finally {
            setCalculatingRoute(false);
        }
    }, [geofences, newTrip.sourceGeofenceId, newTrip.destinationGeofenceId]);

    // Trigger route calculation when source or destination changes
    useEffect(() => {
        if (newTrip.sourceGeofenceId && newTrip.destinationGeofenceId) {
            calculateRouteAndETA();
        } else {
            setCalculatedRouteInfo(null);
            setRouteCalculationError("");
            setNewTrip(prev => ({
                ...prev,
                expected_distance: "",
                calculatedEtaHours: "",
                calculatedEtaMinutes: ""
            }));
        }
    }, [newTrip.sourceGeofenceId, newTrip.destinationGeofenceId, calculateRouteAndETA]);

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
            vendorId: "",
            vendorName: "",
        });
        setCalculatedRouteInfo(null);
        setCalculatingRoute(false);
        setRouteCalculationError("");
    }, []);

    // Effect to reset form when modal opens if it was previously closed
    useEffect(() => {
        if (open) {
            resetForm();
        }
    }, [open, resetForm]);

    // Submit trip
    const handleSubmit = async (e) => {
        e.preventDefault();

        // Enhanced validation
        if (!newTrip.vehicleId || !newTrip.sourceGeofenceId || !newTrip.destinationGeofenceId || !newTrip.expected_distance) {
            alert("Please fill in all required fields: Vehicle, Source, Destination, and ensure route distance is calculated.");
            return;
        }
        if (calculatingRoute) {
            alert("Please wait for route calculation to complete.");
            return;
        }
        if (routeCalculationError) {
            alert("Cannot create trip due to route calculation error: " + routeCalculationError);
            return;
        }

        // Validate new fields
        const freight = parseFloat(newTrip.freightAmount);
        const advance = parseFloat(newTrip.advanceAmount);
        const tons = parseFloat(newTrip.loadInTons);

        if (isNaN(freight) || freight < 0 || isNaN(advance) || advance < 0) {
            alert("Freight Amount and Advance Amount must be valid positive numbers.");
            return;
        }
        if (!newTrip.loadType) {
            alert("Please enter a Load Type.");
            return;
        }
        if (isNaN(tons) || tons <= 0) {
            alert("Load in Tons must be a valid positive number.");
            return;
        }
        if (!newTrip.vendorId) {
            alert("Please select a Vendor.");
            return;
        }

        // Create trip object for frontend handling (no API call)
        const tripData = {
            vehicle: {
                id: newTrip.vehicleId,
                number: newTrip.vehicleNumber,
            },
            driver: {
                id: newTrip.driverId,
                name: newTrip.driverName,
            },
            source: newTrip.sourceGeofenceId,
            destination: newTrip.destinationGeofenceId,
            // Add actual geofence names
            sourceGeofenceName: geofences.find(g => g._id === newTrip.sourceGeofenceId)?.name || "Unknown Source",
            destinationGeofenceName: geofences.find(g => g._id === newTrip.destinationGeofenceId)?.name || "Unknown Destination",
            expected_distance: Number(newTrip.expected_distance),
            expected_eta_hours: Number(newTrip.calculatedEtaHours),
            expected_eta_minutes: Number(newTrip.calculatedEtaMinutes),
            freight_amount: freight,
            advance_amount: advance,
            load_type: newTrip.loadType,
            load_in_tons: tons,
            vendor: {
                id: newTrip.vendorId,
                name: newTrip.vendorName,
            },
            // Add timestamp for trip creation
            created_at: new Date().toISOString(),
            status: "scheduled"
        };

        try {
            console.log("Trip created successfully (frontend only):", tripData);
            alert("Trip created successfully!");
            
            // Call the parent component's callback to add trip to the list
            if (onTripCreated) onTripCreated(tripData);
            
            // Close the modal
            handleClose();
        } catch (error) {
            console.error("Error creating trip:", error);
            alert("Error: " + error.message);
        }
    };

    return (
        <Dialog
            open={open}
            handler={handleClose}
            size="xl"
            className="max-h-[70vh] overflow-y-auto"
        >
            <DialogHeader>
                <Typography variant="h5" className="font-bold">
                    Create a New Trip
                </Typography>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
                <DialogBody divider className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {/* Vendor Selection */}
                    <Select
                        label="Select Vendor"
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

                    {/* Empty space to maintain grid layout */}
                    <div></div>

                    {/* Vehicle Selection */}
                    <Select
                        label="Select Vehicle"
                        name="vehicleId"
                        value={newTrip.vehicleId}
                        onChange={(value) => {
                            const selectedAssignment = vehicleDriverAssignments[value];
                            setNewTrip((prev) => ({
                                ...prev,
                                vehicleId: value,
                                vehicleNumber: selectedAssignment ? selectedAssignment.vehicleNumber : "",
                                driverId: selectedAssignment ? selectedAssignment.driver.driverId : "",
                                driverName: selectedAssignment ? selectedAssignment.driver.driverName : "",
                            }));
                        }}
                        required
                        disabled={loadingState.assignments}
                    >
                        {loadingState.assignments ? (
                            <Option disabled>Loading vehicles and assigned drivers...</Option>
                        ) : errorState.assignments ? (
                            <Option disabled>Error: {errorState.assignments}</Option>
                        ) : Object.keys(vehicleDriverAssignments).length === 0 ? (
                            <Option disabled>No vehicles available</Option>
                        ) : (
                            Object.entries(vehicleDriverAssignments).map(([vehicleId, assignment]) => (
                                <Option key={vehicleId} value={vehicleId}>
                                    {assignment.vehicleNumber} (Driver: {assignment.driver.driverName})
                                </Option>
                            ))
                        )}
                    </Select>

                    {/* Display Driver Name (read-only) */}
                    <Input
                        label="Assigned Driver Name"
                        name="driverName"
                        value={newTrip.driverName}
                        readOnly
                        disabled
                        className="pointer-events-none"
                    />

                    {/* Source Geofence Selection */}
                    <Select
                        label="Select Source Geofence"
                        name="sourceGeofenceId"
                        value={newTrip.sourceGeofenceId}
                        onChange={(value) => handleChange(value, "sourceGeofenceId")}
                        required
                        disabled={loadingState.geofences}
                    >
                        {loadingState.geofences ? (
                            <Option disabled>Loading geofences...</Option>
                        ) : errorState.geofences ? (
                            <Option disabled>Error: {errorState.geofences}</Option>
                        ) : geofences.length === 0 ? (
                            <Option disabled>No geofences available</Option>
                        ) : (
                            geofences.map((gf) => (
                                <Option key={gf._id} value={gf._id}>
                                    {gf.name}
                                </Option>
                            ))
                        )}
                    </Select>

                    {/* Destination Geofence Selection */}
                    <Select
                        label="Select Destination Geofence"
                        name="destinationGeofenceId"
                        value={newTrip.destinationGeofenceId}
                        onChange={(value) => handleChange(value, "destinationGeofenceId")}
                        required
                        disabled={loadingState.geofences}
                    >
                        {loadingState.geofences ? (
                            <Option disabled>Loading geofences...</Option>
                        ) : errorState.geofences ? (
                            <Option disabled>Error: {errorState.geofences}</Option>
                        ) : geofences.length === 0 ? (
                            <Option disabled>No geofences available</Option>
                        ) : (
                            geofences.map((gf) => (
                                <Option key={gf._id} value={gf._id}>
                                    {gf.name}
                                </Option>
                            ))
                        )}
                    </Select>

                    {/* Display Calculated Route Info (Distance & ETA) */}
                    <div className="sm:col-span-2">
                        {calculatingRoute && (
                            <div className="flex items-center gap-2 text-blue-500">
                                <Spinner className="h-4 w-4" />
                                <Typography variant="small">Calculating route and ETA...</Typography>
                            </div>
                        )}
                        {routeCalculationError && (
                            <Typography variant="small" color="red">
                                {routeCalculationError}
                            </Typography>
                        )}
                        {calculatedRouteInfo && (
                            <div className="mt-2 p-3 bg-blue-gray-50 rounded-lg">
                                <Typography variant="small" className="font-semibold">Calculated Route Details:</Typography>
                                <Typography variant="small">Distance: {calculatedRouteInfo.distance}</Typography>
                                <Typography variant="small" className="font-bold text-green-600">
                                    Estimated Travel Time: {calculatedRouteInfo.calculatedEta}
                                </Typography>
                            </div>
                        )}
                    </div>

                    {/* Freight Amount */}
                    <Input
                        type="number"
                        name="freightAmount"
                        label="Freight Amount"
                        placeholder="e.g., 50000"
                        value={newTrip.freightAmount}
                        onChange={(e) => handleChange(e, "freightAmount")}
                        min="0"
                        required
                    />

                    {/* Advance Amount */}
                    <Input
                        type="number"
                        name="advanceAmount"
                        label="Advance Amount"
                        placeholder="e.g., 10000"
                        value={newTrip.advanceAmount}
                        onChange={(e) => handleChange(e, "advanceAmount")}
                        min="0"
                        required
                    />

                    {/* Load Type - Now an Input field */}
                    <Input
                        type="text"
                        name="loadType"
                        label="Load Type"
                        placeholder="e.g., Full Load, Partial Load"
                        value={newTrip.loadType}
                        onChange={(e) => handleChange(e, "loadType")}
                        required
                    />

                    {/* Load in Tons */}
                    <Input
                        type="number"
                        name="loadInTons"
                        label="Load in Tons"
                        placeholder="e.g., 15.5"
                        value={newTrip.loadInTons}
                        onChange={(e) => handleChange(e, "loadInTons")}
                        min="0"
                        step="0.1"
                        required
                    />
                </DialogBody>
                <DialogFooter className="flex justify-end gap-4">
                    <Button variant="outlined" color="red" onClick={handleClose}>
                        Cancel
                    </Button>
                    <Button
                        color="green"
                        type="submit"
                        className="w-full sm:w-auto"
                        disabled={calculatingRoute || !!routeCalculationError || Object.values(loadingState).some(Boolean)}
                    >
                        Submit
                    </Button>
                </DialogFooter>
            </form>
        </Dialog>
    );
}
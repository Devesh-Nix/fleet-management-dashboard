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

    /**
     * Generic utility function to fetch data from the API.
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

                const distanceInMeters = leg.distance.value;
                const distanceInKm = distanceInMeters / 1000;
                const TRUCK_SPEED_KM_PER_HOUR = 50;

                const etaInHours = distanceInKm / TRUCK_SPEED_KM_PER_HOUR;
                const hours = Math.floor(etaInHours);
                const minutes = Math.round((etaInHours - hours) * 60);

                console.log(`Route calculation: Distance=${distanceInKm.toFixed(2)}km, Speed=${TRUCK_SPEED_KM_PER_HOUR}km/h, ETA=${hours}h ${minutes}m`);

                setCalculatedRouteInfo({
                    distance: leg.distance.text,
                    googleDuration: leg.duration.text,
                    calculatedEta: `${hours} hours ${minutes} minutes`,
                    truckSpeed: TRUCK_SPEED_KM_PER_HOUR,
                });

                setNewTrip(prev => ({
                    ...prev,
                    expected_distance: distanceInKm.toFixed(2),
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
            quantity: "",
            departureDateTime: "",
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
        const quantity = parseInt(newTrip.quantity, 10);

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
        if (isNaN(quantity) || quantity <= 0) {
            alert("Quantity must be a valid positive whole number.");
            return;
        }
        if (!newTrip.vendorId) {
            alert("Please select a Vendor.");
            return;
        }
        if (!newTrip.departureDateTime) {
            alert("Please select a departure date and time.");
            return;
        }

        // Get geofence names for display
        const sourceGeofence = geofences.find(g => g._id === newTrip.sourceGeofenceId);
        const destinationGeofence = geofences.find(g => g._id === newTrip.destinationGeofenceId);
        const selectedVendor = mockVendors.find(v => v._id === newTrip.vendorId);

        // Calculate ETA based on departure time and duration
        const departureDate = new Date(newTrip.departureDateTime);
        const etaDate = new Date(departureDate.getTime() + 
            ((parseInt(newTrip.calculatedEtaHours) || 0) * 60 + (parseInt(newTrip.calculatedEtaMinutes) || 0)) * 60 * 1000);

        // Create the trip data array in the exact format expected by the table
        // Following the column order from the Trips component
        const formattedTrip = [
            newTrip.vehicleNumber || "N/A", // Vehicle No
            newTrip.driverName || "N/A", // Driver Name  
            generateDriverContact(), // Driver Contact
            selectedVendor?.name || "N/A", // Vendor
            sourceGeofence?.name || "Unknown Source", // Source
            destinationGeofence?.name || "Unknown Destination", // Destination
            `${newTrip.expected_distance || 0} km`, // KM
            formatDateTime(etaDate), // ETA
            formatDateTime(departureDate), // Schedule Departure
            "-", // Actual Departure
            "-", // Departure Status (Early/Delay)
            formatETA(newTrip.calculatedEtaHours, newTrip.calculatedEtaMinutes), // Duration
            "-", // Actual Arrival
            "-", // Arrival Status (Early/Delay)
            "-", // Actual Duration
            "Pending", // Trip Start Doc
            "Pending", // POD
            "-", // Delay Reason
            newTrip.loadType || "N/A", // Load Type
            newTrip.loadInTons?.toString() || "0", // Load in Tons
            newTrip.freightAmount?.toString() || "0", // Freight Amount
            newTrip.advanceAmount?.toString() || "0", // Advance Amount
            "-", // Invoice/E-way Bill
            "-", // POD Document
            "-", // Penalty
            "-" // Invoice Value
        ];

        // Also create structured trip data for potential API calls or other uses
        const tripData = {
            id: Date.now().toString(), // Generate unique ID
            vehicle: {
                id: newTrip.vehicleId,
                number: newTrip.vehicleNumber,
            },
            driver: {
                id: newTrip.driverId,
                name: newTrip.driverName,
            },
            source: {
                id: newTrip.sourceGeofenceId,
                name: sourceGeofence?.name || "Unknown Source"
            },
            destination: {
                id: newTrip.destinationGeofenceId,
                name: destinationGeofence?.name || "Unknown Destination"
            },
            expected_distance: Number(newTrip.expected_distance),
            expected_eta_hours: Number(newTrip.calculatedEtaHours),
            expected_eta_minutes: Number(newTrip.calculatedEtaMinutes),
            freight_amount: freight,
            advance_amount: advance,
            load_type: newTrip.loadType,
            load_in_tons: tons,
            quantity: quantity,
            departure_datetime: newTrip.departureDateTime,
            vendor: {
                id: newTrip.vendorId,
                name: selectedVendor?.name || "N/A",
            },
            created_at: new Date().toISOString(),
            status: "scheduled",
            formattedTrip: formattedTrip // Include the formatted array for table display
        };

        try {
            console.log("Trip created successfully:", tripData);
            console.log("Formatted trip array:", formattedTrip);
            
            // Call the parent component's callback with the trip data
            if (onTripCreated) {
                onTripCreated(tripData);
            }
            
            alert("Trip created successfully!");
            handleClose();
            resetForm();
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
            className="max-h-[90vh] overflow-y-auto"
        >
            <DialogHeader>
                <Typography variant="h5" className="font-bold">
                    Create a New Trip
                </Typography>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
                <DialogBody divider className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-6">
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

                    {/* Departure Date and Time */}
                    <Input
                        type="datetime-local"
                        name="departureDateTime"
                        label="Departure Date and Time"
                        value={newTrip.departureDateTime}
                        onChange={handleChange}
                        required
                    />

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
                            <Option disabled>Loading vehicles...</Option>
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
                        onChange={handleChange}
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
                        onChange={handleChange}
                        min="0"
                        required
                    />

                    {/* Load Type */}
                    <Input
                        type="text"
                        name="loadType"
                        label="Load Type"
                        placeholder="e.g., Full Load, Partial Load"
                        value={newTrip.loadType}
                        onChange={handleChange}
                        required
                    />

                    {/* Load in Tons */}
                    <Input
                        type="number"
                        name="loadInTons"
                        label="Load in Tons"
                        placeholder="e.g., 15.5"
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
                        label="Quantity"
                        placeholder="e.g., 500"
                        value={newTrip.quantity}
                        onChange={handleChange}
                        min="0"
                        required
                    />

                </DialogBody>
                <DialogFooter className="flex justify-end gap-4 p-6">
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
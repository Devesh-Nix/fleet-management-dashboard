import React, { useEffect, useState } from "react";
import {
  Card,
  CardBody,
  Typography,
  Input,
  Button,
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
  Select,
  Option,
  Chip,
  IconButton,
} from "@material-tailwind/react";
import { PlusIcon, XMarkIcon, UserPlusIcon } from "@heroicons/react/24/outline";

export default function VehicleTab() {
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingDrivers, setLoadingDrivers] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [selectedDriverId, setSelectedDriverId] = useState("");
  const [assignedDrivers, setAssignedDrivers] = useState({});

  const token = localStorage.getItem("authToken");

  useEffect(() => {
    async function fetchVehicles() {
      try {
        const response = await fetch("https://api.veyza.in/veyza-api/v0/vehicles", {
          headers: {
            "Content-Type": "application/json",
            "Authorization": token ? `Bearer ${token}` : "",
          },
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error("Failed to fetch vehicle data");
        }

        const data = await response.json();
        setVehicles(Array.isArray(data) ? data : data.data || []);
        setLoading(false);
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    }

    fetchVehicles();
  }, [token]);

  useEffect(() => {
    async function fetchDrivers() {
      try {
        const response = await fetch("https://api.veyza.in/veyza-api/v0/driver/all-locations", {
          headers: {
            "Content-Type": "application/json",
            "Authorization": token ? `Bearer ${token}` : "",
          },
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error("Failed to fetch drivers data");
        }        const data = await response.json();
        setDrivers(data?.data || []);
      } catch (err) {
        console.error("Error fetching drivers:", err);
        setDrivers([]);
      } finally {
        setLoadingDrivers(false);
      }
    }

    fetchDrivers();
  }, [token]);
  // Fetch existing driver assignments
  useEffect(() => {
    async function fetchDriverAssignments() {
      try {
        const response = await fetch("https://api.veyza.in/veyza-api/v0/vehicle-driver-assignments", {
          headers: {
            "Content-Type": "application/json",
            "Authorization": token ? `Bearer ${token}` : "",
          },
          credentials: "include",
        });

        if (response.ok) {
          const data = await response.json();
          const assignments = data.assignments || [];
          console.log('Fetched driver assignments:', assignments);
          
          // Convert assignments to the format expected by the component
          // Use both vehicle ID and vehicle number for mapping to ensure we catch all assignments
          const assignmentMap = {};
          
          assignments.forEach(assignment => {
            if (!assignment.isActive) return; // Skip inactive assignments
            
            // Extract vehicle information
            let vehicleId = null;
            let vehicleNumber = null;
            
            if (assignment.vehicleId) {
              // If vehicleId is populated (object), get the _id and vehicleNumber
              if (typeof assignment.vehicleId === 'object') {
                vehicleId = assignment.vehicleId._id;
                vehicleNumber = assignment.vehicleId.vehicleNumber || assignment.vehicleNumber;
              } else {
                // If vehicleId is just a string (ObjectId)
                vehicleId = assignment.vehicleId;
                vehicleNumber = assignment.vehicleNumber;
              }
            }
            
            // Extract driver information
            let driverInfo = null;
            if (assignment.driverId) {
              if (typeof assignment.driverId === 'object') {
                // Populated driver object
                driverInfo = {
                  _id: assignment.driverId._id,
                  driverName: assignment.driverId.driverName || assignment.driverName,
                  mobile: assignment.driverId.mobile || assignment.driverContact
                };
              } else {
                // Just driver ID - use assignment data
                driverInfo = {
                  _id: assignment.driverId,
                  driverName: assignment.driverName,
                  mobile: assignment.driverContact
                };
              }
            }
            
            if (driverInfo && (vehicleId || vehicleNumber)) {
              // Map by vehicle ID if available
              if (vehicleId) {
                if (!assignmentMap[vehicleId]) {
                  assignmentMap[vehicleId] = [];
                }
                assignmentMap[vehicleId].push(driverInfo);
              }
              
              // Also map by vehicle number for fallback
              if (vehicleNumber) {
                if (!assignmentMap[vehicleNumber]) {
                  assignmentMap[vehicleNumber] = [];
                }
                // Avoid duplicates
                const existsInArray = assignmentMap[vehicleNumber].some(driver => driver._id === driverInfo._id);
                if (!existsInArray) {
                  assignmentMap[vehicleNumber].push(driverInfo);
                }
              }
            }
          });
          
          console.log('Assignment map created:', assignmentMap);
          setAssignedDrivers(assignmentMap);
        } else {
          console.error('Failed to fetch driver assignments:', response.status, response.statusText);
        }
      } catch (err) {
        console.error("Error fetching driver assignments:", err);
      }
    }

    if (token) {
      fetchDriverAssignments();
    }
  }, [token]);

  const filteredVehicles = vehicles.filter((veh) =>
    veh.vehicleNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const handleAssignDriver = (vehicle) => {
    setSelectedVehicle(vehicle);
    setSelectedDriverId("");
    setAssignDialogOpen(true);
  };
  const handleConfirmAssign = async () => {
    if (!selectedVehicle || !selectedDriverId) return;

    try {
      const response = await fetch("https://api.veyza.in/veyza-api/v0/assign-driver-to-vehicle", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": token ? `Bearer ${token}` : "",
        },
        credentials: "include",
        body: JSON.stringify({
          vehicleId: selectedVehicle._id,
          driverId: selectedDriverId
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to assign driver");
      }

      const result = await response.json();
      
      // Update local state with the assignment
      const driver = drivers.find(d => d._id === selectedDriverId);
      if (driver) {
        const vehicleId = selectedVehicle._id;
        const vehicleNumber = selectedVehicle.vehicleNumber;
        
        // Update both vehicle ID and vehicle number mappings
        setAssignedDrivers(prev => {
          const newState = { ...prev };
          
          // Add to vehicle ID mapping
          if (!newState[vehicleId]) {
            newState[vehicleId] = [];
          }
          // Remove existing assignment if any (since one driver per vehicle)
          newState[vehicleId] = [driver];
          
          // Also update vehicle number mapping
          if (!newState[vehicleNumber]) {
            newState[vehicleNumber] = [];
          }
          newState[vehicleNumber] = [driver];
          
          return newState;
        });
      }

      setAssignDialogOpen(false);
      setSelectedVehicle(null);
      setSelectedDriverId("");
      
      // Show success message
      alert("Driver assigned successfully!");
      
    } catch (error) {
      console.error("Error assigning driver:", error);
      alert("Failed to assign driver: " + error.message);
    }
  };
  const handleRemoveDriver = async (vehicleId, driverId) => {
    try {
      const vehicle = vehicles.find(v => v._id === vehicleId);
      if (!vehicle) return;

      const response = await fetch(`https://api.veyza.in/veyza-api/v0/unassign-driver-from-vehicle/${vehicle._id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "Authorization": token ? `Bearer ${token}` : "",
        },
        credentials: "include"
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to unassign driver");
      }

      // Update local state - remove from both vehicle ID and vehicle number mappings
      setAssignedDrivers(prev => {
        const newState = { ...prev };
        const vehicleNumber = vehicle.vehicleNumber;
        
        // Remove from vehicle ID mapping
        if (newState[vehicleId]) {
          newState[vehicleId] = newState[vehicleId].filter(driver => driver._id !== driverId);
          if (newState[vehicleId].length === 0) {
            delete newState[vehicleId];
          }
        }
        
        // Remove from vehicle number mapping
        if (newState[vehicleNumber]) {
          newState[vehicleNumber] = newState[vehicleNumber].filter(driver => driver._id !== driverId);
          if (newState[vehicleNumber].length === 0) {
            delete newState[vehicleNumber];
          }
        }
        
        return newState;
      });

      alert("Driver unassigned successfully!");      
    } catch (error) {
      console.error("Error unassigning driver:", error);
      alert("Failed to unassign driver: " + error.message);
    }
  };

  // Get all assigned driver IDs across all vehicles
  const getAllAssignedDriverIds = () => {
    return Object.values(assignedDrivers)
      .flat()
      .map(driver => driver._id);
  };

  // Only show drivers not assigned to any vehicle
  const getAvailableDrivers = () => {
    if (!selectedVehicle) return drivers;
    const allAssignedDriverIds = getAllAssignedDriverIds();
    return drivers.filter(driver => !allAssignedDriverIds.includes(driver._id));
  };

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardBody>
          <div className="flex justify-between items-center mb-4">
            <Typography variant="h6">Vehicles</Typography>
            <div className="flex items-center gap-4">
              <Input
                type="text"
                placeholder="Search by vehicle number"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <Button color="blue">EXPORT</Button>
            </div>
          </div>
          {loading ? (
            <Typography>Loading...</Typography>
          ) : error ? (
            <Typography color="red">{error}</Typography>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-max table-auto text-left">
                <thead>
                  <tr className="bg-blue-gray-50">
                    <th className="p-3">Vehicle Number</th>
                    <th className="p-3">Created Date</th>
                    <th className="p-3">Expiry date</th>
                    <th className="p-3">Device ID</th>
                    <th className="p-3">SIM Number</th>
                    <th className="p-3">Assigned Drivers</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>                <tbody>
                  {filteredVehicles.map((veh, index) => {
                    // Try to find driver assignments using multiple keys
                    const vehicleId = veh._id;
                    const vehicleNumber = veh.vehicleNumber;
                    
                    // Check assignments by vehicle ID first, then by vehicle number
                    let vehicleDrivers = assignedDrivers[vehicleId] || assignedDrivers[vehicleNumber] || [];
                    
                    // Debug logging for troubleshooting
                    if (index === 0) { // Log for first vehicle only to avoid spam
                      console.log('Vehicle lookup:', {
                        vehicleId,
                        vehicleNumber,
                        availableKeys: Object.keys(assignedDrivers),
                        foundDrivers: vehicleDrivers
                      });
                    }

                    return (
                      <tr className="even:bg-blue-gray-50/50" key={veh._id || index}>
                        <td className="p-3">{veh.vehicleNumber || "N/A"}</td>
                        <td className="p-3">{veh.registrationDate || "N/A"}</td>
                        <td className="p-3">02/12/2028</td>
                        <td className="p-3">{veh.device || "N/A"}</td>
                        <td className="p-3">{veh.deviceID || "N/A"}</td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {vehicleDrivers.length === 0 ? (
                              <Typography variant="small" className="text-gray-500">
                                No drivers assigned
                              </Typography>
                            ) : (
                              vehicleDrivers.map((driver) => (
                                <Chip
                                  key={driver._id}
                                  value={driver.driverName}
                                  size="sm"
                                  variant="ghost"
                                  color="blue"
                                  className="text-xs"
                                  icon={
                                    <IconButton
                                      size="sm"
                                      variant="text"
                                      className="p-0 w-4 h-4"
                                      onClick={() => handleRemoveDriver(vehicleId, driver._id)}
                                    >
                                      <XMarkIcon className="w-3 h-3" />
                                    </IconButton>
                                  }
                                />
                              ))
                            )}
                          </div>
                        </td>
                        <td className="p-3">
                          <Button
                            size="sm"
                            variant="outlined"
                            color="blue"
                            className="flex items-center gap-2"
                            onClick={() => handleAssignDriver(veh)}
                            disabled={loadingDrivers}
                          >
                            <UserPlusIcon className="w-4 h-4" />
                            Assign Driver
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Assign Driver Dialog */}
      <Dialog open={assignDialogOpen} handler={setAssignDialogOpen} size="md">
        <DialogHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <UserPlusIcon className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <Typography variant="h5" className="text-gray-900">
                Assign Driver
              </Typography>
              <Typography variant="small" className="text-gray-600 font-normal">
                Vehicle: {selectedVehicle?.vehicleNumber}
              </Typography>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="px-6 py-4">
          {loadingDrivers ? (
            <div className="flex items-center justify-center py-8">
              <div className="flex flex-col items-center gap-3">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                <Typography variant="small" className="text-gray-600">
                  Loading drivers...
                </Typography>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="space-y-3">
                <Typography variant="h6" className="text-gray-800 font-semibold">
                  Select Driver
                </Typography>
                <Typography variant="small" className="text-gray-600 leading-relaxed">
                  Choose a driver from the list below to assign to this vehicle. Only available drivers are shown.
                </Typography>

                <div className="pt-2">
                  <Select
                    label="Choose Driver"
                    value={selectedDriverId}
                    onChange={(value) => setSelectedDriverId(value)}
                    className="!border-gray-300"
                    labelProps={{ className: "!text-gray-600" }}
                  >
                    {getAvailableDrivers().map((driver) => (
                      <Option key={driver._id} value={driver._id}>
                        <div className="flex flex-col py-1">
                          <span className="font-semibold text-gray-900">{driver.driverName}</span>
                          <span className="text-sm text-gray-500">📱 {driver.mobile}</span>
                        </div>
                      </Option>
                    ))}
                  </Select>
                </div>

                {getAvailableDrivers().length === 0 && (
                  <div className="mt-4 p-4 bg-orange-50 border border-orange-200 rounded-lg">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-orange-500 flex items-center justify-center">
                        <span className="text-white text-xs font-bold">!</span>
                      </div>
                      <Typography variant="small" className="text-orange-700 font-medium">
                        No Available Drivers
                      </Typography>
                    </div>
                    <Typography variant="small" className="text-orange-600 mt-1 ml-7">
                      All drivers are already assigned to this vehicle or no drivers exist in the system.
                    </Typography>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogBody>

        <DialogFooter className="flex justify-between items-center px-6 py-4 bg-gray-50">
          <Typography variant="small" className="text-gray-500">
            {getAvailableDrivers().length} available driver(s)
          </Typography>

          <div className="flex gap-3">
            <Button
              variant="outlined"
              color="gray"
              onClick={() => setAssignDialogOpen(false)}
              className="px-6"
            >
              Cancel
            </Button>
            <Button
              variant="filled"
              color="blue"
              onClick={handleConfirmAssign}
              disabled={!selectedDriverId || loadingDrivers}
              className="px-6 flex items-center gap-2"
            >
              <UserPlusIcon className="w-4 h-4" />
              Assign Driver
            </Button>
          </div>
        </DialogFooter>
      </Dialog>
    </div>
  );
}

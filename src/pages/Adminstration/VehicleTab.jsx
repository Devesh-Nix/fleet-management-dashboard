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
import { PlusIcon, XMarkIcon, UserPlusIcon, TruckIcon } from "@heroicons/react/24/outline";
import BulkAssignVehicleDriverModal from "../../components/BulkAssignVehicleDriverModal";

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
  const [bulkAssignModalOpen, setBulkAssignModalOpen] = useState(false);

  const token = localStorage.getItem("authToken");

  // Function to fetch vehicles data
  const fetchVehiclesData = async () => {
    try {
      // Fetch vehicle-driver assignments from the correct endpoint
      const response = await fetch("https://api.veyza.in/veyza-api/v0/vehicle-driver-assignments", {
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
      console.log('Vehicle assignments response:', data);
      
      if (data.success && data.data) {
        // Transform the data to match the expected format
        const transformedVehicles = data.data.map(vehicleAssignment => {
          const transformedVehicle = {
            _id: vehicleAssignment.vehicleId,
            vehicleNumber: vehicleAssignment.vehicleNumber,
            make: vehicleAssignment.vehicleMake,
            model: vehicleAssignment.vehicleModel,
            type: vehicleAssignment.vehicleType,
            status: vehicleAssignment.vehicleStatus,
            registrationDate: vehicleAssignment.createdDate || "N/A",
            device: vehicleAssignment.deviceId || "N/A",
            deviceID: vehicleAssignment.deviceId || "N/A",
            assignedDriver: vehicleAssignment.assignedDrivers || []
          };
          
          console.log(`Vehicle ${vehicleAssignment.vehicleNumber} assigned drivers:`, 
            vehicleAssignment.assignedDrivers?.map(d => `${d.driverName} (ID: ${d.driverId})`));
          
          return transformedVehicle;
        });
        
        console.log('Transformed vehicles:', transformedVehicles);
        setVehicles(transformedVehicles);
      } else {
        setVehicles([]);
      }
      setLoading(false);
    } catch (err) {
      console.error('Error fetching vehicles:', err);
      setError(err.message);
      setLoading(false);
    }
  };

  // Function to refetch vehicles data
  const refetchVehicles = async () => {
    setLoading(true);
    await fetchVehiclesData();
  };

  useEffect(() => {
    fetchVehiclesData();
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
      // Find the selected driver to get their mobile number
      const driver = drivers.find(d => d._id === selectedDriverId);
      if (!driver || !driver.mobile) {
        throw new Error("Driver mobile number not found");
      }

      // Double-check that this driver is not already assigned to any vehicle
      const allAssignedDriverIds = getAllAssignedDriverIds();
      if (allAssignedDriverIds.includes(driver._id)) {
        alert("This driver is already assigned to another vehicle. Please choose a different driver.");
        return;
      }

      const response = await fetch("https://api.veyza.in/veyza-api/v0/assign-driver-to-vehicle-by-mobile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": token ? `Bearer ${token}` : "",
        },
        credentials: "include",
        body: JSON.stringify({
          vehicleId: selectedVehicle._id,
          driverMobile: driver.mobile
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to assign driver");
      }

      const result = await response.json();
      console.log('Assignment result:', result);
      
      // Close dialog first
      setAssignDialogOpen(false);
      setSelectedVehicle(null);
      setSelectedDriverId("");
      
      // Show success message
      alert("Driver assigned successfully!");
      
      // Refetch the vehicles data to get updated assignments
      await refetchVehicles();
      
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
        credentials: "include",
        body: JSON.stringify({
          driverId: driverId // Send specific driver ID to remove
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to unassign driver");
      }

      alert("Driver unassigned successfully!");
      
      // Refetch the vehicles data to get updated assignments
      await refetchVehicles();
      
    } catch (error) {
      console.error("Error unassigning driver:", error);
      alert("Failed to unassign driver: " + error.message);
    }
  };

  // Get all assigned driver IDs across all vehicles
  const getAllAssignedDriverIds = () => {
    const assignedIds = vehicles
      .flatMap(vehicle => vehicle.assignedDriver || [])
      .map(driver => driver.driverId || driver._id); // Use driverId from backend response
    
    console.log('All assigned driver IDs:', assignedIds);
    return assignedIds;
  };

  // Only show drivers not assigned to any vehicle
  const getAvailableDrivers = () => {
    if (!selectedVehicle) return drivers;
    
    const allAssignedDriverIds = getAllAssignedDriverIds();
    const availableDrivers = drivers.filter(driver => {
      const isAssigned = allAssignedDriverIds.includes(driver._id);
      console.log(`Driver ${driver.driverName} (${driver._id}): ${isAssigned ? 'ASSIGNED' : 'AVAILABLE'}`);
      return !isAssigned;
    });
    
    console.log('Available drivers:', availableDrivers.map(d => `${d.driverName} (${d._id})`));
    return availableDrivers;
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
              <Button 
                size="md"
                className="flex items-center justify-center gap-2 px-6 py-3 text-xs bg-gradient-to-r from-purple-400 to-purple-500 text-white font-medium rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
                onClick={() => setBulkAssignModalOpen(true)}
                style={{ 
                  backgroundColor: 'rgb(125, 0, 255)',
                  minWidth: '140px',
                  height: '40px',
                  whiteSpace: 'nowrap'
                }}
              >
                <TruckIcon className="w-4 h-4 flex-shrink-0" />
                <span className="inline-block">Bulk Assign</span>
              </Button>
              <Button 
                size="md"
                className="flex items-center justify-center px-6 py-3 text-xs bg-gradient-to-r from-purple-400 to-purple-500 text-white font-medium rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
                style={{ 
                  backgroundColor: 'rgb(125, 0, 255)',
                  minWidth: '140px',
                  height: '40px',
                  whiteSpace: 'nowrap'
                }}
              >
                <span className="inline-block">EXPORT</span>
              </Button>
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
                    // Get assigned drivers directly from the vehicle's assignedDriver field
                    const vehicleDrivers = veh.assignedDriver || [];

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
                                  key={driver.driverId || driver._id}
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
                                      onClick={() => handleRemoveDriver(veh._id, driver.driverId || driver._id)}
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
                            size="md"
                            variant="outlined"
                            className="flex items-center gap-2 px-6 py-3 text-xs border-2 bg-gradient-to-r from-purple-200 to-purple-300 text-purple-700 border-purple-300 font-medium rounded-lg hover:shadow-md transition-all duration-200"
                            onClick={() => handleAssignDriver(veh)}
                            disabled={loadingDrivers}
                            style={{ 
                              minWidth: '140px'
                            }}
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
              size="md"
              variant="outlined"
              onClick={() => setAssignDialogOpen(false)}
              className="px-6 py-3 text-xs border-2 bg-gradient-to-r from-purple-200 to-purple-300 text-purple-700 border-purple-300 font-medium rounded-lg hover:shadow-md transition-all duration-200"
              style={{ 
                minWidth: '120px'
              }}
            >
              Cancel
            </Button>
            <Button
              size="md"
              onClick={handleConfirmAssign}
              disabled={!selectedDriverId || loadingDrivers}
              className="px-6 py-3 text-xs flex items-center gap-2 bg-gradient-to-r from-purple-400 to-purple-500 text-white font-medium rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
              style={{ 
                backgroundColor: 'rgb(125, 0, 255)',
                minWidth: '140px'
              }}
            >
              <UserPlusIcon className="w-4 h-4" />
              Assign Driver
            </Button>
          </div>
        </DialogFooter>
      </Dialog>

      {/* Bulk Assignment Modal */}
      <BulkAssignVehicleDriverModal
        open={bulkAssignModalOpen}
        handleClose={() => setBulkAssignModalOpen(false)}
        onAssignmentsCompleted={async (action) => {
          if (action === "refresh") {
            await refetchVehicles();
          }
        }}
      />
    </div>
  );
}

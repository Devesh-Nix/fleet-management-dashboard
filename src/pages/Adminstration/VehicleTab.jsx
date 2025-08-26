import React, { useEffect, useState } from "react";
import {
  Card,
  CardBody,
  Typography,
  Input,
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
  Select,
  Option,
  Chip,
  IconButton,
} from "@material-tailwind/react";
import { Button } from "../../components/common";
import { PlusIcon, XMarkIcon, UserPlusIcon, TruckIcon } from "@heroicons/react/24/outline";
import BulkAssignVehicleDriverModal from "../../components/BulkAssignVehicleDriverModal";
import { useTranslation } from "react-i18next";

export default function VehicleTab() {
  const { t } = useTranslation();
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
        throw new Error(t("administration.vehicles.errors.fetchFailed"));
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
          throw new Error(t("administration.vehicles.errors.fetchDriversFailed"));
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
        throw new Error(t("administration.vehicles.errors.driverMobileNotFound"));
      }

      // Double-check that this driver is not already assigned to any vehicle
      const allAssignedDriverIds = getAllAssignedDriverIds();
      if (allAssignedDriverIds.includes(driver._id)) {
        alert(t("administration.vehicles.errors.driverAlreadyAssigned"));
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
        throw new Error(errorData.message || t("administration.vehicles.errors.assignFailed"));
      }

      const result = await response.json();
      console.log('Assignment result:', result);
      
      // Close dialog first
      setAssignDialogOpen(false);
      setSelectedVehicle(null);
      setSelectedDriverId("");
      
      // Show success message
      alert(t("administration.vehicles.success.driverAssigned"));
      
      // Refetch the vehicles data to get updated assignments
      await refetchVehicles();
      
    } catch (error) {
      console.error("Error assigning driver:", error);
      alert(t("administration.vehicles.errors.assignFailedWithMessage", { message: error.message }));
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
        throw new Error(errorData.message || t("administration.vehicles.errors.unassignFailed"));
      }

      alert(t("administration.vehicles.success.driverUnassigned"));
      
      // Refetch the vehicles data to get updated assignments
      await refetchVehicles();
      
    } catch (error) {
      console.error("Error unassigning driver:", error);
      alert(t("administration.vehicles.errors.unassignFailedWithMessage", { message: error.message }));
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
            <Typography variant="h6">{t("administration.vehicles.title")}</Typography>
            <div className="flex items-center gap-4">
              <Input
                type="text"
                placeholder={t("administration.vehicles.searchPlaceholder")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <Button 
                size="md"
                onClick={() => setBulkAssignModalOpen(true)}
                className="min-w-[140px] h-10 whitespace-nowrap"
              >
                <span>{t("administration.vehicles.bulkAssign")}</span>
              </Button>
              <Button 
                size="md"
                className="min-w-[140px] h-10 whitespace-nowrap"
              >
                <span>{t("administration.vehicles.export")}</span>
              </Button>
            </div>
          </div>
          {loading ? (
            <Typography>{t("administration.vehicles.loading")}</Typography>
          ) : error ? (
            <Typography color="red">{error}</Typography>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-max table-auto text-left">
                <thead>
                  <tr className="bg-blue-gray-50">
                    <th className="p-3">{t("administration.vehicles.table.vehicleNumber")}</th>
                    <th className="p-3">{t("administration.vehicles.table.createdDate")}</th>
                    <th className="p-3">{t("administration.vehicles.table.expiryDate")}</th>
                    <th className="p-3">{t("administration.vehicles.table.deviceId")}</th>
                    <th className="p-3">{t("administration.vehicles.table.simNumber")}</th>
                    <th className="p-3">{t("administration.vehicles.table.assignedDrivers")}</th>
                    <th className="p-3">{t("administration.vehicles.table.actions")}</th>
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
                                {t("administration.vehicles.noDriversAssigned")}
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
                            variant="outline"
                            onClick={() => handleAssignDriver(veh)}
                            disabled={loadingDrivers}
                            className="min-w-[140px]"
                            icon={UserPlusIcon}
                          >
                            {t("administration.vehicles.assignDriver")}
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
                {t("administration.vehicles.dialog.assignDriver")}
              </Typography>
              <Typography variant="small" className="text-gray-600 font-normal">
                {t("administration.vehicles.dialog.vehicleLabel")}: {selectedVehicle?.vehicleNumber}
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
                  {t("administration.vehicles.dialog.loadingDrivers")}
                </Typography>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="space-y-3">
                <Typography variant="h6" className="text-gray-800 font-semibold">
                  {t("administration.vehicles.dialog.selectDriver")}
                </Typography>
                <Typography variant="small" className="text-gray-600 leading-relaxed">
                  {t("administration.vehicles.dialog.selectDriverDescription")}
                </Typography>

                <div className="pt-2">
                  <Select
                    label={t("administration.vehicles.dialog.chooseDriver")}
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
                        {t("administration.vehicles.dialog.noAvailableDrivers")}
                      </Typography>
                    </div>
                    <Typography variant="small" className="text-orange-600 mt-1 ml-7">
                      {t("administration.vehicles.dialog.noAvailableDriversDescription")}
                    </Typography>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogBody>

        <DialogFooter className="flex justify-between items-center px-6 py-4 bg-gray-50">
          <Typography variant="small" className="text-gray-500">
            {t("administration.vehicles.dialog.availableDriversCount", { count: getAvailableDrivers().length })}
          </Typography>

          <div className="flex gap-3">
            <Button
              size="md"
              variant="secondary"
              onClick={() => setAssignDialogOpen(false)}
              className="min-w-[120px]"
            >
              {t("administration.vehicles.dialog.cancel")}
            </Button>
            <Button
              size="md"
              onClick={handleConfirmAssign}
              disabled={!selectedDriverId || loadingDrivers}
              className="min-w-[140px]"
              icon={UserPlusIcon}
            >
              {t("administration.vehicles.dialog.assignDriver")}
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

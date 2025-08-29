import React from "react";
import { Input } from "@material-tailwind/react";
import LoadingSpinner from "./LoadingSpinner";

/**
 * Reusable Vehicle Search Dropdown Component
 * 
 * @param {Array} vehicles - Array of vehicle objects
 * @param {string} searchTerm - Current search term
 * @param {Function} onSearchChange - Callback when search term changes
 * @param {Function} onVehicleSelect - Callback when vehicle is selected
 * @param {boolean} isOpen - Whether dropdown is open
 * @param {Function} onClose - Callback to close dropdown
 * @param {Function} onOpen - Callback to open dropdown
 * @param {boolean} isLoading - Whether vehicles are loading
 * @param {string} label - Input label
 * @param {string} placeholder - Input placeholder
 * @param {number} maxResults - Maximum results to show
 */
const VehicleSearchDropdown = ({ 
  vehicles = [], 
  searchTerm = '', 
  onSearchChange, 
  onVehicleSelect, 
  isOpen = false, 
  onClose,
  onOpen,
  isLoading = false,
  label = "Vehicle Number",
  placeholder = "Type to search or select a vehicle...",
  maxResults = 10
}) => {
  // Filter vehicles based on search term
  const filteredVehicles = vehicles.filter(vehicle => {
    const vehicleNumber = vehicle.vehicleNumber || vehicle.number || '';
    return vehicleNumber.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // Handle input focus
  const handleFocus = () => {
    if (onOpen && !isOpen) {
      onOpen();
    }
  };

  // Handle vehicle selection
  const handleVehicleClick = (vehicleNumber) => {
    if (onVehicleSelect) {
      onVehicleSelect(vehicleNumber);
    }
  };

  // Handle input change
  const handleInputChange = (e) => {
    if (onSearchChange) {
      onSearchChange(e.target.value);
    }
  };

  // Format vehicle display info
  const formatVehicleInfo = (vehicle) => {
    if (vehicle.make && vehicle.model) {
      return `${vehicle.make} ${vehicle.model}`;
    }
    return vehicle.type || 'Vehicle';
  };

  return (
    <div className="relative">
      <Input 
        label={label}
        value={searchTerm}
        onChange={handleInputChange}
        onFocus={handleFocus}
        className="w-full"
        containerProps={{ className: "min-w-0" }}
        placeholder={placeholder}
      />
      
      {/* Dropdown for vehicle selection */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-48 overflow-y-auto">
          {isLoading ? (
            <div className="p-3 text-center">
              <LoadingSpinner size="sm" />
            </div>
          ) : filteredVehicles.length > 0 ? (
            <>
              <div className="p-2 text-xs text-gray-500 border-b bg-gray-50">
                {filteredVehicles.length} vehicle(s) found
              </div>
              {filteredVehicles.slice(0, maxResults).map((vehicle, index) => {
                const vehicleNumber = vehicle.vehicleNumber || vehicle.number || '';
                const vehicleInfo = formatVehicleInfo(vehicle);
                
                return (
                  <div
                    key={`${vehicleNumber}-${index}`}
                    className="p-3 hover:bg-blue-50 cursor-pointer border-b last:border-b-0 transition-colors duration-150"
                    onClick={() => handleVehicleClick(vehicleNumber)}
                  >
                    <div className="font-medium text-gray-900">
                      {vehicleNumber}
                    </div>
                    <div className="text-sm text-gray-500">
                      {vehicleInfo}
                    </div>
                  </div>
                );
              })}
              {filteredVehicles.length > maxResults && (
                <div className="p-2 text-xs text-gray-500 text-center border-t bg-gray-50">
                  Showing first {maxResults} results. Continue typing to narrow down...
                </div>
              )}
            </>
          ) : searchTerm ? (
            <div className="p-3 text-center text-gray-500 text-sm">
              <div className="text-gray-400 mb-1">🔍</div>
              No vehicles found matching "{searchTerm}"
            </div>
          ) : vehicles.length > 0 ? (
            <>
              <div className="p-2 text-xs text-gray-500 border-b bg-gray-50">
                All vehicles ({vehicles.length})
              </div>
              {vehicles.slice(0, maxResults).map((vehicle, index) => {
                const vehicleNumber = vehicle.vehicleNumber || vehicle.number || '';
                const vehicleInfo = formatVehicleInfo(vehicle);
                
                return (
                  <div
                    key={`${vehicleNumber}-${index}`}
                    className="p-3 hover:bg-blue-50 cursor-pointer border-b last:border-b-0 transition-colors duration-150"
                    onClick={() => handleVehicleClick(vehicleNumber)}
                  >
                    <div className="font-medium text-gray-900">
                      {vehicleNumber}
                    </div>
                    <div className="text-sm text-gray-500">
                      {vehicleInfo}
                    </div>
                  </div>
                );
              })}
              {vehicles.length > maxResults && (
                <div className="p-2 text-xs text-gray-500 text-center border-t bg-gray-50">
                  Showing first {maxResults} vehicles. Type to search...
                </div>
              )}
            </>
          ) : (
            <div className="p-3 text-center text-gray-500 text-sm">
              <div className="text-gray-400 mb-1">🚗</div>
              No vehicles available
            </div>
          )}
        </div>
      )}
      
      {/* Click overlay to close dropdown */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={onClose}
        />
      )}
    </div>
  );
};

export default VehicleSearchDropdown;

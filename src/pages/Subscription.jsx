// src/pages/Subscription.jsx
import React, { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardBody,
  Tabs,
  TabsHeader,
  TabsBody,
  Tab,
  TabPanel,
  Typography,
  Button,
  Input,
  Select,
  Option,
} from "@material-tailwind/react";
import { vehicleAPI } from "../services/api";

// Constants
const PLAN_DURATION = {
  monthly: 1,
  "semi-annual": 6,
  annual: 12,
};

const DAYS_LEFT_THRESHOLDS = {
  CRITICAL: 15,
  WARNING: 30,
};

export default function Subscription() {
  // State management
  const [activeTab, setActiveTab] = useState("manage-subscription");
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedVehicles, setSelectedVehicles] = useState([]);

  // Computed values
  const displayedVehicles = vehicles.slice(0, 5);
  const isAllSelected =
    displayedVehicles.length > 0 &&
    displayedVehicles.every((v) => selectedVehicles.includes(v._id));
  const isIndeterminate = selectedVehicles.length > 0 && !isAllSelected;

  // Fetch vehicles on component mount
  useEffect(() => {
    const fetchVehicles = async () => {
      try {
        setLoading(true);
        const data = await vehicleAPI.getLiveLocation();
        setVehicles(Array.isArray(data) ? data : data.data || []);
        setError("");
      } catch (err) {
        setError(err.message || "Failed to fetch vehicles");
      } finally {
        setLoading(false);
      }
    };

    fetchVehicles();
  }, []);

  // Event handlers
  const handleSelectAll = useCallback((e) => {
    if (e.target.checked) {
      setSelectedVehicles(displayedVehicles.map((v) => v._id));
    } else {
      setSelectedVehicles([]);
    }
  }, [displayedVehicles]);

  const handleSelectVehicle = useCallback((vehicleId) => {
    setSelectedVehicles((prev) =>
      prev.includes(vehicleId)
        ? prev.filter((id) => id !== vehicleId)
        : [...prev, vehicleId]
    );
  }, []);

  // Render helpers
  const renderTableHeader = () => (
    <thead>
      <tr className="bg-blue-gray-50">
        <th className="p-2 w-12 text-center border-b border-blue-gray-100">
          <input
            type="checkbox"
            checked={isAllSelected}
            ref={(el) => {
              if (el) el.indeterminate = isIndeterminate;
            }}
            onChange={handleSelectAll}
            aria-label="Select all vehicles"
            className="rounded"
          />
        </th>
        <th className="p-2 w-32 text-left border-b border-blue-gray-100">
          <Typography variant="small" className="font-semibold text-blue-gray-700">
            Vehicle Number
          </Typography>
        </th>
        <th className="p-2 w-40 text-left border-b border-blue-gray-100">
          <Typography variant="small" className="font-semibold text-blue-gray-700">
            Subscription Plan
          </Typography>
        </th>
        <th className="p-2 w-28 text-left border-b border-blue-gray-100">
          <Typography variant="small" className="font-semibold text-blue-gray-700">
            Date Started
          </Typography>
        </th>
        <th className="p-2 w-28 text-left border-b border-blue-gray-100">
          <Typography variant="small" className="font-semibold text-blue-gray-700">
            Date Expiry
          </Typography>
        </th>
        <th className="p-2 w-20 text-center border-b border-blue-gray-100">
          <Typography variant="small" className="font-semibold text-blue-gray-700">
            Days Left
          </Typography>
        </th>
      </tr>
    </thead>
  );

  const renderTableBody = () => {
    if (loading) {
      return (
        <tbody>
          <tr>
            <td colSpan={6} className="p-8 text-center border-b border-blue-gray-100">
              <Typography variant="small" className="text-blue-gray-600">
                Loading vehicles...
              </Typography>
            </td>
          </tr>
        </tbody>
      );
    }

    if (error) {
      return (
        <tbody>
          <tr>
            <td colSpan={6} className="p-8 text-center border-b border-blue-gray-100">
              <Typography variant="small" className="text-red-600">
                Error: {error}
              </Typography>
            </td>
          </tr>
        </tbody>
      );
    }

    if (vehicles.length === 0) {
      return (
        <tbody>
          <tr>
            <td colSpan={6} className="p-8 text-center border-b border-blue-gray-100">
              <Typography variant="small" className="text-blue-gray-600">
                No vehicles found
              </Typography>
            </td>
          </tr>
        </tbody>
      );
    }

    return (
      <tbody>
        {displayedVehicles.map((vehicle, index) => {
          return (
            <tr 
              key={vehicle._id} 
              className={`${index % 2 === 1 ? "bg-blue-gray-50/50" : ""} hover:bg-blue-gray-50 transition-colors`}
            >
              <td className="p-2 text-center border-b border-blue-gray-100">
                <input
                  type="checkbox"
                  checked={selectedVehicles.includes(vehicle._id)}
                  onChange={() => handleSelectVehicle(vehicle._id)}
                  aria-label={`Select vehicle ${vehicle.vehicleNumber}`}
                  className="rounded"
                />
              </td>
              
              <td className="p-2 border-b border-blue-gray-100">
                <Typography variant="small" className="font-medium text-blue-gray-900">
                  {vehicle.vehicleNumber || "-"}
                </Typography>
              </td>
              
              <td className="p-2 border-b border-blue-gray-100">
                <Typography variant="small" className="text-blue-gray-500">
                  N/A
                </Typography>
              </td>
              
              <td className="p-2 border-b border-blue-gray-100">
                <Typography variant="small" className="text-blue-gray-500">
                  N/A
                </Typography>
              </td>
              
              <td className="p-2 border-b border-blue-gray-100">
                <Typography variant="small" className="text-blue-gray-500">
                  N/A
                </Typography>
              </td>
              
              <td className="p-2 text-center border-b border-blue-gray-100">
                <Typography variant="small" className="text-blue-gray-500">
                  N/A
                </Typography>
              </td>
            </tr>
          );
        })}
      </tbody>
    );
  };

  return (
    <div className="p-6">
      <Typography variant="h4" className="mb-6 text-blue-gray-900">
        Finance
      </Typography>
      
      <Card className="rounded-xl shadow-lg border border-blue-gray-100">
        <CardBody className="p-6">
          <Tabs value={activeTab} onChange={setActiveTab}>
            <TabsHeader
              className="rounded-lg bg-blue-gray-50 p-1"
              indicatorProps={{
                className: "bg-gradient-to-r from-[#b39ddb] to-[#7e57c2] shadow-md rounded-md",
              }}
            >
              <Tab 
                value="manage-subscription"
                className="text-blue-gray-700 font-medium"
              >
                Order Subscription
              </Tab>
              <Tab 
                value="payments"
                className="text-blue-gray-700 font-medium"
              >
                Payments
              </Tab>
              <Tab 
                value="payout"
                className="text-blue-gray-700 font-medium"
              >
                Payout
              </Tab>
            </TabsHeader>
            
            <TabsBody className="mt-6">
              <TabPanel value="manage-subscription" className="p-0">
                <Card className="shadow-sm border border-blue-gray-100">
                  <CardBody className="p-6">
                    <Typography variant="h6" className="mb-4 text-blue-gray-900">
                      Vehicle Subscriptions
                    </Typography>
                    
                    <div className="overflow-x-auto rounded-lg border border-blue-gray-100">
                      <table className="w-full min-w-max table-auto text-left">
                        {renderTableHeader()}
                        {renderTableBody()}
                      </table>
                    </div>
                    
                    {selectedVehicles.length > 0 && (
                      <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <Typography variant="small" className="text-blue-800">
                          {selectedVehicles.length} vehicle{selectedVehicles.length > 1 ? 's' : ''} selected
                        </Typography>
                      </div>
                    )}
                  </CardBody>
                </Card>
              </TabPanel>
              
              <TabPanel value="payments" className="p-0">
                <Card className="shadow-sm border border-blue-gray-100">
                  <CardBody className="p-6">
                    <Typography variant="h6" className="text-blue-gray-900">
                      Payment History
                    </Typography>
                    <Typography variant="small" className="mt-2 text-blue-gray-600">
                      Payment management features coming soon...
                    </Typography>
                  </CardBody>
                </Card>
              </TabPanel>
              
              <TabPanel value="payout" className="p-0">
                <Card className="shadow-sm border border-blue-gray-100">
                  <CardBody className="p-6">
                    <Typography variant="h6" className="text-blue-gray-900">
                      Payout Settings
                    </Typography>
                    <Typography variant="small" className="mt-2 text-blue-gray-600">
                      Payout configuration features coming soon...
                    </Typography>
                  </CardBody>
                </Card>
              </TabPanel>
            </TabsBody>
          </Tabs>
        </CardBody>
      </Card>
    </div>
  );
}
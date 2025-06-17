// src/pages/Administration/Trips.jsx
import React, { useState } from "react";
import { Card, CardBody, Typography, Button } from "@material-tailwind/react";

export default function Trips() {
  const [activeTab, setActiveTab] = useState("scheduled");

  // Static column headers for all trip sections
  const columns = [
    "Vehicle No",
    "Vendor",
    "Source",
    "Destination",
    "Total KM",
    "ETA",
    "Trip Status",
  ];

  // Sample data for different trip statuses
  const scheduledData = [
    ["GJ16Z5115", "Vendor A", "Location A", "Location B", "120 km", "Apr 15, 2025 10:00 AM", "Scheduled"],
    ["MH12CD7890", "Vendor C", "Location E", "Location F", "300 km", "Apr 15, 2025 02:00 PM", "Scheduled"],
  ];

  const ongoingData = [
    ["MH12AB3456", "Vendor B", "Location C", "Location D", "200 km", "Apr 15, 2025 12:30 PM", "In Progress"],
    ["KA09EF1234", "Vendor D", "Location G", "Location H", "150 km", "Apr 15, 2025 03:00 PM", "In Progress"],
  ];

  const delayData = [
    ["TN07GH5678", "Vendor E", "Location I", "Location J", "180 km", "Apr 15, 2025 09:00 AM", "Delayed"],
  ];

  const successfulData = [
    ["AP12IJ9012", "Vendor F", "Location K", "Location L", "250 km", "Apr 14, 2025 06:00 PM", "Completed"],
    ["RJ14KL3456", "Vendor G", "Location M", "Location N", "400 km", "Apr 14, 2025 08:00 PM", "Completed"],
  ];

  const cancelledData = [
    ["HR16MN7890", "Vendor H", "Location O", "Location P", "100 km", "Apr 15, 2025 11:00 AM", "Cancelled"],
  ];

  // Function to get data based on active tab
  const getDataForTab = (tabValue) => {
    switch (tabValue) {
      case "scheduled": return scheduledData;
      case "ongoing": return ongoingData;
      case "delay": return delayData;
      case "successful": return successfulData;
      case "cancelled": return cancelledData;
      default: return [];
    }
  };

  // Custom tab component with colored styling
  const CustomTab = ({ value, children, color, isActive }) => (
    <button
      onClick={() => setActiveTab(value)}
      className={`px-6 py-3 font-medium text-sm rounded-lg transition-all duration-200 ${
        isActive
          ? `text-white shadow-lg transform scale-105`
          : `text-gray-600 hover:text-white hover:shadow-md`
      }`}
      style={{
        backgroundColor: isActive ? color : 'transparent',
        borderColor: color,
        borderWidth: '2px',
        borderStyle: 'solid',
      }}
      onMouseEnter={(e) => {
        if (!isActive) {
          e.target.style.backgroundColor = color;
          e.target.style.opacity = '0.8';
        }
      }}
      onMouseLeave={(e) => {
        if (!isActive) {
          e.target.style.backgroundColor = 'transparent';
          e.target.style.opacity = '1';
        }
      }}
    >
      {children}
    </button>
  );

  // Function to render table for current tab
  const renderTable = (data) => {
    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-max table-auto text-left">
          <thead>
            <tr className="bg-blue-gray-50">
              {columns.map((col) => (
                <th key={col} className="p-3">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.length > 0 ? (
              data.map((row, idx) => (
                <tr key={idx} className={idx % 2 === 1 ? "bg-blue-gray-50/50" : ""}>
                  {row.map((cell, cidx) => (
                    <td key={cidx} className="p-3">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="p-3 text-center">
                  No trips available
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <Typography variant="h4">Trips</Typography>
        <Button color="blue">
          Create Trip
        </Button>
      </div>
      
      <Card className="rounded-xl shadow-sm">
        <CardBody>
          {/* Custom Colored Tab Headers */}
          <div className="flex gap-2 mb-6 p-2 bg-gray-50 rounded-lg">
            <CustomTab 
              value="scheduled" 
              color="#3B82F6" 
              isActive={activeTab === "scheduled"}
            >
              Scheduled
            </CustomTab>
            <CustomTab 
              value="ongoing" 
              color="#10B981" 
              isActive={activeTab === "ongoing"}
            >
              Ongoing
            </CustomTab>
            <CustomTab 
              value="delay" 
              color="#EF4444" 
              isActive={activeTab === "delay"}
            >
              Delay
            </CustomTab>
            <CustomTab 
              value="successful" 
              color="#06B6D4" 
              isActive={activeTab === "successful"}
            >
              Successful
            </CustomTab>
            <CustomTab 
              value="cancelled" 
              color="#F97316" 
              isActive={activeTab === "cancelled"}
            >
              Cancelled
            </CustomTab>
          </div>

          {/* Tab Content */}
          <div className="mt-4">
            {renderTable(getDataForTab(activeTab))}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

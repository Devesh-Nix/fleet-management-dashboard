// src/pages/Administration/Trips.jsx
import React, { useState } from "react";
import { Card, CardBody, Typography, Button } from "@material-tailwind/react";

export default function Trips() {
  const [activeTab, setActiveTab] = useState("scheduled");

  // Static column headers for all trip sections
  const columns = [
    "Vehicle No",
    "Driver Name",
    "Driver Contact",
    "Vendor", 
    "Source",
    "Destination", 
    "KM", 
    "ETA",
    "Schedule Departure",
    "Actual Departure",
    "Departure Status (Early/Delay)",
    "Duration",
    "Actual Arrival",
    "Arrival Status (Early/Delay)",
    "Duration",
    "Trip Start Doc",
    "POD",
    "Delay Reason"
  ];

  // Sample data for different trip statuses
  const scheduledData = [
    [
      "GJ16Z5115", 
      "Rajesh Kumar", 
      "+91 98765 43210", 
      "Swift Logistics", 
      "Mumbai", 
      "Pune", 
      "148 km", 
      "Apr 25, 2025 12:30 PM", 
      "Apr 25, 2025 10:00 AM", 
      "-", 
      "-", 
      "2h 30m", 
      "-", 
      "-", 
      "-", 
      "Pending", 
      "Pending", 
      "-"
    ],
    [
      "MH12CD7890", 
      "Amit Sharma", 
      "+91 87654 32109", 
      "Express Transport", 
      "Delhi", 
      "Jaipur", 
      "280 km", 
      "Apr 25, 2025 04:00 PM", 
      "Apr 25, 2025 02:00 PM", 
      "-", 
      "-", 
      "4h 30m", 
      "-", 
      "-", 
      "-", 
      "Pending", 
      "Pending", 
      "-"
    ],
    [
      "KA05AB1234", 
      "Suresh Reddy", 
      "+91 76543 21098", 
      "Rapid Movers", 
      "Bangalore", 
      "Chennai", 
      "346 km", 
      "Apr 25, 2025 08:00 PM", 
      "Apr 25, 2025 05:30 PM", 
      "-", 
      "-", 
      "5h 45m", 
      "-", 
      "-", 
      "-", 
      "Pending", 
      "Pending", 
      "-"
    ]
  ];

  const ongoingData = [
    [
      "MH12AB3456", 
      "Vikram Singh", 
      "+91 65432 10987", 
      "Highway Express", 
      "Ahmedabad", 
      "Udaipur", 
      "265 km", 
      "Apr 25, 2025 03:30 PM", 
      "Apr 25, 2025 11:00 AM", 
      "Apr 25, 2025 11:00 AM", 
      "On Time", 
      "4h 30m", 
      "-", 
      "-", 
      "1h 45m (Elapsed)", 
      "Uploaded", 
      "Pending", 
      "-"
    ],
    [
      "KA09EF1234", 
      "Pradeep Nair", 
      "+91 54321 09876", 
      "City Connect", 
      "Hyderabad", 
      "Vijayawada", 
      "275 km", 
      "Apr 25, 2025 02:15 PM", 
      "Apr 25, 2025 09:30 AM", 
      "Apr 25, 2025 09:45 AM", 
      "15 min Delay", 
      "4h 30m", 
      "-", 
      "-", 
      "3h 20m (Elapsed)", 
      "Uploaded", 
      "Pending", 
      "Traffic Jam"
    ],
    [
      "TN08GH5678", 
      "Ravi Patel", 
      "+91 43210 98765", 
      "South Express", 
      "Coimbatore", 
      "Madurai", 
      "214 km", 
      "Apr 25, 2025 05:45 PM", 
      "Apr 25, 2025 01:00 PM", 
      "Apr 25, 2025 01:00 PM", 
      "On Time", 
      "3h 45m", 
      "-", 
      "-", 
      "2h 15m (Elapsed)", 
      "Uploaded", 
      "Pending", 
      "-"
    ]
  ];

  const delayData = [
    [
      "TN07GH5678", 
      "Karthik Murugan", 
      "+91 32109 87654", 
      "Reliable Transport", 
      "Chennai", 
      "Trichy", 
      "322 km", 
      "Apr 25, 2025 01:00 PM", 
      "Apr 25, 2025 09:00 AM", 
      "Apr 25, 2025 10:30 AM", 
      "1h 30m Delay", 
      "5h 30m", 
      "-", 
      "-", 
      "2h 45m (Elapsed)", 
      "Uploaded", 
      "Pending", 
      "Vehicle Breakdown"
    ],
    [
      "AP16MN7890", 
      "Gopal Krishna", 
      "+91 21098 76543", 
      "Safe Journey", 
      "Vishakhapatnam", 
      "Vijayawada", 
      "350 km", 
      "Apr 25, 2025 11:30 AM", 
      "Apr 25, 2025 06:00 AM", 
      "Apr 25, 2025 08:00 AM", 
      "2h Delay", 
      "5h 30m", 
      "-", 
      "-", 
      "5h 15m (Elapsed)", 
      "Uploaded", 
      "Pending", 
      "Driver Late"
    ]
  ];

  const successfulData = [
    [
      "AP12IJ9012", 
      "Mohan Das", 
      "+91 10987 65432", 
      "Premium Logistics", 
      "Guntur", 
      "Hyderabad", 
      "268 km", 
      "Apr 24, 2025 08:00 PM", 
      "Apr 24, 2025 03:00 PM", 
      "Apr 24, 2025 03:00 PM", 
      "On Time", 
      "5h", 
      "Apr 24, 2025 08:15 PM", 
      "15 min Delay", 
      "5h 15m", 
      "Uploaded", 
      "Received", 
      "Traffic"
    ],
    [
      "RJ14KL3456", 
      "Deepak Agarwal", 
      "+91 09876 54321", 
      "Desert Express", 
      "Jodhpur", 
      "Jaisalmer", 
      "285 km", 
      "Apr 24, 2025 10:30 PM", 
      "Apr 24, 2025 05:00 PM", 
      "Apr 24, 2025 04:45 PM", 
      "15 min Early", 
      "5h 30m", 
      "Apr 24, 2025 10:00 PM", 
      "30 min Early", 
      "5h 15m", 
      "Uploaded", 
      "Received", 
      "-"
    ],
    [
      "UP32PQ1234", 
      "Ramesh Gupta", 
      "+91 98765 01234", 
      "North Star Transport", 
      "Lucknow", 
      "Kanpur", 
      "78 km", 
      "Apr 24, 2025 12:00 PM", 
      "Apr 24, 2025 10:00 AM", 
      "Apr 24, 2025 10:00 AM", 
      "On Time", 
      "2h", 
      "Apr 24, 2025 12:05 PM", 
      "5 min Delay", 
      "2h 5m", 
      "Uploaded", 
      "Received", 
      "Minor Traffic"
    ]
  ];

  const cancelledData = [
    [
      "HR16MN7890", 
      "Harish Yadav", 
      "+91 87654 01234", 
      "Quick Move", 
      "Gurgaon", 
      "Chandigarh", 
      "268 km", 
      "Apr 25, 2025 01:00 PM", 
      "Apr 25, 2025 11:00 AM", 
      "-", 
      "-", 
      "4h", 
      "-", 
      "-", 
      "-", 
      "Not Required", 
      "Not Required", 
      "Customer Request"
    ],
    [
      "PB03ST5678", 
      "Jasbir Singh", 
      "+91 76543 01234", 
      "Punjab Roadways", 
      "Amritsar", 
      "Ludhiana", 
      "145 km", 
      "Apr 25, 2025 06:00 PM", 
      "Apr 25, 2025 03:30 PM", 
      "-", 
      "-", 
      "2h 30m", 
      "-", 
      "-", 
      "-", 
      "Not Required", 
      "Not Required", 
      "Weather Conditions"
    ]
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
                <th key={col} className="p-3 text-sm font-semibold">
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
                    <td key={cidx} className="p-3 text-sm">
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
              Scheduled ({scheduledData.length})
            </CustomTab>
            <CustomTab 
              value="ongoing" 
              color="#10B981" 
              isActive={activeTab === "ongoing"}
            >
              Ongoing ({ongoingData.length})
            </CustomTab>
            <CustomTab 
              value="delay" 
              color="#EF4444" 
              isActive={activeTab === "delay"}
            >
              Delay ({delayData.length})
            </CustomTab>
            <CustomTab 
              value="successful" 
              color="#06B6D4" 
              isActive={activeTab === "successful"}
            >
              Successful ({successfulData.length})
            </CustomTab>
            <CustomTab 
              value="cancelled" 
              color="#F97316" 
              isActive={activeTab === "cancelled"}
            >
              Cancelled ({cancelledData.length})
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
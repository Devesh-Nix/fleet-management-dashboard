import React, { useState } from "react";
import { Card, CardBody, Typography, Button, Input } from "@material-tailwind/react";
import CreateTripModal from "./CreateTrip";

export default function Trips() {
  // Declare your data arrays BEFORE they are used in useState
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

  const [activeTab, setActiveTab] = useState("scheduled");
  const [invoiceAttachments, setInvoiceAttachments] = useState({});
  const [podAttachments, setPodAttachments] = useState({});
  const [editableValues, setEditableValues] = useState({});

  // Add state for modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tripsData, setTripsData] = useState({
    scheduled: scheduledData,
    ongoing: ongoingData,
    delay: delayData,
    successful: successfulData,
    cancelled: cancelledData
  });

  const columns = [
    "Vehicle No", "Driver Name", "Driver Contact", "Vendor", "Source", "Destination", "KM", "ETA",
    "Schedule Departure", "Actual Departure", "Departure Status (Early/Delay)", "Duration",
    "Actual Arrival", "Arrival Status (Early/Delay)", "Duration", "Trip Start Doc", "POD",
    "Delay Reason", "Invoice/E-way Bill", "POD", "Freight Amount", "Penalty", "Invoice Value"
  ];

  // Data retrieval
  const getDataForTab = (tab) => {
    return tripsData[tab] || [];
  };

  // Handle opening modal
  const handleOpenModal = () => {
    setIsModalOpen(true);
  };

  // Handle closing modal
  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  // Handle trip creation
  const handleTripCreated = (newTrip) => {
    // Add the new trip to the scheduled data
    // You might want to format the trip data to match your table structure
    const formattedTrip = [
      newTrip.vehicle?.number || "N/A",
      newTrip.driver?.name || "N/A",
      "N/A", // Driver contact - you might need to get this from the API
      "N/A", // Vendor - you might need to get this from the API
      "N/A", // Source - you might need to get this from route data
      "N/A", // Destination - you might need to get this from route data
      `${newTrip.expected_distance} km`,
      "N/A", // ETA - you might need to calculate this
      "N/A", // Schedule Departure
      "-",
      "-",
      "N/A", // Duration
      "-",
      "-",
      "-",
      "Pending",
      "Pending",
      "-"
    ];

    setTripsData(prev => ({
      ...prev,
      scheduled: [formattedTrip, ...prev.scheduled]
    }));
  };

  // Tab component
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
      onMouseEnter={e => { if (!isActive) { e.target.style.backgroundColor = color; e.target.style.opacity = '0.8'; } }}
      onMouseLeave={e => { if (!isActive) { e.target.style.backgroundColor = 'transparent'; e.target.style.opacity = '1'; } }}
    >
      {children}
    </button>
  );

  // File and integer input handlers
  const handleAttachmentChange = (rowIdx, fileIdx, file) => {
    setInvoiceAttachments(prev => {
      const prevFiles = prev[rowIdx] || [];
      const newFiles = [...prevFiles];
      newFiles[fileIdx] = file;
      return { ...prev, [rowIdx]: newFiles };
    });
  };
  const handlePodAttachmentChange = (rowIdx, file) => {
    setPodAttachments(prev => ({ ...prev, [rowIdx]: file }));
  };
  const handleIntegerChange = (rowIdx, field, value) => {
    // Remove any non-numeric characters except decimal point
    const numericValue = value.replace(/[^0-9.]/g, "");

    // Prevent multiple decimal points
    const parts = numericValue.split('.');
    const formattedValue = parts.length > 2 ? parts[0] + '.' + parts.slice(1).join('') : numericValue;

    setEditableValues(prev => ({
      ...prev,
      [rowIdx]: { ...prev[rowIdx], [field]: formattedValue }
    }));
  };

  // Format currency display
  const formatCurrency = (value) => {
    if (!value || value === "") return "";
    const num = parseFloat(value);
    return isNaN(num) ? value : `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Get field label and styling
  const getFieldConfig = (field) => {
    const configs = {
      freightAmount: {
        label: "Freight Amount",
        placeholder: "Enter freight amount",
        bgColor: "bg-green-50",
        borderColor: "border-green-200",
        focusColor: "focus:border-green-500",
        textColor: "text-green-800"
      },
      penalty: {
        label: "Penalty",
        placeholder: "Enter penalty amount",
        bgColor: "bg-red-50",
        borderColor: "border-red-200",
        focusColor: "focus:border-red-500",
        textColor: "text-red-800"
      },
      invoiceValue: {
        label: "Invoice Value",
        placeholder: "Enter invoice value",
        bgColor: "bg-blue-50",
        borderColor: "border-blue-200",
        focusColor: "focus:border-blue-500",
        textColor: "text-blue-800"
      }
    };
    return configs[field];
  };

  // Table rendering
  const renderTable = (data) => {
    const invoiceColIdx = columns.findIndex(col => col === "Invoice/E-way Bill");
    const podColIdx = columns.findIndex((col, idx) => col === "POD" && idx > invoiceColIdx);
    const freightIdx = columns.findIndex(col => col === "Freight Amount");
    const penaltyIdx = columns.findIndex(col => col === "Penalty");
    const invoiceValueIdx = columns.findIndex(col => col === "Invoice Value");
    const invoiceLabels = ["Invoice Bill", "E-way Bill"];

    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-max table-auto text-left">
          <thead>
            <tr className="bg-blue-gray-50">
              {columns.map(col => (
                <th key={col} className="p-3 text-sm font-semibold">{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.length > 0 ? data.map((row, idx) => (
              <tr key={idx} className={idx % 2 === 1 ? "bg-blue-gray-50/50" : ""}>
                {columns.map((col, cidx) => {
                  if (cidx === invoiceColIdx) {
                    const files = invoiceAttachments[idx] || [];
                    return (
                      <td key={cidx} className="p-3 text-sm">
                        <div className="flex flex-row gap-2">
                          {[0, 1].map(fileIdx => (
                            <label
                              key={fileIdx}
                              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer border border-gray-200 transition-all text-xs font-medium shadow-sm"
                              style={{ width: "fit-content" }}
                            >
                              <span>
                                {files[fileIdx]?.name
                                  ? `${invoiceLabels[fileIdx]}: ${files[fileIdx].name}`
                                  : invoiceLabels[fileIdx]}
                              </span>
                              <input
                                type="file"
                                accept="application/pdf,image/*"
                                className="hidden"
                                onChange={e =>
                                  handleAttachmentChange(idx, fileIdx, e.target.files[0])
                                }
                              />
                            </label>
                          ))}
                        </div>
                      </td>
                    );
                  }
                  if (cidx === podColIdx) {
                    const file = podAttachments[idx];
                    return (
                      <td key={cidx} className="p-3 text-sm">
                        <div className="flex flex-row gap-2">
                          <label
                            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer border border-gray-200 transition-all text-xs font-medium shadow-sm"
                            style={{ width: "fit-content" }}
                          >
                            <span>
                              {file?.name ? `POD: ${file.name}` : "POD"}
                            </span>
                            <input
                              type="file"
                              accept="application/pdf,image/*"
                              className="hidden"
                              onChange={e =>
                                handlePodAttachmentChange(idx, e.target.files[0])
                              }
                            />
                          </label>
                        </div>
                      </td>
                    );
                  }
                  if (cidx === freightIdx || cidx === penaltyIdx || cidx === invoiceValueIdx) {
                    const field =
                      cidx === freightIdx
                        ? "freightAmount"
                        : cidx === penaltyIdx
                        ? "penalty"
                        : "invoiceValue";

                    const fieldConfig = getFieldConfig(field);
                    const currentValue = editableValues[idx]?.[field] ?? "";
                    const displayValue = currentValue;

                    return (
                      <td key={cidx} className="p-3 text-sm align-middle">
                        <div className="flex flex-col items-center gap-1">
                          <div className="relative w-full max-w-[140px]">
                            <input
                              type="text"
                              value={displayValue}
                              onChange={e => handleIntegerChange(idx, field, e.target.value)}
                              placeholder={fieldConfig.placeholder}
                              className="w-full py-2 px-3 text-sm font-medium rounded-lg bg-gray-50 text-gray-800 border border-gray-200 transition-all duration-200 hover:shadow-md focus:border-gray-400 focus:bg-white"
                              style={{
                                minWidth: 120,
                                maxWidth: 140,
                                textAlign: 'right',
                                fontFamily: 'monospace',
                                outline: 'none',
                                boxShadow: 'none'
                              }}
                              onFocus={e => {
                                e.target.select();
                              }}
                              onBlur={e => {
                                const value = e.target.value;
                                if (value && !isNaN(parseFloat(value))) {
                                  const formatted = parseFloat(value).toFixed(2);
                                  handleIntegerChange(idx, field, formatted);
                                }
                              }}
                            />
                            <label className="absolute -top-2 left-2 text-xs text-gray-600 font-medium bg-white px-1">
                              {fieldConfig.label}
                            </label>
                          </div>
                        </div>
                      </td>
                    );
                  }
                  return (
                    <td key={cidx} className="p-3 text-sm">
                      {row[cidx] !== undefined ? row[cidx] : ""}
                    </td>
                  );
                })}
              </tr>
            )) : (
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
        <Button color="blue" onClick={handleOpenModal}>
          Create Trip
        </Button>
      </div>
      <Card className="rounded-xl shadow-sm">
        <CardBody>
          <div className="flex gap-2 mb-6 p-2 bg-gray-50 rounded-lg">
            <CustomTab value="scheduled" color="#3B82F6" isActive={activeTab === "scheduled"}>
              Scheduled ({getDataForTab("scheduled").length})
            </CustomTab>
            <CustomTab value="ongoing" color="#10B981" isActive={activeTab === "ongoing"}>
              Ongoing ({getDataForTab("ongoing").length})
            </CustomTab>
            <CustomTab value="delay" color="#EF4444" isActive={activeTab === "delay"}>
              Delay ({getDataForTab("delay").length})
            </CustomTab>
            <CustomTab value="successful" color="#06B6D4" isActive={activeTab === "successful"}>
              Successful ({getDataForTab("successful").length})
            </CustomTab>
            <CustomTab value="cancelled" color="#F97316" isActive={activeTab === "cancelled"}>
              Cancelled ({getDataForTab("cancelled").length})
            </CustomTab>
          </div>
          <div className="mt-4">
            {renderTable(getDataForTab(activeTab))}
          </div>
        </CardBody>
      </Card>

      {/* Create Trip Modal */}
      <CreateTripModal
        open={isModalOpen}
        handleClose={handleCloseModal}
        onTripCreated={handleTripCreated}
      />
    </div>
  );
}
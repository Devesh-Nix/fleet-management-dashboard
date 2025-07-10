import React, { useState, useEffect } from "react";
import { Card, CardBody, Typography, Button, Input } from "@material-tailwind/react";
import CreateTripModal from "./CreateTrip";

export default function Trips() {
  // === CATEGORIZED COLUMNS ===
  // Columns are organized with "Scheduling & Status" as the second category.
  const columns = [
    // --- Category: Trip & Party Details ---
    "Vehicle No",         // 0
    "Vendor",             // 1
    "Driver Name",        // 2
    "Driver Contact",     // 3
    "Source",             // 4
    "Destination",        // 5
    "KM",                 // 6

    // --- Category: Scheduling & Status ---
    "Schedule Departure",           // 7
    "Actual Departure",             // 8
    "Departure Status (Early/Delay)", // 9
    "ETA",                          // 10
    "Actual Arrival",               // 11
    "Arrival Status (Early/Delay)", // 12
    "Duration",                     // 13 (Scheduled)
    "Actual Duration",              // 14
    "Delay Reason",                 // 15

    // --- Category: Load Details ---
    "Load Type",          // 16
    "Load in Tons",       // 17
    "Quantity",           // 18

    // --- Category: Financials ---
    "Freight Amount",     // 19
    "Advance Amount",     // 20
    "Penalty",            // 21
    "Invoice Value",      // 22

    // --- Category: Documents & Verification ---
    "Trip Start Doc",           // 23
    "Invoice/E-way Bill",       // 24
    "POD",                      // 25 (Proof of Delivery Status)
    "POD Document"              // 26
  ];

  // === REORGANIZED DATA ===
  // Data arrays have been reordered to match the new column structure.
  const scheduledData = [
    // Trip Details | Scheduling & Status | Load Details | Financials | Documents
    ["GJ16Z5115", "Swift Logistics", "Rajesh Kumar", "+91 98765 43210", "Mumbai", "Pune", "148 km", "Apr 25, 2025 10:00 AM", "-", "-", "Apr 25, 2025 12:30 PM", "-", "-", "2h 30m", "-", "-", "Full Load", "15.5", "500", "50000", "10000", "-", "-", "Pending", "-", "Pending", "-"],
    ["MH12CD7890", "Express Transport", "Amit Sharma", "+91 87654 32109", "Delhi", "Jaipur", "280 km", "Apr 25, 2025 02:00 PM", "-", "-", "Apr 25, 2025 04:00 PM", "-", "-", "4h 30m", "-", "-", "Partial Load", "8.2", "300", "75000", "15000", "-", "-", "Pending", "-", "Pending", "-"],
    ["KA05AB1234", "Rapid Movers", "Suresh Reddy", "+91 76543 21098", "Bangalore", "Chennai", "346 km", "Apr 25, 2025 05:30 PM", "-", "-", "Apr 25, 2025 08:00 PM", "-", "-", "5h 45m", "-", "-", "Full Load", "20.0", "750", "90000", "20000", "-", "-", "Pending", "-", "Pending", "-"]
  ];

  const ongoingData = [
    ["MH12AB3456", "Highway Express", "Vikram Singh", "+91 65432 10987", "Ahmedabad", "Udaipur", "265 km", "Apr 25, 2025 11:00 AM", "Apr 25, 2025 11:00 AM", "On Time", "Apr 25, 2025 03:30 PM", "-", "-", "4h 30m", "1h 45m (Elapsed)", "-", "Full Load", "12.8", "400", "60000", "12000", "-", "-", "Uploaded", "-", "Pending", "-"],
    ["KA09EF1234", "City Connect", "Pradeep Nair", "+91 54321 09876", "Hyderabad", "Vijayawada", "275 km", "Apr 25, 2025 09:30 AM", "Apr 25, 2025 09:45 AM", "15 min Delay", "Apr 25, 2025 02:15 PM", "-", "-", "4h 30m", "3h 20m (Elapsed)", "Traffic Jam", "Partial Load", "9.5", "250", "65000", "13000", "-", "-", "Uploaded", "-", "Pending", "-"],
    ["TN08GH5678", "South Express", "Ravi Patel", "+91 43210 98765", "Coimbatore", "Madurai", "214 km", "Apr 25, 2025 01:00 PM", "Apr 25, 2025 01:00 PM", "On Time", "Apr 25, 2025 05:45 PM", "-", "-", "3h 45m", "2h 15m (Elapsed)", "-", "Full Load", "11.2", "350", "45000", "8000", "-", "-", "Uploaded", "-", "Pending", "-"]
  ];

  const delayData = [
    ["TN07GH5678", "Reliable Transport", "Karthik Murugan", "+91 32109 87654", "Chennai", "Trichy", "322 km", "Apr 25, 2025 09:00 AM", "Apr 25, 2025 10:30 AM", "1h 30m Delay", "Apr 25, 2025 01:00 PM", "-", "-", "5h 30m", "2h 45m (Elapsed)", "Vehicle Breakdown", "Full Load", "16.5", "600", "70000", "14000", "-", "-", "Uploaded", "-", "Pending", "-"],
    ["AP16MN7890", "Safe Journey", "Gopal Krishna", "+91 21098 76543", "Vishakhapatnam", "Vijayawada", "350 km", "Apr 25, 2025 06:00 AM", "Apr 25, 2025 08:00 AM", "2h Delay", "Apr 25, 2025 11:30 AM", "-", "-", "5h 30m", "5h 15m (Elapsed)", "Driver Late", "Partial Load", "10.2", "280", "55000", "11000", "-", "-", "Uploaded", "-", "Pending", "-"]
  ];

  const successfulData = [
    ["AP12IJ9012", "Premium Logistics", "Mohan Das", "+91 10987 65432", "Guntur", "Hyderabad", "268 km", "Apr 24, 2025 03:00 PM", "Apr 24, 2025 03:00 PM", "On Time", "Apr 24, 2025 08:00 PM", "Apr 24, 2025 08:15 PM", "15 min Delay", "5h", "5h 15m", "Traffic", "Full Load", "18.0", "650", "80000", "16000", "-", "-", "Uploaded", "-", "Received", "-"],
    ["RJ14KL3456", "Desert Express", "Deepak Agarwal", "+91 09876 54321", "Jodhpur", "Jaisalmer", "285 km", "Apr 24, 2025 05:00 PM", "Apr 24, 2025 04:45 PM", "15 min Early", "Apr 24, 2025 10:30 PM", "Apr 24, 2025 10:00 PM", "30 min Early", "5h 30m", "5h 15m", "-", "Partial Load", "12.5", "420", "62000", "12500", "-", "-", "Uploaded", "-", "Received", "-"],
    ["UP32PQ1234", "North Star Transport", "Ramesh Gupta", "+91 98765 01234", "Lucknow", "Kanpur", "78 km", "Apr 24, 2025 10:00 AM", "Apr 24, 2025 10:00 AM", "On Time", "Apr 24, 2025 12:00 PM", "Apr 24, 2025 12:05 PM", "5 min Delay", "2h", "2h 5m", "Minor Traffic", "Full Load", "6.8", "180", "25000", "5000", "-", "-", "Uploaded", "-", "Received", "-"]
  ];

  const cancelledData = [
    ["HR16MN7890", "Quick Move", "Harish Yadav", "+91 87654 01234", "Gurgaon", "Chandigarh", "268 km", "Apr 25, 2025 11:00 AM", "-", "-", "Apr 25, 2025 01:00 PM", "-", "-", "4h", "-", "Customer Request", "Full Load", "14.0", "500", "58000", "12000", "-", "-", "Not Required", "-", "Not Required", "-"],
    ["PB03ST5678", "Punjab Roadways", "Jasbir Singh", "+91 76543 01234", "Amritsar", "Ludhiana", "145 km", "Apr 25, 2025 03:30 PM", "-", "-", "Apr 25, 2025 06:00 PM", "-", "-", "2h 30m", "-", "Weather Conditions", "Partial Load", "8.5", "220", "32000", "6500", "-", "-", "Not Required", "-", "Not Required", "-"]
  ];

  const [activeTab, setActiveTab] = useState("scheduled");
  const [invoiceAttachments, setInvoiceAttachments] = useState({});
  const [podAttachments, setPodAttachments] = useState({});
  const [editableValues, setEditableValues] = useState({});

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tripsData, setTripsData] = useState({
    scheduled: scheduledData,
    ongoing: ongoingData,
    delay: delayData,
    successful: successfulData,
    cancelled: cancelledData
  });

  // useEffect to initialize editable values from initial data
  // This is important to ensure existing data is reflected in the input fields
  useEffect(() => {
    const initialEditableValues = {};
    Object.keys(tripsData).forEach(tab => {
      tripsData[tab].forEach((row, rowIdx) => {
        const freightIdx = columns.findIndex(col => col === "Freight Amount");
        const advanceIdx = columns.findIndex(col => col === "Advance Amount");
        const penaltyIdx = columns.findIndex(col => col === "Penalty");

        const freightAmount = parseFloat(row[freightIdx]) || 0;
        const advanceAmount = parseFloat(row[advanceIdx]) || 0;
        const penalty = parseFloat(row[penaltyIdx]) || 0;

        initialEditableValues[tab] = initialEditableValues[tab] || {};
        initialEditableValues[tab][rowIdx] = {
          freightAmount: freightAmount.toFixed(2),
          advanceAmount: advanceAmount.toFixed(2),
          penalty: penalty.toFixed(2),
          invoiceValue: calculateInvoiceValue(freightAmount, advanceAmount, penalty).toFixed(2)
        };
      });
    });
    setEditableValues(initialEditableValues);
  }, [tripsData]); // Re-run if tripsData changes (e.g., new trip added)

  const getDataForTab = (tab) => {
    return tripsData[tab] || [];
  };

  const handleOpenModal = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  // --- NEW FUNCTION: Calculate Invoice Value ---
  const calculateInvoiceValue = (freight, advance, penalty) => {
    const freightNum = parseFloat(freight) || 0;
    const advanceNum = parseFloat(advance) || 0;
    const penaltyNum = parseFloat(penalty) || 0;
    return freightNum - advanceNum - penaltyNum; // Assuming penalty reduces invoice value
  };

  // Handle trip creation - Updated to match the new categorized column order
  const handleTripCreated = (newTrip) => {
    console.log("New trip created:", newTrip);

    const formatETA = (hours, minutes) => {
      if (!hours && !minutes) return "-";
      const h = parseInt(hours) || 0;
      const m = parseInt(minutes) || 0;
      if (h === 0 && m === 0) return "-";
      return `${h}h ${m}m`;
    };

    const formatDateTime = (dateTimeString) => {
      if (!dateTimeString) return "-";
      const date = new Date(dateTimeString);
      return date.toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric'
      }) + ' ' + date.toLocaleTimeString('en-US', {
        hour: 'numeric', minute: '2-digit', hour12: true
      });
    };

    const generateDriverContact = () => {
      const prefixes = ["+91 98765", "+91 87654", "+91 76543", "+91 65432", "+91 54321"];
      const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
      const randomSuffix = Math.floor(10000 + Math.random() * 90000);
      return `${randomPrefix} ${randomSuffix}`;
    };

    const departureDate = new Date(newTrip.departure_datetime);
    const etaDate = new Date(departureDate.getTime() +
      ((parseInt(newTrip.expected_eta_hours) || 0) * 60 + (parseInt(newTrip.expected_eta_minutes) || 0)) * 60 * 1000);

    // Calculate initial invoice value for new trip
    const initialFreight = parseFloat(newTrip.freight_amount) || 0;
    const initialAdvance = parseFloat(newTrip.advance_amount) || 0;
    const initialPenalty = 0; // New trips usually start with no penalty
    const initialInvoiceValue = calculateInvoiceValue(initialFreight, initialAdvance, initialPenalty);

    // Create the formatted trip array matching the NEW categorized table structure
    const formattedTrip = [
      // Trip & Party Details
      newTrip.vehicle?.number || "N/A",
      newTrip.vendor?.name || "N/A",
      newTrip.driver?.name || "N/A",
      generateDriverContact(),
      newTrip.source?.name || "Unknown Source",
      newTrip.destination?.name || "Unknown Destination",
      `${newTrip.expected_distance || 0} km`,

      // Scheduling & Status
      formatDateTime(departureDate),
      "-", // Actual Departure
      "-", // Departure Status
      formatDateTime(etaDate),
      "-", // Actual Arrival
      "-", // Arrival Status
      formatETA(newTrip.expected_eta_hours, newTrip.expected_eta_minutes), // Duration
      "-", // Actual Duration
      "-", // Delay Reason

      // Load Details
      newTrip.load_type || "N/A",
      newTrip.load_in_tons?.toString() || "0",
      newTrip.quantity?.toString() || "0",

      // Financials
      initialFreight.toFixed(2),  // Set initial freight
      initialAdvance.toFixed(2),  // Set initial advance
      initialPenalty.toFixed(2),  // Set initial penalty
      initialInvoiceValue.toFixed(2), // Calculated Invoice Value

      // Documents & Verification
      "Pending", // Trip Start Doc
      "-", // Invoice/E-way Bill
      "Pending", // POD Status
      "-"  // POD Document
    ];

    setTripsData(prev => {
      const updatedTrips = {
        ...prev,
        scheduled: [formattedTrip, ...prev.scheduled]
      };

      // Also update editableValues for the newly added trip
      const newRowIdx = 0; // Since it's prepended
      setEditableValues(prevEditable => ({
        ...prevEditable,
        scheduled: {
          ...prevEditable.scheduled,
          [newRowIdx]: {
            freightAmount: initialFreight.toFixed(2),
            advanceAmount: initialAdvance.toFixed(2),
            penalty: initialPenalty.toFixed(2),
            invoiceValue: initialInvoiceValue.toFixed(2)
          }
        }
      }));

      return updatedTrips;
    });

    console.log("Trip added to scheduled list:", formattedTrip);
  };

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

  // --- MODIFIED handleIntegerChange ---
  const handleIntegerChange = (rowIdx, field, value) => {
    const numericValue = value.replace(/[^0-9.]/g, "");
    const parts = numericValue.split('.');
    const formattedValue = parts.length > 2 ? parts[0] + '.' + parts.slice(1).join('') : numericValue;

    setEditableValues(prev => {
      const newEditableValues = {
        ...prev,
        [activeTab]: {
          ...prev[activeTab],
          [rowIdx]: {
            ...prev[activeTab]?.[rowIdx],
            [field]: formattedValue
          }
        }
      };

      // Recalculate Invoice Value if Freight, Advance, or Penalty changes
      if (field === "freightAmount" || field === "advanceAmount" || field === "penalty") {
        const currentFreight = parseFloat(newEditableValues[activeTab]?.[rowIdx]?.freightAmount || "0");
        const currentAdvance = parseFloat(newEditableValues[activeTab]?.[rowIdx]?.advanceAmount || "0");
        const currentPenalty = parseFloat(newEditableValues[activeTab]?.[rowIdx]?.penalty || "0");
        const newInvoiceValue = calculateInvoiceValue(currentFreight, currentAdvance, currentPenalty);
        newEditableValues[activeTab][rowIdx].invoiceValue = newInvoiceValue.toFixed(2);
      }

      return newEditableValues;
    });
  };

  const getFieldConfig = (field) => {
    const configs = {
      freightAmount: { label: "Freight Amount", placeholder: "Enter freight amount" },
      advanceAmount: { label: "Advance Amount", placeholder: "Enter advance amount" },
      penalty: { label: "Penalty", placeholder: "Enter penalty amount" },
      invoiceValue: { label: "Invoice Value", placeholder: "Calculated" } // Changed placeholder for Invoice Value
    };
    return configs[field];
  };

  const renderTable = (data) => {
    // These indices are found by name, so they automatically adapt to the new column order.
    const invoiceColIdx = columns.findIndex(col => col === "Invoice/E-way Bill");
    const podColIdx = columns.findIndex(col => col === "POD Document");
    const freightIdx = columns.findIndex(col => col === "Freight Amount");
    const advanceIdx = columns.findIndex(col => col === "Advance Amount");
    const penaltyIdx = columns.findIndex(col => col === "Penalty");
    const invoiceValueIdx = columns.findIndex(col => col === "Invoice Value");
    const invoiceLabels = ["Invoice Bill", "E-way Bill"];

    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-max table-auto text-left">
          <thead>
            <tr className="bg-blue-gray-50">
              {columns.map((col, index) => (
                <th key={`${col}-${index}`} className="p-3 text-sm font-semibold whitespace-nowrap">{col}</th>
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
                            <label key={fileIdx} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer border border-gray-200 transition-all text-xs font-medium shadow-sm" style={{ width: "fit-content" }}>
                              <span>{files[fileIdx]?.name ? `${invoiceLabels[fileIdx]}: ${files[fileIdx].name}` : invoiceLabels[fileIdx]}</span>
                              <input type="file" accept="application/pdf,image/*" className="hidden" onChange={e => handleAttachmentChange(idx, fileIdx, e.target.files[0])} />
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
                          <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer border border-gray-200 transition-all text-xs font-medium shadow-sm" style={{ width: "fit-content" }}>
                            <span>{file?.name ? `POD: ${file.name}` : "POD"}</span>
                            <input type="file" accept="application/pdf,image/*" className="hidden" onChange={e => handlePodAttachmentChange(idx, e.target.files[0])} />
                          </label>
                        </div>
                      </td>
                    );
                  }
                  if (cidx === freightIdx || cidx === advanceIdx || cidx === penaltyIdx || cidx === invoiceValueIdx) {
                    const field = cidx === freightIdx ? "freightAmount" : cidx === advanceIdx ? "advanceAmount" : cidx === penaltyIdx ? "penalty" : "invoiceValue";
                    const fieldConfig = getFieldConfig(field);
                    // Use editableValues for display, falling back to row data if not in editableValues
                    const currentValue = editableValues[activeTab]?.[idx]?.[field] ?? (row[cidx] || "");
                    const isInvoiceValueField = (field === "invoiceValue");

                    return (
                      <td key={cidx} className="p-3 text-sm align-middle">
                        <div className="flex flex-col items-center gap-1">
                          <div className="relative w-full max-w-[140px]">
                            <input
                              type="text"
                              value={currentValue}
                              onChange={e => handleIntegerChange(idx, field, e.target.value)}
                              placeholder={fieldConfig.placeholder}
                              className={`w-full py-2 px-3 text-sm font-medium rounded-lg bg-gray-50 text-gray-800 border border-gray-200 transition-all duration-200 hover:shadow-md focus:border-gray-400 focus:bg-white ${isInvoiceValueField ? 'bg-blue-50 text-blue-800 font-bold cursor-not-allowed' : ''}`} // Styling for Invoice Value
                              style={{ minWidth: 120, maxWidth: 140, textAlign: 'right', fontFamily: 'monospace', outline: 'none', boxShadow: 'none' }}
                              onFocus={e => { e.target.select(); }}
                              onBlur={e => {
                                const value = e.target.value;
                                if (value && !isNaN(parseFloat(value))) {
                                  const formatted = parseFloat(value).toFixed(2);
                                  handleIntegerChange(idx, field, formatted);
                                }
                              }}
                              readOnly={isInvoiceValueField} // Make Invoice Value read-only
                            />
                            <label className="absolute -top-2 left-2 text-xs text-gray-600 font-medium bg-white px-1">{fieldConfig.label}</label>
                          </div>
                        </div>
                      </td>
                    );
                  }
                  return (
                    <td key={cidx} className="p-3 text-sm whitespace-nowrap">
                      {row[cidx] !== undefined ? row[cidx] : ""}
                    </td>
                  );
                })}
              </tr>
            )) : (
              <tr><td colSpan={columns.length} className="p-3 text-center">No trips available</td></tr>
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
        <Button color="blue" onClick={handleOpenModal}>Create Trip</Button>
      </div>
      <Card className="rounded-xl shadow-sm relative pt-4 pr-4">
        {/* Replaced Button with a simple div */}
        <div
          className="absolute top-5 right-4 z-10 px-4 py-4 rounded-lg bg-light-blue-500 text-white text-sm font-medium cursor-pointer shadow-md"
          // You can add an onClick handler here if you want it to be clickable
        >
          Download CSV
        </div>
        <CardBody className="pt-0 pr-0">
          <div className="flex gap-2 mb-6 p-2 bg-gray-50 rounded-lg">
            <CustomTab value="scheduled" color="#3B82F6" isActive={activeTab === "scheduled"}>Scheduled ({getDataForTab("scheduled").length})</CustomTab>
            <CustomTab value="ongoing" color="#10B981" isActive={activeTab === "ongoing"}>Ongoing ({getDataForTab("ongoing").length})</CustomTab>
            <CustomTab value="delay" color="#EF4444" isActive={activeTab === "delay"}>Delay ({getDataForTab("delay").length})</CustomTab>
            <CustomTab value="successful" color="#06B6D4" isActive={activeTab === "successful"}>Successful ({getDataForTab("successful").length})</CustomTab>
            <CustomTab value="cancelled" color="#F97316" isActive={activeTab === "cancelled"}>Cancelled ({getDataForTab("cancelled").length})</CustomTab>
          </div>
          <div className="mt-4">
            {renderTable(getDataForTab(activeTab))}
          </div>
        </CardBody>
      </Card>
      <CreateTripModal open={isModalOpen} handleClose={handleCloseModal} onTripCreated={handleTripCreated} />
    </div>
  );
}
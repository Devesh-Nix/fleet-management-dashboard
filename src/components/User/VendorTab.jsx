// src/components/User/VendorTab.jsx
import React, { useState } from "react";
import { Button, Typography } from "@material-tailwind/react";
import SimpleTable from "../SimpleTable";
import AddVendorModal from "./AddVendorModal";
import SuccessModal from "../common/SuccessModal";

export default function VendorTab() {
  // Columns specific to Vendors
  const vendorColumns = [
    "Company Name",
    "Contact Number", 
    "POC Name",
    "Email",
    "Address",
    "GST Number/Aadhaar Number",
    "Verification Type",
  ];

  // Example initial data for Vendors
  const [vendorData, setVendorData] = useState([
    ["Delta Freight Services Pvt Ltd", "+91-9876543210", "Delta Freight", "contact@deltafreight.com", "123 Industrial Area, Mumbai, Maharashtra 400001", "27ABCDE1234F1Z5", "GST Number"],
    ["Gamma Transport Solutions", "+91-8765432109", "Gamma Transport", "info@gammatransport.com", "456 Logistics Hub, Delhi, Delhi 110001", "1234-5678-9012", "Aadhaar Number"],
    ["Beta Hauliers & Logistics", "+91-7654321098", "Beta Hauliers", "support@betahauliers.com", "789 Transport Nagar, Pune, Maharashtra 411001", "29FGHIJ5678K2L9", "GST Number"],
    ["Alpha Logistics Network", "+91-6543210987", "Alpha Logistics", "admin@alphalogistics.com", "321 Freight Colony, Bangalore, Karnataka 560001", "9876-5432-1098", "Aadhaar Number"],
  ]);

  // State to control the "Add Vendor" modal visibility
  const [showModal, setShowModal] = useState(false);
  
  // State for success modal
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // Callback when a new vendor is added via the modal
  const handleVendorAdded = (newVendor) => {
    const newRow = [
      newVendor.companyName,
      newVendor.contactNumber || newVendor.phoneNumber,
      newVendor.pocName || newVendor.userName,
      newVendor.email,
      newVendor.address,
      newVendor.gstAadhaarNumber,
      newVendor.verificationType,
    ];
    setVendorData([...vendorData, newRow]);
    setShowModal(false); // Close the add vendor modal
    setShowSuccessModal(true); // Show success modal
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <Typography variant="h6" color="blue-gray">
          Vendor Management
        </Typography>
        <Button 
          onClick={() => setShowModal(true)} 
          size="md"
          className="px-6 py-3 bg-gradient-to-r from-purple-400 to-purple-500"
          style={{ 
            color: 'white',
            minWidth: '140px'
          }}
        >
          Add Vendor
        </Button>
      </div>
      
      <SimpleTable 
        title="Vendors" 
        columns={vendorColumns} 
        data={vendorData} 
        onAdd={() => setShowModal(true)} 
      />
      
      <AddVendorModal
        open={showModal}
        handleClose={() => setShowModal(false)}
        onVendorAdded={handleVendorAdded}
        title="Add New Vendor"
      />
      
      {/* Reusable Success Modal */}
      <SuccessModal
        open={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        message="Vendor added successfully!"
        autoCloseDelay={1000}
      />
    </div>
  );
}

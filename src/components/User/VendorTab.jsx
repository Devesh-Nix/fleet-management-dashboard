// src/components/User/VendorTab.jsx
import React, { useState } from "react";
import { Button, Typography } from "@material-tailwind/react";
import SimpleTable from "../SimpleTable";
import AddUserModal from "./AddUserModal";

export default function VendorTab() {
  // Columns specific to Vendors
  const vendorColumns = [
    "Vendor Name",
    "Company",
    "Contact Number",
    "Email",
    "Status",
    "Edit",
    "Delete",
  ];

  // Example initial data for Vendors
  const [vendorData, setVendorData] = useState([
    ["Delta Freight", "Delta Freight Services Pvt Ltd", "+91-9876543210", "contact@deltafreight.com", "Active", "Edit", "Delete"],
    ["Gamma Transport", "Gamma Transport Solutions", "+91-8765432109", "info@gammatransport.com", "Active", "Edit", "Delete"],
    ["Beta Hauliers", "Beta Hauliers & Logistics", "+91-7654321098", "support@betahauliers.com", "Active", "Edit", "Delete"],
    ["Alpha Logistics", "Alpha Logistics Network", "+91-6543210987", "admin@alphalogistics.com", "Active", "Edit", "Delete"],
  ]);

  // State to control the "Add Vendor" modal visibility
  const [showModal, setShowModal] = useState(false);

  // Callback when a new vendor is added via the modal
  const handleVendorAdded = (newVendor) => {
    const newRow = [
      newVendor.vendorName || newVendor.userName,
      newVendor.company,
      newVendor.contactNumber || newVendor.phoneNumber,
      newVendor.email,
      "Active",
      "Edit",
      "Delete",
    ];
    setVendorData([...vendorData, newRow]);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <Typography variant="h6" color="blue-gray">
          Vendor Management
        </Typography>
        <Button onClick={() => setShowModal(true)} color="blue" size="sm">
          Add Vendor
        </Button>
      </div>
      
      <SimpleTable 
        title="Vendors" 
        columns={vendorColumns} 
        data={vendorData} 
        onAdd={() => setShowModal(true)} 
      />
      
      <AddUserModal
        open={showModal}
        handleClose={() => setShowModal(false)}
        onUserAdded={handleVendorAdded}
        userType="Vendor"
        title="Add New Vendor"
      />
    </div>
  );
}

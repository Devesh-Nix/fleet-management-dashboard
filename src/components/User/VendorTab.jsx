// src/components/User/VendorTab.jsx
import React, { useState } from "react";
import { Typography } from "@material-tailwind/react";
import Button from "../common/Button";
import SimpleTable from "../SimpleTable";
import AddVendorModal from "./AddVendorModal";
import SuccessModal from "../common/SuccessModal";

export default function VendorTab({ t }) {
  // Columns specific to Vendors
  const vendorColumns = [
    t('administration.users.vendors.columns.companyName'),
    t('administration.users.vendors.columns.contactNumber'), 
    t('administration.users.vendors.columns.pocName'),
    t('administration.users.vendors.columns.email'),
    t('administration.users.vendors.columns.address'),
    t('administration.users.vendors.columns.gstAadhaar'),
    t('administration.users.vendors.columns.verificationType'),
  ];

  // Example initial data for Vendors
  const [vendorData, setVendorData] = useState([
    ["Delta Freight Services Pvt Ltd", "+91-9876543210", "Delta Freight", "contact@deltafreight.com", "123 Industrial Area, Mumbai, Maharashtra 400001", "27ABCDE1234F1Z5", t('administration.users.vendors.data.gstNumber')],
    ["Gamma Transport Solutions", "+91-8765432109", "Gamma Transport", "info@gammatransport.com", "456 Logistics Hub, Delhi, Delhi 110001", "1234-5678-9012", t('administration.users.vendors.data.aadhaarNumber')],
    ["Beta Hauliers & Logistics", "+91-7654321098", "Beta Hauliers", "support@betahauliers.com", "789 Transport Nagar, Pune, Maharashtra 411001", "29FGHIJ5678K2L9", t('administration.users.vendors.data.gstNumber')],
    ["Alpha Logistics Network", "+91-6543210987", "Alpha Logistics", "admin@alphalogistics.com", "321 Freight Colony, Bangalore, Karnataka 560001", "9876-5432-1098", t('administration.users.vendors.data.aadhaarNumber')],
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
          {t('administration.users.vendors.title')}
        </Typography>
        <Button 
          onClick={() => setShowModal(true)} 
          size="md"
          variant="primary"
          className="min-w-[140px]"
        >
          {t('administration.users.vendors.addVendor')}
        </Button>
      </div>
      
      <SimpleTable 
        title={t('administration.users.vendors.tableTitle')} 
        columns={vendorColumns} 
        data={vendorData} 
        onAdd={() => setShowModal(true)} 
      />
      
      <AddVendorModal
        open={showModal}
        handleClose={() => setShowModal(false)}
        onVendorAdded={handleVendorAdded}
        title={t('administration.users.vendors.addModal.title')}
        t={t}
      />
      
      {/* Reusable Success Modal */}
      <SuccessModal
        open={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        message={t('administration.users.vendors.messages.addSuccess')}
        autoCloseDelay={1000}
      />
    </div>
  );
}

// src/components/User/SubUserTab.jsx
import React, { useState } from "react";
import { Typography } from "@material-tailwind/react";
import Button from "../common/Button";
import SimpleTable from "../SimpleTable";
import AddUserModal from "./AddUserModal";

export default function SubUserTab() {
  // Columns specific to Sub Users
  const subUserColumns = [
    "User Name",
    "Role",
    "Department",
    "Manager",
    "Contact Number",
    "Status",
    "Edit",
    "Delete",
  ];

  // Example initial data for Sub Users
  const [subUserData, setSubUserData] = useState([
    ["John Smith", "Driver", "Transportation", "Mike Johnson", "+91-9876543210", "Active", "Edit", "Delete"],
    ["Sarah Wilson", "Assistant Manager", "Operations", "Lisa Brown", "+91-8765432109", "Active", "Edit", "Delete"],
    ["David Lee", "Dispatcher", "Logistics", "Tom Davis", "+91-7654321098", "Inactive", "Edit", "Delete"],
  ]);

  // State to control the "Add Sub User" modal visibility
  const [showModal, setShowModal] = useState(false);

  // Callback when a new sub user is added via the modal
  const handleSubUserAdded = (newSubUser) => {
    const newRow = [
      newSubUser.userName,
      newSubUser.assignedRole || newSubUser.role,
      newSubUser.department || "General",
      newSubUser.manager || "N/A",
      newSubUser.contactNumber || newSubUser.phoneNumber,
      "Active",
      "Edit",
      "Delete",
    ];
    setSubUserData([...subUserData, newRow]);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <Typography variant="h6" color="blue-gray">
          Sub User Management
        </Typography>
        <Button 
          onClick={() => setShowModal(true)} 
          size="md"
          variant="primary"
          className="min-w-[140px]"
        >
          Add Sub User
        </Button>
      </div>
      
      <SimpleTable 
        title="Sub Users" 
        columns={subUserColumns} 
        data={subUserData} 
        onAdd={() => setShowModal(true)} 
      />
      
      <AddUserModal
        open={showModal}
        handleClose={() => setShowModal(false)}
        onUserAdded={handleSubUserAdded}
        userType="Sub User"
        title="Add New Sub User"
      />
    </div>
  );
}

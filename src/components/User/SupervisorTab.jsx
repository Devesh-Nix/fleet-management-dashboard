// src/components/User/SupervisorTab.jsx
import React, { useState } from "react";
import { Button, Typography } from "@material-tailwind/react";
import SimpleTable from "../SimpleTable";
import AddUserModal from "./AddUserModal";

export default function SupervisorTab() {
  // Columns specific to Supervisors
  const supervisorColumns = [
    "Supervisor Name",
    "Department",
    "Team Size",
    "Contact Number",
    "Email",
    "Status",
    "Edit", 
    "Delete",
  ];

  // Example initial data for Supervisors
  const [supervisorData, setSupervisorData] = useState([
    ["Mike Johnson", "Transportation", "15", "+91-9876543210", "mike.johnson@veyza.com", "Active", "Edit", "Delete"],
    ["Lisa Brown", "Operations", "12", "+91-8765432109", "lisa.brown@veyza.com", "Active", "Edit", "Delete"],
    ["Tom Davis", "Logistics", "8", "+91-7654321098", "tom.davis@veyza.com", "Active", "Edit", "Delete"],
  ]);

  // State to control the "Add Supervisor" modal visibility
  const [showModal, setShowModal] = useState(false);

  // Callback when a new supervisor is added via the modal
  const handleSupervisorAdded = (newSupervisor) => {
    const newRow = [
      newSupervisor.userName || newSupervisor.supervisorName,
      newSupervisor.department || "General",
      newSupervisor.teamSize || "0",
      newSupervisor.contactNumber || newSupervisor.phoneNumber,
      newSupervisor.email,
      "Active",
      "Edit",
      "Delete",
    ];
    setSupervisorData([...supervisorData, newRow]);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <Typography variant="h6" color="blue-gray">
          Supervisor Management
        </Typography>
        <Button 
          onClick={() => setShowModal(true)} 
          size="md"
          className="px-6 py-3 bg-gradient-to-r from-purple-400 to-purple-500"
          style={{ 
            color: 'white',
            minWidth: '150px'
          }}
        >
          Add Supervisor
        </Button>
      </div>
      
      <SimpleTable 
        title="Supervisors" 
        columns={supervisorColumns} 
        data={supervisorData} 
        onAdd={() => setShowModal(true)} 
      />
      
      <AddUserModal
        open={showModal}
        handleClose={() => setShowModal(false)}
        onUserAdded={handleSupervisorAdded}
        userType="Supervisor"
        title="Add New Supervisor"
      />
    </div>
  );
}

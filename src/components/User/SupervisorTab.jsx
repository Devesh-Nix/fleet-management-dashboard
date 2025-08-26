// src/components/User/SupervisorTab.jsx
import React, { useState } from "react";
import { Typography } from "@material-tailwind/react";
import Button from "../common/Button";
import SimpleTable from "../SimpleTable";
import AddUserModal from "./AddUserModal";

export default function SupervisorTab({ t }) {
  // Columns specific to Supervisors
  const supervisorColumns = [
    t('administration.users.supervisors.columns.supervisorName'),
    t('administration.users.supervisors.columns.department'),
    t('administration.users.supervisors.columns.teamSize'),
    t('administration.users.supervisors.columns.contactNumber'),
    t('administration.users.supervisors.columns.email'),
    t('administration.users.supervisors.columns.status'),
    t('administration.users.supervisors.columns.edit'), 
    t('administration.users.supervisors.columns.delete'),
  ];

  // Example initial data for Supervisors
  const [supervisorData, setSupervisorData] = useState([
    ["Mike Johnson", t('administration.users.supervisors.data.transportation'), "15", "+91-9876543210", "mike.johnson@veyza.com", t('administration.users.supervisors.data.active'), t('administration.users.supervisors.columns.edit'), t('administration.users.supervisors.columns.delete')],
    ["Lisa Brown", t('administration.users.supervisors.data.operations'), "12", "+91-8765432109", "lisa.brown@veyza.com", t('administration.users.supervisors.data.active'), t('administration.users.supervisors.columns.edit'), t('administration.users.supervisors.columns.delete')],
    ["Tom Davis", t('administration.users.supervisors.data.logistics'), "8", "+91-7654321098", "tom.davis@veyza.com", t('administration.users.supervisors.data.active'), t('administration.users.supervisors.columns.edit'), t('administration.users.supervisors.columns.delete')],
  ]);

  // State to control the "Add Supervisor" modal visibility
  const [showModal, setShowModal] = useState(false);

  // Callback when a new supervisor is added via the modal
  const handleSupervisorAdded = (newSupervisor) => {
    const newRow = [
      newSupervisor.userName || newSupervisor.supervisorName,
      newSupervisor.department || t('administration.users.supervisors.data.general'),
      newSupervisor.teamSize || "0",
      newSupervisor.contactNumber || newSupervisor.phoneNumber,
      newSupervisor.email,
      t('administration.users.supervisors.data.active'),
      t('administration.users.supervisors.columns.edit'),
      t('administration.users.supervisors.columns.delete'),
    ];
    setSupervisorData([...supervisorData, newRow]);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <Typography variant="h6" color="blue-gray">
          {t('administration.users.supervisors.title')}
        </Typography>
        <Button 
          onClick={() => setShowModal(true)} 
          size="md"
          variant="primary"
          className="min-w-[150px]"
        >
          {t('administration.users.supervisors.addSupervisor')}
        </Button>
      </div>
      
      <SimpleTable 
        title={t('administration.users.supervisors.tableTitle')} 
        columns={supervisorColumns} 
        data={supervisorData} 
        onAdd={() => setShowModal(true)} 
      />
      
      <AddUserModal
        open={showModal}
        handleClose={() => setShowModal(false)}
        onUserAdded={handleSupervisorAdded}
        userType={t('administration.users.supervisors.userType')}
        title={t('administration.users.supervisors.addModal.title')}
        t={t}
      />
    </div>
  );
}

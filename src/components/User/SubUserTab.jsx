// src/components/User/SubUserTab.jsx
import React, { useState } from "react";
import { Typography } from "@material-tailwind/react";
import Button from "../common/Button";
import SimpleTable from "../SimpleTable";
import AddUserModal from "./AddUserModal";

export default function SubUserTab({ t }) {
  // Columns specific to Sub Users
  const subUserColumns = [
    t('administration.users.subUsers.columns.userName'),
    t('administration.users.subUsers.columns.role'),
    t('administration.users.subUsers.columns.department'),
    t('administration.users.subUsers.columns.manager'),
    t('administration.users.subUsers.columns.contactNumber'),
    t('administration.users.subUsers.columns.status'),
    t('administration.users.subUsers.columns.edit'),
    t('administration.users.subUsers.columns.delete'),
  ];

  // Example initial data for Sub Users
  const [subUserData, setSubUserData] = useState([
    ["John Smith", t('administration.users.subUsers.data.driver'), t('administration.users.subUsers.data.transportation'), "Mike Johnson", "+91-9876543210", t('administration.users.subUsers.data.active'), t('administration.users.subUsers.columns.edit'), t('administration.users.subUsers.columns.delete')],
    ["Sarah Wilson", t('administration.users.subUsers.data.assistantManager'), t('administration.users.subUsers.data.operations'), "Lisa Brown", "+91-8765432109", t('administration.users.subUsers.data.active'), t('administration.users.subUsers.columns.edit'), t('administration.users.subUsers.columns.delete')],
    ["David Lee", t('administration.users.subUsers.data.dispatcher'), t('administration.users.subUsers.data.logistics'), "Tom Davis", "+91-7654321098", t('administration.users.subUsers.data.inactive'), t('administration.users.subUsers.columns.edit'), t('administration.users.subUsers.columns.delete')],
  ]);

  // State to control the "Add Sub User" modal visibility
  const [showModal, setShowModal] = useState(false);

  // Callback when a new sub user is added via the modal
  const handleSubUserAdded = (newSubUser) => {
    const newRow = [
      newSubUser.userName,
      newSubUser.assignedRole || newSubUser.role,
      newSubUser.department || t('administration.users.subUsers.data.general'),
      newSubUser.manager || t('administration.users.subUsers.data.notAssigned'),
      newSubUser.contactNumber || newSubUser.phoneNumber,
      t('administration.users.subUsers.data.active'),
      t('administration.users.subUsers.columns.edit'),
      t('administration.users.subUsers.columns.delete'),
    ];
    setSubUserData([...subUserData, newRow]);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <Typography variant="h6" color="blue-gray">
          {t('administration.users.subUsers.title')}
        </Typography>
        <Button 
          onClick={() => setShowModal(true)} 
          size="md"
          variant="primary"
          className="min-w-[140px]"
        >
          {t('administration.users.subUsers.addSubUser')}
        </Button>
      </div>
      
      <SimpleTable 
        title={t('administration.users.subUsers.tableTitle')} 
        columns={subUserColumns} 
        data={subUserData} 
        onAdd={() => setShowModal(true)} 
      />
      
      <AddUserModal
        open={showModal}
        handleClose={() => setShowModal(false)}
        onUserAdded={handleSubUserAdded}
        userType={t('administration.users.subUsers.userType')}
        title={t('administration.users.subUsers.addModal.title')}
        t={t}
      />
    </div>
  );
}

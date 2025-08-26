// src/components/User/AddUserModal.jsx
import React, { useState } from "react";
import {
  Dialog,
  DialogBody,
  DialogHeader,
  DialogFooter,
  Input,
  Select,
  Option,
  Typography,
} from "@material-tailwind/react";
import Button from "../common/Button";

export default function AddUserModal({ 
  open, 
  handleClose, 
  onUserAdded, 
  userType = "User",
  title = "Add New User",
  t
}) {
  const [formData, setFormData] = useState({
    userName: "",
    email: "",
    phoneNumber: "",
    assignedRole: "",
    company: "",
    department: "",
    manager: "",
    teamSize: "",
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleRoleChange = (value) => {
    setFormData({ ...formData, assignedRole: value });
  };

  const handleSubmit = () => {
    if (!formData.userName || !formData.email) {
      alert(t('administration.users.addModal.errors.requiredFields'));
      return;
    }
    
    onUserAdded(formData);
    setFormData({
      userName: "",
      email: "",
      phoneNumber: "",
      assignedRole: "",
      company: "",
      department: "",
      manager: "",
      teamSize: "",
    });
    handleClose();
  };

  const getRoleOptions = () => {
    switch (userType) {
      case t('administration.users.vendors.userType'):
        return [t('administration.users.addModal.roles.primaryContact'), t('administration.users.addModal.roles.manager'), t('administration.users.addModal.roles.coordinator')];
      case t('administration.users.subUsers.userType'):
        return [t('administration.users.addModal.roles.driver'), t('administration.users.addModal.roles.assistantManager'), t('administration.users.addModal.roles.dispatcher'), t('administration.users.addModal.roles.operator')];
      case t('administration.users.supervisors.userType'):
        return [t('administration.users.addModal.roles.teamLead'), t('administration.users.addModal.roles.departmentHead'), t('administration.users.addModal.roles.operationsManager')];
      default:
        return [t('administration.users.addModal.roles.admin'), t('administration.users.addModal.roles.manager'), t('administration.users.addModal.roles.user')];
    }
  };

  return (
    <Dialog open={open} handler={handleClose} size="md">
      <DialogHeader>
        <Typography variant="h5">{title}</Typography>
      </DialogHeader>
      <DialogBody className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label={userType === t('administration.users.vendors.userType') ? t('administration.users.addModal.fields.vendorName') : userType === t('administration.users.supervisors.userType') ? t('administration.users.addModal.fields.supervisorName') : t('administration.users.addModal.fields.userName')}
            name="userName"
            value={formData.userName}
            onChange={handleInputChange}
            required
          />
          <Input
            label={t('administration.users.addModal.fields.email')}
            name="email"
            type="email"
            value={formData.email}
            onChange={handleInputChange}
            required
          />
          <Input
            label={t('administration.users.addModal.fields.phoneNumber')}
            name="phoneNumber"
            value={formData.phoneNumber}
            onChange={handleInputChange}
          />
          <Select
            label={t('administration.users.addModal.fields.role')}
            value={formData.assignedRole}
            onChange={handleRoleChange}
          >
            {getRoleOptions().map((role) => (
              <Option key={role} value={role}>
                {role}
              </Option>
            ))}
          </Select>
          
          {userType === t('administration.users.vendors.userType') && (
            <Input
              label={t('administration.users.addModal.fields.company')}
              name="company"
              value={formData.company}
              onChange={handleInputChange}
            />
          )}
          
          {(userType === t('administration.users.subUsers.userType') || userType === t('administration.users.supervisors.userType')) && (
            <Input
              label={t('administration.users.addModal.fields.department')}
              name="department"
              value={formData.department}
              onChange={handleInputChange}
            />
          )}
          
          {userType === t('administration.users.subUsers.userType') && (
            <Input
              label={t('administration.users.addModal.fields.manager')}
              name="manager"
              value={formData.manager}
              onChange={handleInputChange}
            />
          )}
          
          {userType === t('administration.users.supervisors.userType') && (
            <Input
              label={t('administration.users.addModal.fields.teamSize')}
              name="teamSize"
              type="number"
              value={formData.teamSize}
              onChange={handleInputChange}
            />
          )}
        </div>
      </DialogBody>
      <DialogFooter className="space-x-2">
        <Button 
          size="md"
          variant="outline"
          onClick={handleClose}
          className="min-w-[120px]"
        >
          {t('administration.users.addModal.buttons.cancel')}
        </Button>
        <Button 
          size="md"
          variant="primary"
          onClick={handleSubmit}
          className="min-w-[140px]"
        >
          {t('administration.users.addModal.buttons.add')} {userType}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

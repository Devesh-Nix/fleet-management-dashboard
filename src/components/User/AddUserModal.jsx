// src/components/User/AddUserModal.jsx
import React, { useState } from "react";
import {
  Dialog,
  DialogBody,
  DialogHeader,
  DialogFooter,
  Button,
  Input,
  Select,
  Option,
  Typography,
} from "@material-tailwind/react";

export default function AddUserModal({ 
  open, 
  handleClose, 
  onUserAdded, 
  userType = "User",
  title = "Add New User" 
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
      alert("Please fill in required fields");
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
      case "Vendor":
        return ["Primary Contact", "Manager", "Coordinator"];
      case "Sub User":
        return ["Driver", "Assistant Manager", "Dispatcher", "Operator"];
      case "Supervisor":
        return ["Team Lead", "Department Head", "Operations Manager"];
      default:
        return ["Admin", "Manager", "User"];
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
            label={userType === "Vendor" ? "Vendor Name" : userType === "Supervisor" ? "Supervisor Name" : "User Name"}
            name="userName"
            value={formData.userName}
            onChange={handleInputChange}
            required
          />
          <Input
            label="Email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleInputChange}
            required
          />
          <Input
            label="Phone Number"
            name="phoneNumber"
            value={formData.phoneNumber}
            onChange={handleInputChange}
          />
          <Select
            label="Role"
            value={formData.assignedRole}
            onChange={handleRoleChange}
          >
            {getRoleOptions().map((role) => (
              <Option key={role} value={role}>
                {role}
              </Option>
            ))}
          </Select>
          
          {userType === "Vendor" && (
            <Input
              label="Company"
              name="company"
              value={formData.company}
              onChange={handleInputChange}
            />
          )}
          
          {(userType === "Sub User" || userType === "Supervisor") && (
            <Input
              label="Department"
              name="department"
              value={formData.department}
              onChange={handleInputChange}
            />
          )}
          
          {userType === "Sub User" && (
            <Input
              label="Manager"
              name="manager"
              value={formData.manager}
              onChange={handleInputChange}
            />
          )}
          
          {userType === "Supervisor" && (
            <Input
              label="Team Size"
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
          variant="text" 
          onClick={handleClose}
          className="px-6 py-3 bg-gradient-to-r from-purple-200 to-purple-300"
          style={{ 
            color: 'rgb(125, 0, 255)',
            minWidth: '120px'
          }}
        >
          Cancel
        </Button>
        <Button 
          size="md"
          onClick={handleSubmit}
          className="px-6 py-3 bg-gradient-to-r from-purple-400 to-purple-500"
          style={{ 
            color: 'white',
            minWidth: '140px'
          }}
        >
          Add {userType}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

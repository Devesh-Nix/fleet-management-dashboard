// src/components/User/AddVendorModal.jsx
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
  Textarea,
} from "@material-tailwind/react";

export default function AddVendorModal({ 
  open, 
  handleClose, 
  onVendorAdded, 
  title = "Add New Vendor" 
}) {
  const [formData, setFormData] = useState({
    companyName: "",
    contactNumber: "",
    pocName: "",
    email: "",
    address: "",
    verificationType: "",
    gstAadhaarNumber: "",
    gstCertificate: null,
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    // Handle GST/Aadhaar number input with restrictions
    if (name === "gstAadhaarNumber") {
      if (formData.verificationType === "Aadhaar Number") {
        // Allow only digits, spaces, and hyphens, max 16 characters (12 digits + 4 separators)
        const filteredValue = value.replace(/[^0-9-\s]/g, '').slice(0, 16);
        setFormData({ ...formData, [name]: filteredValue });
      } else if (formData.verificationType === "GST Number") {
        // Allow alphanumeric characters, max 15 characters
        const filteredValue = value.replace(/[^0-9A-Za-z]/g, '').slice(0, 15).toUpperCase();
        setFormData({ ...formData, [name]: filteredValue });
      } else {
        setFormData({ ...formData, [name]: value });
      }
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleVerificationTypeChange = (value) => {
    setFormData({ 
      ...formData, 
      verificationType: value,
      gstAadhaarNumber: "", // Reset the number when type changes
      gstCertificate: null // Reset certificate when type changes
    });
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type for GST certificate
      const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
      if (!allowedTypes.includes(file.type)) {
        alert('Please upload a valid file (PDF, JPEG, JPG, or PNG)');
        return;
      }
      
      // Check file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        alert('File size should be less than 5MB');
        return;
      }
      
      setFormData({ ...formData, gstCertificate: file });
    }
  };

  const handleSubmit = () => {
    // Validate required fields
    if (!formData.companyName || !formData.pocName || !formData.email || !formData.contactNumber) {
      alert("Please fill in all required fields (Company Name, poc Name, Email, Contact Number)");
      return;
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      alert("Please enter a valid email address");
      return;
    }
    
    // Validate contact number
    const phoneRegex = /^[+]?[\d\s\-()]{10,15}$/;
    if (!phoneRegex.test(formData.contactNumber)) {
      alert("Please enter a valid contact number");
      return;
    }
    
    // Validate verification details
    if (!formData.verificationType) {
      alert("Please select a verification type");
      return;
    }
    
    if (!formData.gstAadhaarNumber) {
      alert("Please enter GST Number or Aadhaar Number");
      return;
    }
    
    // Validate GST Number format if GST is selected
    if (formData.verificationType === "GST Number") {
      const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
      if (!gstRegex.test(formData.gstAadhaarNumber)) {
        alert("Please enter a valid GST Number (15 characters: 22AAAAA0000A1Z5)");
        return;
      }
    }
    
    // Validate Aadhaar Number format if Aadhaar is selected
    if (formData.verificationType === "Aadhaar Number") {
      // Remove all spaces and hyphens for validation
      const cleanedAadhaar = formData.gstAadhaarNumber.replace(/[-\s]/g, '');
      // Aadhaar should be exactly 12 digits and should not start with 0
      const aadhaarRegex = /^[1-9][0-9]{11}$/;
      if (!aadhaarRegex.test(cleanedAadhaar)) {
        alert("Please enter a valid Aadhaar Number (12 digits)");
        return;
      }
    }
    
    // Check if GST certificate is uploaded when GST Number is selected
    if (formData.verificationType === "GST Number" && !formData.gstCertificate) {
      alert("Please upload GST Certificate when GST Number is selected");
      return;
    }
    
    onVendorAdded(formData);
    
    // Reset form
    setFormData({
      companyName: "",
      contactNumber: "",
      pocName: "",
      email: "",
      address: "",
      verificationType: "",
      gstAadhaarNumber: "",
      gstCertificate: null,
    });
    handleClose();
  };

  const removeFile = () => {
    setFormData({ ...formData, gstCertificate: null });
  };

  return (
    <Dialog open={open} handler={handleClose} size="lg">
      <DialogHeader>
        <Typography variant="h5">{title}</Typography>
      </DialogHeader>
      <DialogBody className="space-y-4 max-h-[70vh] overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Company Name *"
            name="companyName"
            value={formData.companyName}
            onChange={handleInputChange}
            required
          />
          <Input
            label="Contact Number *"
            name="contactNumber"
            value={formData.contactNumber}
            onChange={handleInputChange}
            placeholder="+91-9876543210"
            required
          />
          <Input
            label="POC Name *"
            name="pocName"
            value={formData.pocName}
            onChange={handleInputChange}
            required
          />
          <Input
            label="Email *"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleInputChange}
            required
          />
          
          <div className="md:col-span-2">
            <Textarea
              label="Address"
              name="address"
              value={formData.address}
              onChange={handleInputChange}
              placeholder="Enter complete address with city, state, and pincode"
              rows={3}
            />
          </div>
          
          <Select
            label="Verification Type *"
            value={formData.verificationType}
            onChange={handleVerificationTypeChange}
          >
            <Option value="GST Number">GST Number</Option>
            <Option value="Aadhaar Number">Aadhaar Number</Option>
          </Select>
          
          <Input
            label={`${formData.verificationType || 'GST Number/Aadhaar Number'} *`}
            name="gstAadhaarNumber"
            value={formData.gstAadhaarNumber}
            onChange={handleInputChange}
            maxLength={
              formData.verificationType === "Aadhaar Number" 
                ? 16 // 12 digits + 4 possible spaces/hyphens for formatting
                : formData.verificationType === "GST Number"
                ? 15 // 15 alphanumeric characters
                : undefined
            }
            placeholder={
              formData.verificationType === "GST Number" 
                ? "22AAAAA0000A1Z5" 
                : formData.verificationType === "Aadhaar Number"
                ? "123456789012 (12 digits)"
                : "Enter GST Number or Aadhaar Number"
            }
            required
          />
          
          {formData.verificationType === "GST Number" && (
            <div className="md:col-span-2">
              <Typography variant="small" color="blue-gray" className="mb-2">
                Upload GST Certificate *
              </Typography>
              <div className="flex items-center gap-4">
                <input
                  type="file"
                  id="gstCertificate"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <label
                  htmlFor="gstCertificate"
                  className="cursor-pointer bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                >
                  Choose File
                </label>
                {formData.gstCertificate && (
                  <div className="flex items-center gap-2">
                    <Typography variant="small" color="green">
                      {formData.gstCertificate.name}
                    </Typography>
                    <Button
                      size="md"
                      variant="text"
                      onClick={removeFile}
                      className="px-6 py-3 bg-gradient-to-r from-purple-200 to-purple-300"
                      style={{ 
                        color: 'rgb(125, 0, 255)',
                        minWidth: '120px'
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                )}
              </div>
              <Typography variant="small" color="gray" className="mt-1">
                Supported formats: PDF, JPEG, JPG, PNG (Max 5MB)
              </Typography>
            </div>
          )}
        </div>
        
        <div className="mt-4">
          <Typography variant="small" color="gray">
            * Required fields
          </Typography>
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
          Add Vendor
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

// src/components/User/AddVendorModal.jsx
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
  Textarea,
} from "@material-tailwind/react";
import Button from "../common/Button";

export default function AddVendorModal({ 
  open, 
  handleClose, 
  onVendorAdded, 
  title = "Add New Vendor",
  t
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
        alert(t('administration.users.vendors.addModal.errors.invalidFileType'));
        return;
      }
      
      // Check file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        alert(t('administration.users.vendors.addModal.errors.fileSizeLimit'));
        return;
      }
      
      setFormData({ ...formData, gstCertificate: file });
    }
  };

  const handleSubmit = () => {
    // Validate required fields
    if (!formData.companyName || !formData.pocName || !formData.email || !formData.contactNumber) {
      alert(t('administration.users.vendors.addModal.errors.requiredFields'));
      return;
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      alert(t('administration.users.vendors.addModal.errors.invalidEmail'));
      return;
    }
    
    // Validate contact number
    const phoneRegex = /^[+]?[\d\s\-()]{10,15}$/;
    if (!phoneRegex.test(formData.contactNumber)) {
      alert(t('administration.users.vendors.addModal.errors.invalidPhone'));
      return;
    }
    
    // Validate verification details
    if (!formData.verificationType) {
      alert(t('administration.users.vendors.addModal.errors.selectVerificationType'));
      return;
    }
    
    if (!formData.gstAadhaarNumber) {
      alert(t('administration.users.vendors.addModal.errors.enterVerificationNumber'));
      return;
    }
    
    // Validate GST Number format if GST is selected
    if (formData.verificationType === "GST Number") {
      const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
      if (!gstRegex.test(formData.gstAadhaarNumber)) {
        alert(t('administration.users.vendors.addModal.errors.invalidGST'));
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
        alert(t('administration.users.vendors.addModal.errors.invalidAadhaar'));
        return;
      }
    }
    
    // Check if GST certificate is uploaded when GST Number is selected
    if (formData.verificationType === "GST Number" && !formData.gstCertificate) {
      alert(t('administration.users.vendors.addModal.errors.gstCertificateRequired'));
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
            label={t('administration.users.vendors.addModal.fields.companyName')}
            name="companyName"
            value={formData.companyName}
            onChange={handleInputChange}
            required
          />
          <Input
            label={t('administration.users.vendors.addModal.fields.contactNumber')}
            name="contactNumber"
            value={formData.contactNumber}
            onChange={handleInputChange}
            placeholder="+91-9876543210"
            required
          />
          <Input
            label={t('administration.users.vendors.addModal.fields.pocName')}
            name="pocName"
            value={formData.pocName}
            onChange={handleInputChange}
            required
          />
          <Input
            label={t('administration.users.vendors.addModal.fields.email')}
            name="email"
            type="email"
            value={formData.email}
            onChange={handleInputChange}
            required
          />
          
          <div className="md:col-span-2">
            <Textarea
              label={t('administration.users.vendors.addModal.fields.address')}
              name="address"
              value={formData.address}
              onChange={handleInputChange}
              placeholder={t('administration.users.vendors.addModal.placeholders.address')}
              rows={3}
            />
          </div>
          
          <Select
            label={t('administration.users.vendors.addModal.fields.verificationType')}
            value={formData.verificationType}
            onChange={handleVerificationTypeChange}
          >
            <Option value="GST Number">{t('administration.users.vendors.addModal.options.gstNumber')}</Option>
            <Option value="Aadhaar Number">{t('administration.users.vendors.addModal.options.aadhaarNumber')}</Option>
          </Select>
          
          <Input
            label={`${formData.verificationType ? t(`administration.users.vendors.addModal.options.${formData.verificationType === 'GST Number' ? 'gstNumber' : 'aadhaarNumber'}`) : t('administration.users.vendors.addModal.fields.verificationNumber')} *`}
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
                ? t('administration.users.vendors.addModal.placeholders.gstNumber')
                : formData.verificationType === "Aadhaar Number"
                ? t('administration.users.vendors.addModal.placeholders.aadhaarNumber')
                : t('administration.users.vendors.addModal.placeholders.verificationNumber')
            }
            required
          />
          
          {formData.verificationType === "GST Number" && (
            <div className="md:col-span-2">
              <Typography variant="small" color="blue-gray" className="mb-2">
                {t('administration.users.vendors.addModal.fields.gstCertificate')} *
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
                  {t('administration.users.vendors.addModal.buttons.chooseFile')}
                </label>
                {formData.gstCertificate && (
                  <div className="flex items-center gap-2">
                    <Typography variant="small" color="green">
                      {formData.gstCertificate.name}
                    </Typography>
                    <Button
                      size="md"
                      variant="danger"
                      onClick={removeFile}
                      className="min-w-[120px]"
                    >
                      {t('administration.users.vendors.addModal.buttons.remove')}
                    </Button>
                  </div>
                )}
              </div>
              <Typography variant="small" color="gray" className="mt-1">
                {t('administration.users.vendors.addModal.fileInfo')}
              </Typography>
            </div>
          )}
        </div>
        
        <div className="mt-4">
          <Typography variant="small" color="gray">
            {t('administration.users.vendors.addModal.requiredFieldsNote')}
          </Typography>
        </div>
      </DialogBody>
      <DialogFooter className="space-x-2">
        <Button 
          size="md"
          variant="outline"
          onClick={handleClose}
          className="min-w-[120px]"
        >
          {t('administration.users.vendors.addModal.buttons.cancel')}
        </Button>
        <Button 
          size="md"
          variant="primary"
          onClick={handleSubmit}
          className="min-w-[140px]"
        >
          {t('administration.users.vendors.addModal.buttons.addVendor')}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

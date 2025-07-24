// src/components/Driver/AddDriverModal.jsx
import React, { useState } from "react";
import {
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
  Button,
  Input,
  Select,
  Option,
} from "@material-tailwind/react";

// Stub function to simulate file upload.
// Replace with your real file upload API call.
async function uploadFile(file) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve("http://example.com/uploadedfile.pdf");
    }, 1000);
  });
}

export default function AddDriverModal({ open, handleClose, onDriverAdded, currentUserId }) {
  const serverUrl = import.meta.env.VITE_SERVER_URL;
  const [formData, setFormData] = useState({
    driverName: "",
    mobile: "",
    aadhar: "",
    dlNumber: "",
    dlIssueDate: "",
    dlExpiryDate: "",
    base_salary: "",
    variablePay: "",
    variablePayType: "km", // Add missing field
    bank_account_no: "",
    bank_ifsc_code: "",
    bank_name: "",
    docType: "license", // default
    fileUrl: "",
  });

  const [file, setFile] = useState(null); // For file input
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const token = localStorage.getItem("authToken");

  // Reset form to initial state
  const resetForm = () => {
    setFormData({
      driverName: "",
      mobile: "",
      aadhar: "",
      dlNumber: "",
      dlIssueDate: "",
      dlExpiryDate: "",
      base_salary: "",
      variablePay: "",
      variablePayType: "km",
      bank_account_no: "",
      bank_ifsc_code: "",
      bank_name: "",
      docType: "license",
      fileUrl: "",
    });
    setFile(null);
    setError("");
  };

  // Handle modal close with form reset
  const handleModalClose = () => {
    resetForm();
    handleClose();
  };

  // Update form field values
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Handle document type change from the dropdown
  const handleDocTypeChange = (value) => {
    setFormData((prev) => ({ ...prev, docType: value }));
  };

  // Handle file selection
  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
    }
  };

  // On submit, if a file is selected, upload it and use its URL in the payload.
  const handleSubmit = async () => {
    setLoading(true);
    setError("");

    // Basic validation
    if (!formData.driverName || !formData.mobile || !formData.aadhar || !formData.dlNumber) {
      setError("Please fill in all required fields: Driver Name, Mobile, Aadhaar, and DL Number");
      setLoading(false);
      return;
    }

    // Validate required financial fields
    if (!formData.base_salary || !formData.variablePay) {
      setError("Please fill in Base Salary and Variable Pay");
      setLoading(false);
      return;
    }

    // Validate required bank details
    if (!formData.bank_account_no || !formData.bank_ifsc_code || !formData.bank_name) {
      setError("Please fill in all bank details: Account Number, IFSC Code, and Bank Name");
      setLoading(false);
      return;
    }

    // Validate mobile number (10 digits)
    if (!/^[0-9]{10}$/.test(formData.mobile)) {
      setError("Mobile number must be exactly 10 digits");
      setLoading(false);
      return;
    }

    // Validate Aadhaar number (12 digits)
    if (!/^[0-9]{12}$/.test(formData.aadhar)) {
      setError("Aadhaar number must be exactly 12 digits");
      setLoading(false);
      return;
    }

    // Validate DL Number (basic check)
    if (formData.dlNumber.length < 8) {
      setError("DL Number seems too short");
      setLoading(false);
      return;
    }

    try {
      let uploadedUrl = "http://example.com/default-document.pdf"; // Default URL
      if (file) {
        uploadedUrl = await uploadFile(file);
      } else if (formData.fileUrl) {
        uploadedUrl = formData.fileUrl;
      }

      const payload = {
        driverName: formData.driverName,
        mobile: formData.mobile,
        aadhar: formData.aadhar,
        dlNumber: formData.dlNumber,
        dlIssueDate: formData.dlIssueDate,
        dlExpiryDate: formData.dlExpiryDate,
        base_salary: parseFloat(formData.base_salary) || 0,
        variablePay: parseFloat(formData.variablePay) || 0,
        variablePayType: formData.variablePayType, // Add missing field
        bank_details: {
          account_no: formData.bank_account_no,
          ifsc_code: formData.bank_ifsc_code,
          bank_name: formData.bank_name,
        },
        documents: [
          {
            docType: formData.docType,
            fileUrl: uploadedUrl,
          },
        ],
        // Assigned user is taken from the current user prop.
        assignedUsers: currentUserId ? [currentUserId] : [],
      };

      console.log("Sending payload to API:", payload);
      console.log("Using token:", token ? "Token present" : "No token");

      const response = await fetch(`${serverUrl}create-driver`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": token ? `Bearer ${token}` : "",
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errData = await response.json();
        console.error("API Error Response:", errData);
        throw new Error(errData.message || errData.error || "Failed to create driver.");
      }

      const result = await response.json();
      console.log("Driver created successfully:", result);
      
      if (onDriverAdded) {
        onDriverAdded(result.driver || result);
      }
      
      // Show success message
      alert("Driver added successfully!");
      
      resetForm();
      handleClose();
    } catch (err) {
      console.error("Error adding driver data:", err);
      
      // Provide more specific error messages
      if (err.message.includes("Driver with same Aadhar")) {
        setError("A driver with this Aadhaar number already exists");
      } else if (err.message.includes("Unauthorized")) {
        setError("You are not authorized to add drivers. Please login again.");
      } else if (err.message.includes("Failed to fetch")) {
        setError("Network error. Please check your internet connection and try again.");
      } else {
        setError(err.message || "Failed to add driver. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} handler={handleModalClose} size="lg">
      <DialogHeader>Add New Driver</DialogHeader>
      <DialogBody divider>
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}
        <div className="grid grid-cols-2 gap-6">
          {/* LEFT COLUMN */}
          <Input
            label="Driver Name *"
            name="driverName"
            value={formData.driverName}
            onChange={handleChange}
            required
          />
          <Input
            label="Mobile *"
            name="mobile"
            value={formData.mobile}
            onChange={handleChange}
            type="tel"
            placeholder="10-digit mobile number"
            required
          />
          <Input
            label="Aadhaar *"
            name="aadhar"
            value={formData.aadhar}
            onChange={handleChange}
            placeholder="12-digit Aadhaar number"
            required
          />
          <Input
            label="DL Number *"
            name="dlNumber"
            value={formData.dlNumber}
            onChange={handleChange}
            placeholder="DL123456789"
            required
          />
          <Input
            label="DL Issue Date"
            type="date"
            name="dlIssueDate"
            value={formData.dlIssueDate}
            onChange={handleChange}
          />
          <Input
            label="DL Expiry Date"
            type="date"
            name="dlExpiryDate"
            value={formData.dlExpiryDate}
            onChange={handleChange}
          />
          <Input
            label="Base Salary *"
            type="number"
            name="base_salary"
            value={formData.base_salary}
            onChange={handleChange}
            placeholder="Enter amount"
            required
          />
          <Input
            label="Variable Pay *"
            type="number"
            name="variablePay"
            value={formData.variablePay}
            onChange={handleChange}
            placeholder="Enter amount"
            required
          />
          <Select
            label="Variable Pay Type *"
            value={formData.variablePayType}
            onChange={(value) => setFormData((prev) => ({ ...prev, variablePayType: value }))}
          >
            <Option value="km">Per KM</Option>
            <Option value="trip">Per Trip</Option>
          </Select>
          {/* RIGHT COLUMN */}
          <Input
            label="Bank Account No. *"
            name="bank_account_no"
            value={formData.bank_account_no}
            onChange={handleChange}
            placeholder="Account number"
            required
          />
          <Input
            label="IFSC Code *"
            name="bank_ifsc_code"
            value={formData.bank_ifsc_code}
            onChange={handleChange}
            placeholder="IFSC code"
            required
          />
          <Input
            label="Bank Name *"
            name="bank_name"
            value={formData.bank_name}
            onChange={handleChange}
            placeholder="Bank name"
            required
          />
          <Select
            label="Document Type"
            value={formData.docType}
            onChange={handleDocTypeChange}
          >
            <Option value="license">License</Option>
            <Option value="idProof">ID Proof</Option>
            <Option value="other">Other</Option>
          </Select>
          <div className="flex flex-col">
            <label className="mb-1 text-sm font-medium text-blue-gray-700">
              Upload Document
            </label>
            <input
              type="file"
              onChange={handleFileChange}
              className="block w-full text-sm text-blue-gray-700
                         file:mr-4 file:py-2 file:px-4
                         file:rounded-full file:border-0
                         file:text-sm file:font-semibold
                         file:bg-blue-gray-50 file:text-blue-gray-700
                         hover:file:bg-blue-gray-100 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>
      </DialogBody>
      <DialogFooter>
        <Button variant="outlined" color="red" onClick={handleModalClose} className="mr-2">
          Cancel
        </Button>
        <Button color="green" onClick={handleSubmit} disabled={loading}>
          {loading ? "Adding..." : "ADD DRIVER"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

// src/components/Driver/BulkUploadDriverModal.jsx
import React, { useState } from "react";
import {
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
  Button,
  Typography,
  Alert,
  Progress,
} from "@material-tailwind/react";
import { 
  CloudArrowUpIcon, 
  DocumentArrowDownIcon, 
  ExclamationTriangleIcon,
  CheckCircleIcon,
  XCircleIcon
} from "@heroicons/react/24/outline";
import { convertExcelToJSON, downloadExcelTemplate } from "../utils/bulkUploadUtils";

export default function BulkUploadDriverModal({ open, handleClose, onDriversAdded }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResults, setUploadResults] = useState(null);
  const [step, setStep] = useState(1); // 1: Select file, 2: Upload progress, 3: Results
  const [error, setError] = useState("");
  const token = localStorage.getItem("authToken");

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      const fileType = selectedFile.type;
      const fileName = selectedFile.name.toLowerCase();
      
      if (fileType === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
          fileType === "application/vnd.ms-excel" ||
          fileName.endsWith('.xlsx') || 
          fileName.endsWith('.xls')) {
        setFile(selectedFile);
        setError("");
      } else {
        setError("Please select an Excel file (.xlsx or .xls).");
        setFile(null);
      }
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError("Please select a file first.");
      return;
    }

    setUploading(true);
    setStep(2);
    setError("");

    try {
      // Convert Excel to JSON
      const drivers = await convertExcelToJSON(file);
      
      if (!Array.isArray(drivers)) {
        throw new Error("Invalid file format. Expected an array of drivers.");
      }

      const response = await fetch("https://api.veyza.in/veyza-api/v0/bulk-upload-drivers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({ drivers }),
      });

      let result;
      try {
        const responseText = await response.text();
        if (responseText) {
          result = JSON.parse(responseText);
        } else {
          throw new Error("Empty response from server");
        }
      } catch (jsonError) {
        throw new Error(`Invalid JSON response: ${jsonError.message}`);
      }

      if (response.ok) {
        setUploadResults(result);
        setStep(3);
        if (onDriversAdded && result.summary.successful > 0) {
          // For bulk upload, we trigger a refresh rather than adding individual drivers
          onDriversAdded("refresh");
        }
      } else {
        setError(result.message || "Upload failed");
        setStep(1);
      }
    } catch (error) {
      console.error("Error uploading drivers:", error);
      setError(error.message || "Error processing file");
      setStep(1);
    } finally {
      setUploading(false);
    }
  };

  const resetModal = () => {
    setFile(null);
    setUploadResults(null);
    setStep(1);
    setError("");
    setUploading(false);
  };

  const handleCloseModal = () => {
    resetModal();
    handleClose();
  };

  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="text-center">
        <CloudArrowUpIcon className="h-12 w-12 text-blue-500 mx-auto mb-4" />
        <Typography variant="h6" className="mb-2">
          Upload Driver Data
        </Typography>
        <Typography variant="small" color="gray" className="mb-4">
          Select an Excel file containing driver information
        </Typography>
      </div>

      <div className="flex justify-center">
        <Button
          variant="outlined"
          className="flex items-center gap-2"
          onClick={() => downloadExcelTemplate()}
        >
          <DocumentArrowDownIcon className="h-4 w-4" />
          Download Excel Template
        </Button>
      </div>

      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
        <input
          type="file"
          accept=".xlsx,.xls"
          onChange={handleFileChange}
          className="hidden"
          id="file-upload"
        />
        <label
          htmlFor="file-upload"
          className="cursor-pointer flex flex-col items-center"
        >
          <CloudArrowUpIcon className="h-8 w-8 text-gray-400 mb-2" />
          <Typography variant="small" color="gray">
            Click to select Excel file (.xlsx or .xls)
          </Typography>
        </label>
        
        {file && (
          <div className="mt-4 text-sm text-green-600">
            Selected: {file.name}
          </div>
        )}
      </div>

      {error && (
        <Alert color="red" className="flex items-center gap-2">
          <ExclamationTriangleIcon className="h-4 w-4" />
          {error}
        </Alert>
      )}
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6 text-center">
      <div>
        <Typography variant="h6" className="mb-2">
          Uploading Drivers...
        </Typography>
        <Progress value={uploading ? 50 : 100} className="mb-4" />
        <Typography variant="small" color="gray">
          Please wait while we process your file
        </Typography>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <div className="text-center">
        <CheckCircleIcon className="h-12 w-12 text-green-500 mx-auto mb-4" />
        <Typography variant="h6" className="mb-2">
          Upload Complete
        </Typography>
      </div>

      {uploadResults && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-green-50 p-4 rounded-lg text-center">
              <Typography variant="h4" color="green" className="mb-1">
                {uploadResults.summary.successful}
              </Typography>
              <Typography variant="small" color="green">
                Successfully Created
              </Typography>
            </div>
            <div className="bg-red-50 p-4 rounded-lg text-center">
              <Typography variant="h4" color="red" className="mb-1">
                {uploadResults.summary.failed}
              </Typography>
              <Typography variant="small" color="red">
                Failed
              </Typography>
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <Typography variant="small" className="mb-2">
              <strong>Summary:</strong>
            </Typography>
            <ul className="text-sm space-y-1">
              <li>Total Records: {uploadResults.summary.total}</li>
              <li>Validation Errors: {uploadResults.summary.validation_errors}</li>
              <li>Creation Errors: {uploadResults.summary.creation_errors}</li>
            </ul>
          </div>

          {uploadResults.results.validation_errors.length > 0 && (
            <div className="bg-red-50 p-4 rounded-lg max-h-40 overflow-y-auto">
              <Typography variant="small" color="red" className="mb-2">
                <strong>Validation Errors:</strong>
              </Typography>
              {uploadResults.results.validation_errors.map((error, index) => (
                <div key={index} className="text-xs mb-2">
                  <strong>Row {error.index + 1}:</strong> {error.errors.join(", ")}
                </div>
              ))}
            </div>
          )}

          {uploadResults.results.creation_errors.length > 0 && (
            <div className="bg-red-50 p-4 rounded-lg max-h-40 overflow-y-auto">
              <Typography variant="small" color="red" className="mb-2">
                <strong>Creation Errors:</strong>
              </Typography>
              {uploadResults.results.creation_errors.map((error, index) => (
                <div key={index} className="text-xs mb-2">
                  <strong>Row {error.index + 1}:</strong> {error.error}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <Dialog open={open} handler={handleCloseModal} size="md">
      <DialogHeader>
        <Typography variant="h4">
          Bulk Upload Drivers
        </Typography>
      </DialogHeader>
      
      <DialogBody divider>
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
      </DialogBody>
      
      <DialogFooter>
        <Button variant="text" color="red" onClick={handleCloseModal} className="mr-2">
          {step === 3 ? "Close" : "Cancel"}
        </Button>
        
        {step === 1 && (
          <Button 
            color="blue" 
            onClick={handleUpload}
            disabled={!file || uploading}
            loading={uploading}
          >
            Upload
          </Button>
        )}
        
        {step === 3 && (
          <Button color="blue" onClick={resetModal}>
            Upload More
          </Button>
        )}
      </DialogFooter>
    </Dialog>
  );
}

// src/components/BulkAssignVehicleDriverModal.jsx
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
  TruckIcon
} from "@heroicons/react/24/outline";
import { parseExcelRowsRaw, downloadExcelTemplate } from "../utils/bulkUploadUtils";
import { API_BASE_URL } from "../services/api";
import * as XLSX from "xlsx";

export default function BulkAssignVehicleDriverModal({ open, handleClose, onAssignmentsCompleted }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResults, setUploadResults] = useState(null);
  const [step, setStep] = useState(1); // 1: Select file, 2: Upload progress, 3: Results
  const [error, setError] = useState("");
  const [editFailedOpen, setEditFailedOpen] = useState(false);
  const [editingRows, setEditingRows] = useState([]);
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

  const handleDownloadTemplate = async () => {
    try {
  const response = await fetch(`${API_BASE_URL}/bulk-assignment-template`, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to download template");
      }

      const template = await response.json();
      
      // Convert to Excel format
      const worksheetData = [
        // Header row
        ["Vehicle Number", "Driver Mobile"],
        // Sample data
        ...template.sample_data.map(item => [item.vehicleNumber, item.driverMobile])
      ];

      const ws = XLSX.utils.aoa_to_sheet(worksheetData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "VehicleDriverAssignments");
      XLSX.writeFile(wb, "bulk-vehicle-driver-assignment-template.xlsx");
    } catch (error) {
      console.error("Error downloading template:", error);
      setError("Failed to download template. Please try again.");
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

      // Parse Excel as raw rows
      const fileData = await parseExcelRowsRaw(file);
      if (!Array.isArray(fileData)) {
        throw new Error("Invalid file format. Expected an array of assignments.");
      }
      // Convert the data to expected format
      const assignments = fileData.map((row) => {
        const vehicleNumber = row["Vehicle Number"] || row["vehicleNumber"] || row["VehicleNumber"] || row["vehicle_number"];
        const driverMobile = row["Driver Mobile"] || row["driverMobile"] || row["DriverMobile"] || row["driver_mobile"];
        return {
          vehicleNumber: vehicleNumber?.toString().trim(),
          driverMobile: driverMobile?.toString().trim()
        };
      }).filter(assignment => assignment.vehicleNumber && assignment.driverMobile);
      if (assignments.length === 0) {
        throw new Error("No valid assignments found in the file. Please check the template format.");
      }

  const response = await fetch(`${API_BASE_URL}/bulk-assign-drivers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({ assignments }),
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
        if (onAssignmentsCompleted && result.summary.successful > 0) {
          // Trigger a refresh of the vehicle assignments
          onAssignmentsCompleted("refresh");
        }
      } else {
        setError(result.message || result.error || "Upload failed");
        setStep(1);
      }
    } catch (error) {
      console.error("Error uploading assignments:", error);
      setError(error.message || "Error processing file");
      setStep(1);
    } finally {
      setUploading(false);
    }
  };

  // Download failed entries as Excel
  const handleDownloadFailed = () => {
    if (!uploadResults?.results?.validation_errors?.length && !uploadResults?.results?.assignment_errors?.length) return;
    
    const failedEntries = [
      ...(uploadResults.results.validation_errors || []),
      ...(uploadResults.results.assignment_errors || [])
    ];
    
    const failed = failedEntries.map(e => ({
      vehicleNumber: e.assignment.vehicleNumber,
      driverMobile: e.assignment.driverMobile,
      errors: Array.isArray(e.errors) ? e.errors.join("; ") : e.error || "Unknown error"
    }));
    
    const worksheetData = [
      ["Vehicle Number", "Driver Mobile", "Errors"],
      ...failed.map(item => [item.vehicleNumber, item.driverMobile, item.errors])
    ];
    
    const ws = XLSX.utils.aoa_to_sheet(worksheetData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "FailedAssignments");
    XLSX.writeFile(wb, "failed-vehicle-driver-assignments.xlsx");
  };

  // Open edit modal with failed entries
  const handleEditFailed = () => {
    const failedEntries = [
      ...(uploadResults?.results?.validation_errors || []),
      ...(uploadResults?.results?.assignment_errors || [])
    ];
    
    if (failedEntries.length === 0) return;
    
    setEditingRows(
      failedEntries.map(e => ({
        vehicleNumber: e.assignment.vehicleNumber,
        driverMobile: e.assignment.driverMobile,
        _rowIndex: e.index
      }))
    );
    setEditFailedOpen(true);
  };

  // Handle change in editable table
  const handleEditChange = (idx, field, value) => {
    setEditingRows(rows =>
      rows.map((row, i) =>
        i === idx ? { ...row, [field]: value } : row
      )
    );
  };

  // Retry upload for edited failed entries
  const handleRetryFailed = async () => {
    setUploading(true);
    setError("");
    setEditFailedOpen(false);
    
    try {
      const assignments = editingRows.map(row => ({
        vehicleNumber: row.vehicleNumber,
        driverMobile: row.driverMobile
      }));

  const response = await fetch(`${API_BASE_URL}/bulk-assign-drivers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({ assignments }),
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
        // Merge new results with previous
        const prev = uploadResults;
        const newSuccess = (result.results?.successful || []).length;
        const newFailed = (result.results?.validation_errors || []).length + (result.results?.assignment_errors || []).length;
        
        setUploadResults({
          ...prev,
          summary: {
            ...prev.summary,
            successful: prev.summary.successful + newSuccess,
            failed: newFailed,
            validation_errors: (result.results?.validation_errors || []).length,
            assignment_errors: (result.results?.assignment_errors || []).length
          },
          results: {
            ...prev.results,
            successful: [...(prev.results.successful || []), ...(result.results?.successful || [])],
            validation_errors: result.results?.validation_errors || [],
            assignment_errors: result.results?.assignment_errors || []
          }
        });
        setStep(3);
        
        if (onAssignmentsCompleted && newSuccess > 0) {
          onAssignmentsCompleted("refresh");
        }
      } else {
        setError(result.message || result.error || "Retry failed");
        setStep(3);
      }
    } catch (error) {
      setError(error.message || "Error retrying failed assignments");
      setStep(3);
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
        <TruckIcon className="h-12 w-12 text-blue-500 mx-auto mb-4" />
        <Typography variant="h6" className="mb-2">
          Bulk Assign Vehicles to Drivers
        </Typography>
        <Typography variant="small" color="gray" className="mb-4">
          Select an Excel file containing vehicle-driver assignment data
        </Typography>
      </div>

      <div className="flex justify-center">
        <Button
          variant="outlined"
          className="flex items-center gap-2"
          onClick={handleDownloadTemplate}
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
          id="assignment-file-upload"
        />
        <label
          htmlFor="assignment-file-upload"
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
          Processing Assignments...
        </Typography>
        <Progress value={uploading ? 50 : 100} className="mb-4" />
        <Typography variant="small" color="gray">
          Please wait while we process your vehicle-driver assignments
        </Typography>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <div className="text-center">
        <CheckCircleIcon className="h-12 w-12 text-green-500 mx-auto mb-4" />
        <Typography variant="h6" className="mb-2">
          Assignment Complete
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
                Successfully Assigned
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
              <li>Assignment Errors: {uploadResults.summary.assignment_errors}</li>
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
                  <br />
                  <em>Vehicle: {error.assignment.vehicleNumber}, Driver: {error.assignment.driverMobile}</em>
                </div>
              ))}
              <div className="flex gap-2 mt-4">
                <Button color="blue" size="sm" onClick={handleEditFailed}>
                  Fix & Retry
                </Button>
                <Button color="gray" size="sm" onClick={handleDownloadFailed}>
                  Download Failed
                </Button>
              </div>
            </div>
          )}
          {uploadResults.results.assignment_errors.length > 0 && (
            <div className="bg-red-50 p-4 rounded-lg max-h-40 overflow-y-auto">
              <Typography variant="small" color="red" className="mb-2">
                <strong>Assignment Errors:</strong>
              </Typography>
              {uploadResults.results.assignment_errors.map((error, index) => (
                <div key={index} className="text-xs mb-2">
                  <strong>Row {error.index + 1}:</strong> {error.error}
                  <br />
                  <em>Vehicle: {error.assignment.vehicleNumber}, Driver: {error.assignment.driverMobile}</em>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  // Modal for editing failed entries
  const renderEditFailedModal = () => (
    <Dialog open={editFailedOpen} handler={() => setEditFailedOpen(false)} size="lg">
      <DialogHeader>
        <Typography variant="h5">Fix Failed Assignments</Typography>
      </DialogHeader>
      <DialogBody divider className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr>
              <th className="p-2 text-left">Vehicle Number</th>
              <th className="p-2 text-left">Driver Mobile</th>
            </tr>
          </thead>
          <tbody>
            {editingRows.map((row, idx) => (
              <tr key={idx}>
                <td className="p-2">
                  <input 
                    className="border px-2 py-1 w-full" 
                    value={row.vehicleNumber || ""} 
                    onChange={e => handleEditChange(idx, "vehicleNumber", e.target.value)} 
                    placeholder="Vehicle Number"
                  />
                </td>
                <td className="p-2">
                  <input 
                    className="border px-2 py-1 w-full" 
                    value={row.driverMobile || ""} 
                    onChange={e => handleEditChange(idx, "driverMobile", e.target.value)} 
                    placeholder="Driver Mobile"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DialogBody>
      <DialogFooter>
        <Button variant="text" color="red" onClick={() => setEditFailedOpen(false)} className="mr-2">
          Cancel
        </Button>
        <Button color="blue" onClick={handleRetryFailed} loading={uploading}>
          Retry Assignment
        </Button>
      </DialogFooter>
    </Dialog>
  );

  return (
    <>
      <Dialog open={open} handler={handleCloseModal} size="md">
        <DialogHeader>
          <Typography variant="h4">
            Bulk Assign Vehicles to Drivers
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
      {editFailedOpen && renderEditFailedModal()}
    </>
  );
}

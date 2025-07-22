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
import * as XLSX from "xlsx";

export default function BulkUploadDriverModal({ open, handleClose, onDriversAdded }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResults, setUploadResults] = useState(null);
  const [step, setStep] = useState(1); // 1: Select file, 2: Upload progress, 3: Results
  const [error, setError] = useState("");
  const [editFailedOpen, setEditFailedOpen] = useState(false);
  const [failedEntries, setFailedEntries] = useState([]);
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

  // Download failed entries as Excel
  const handleDownloadFailed = () => {
    if (!uploadResults?.results?.validation_errors?.length) return;
    const failed = uploadResults.results.validation_errors.map(e => ({
      ...e.driver,
      errors: e.errors.join("; ")
    }));
    const ws = XLSX.utils.json_to_sheet(failed);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "FailedDrivers");
    XLSX.writeFile(wb, "failed-driver-uploads.xlsx");
  };

  // Open edit modal with failed entries
  const handleEditFailed = () => {
    if (!uploadResults?.results?.validation_errors?.length) return;
    setEditingRows(
      uploadResults.results.validation_errors.map(e => ({
        ...e.driver,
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
      const response = await fetch("https://api.veyza.in/veyza-api/v0/bulk-upload-drivers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({ drivers: editingRows }),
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
        const newSuccess = (result.results?.created || []).length;
        const newFailed = (result.results?.validation_errors || []).length + (result.results?.creation_errors || []).length;
        setUploadResults({
          ...prev,
          summary: {
            ...prev.summary,
            successful: prev.summary.successful + newSuccess,
            failed: newFailed,
            validation_errors: newFailed,
            creation_errors: result.summary.creation_errors
          },
          results: {
            ...prev.results,
            created: [...(prev.results.created || []), ...(result.results?.created || [])],
            validation_errors: result.results?.validation_errors || [],
            creation_errors: result.results?.creation_errors || []
          }
        });
        setStep(3);
        if (onDriversAdded && newSuccess > 0) {
          onDriversAdded("refresh");
        }
      } else {
        setError(result.message || "Retry failed");
        setStep(3);
      }
    } catch (error) {
      setError(error.message || "Error retrying failed uploads");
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

  // Modal for editing failed entries
  const renderEditFailedModal = () => (
    <Dialog open={editFailedOpen} handler={() => setEditFailedOpen(false)} size="xl">
      <DialogHeader>
        <Typography variant="h5">Fix Failed Entries</Typography>
      </DialogHeader>
      <DialogBody divider className="overflow-x-auto">
        <table className="min-w-full text-xs">
          <thead>
            <tr>
              <th className="p-2">Driver Name</th>
              <th className="p-2">Mobile</th>
              <th className="p-2">Aadhar</th>
              <th className="p-2">DL Number</th>
              <th className="p-2">DL Issue Date</th>
              <th className="p-2">DL Expiry Date</th>
              <th className="p-2">Base Salary</th>
              <th className="p-2">Variable Pay</th>
              <th className="p-2">Variable Pay Type</th>
              <th className="p-2">Bank Account No</th>
              <th className="p-2">IFSC Code</th>
              <th className="p-2">Bank Name</th>
            </tr>
          </thead>
          <tbody>
            {editingRows.map((row, idx) => (
              <tr key={idx}>
                <td><input className="border px-1" value={row.driverName} onChange={e => handleEditChange(idx, "driverName", e.target.value)} /></td>
                <td><input className="border px-1" value={row.mobile} onChange={e => handleEditChange(idx, "mobile", e.target.value)} /></td>
                <td><input className="border px-1" value={row.aadhar} onChange={e => handleEditChange(idx, "aadhar", e.target.value)} /></td>
                <td><input className="border px-1" value={row.dlNumber} onChange={e => handleEditChange(idx, "dlNumber", e.target.value)} /></td>
                <td><input className="border px-1" value={row.dlIssueDate || ""} onChange={e => handleEditChange(idx, "dlIssueDate", e.target.value)} /></td>
                <td><input className="border px-1" value={row.dlExpiryDate || ""} onChange={e => handleEditChange(idx, "dlExpiryDate", e.target.value)} /></td>
                <td><input className="border px-1" value={row.base_salary} onChange={e => handleEditChange(idx, "base_salary", e.target.value)} /></td>
                <td><input className="border px-1" value={row.variablePay} onChange={e => handleEditChange(idx, "variablePay", e.target.value)} /></td>
                <td>
                  <select className="border px-1" value={row.variablePayType} onChange={e => handleEditChange(idx, "variablePayType", e.target.value)}>
                    <option value="trip">trip</option>
                    <option value="km">km</option>
                  </select>
                </td>
                <td><input className="border px-1" value={row.bank_details?.account_no || ""} onChange={e => {
                  setEditingRows(rows => rows.map((r, i) => i === idx ? { ...r, bank_details: { ...r.bank_details, account_no: e.target.value } } : r));
                }} /></td>
                <td><input className="border px-1" value={row.bank_details?.ifsc_code || ""} onChange={e => {
                  setEditingRows(rows => rows.map((r, i) => i === idx ? { ...r, bank_details: { ...r.bank_details, ifsc_code: e.target.value } } : r));
                }} /></td>
                <td><input className="border px-1" value={row.bank_details?.bank_name || ""} onChange={e => {
                  setEditingRows(rows => rows.map((r, i) => i === idx ? { ...r, bank_details: { ...r.bank_details, bank_name: e.target.value } } : r));
                }} /></td>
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
          Retry Upload
        </Button>
      </DialogFooter>
    </Dialog>
  );

  return (
    <>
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
      {editFailedOpen && renderEditFailedModal()}
    </>
  );
}

// src/components/BulkUpload.jsx
import React, { useState } from "react";
import {
  Card,
  CardBody,
  Typography,
  Button,
} from "@material-tailwind/react";
import * as XLSX from 'xlsx';

export default function BulkUploadGeofences() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleDownload = () => {
    const link = document.createElement("a");
    link.href = "/Test22.xlsx"; // Path to your sample file
    link.download = "Test22.xlsx";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileChange = (e) => {
    setSelectedFile(e.target.files[0]);
  };

  // Core function: Extract data from file and create geofences
  const processFileAndCreateGeofences = async () => {
    if (!selectedFile) {
      alert("Please select a file first.");
      return;
    }

    setIsProcessing(true);

    try {
      // Read the Excel file
      const fileData = await readExcelFile(selectedFile);

      // Extract geofence data from file
      const geofenceData = extractGeofenceData(fileData);

      // Create geofences
      await createGeofences(geofenceData);

      alert(`Successfully created ${geofenceData.length} geofences!`);

    } catch (error) {
      console.error("Error processing file:", error);
      alert(`Error: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  // Read Excel file and return data
  const readExcelFile = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        try {
          const data = e.target.result;
          const workbook = XLSX.read(data, { type: 'binary' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet);

          resolve(jsonData);
        } catch (error) {
          reject(new Error("Failed to read Excel file"));
        }
      };

      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsBinaryString(file);
    });
  };

  // Extract and format geofence data from file data
  const extractGeofenceData = (fileData) => {
    if (!fileData || fileData.length === 0) {
      throw new Error("No data found in file");
    }

    // Get headers from first row
    const headers = Object.keys(fileData[0]);
    console.log("File headers:", headers);

    // Map headers to geofence fields (flexible mapping)
    const getHeaderValue = (row, possibleNames) => {
      for (const name of possibleNames) {
        const header = headers.find(h =>
          h.toLowerCase().includes(name.toLowerCase())
        );
        if (header && row[header]) {
          return row[header].toString().trim();
        }
      }
      return null;
    };

    // Process each row into geofence format
    const geofences = fileData.map((row, index) => {
      const name = getHeaderValue(row, ['name', 'title', 'geofence']);
      const lat = getHeaderValue(row, ['lat', 'latitude']);
      const lng = getHeaderValue(row, ['lng', 'lon', 'longitude']);
      const radius = getHeaderValue(row, ['radius', 'distance']);
      const unit = getHeaderValue(row, ['unit', 'distance_unit']) || 'm';

      // Validate required fields
      if (!name || !lat || !lng || !radius) {
        throw new Error(`Missing required data in row ${index + 1}. Need: name, latitude, longitude, radius`);
      }

      // Validate numeric values
      if (isNaN(Number(lat)) || isNaN(Number(lng)) || isNaN(Number(radius))) {
        throw new Error(`Invalid numeric values in row ${index + 1}`);
      }

      return {
        name: name,
        lat: lat,
        long: lng,
        radius: radius,
        distance_unit: unit
      };
    });

    return geofences;
  };

  // Create geofences via API
  const createGeofences = async (geofences) => {
    const token = localStorage.getItem("authToken");
    let successCount = 0;
    let failCount = 0;

    for (const geofence of geofences) {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_SERVER_URL}/v0/create-geofence`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            credentials: "include",
            body: JSON.stringify(geofence),
          }
        );

        if (response.ok) {
          successCount++;
          console.log(`Created geofence: ${geofence.name}`);
        } else {
          failCount++;
          console.error(`Failed to create geofence: ${geofence.name}`);
        }
      } catch (error) {
        failCount++;
        console.error(`Error creating geofence ${geofence.name}:`, error);
      }
    }

    if (failCount > 0) {
      throw new Error(`Created ${successCount} geofences, ${failCount} failed`);
    }
  };

  return (
    <Card className="max-w-7xl mx-auto mt-0 shadow-xl min-h-[30vh]">
      <CardBody className="p-8 flex flex-col justify-between gap-8">
        <div>
          <Typography variant="h4" color="blue-gray" className="font-bold mb-6">
            Bulk Upload Geofences
          </Typography>

          {/* Download Section */}
          <div className="mb-8">
            <Typography variant="h6" color="blue-gray" className="font-semibold mb-2">
              Download Sample Template
            </Typography>
            <Typography variant="small" color="gray" className="mb-4">
              Download a sample Excel template with columns: Name, Latitude, Longitude, Radius
            </Typography>
            <Button
              onClick={handleDownload}
              color="blue"
              variant="filled"
              size="md"
              className="flex items-center gap-2 normal-case font-medium"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3"
                />
              </svg>
              Download Template
            </Button>
          </div>

          {/* Upload Section */}
          <div className="mb-0">
            <Typography variant="h6" color="blue-gray" className="font-semibold mb-2">
              Upload File
            </Typography>
            <Typography variant="small" color="gray" className="mb-4">
              Upload your Excel file with geofence data
            </Typography>
            <label className="flex items-center justify-center w-full px-4 py-4 border-2 border-dashed border-gray-400 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all duration-200">
              <input
                type="file"
                onChange={handleFileChange}
                className="hidden"
                accept=".xlsx,.xls"
                disabled={isProcessing}
              />
              <div className="flex items-center space-x-2 text-blue-600">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                <Typography variant="small" color="blue" className="font-medium">
                  Choose File
                </Typography>
              </div>
            </label>
            {selectedFile && (
              <Typography variant="small" color="blue-gray" className="mt-2">
                Selected File: <span className="font-semibold">{selectedFile.name}</span>
              </Typography>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-4">
          <Button
            color="gray"
            variant="outlined"
            size="md"
            disabled={isProcessing}
            className="normal-case font-medium"
          >
            Cancel
          </Button>
          <Button
            onClick={processFileAndCreateGeofences}
            color="blue"
            variant="filled"
            size="md"
            disabled={!selectedFile || isProcessing}
            className="normal-case font-medium"
          >
            {isProcessing ? "Creating Geofences..." : "Submit"}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
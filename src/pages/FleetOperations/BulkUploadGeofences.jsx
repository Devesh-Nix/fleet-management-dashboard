// src/components/BulkUpload.jsx
import React, { useState } from "react";
import {
  Card,
  CardBody,
  Typography,
  Button,
} from "@material-tailwind/react";
import * as XLSX from 'xlsx';
import { downloadFile } from "../../utils/downloadUtils";

export default function BulkUploadGeofences() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleDownload = () => {
    downloadFile("/Test22.xlsx", "geofence-template.xlsx");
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
      console.log('Raw file data:', fileData.slice(0, 3)); // Log first 3 rows

      // Extract geofence data from file
      const geofenceData = extractGeofenceData(fileData);
      console.log('Processed geofence data:', geofenceData.slice(0, 3)); // Log first 3 processed rows

      // Validate data before sending
      if (geofenceData.length === 0) {
        throw new Error("No valid geofence data found in file");
      }

      // Create geofences
      await createGeofences(geofenceData);

    } catch (error) {
      console.error("Error processing file:", error);
      console.error("File details:", {
        name: selectedFile.name,
        size: selectedFile.size,
        type: selectedFile.type
      });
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
          const workbook = XLSX.read(data, { 
            type: 'binary',
            cellDates: false,
            cellNF: false,
            cellText: false
          });
          
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          
          // Convert to JSON with better handling of different data types
          const jsonData = XLSX.utils.sheet_to_json(worksheet, {
            raw: false, // This ensures numbers are treated as strings to avoid precision issues
            defval: '', // Default value for empty cells
            blankrows: false // Skip blank rows
          });

          console.log('Excel read complete:', {
            sheetName,
            totalRows: jsonData.length,
            headers: Object.keys(jsonData[0] || {}),
            sampleRow: jsonData[0] || null
          });

          resolve(jsonData);
        } catch (error) {
          console.error('Excel parsing error:', error);
          reject(new Error("Failed to read Excel file: " + error.message));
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
        if (header && row[header] !== undefined && row[header] !== null) {
          // Handle different data types from Excel
          let value = row[header];
          if (typeof value === 'string') {
            value = value.trim();
          }
          return value === '' ? null : String(value);
        }
      }
      return null;
    };

    // Process each row into geofence format
    const geofences = fileData.map((row, index) => {
      try {
        const name = getHeaderValue(row, ['name', 'title', 'geofence', 'geofence_name']);
        const lat = getHeaderValue(row, ['lat', 'latitude', 'lat_decimal', 'latitude_decimal']);
        const lng = getHeaderValue(row, ['lng', 'lon', 'longitude', 'long', 'longitude_decimal']);
        const radius = getHeaderValue(row, ['radius', 'distance', 'radius_meters', 'range']);
        const unit = getHeaderValue(row, ['unit', 'distance_unit', 'radius_unit']) || 'm';

        // Skip empty rows
        if (!name && !lat && !lng && !radius) {
          return null;
        }

        // Validate required fields with better error messages
        if (!name) {
          throw new Error(`Missing geofence name in row ${index + 1}`);
        }
        if (!lat) {
          throw new Error(`Missing latitude in row ${index + 1}`);
        }
        if (!lng) {
          throw new Error(`Missing longitude in row ${index + 1}`);
        }
        if (!radius) {
          throw new Error(`Missing radius in row ${index + 1}`);
        }

        // Clean and validate name
        const cleanName = String(name).trim();
        if (cleanName === '') {
          throw new Error(`Empty geofence name in row ${index + 1}`);
        }

        // Convert and validate numeric values with better error handling
        let latNum, lngNum, radiusNum;
        
        // Handle latitude - be very flexible with input types
        try {
          latNum = Number(lat);
          if (isNaN(latNum)) {
            throw new Error(`Invalid latitude format`);
          }
        } catch (e) {
          throw new Error(`Invalid latitude in row ${index + 1}. Must be a number, got: "${lat}"`);
        }

        // Handle longitude - be very flexible with input types  
        try {
          lngNum = Number(lng);
          if (isNaN(lngNum)) {
            throw new Error(`Invalid longitude format`);
          }
        } catch (e) {
          throw new Error(`Invalid longitude in row ${index + 1}. Must be a number, got: "${lng}"`);
        }

        // Handle radius - be very flexible with input types
        try {
          radiusNum = Number(radius);
          if (isNaN(radiusNum)) {
            throw new Error(`Invalid radius format`);
          }
        } catch (e) {
          throw new Error(`Invalid radius in row ${index + 1}. Must be a number, got: "${radius}"`);
        }

        // Validate latitude
        if (isNaN(latNum)) {
          throw new Error(`Invalid latitude in row ${index + 1}. Must be a number, got: "${lat}"`);
        }
        if (latNum < -90 || latNum > 90) {
          throw new Error(`Invalid latitude in row ${index + 1}. Must be between -90 and 90, got: ${latNum}`);
        }

        // Validate longitude
        if (isNaN(lngNum)) {
          throw new Error(`Invalid longitude in row ${index + 1}. Must be a number, got: "${lng}"`);
        }
        if (lngNum < -180 || lngNum > 180) {
          throw new Error(`Invalid longitude in row ${index + 1}. Must be between -180 and 180, got: ${lngNum}`);
        }

        // Validate radius
        if (isNaN(radiusNum)) {
          throw new Error(`Invalid radius in row ${index + 1}. Must be a number, got: "${radius}"`);
        }
        if (radiusNum <= 0) {
          throw new Error(`Invalid radius in row ${index + 1}. Must be greater than 0, got: ${radiusNum}`);
        }

        // Validate distance unit
        const validUnits = ['m', 'km', 'mi', 'ft'];
        const cleanUnit = String(unit).toLowerCase().trim();
        if (!validUnits.includes(cleanUnit)) {
          throw new Error(`Invalid distance unit in row ${index + 1}. Must be one of: ${validUnits.join(', ')}, got: "${unit}"`);
        }

        return {
          name: cleanName,
          lat: latNum,
          long: lngNum,
          radius: radiusNum,
          distance_unit: cleanUnit
        };

      } catch (error) {
        // Re-throw with row context
        throw new Error(`Row ${index + 1}: ${error.message}`);
      }
    }).filter(item => item !== null); // Remove null entries (empty rows)

    if (geofences.length === 0) {
      throw new Error("No valid geofence data found in file");
    }

    console.log(`Processed ${geofences.length} geofences from ${fileData.length} rows`);
    return geofences;
  };

  // Create geofences via API using bulk endpoint
  const createGeofences = async (geofences) => {
    const token = localStorage.getItem("authToken");
    const chunkSize = 100; // Process 100 at a time
    let totalSuccessful = 0;
    let totalFailed = 0;
    const allResults = [];

    console.log(`Processing ${geofences.length} geofences in chunks of ${chunkSize}`);

    // Process in chunks
    for (let i = 0; i < geofences.length; i += chunkSize) {
      const chunk = geofences.slice(i, i + chunkSize);
      console.log(`Processing chunk ${Math.floor(i/chunkSize) + 1}/${Math.ceil(geofences.length/chunkSize)}: ${chunk.length} geofences`);

      try {
        const response = await fetch(
          `${import.meta.env.VITE_SERVER_URL}bulk-create-geofences`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            credentials: "include",
            body: JSON.stringify({ geofences: chunk }),
          }
        );

        const result = await response.json();
        
        if (response.ok || response.status === 207) {
          totalSuccessful += result.results.summary.success;
          totalFailed += result.results.summary.failed;
          allResults.push(...result.results.failed);
        } else {
          console.error(`Chunk ${Math.floor(i/chunkSize) + 1} failed:`, result);
          totalFailed += chunk.length;
        }

        // Small delay between chunks to prevent server overload
        await new Promise(resolve => setTimeout(resolve, 500));

      } catch (error) {
        console.error(`Error processing chunk ${Math.floor(i/chunkSize) + 1}:`, error);
        totalFailed += chunk.length;
      }
    }

    // Show final results
    if (totalFailed === 0) {
      alert(`✅ All ${totalSuccessful} geofences created successfully!`);
    } else {
      let message = `Bulk upload completed:\n\n`;
      message += `✅ ${totalSuccessful} geofences created successfully\n`;
      message += `❌ ${totalFailed} geofences failed\n\n`;
      
      if (allResults.length > 0) {
        message += `Failed entries:\n`;
        allResults.slice(0, 10).forEach(failure => {
          message += `• Row ${failure.row}: "${failure.name}" - ${failure.error}\n`;
        });
        
        if (allResults.length > 10) {
          message += `... and ${allResults.length - 10} more\n`;
        }
      }
      
      alert(message);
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
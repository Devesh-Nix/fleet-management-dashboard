import React, { useEffect, useState } from 'react'
import * as XLSX from 'xlsx';
import { Card, CardBody, Typography, Button, Dialog, DialogHeader, DialogBody, DialogFooter, Alert, Input } from "@material-tailwind/react";
import { CloudArrowUpIcon, DocumentArrowUpIcon, CheckCircleIcon, ExclamationTriangleIcon, PencilIcon, ArrowDownTrayIcon, ClockIcon } from "@heroicons/react/24/outline";

const Documents = () => {
  const [vehicles, setVehicles] = useState([]);
  const [allVehicles, setAllVehicles] = useState([]); // Store all vehicles for filtering
  const [vehicleDocuments, setVehicleDocuments] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterStatus, setFilterStatus] = useState('all'); // 'all', 'expired', 'critical', 'expiring-soon', 'valid'
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [editingDocument, setEditingDocument] = useState({
    RC: '',
    PUC: '',
    'National Permit': '',
    'State Permit': '',
    Insurance: ''
  });

  const token = localStorage.getItem("authToken");

  // Debug: Log token status
  console.log("Auth token from localStorage:", token);
  console.log("Token exists:", !!token);
  console.log("Token length:", token ? token.length : 0);

  // Function to fetch vehicle documents from backend
  const fetchVehicleDocuments = async () => {
    try {
      // Check if token exists
      if (!token) {
        setError("Authentication token not found. Please log in again.");
        setLoading(false);
        return;
      }

      // Use the new API with days left calculation
      const response = await fetch("https://api.veyza.in/veyza-api/v0/vehicles/documents-with-days-left", {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        credentials: "include",
      });

      console.log("API Response Status:", response.status);
      
      if (!response.ok) {
        if (response.status === 401) {
          setError("Authentication failed. Please log in again.");
          setLoading(false);
          return;
        }
        const errorData = await response.text();
        console.error("API Error Response:", errorData);
        throw new Error(`API request failed with status ${response.status}: ${errorData}`);
      }

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data.vehicles) {
          const vehicleDocsMap = {};
          
          data.data.vehicles.forEach(vehicle => {
            if (vehicle.documents) {
              vehicleDocsMap[vehicle.vehicleNumber] = vehicle.documents;
            }
          });
          
          setVehicleDocuments(vehicleDocsMap);
          
          // Store vehicles with enhanced info for table display
          const processedVehicles = data.data.vehicles.map(vehicle => ({
            vehicleId: vehicle.vehicleNumber,
            vehicleNumber: vehicle.vehicleNumber,
            make: vehicle.vehicleInfo?.make || 'N/A',
            model: vehicle.vehicleInfo?.model || 'N/A',
            type: vehicle.vehicleInfo?.type || 'N/A',
            status: vehicle.vehicleInfo?.status || 'N/A'
          }));
          
          setAllVehicles(processedVehicles);
          setVehicles(processedVehicles); // Initially show all vehicles
        }
      }
    } catch (error) {
      console.error('Error fetching vehicle documents:', error);
      setError(`Failed to load vehicle documents: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Function to filter vehicles based on status
  const filterVehicles = (status) => {
    setFilterStatus(status);
    
    if (status === 'all') {
      setVehicles(allVehicles);
      return;
    }

    // Filter based on document status calculation
    const filtered = allVehicles.filter(vehicle => {
      const vehicleDocs = vehicleDocuments[vehicle.vehicleNumber];
      if (!vehicleDocs) return false;

      const documentTypes = ['RC', 'PUC', 'National Permit', 'State Permit', 'Insurance'];
      
      let hasExpired = false;
      let hasCritical = false;
      let hasExpiringSoon = false;
      
      documentTypes.forEach(docType => {
        const docStatus = getDocumentStatus(vehicle.vehicleNumber, docType);
        if (docStatus.status === 'Expired') hasExpired = true;
        else if (docStatus.status === 'Critical') hasCritical = true;
        else if (docStatus.status === 'Expiring Soon') hasExpiringSoon = true;
      });

      switch (status) {
        case 'expired':
          return hasExpired;
        case 'critical':
          return hasCritical;
        case 'expiring-soon':
          return hasExpiringSoon;
        case 'valid':
          return !hasExpired && !hasCritical && !hasExpiringSoon;
        default:
          return true;
      }
    });
    
    setVehicles(filtered);
  };

  // Function to fetch vehicles data and extract vehicle numbers
  const fetchVehicleNumbers = async () => {
    try {
      const response = await fetch("https://api.veyza.in/veyza-api/v0/vehicle-driver-assignments", {
        headers: {
          "Content-Type": "application/json",
          "Authorization": token ? `Bearer ${token}` : "",
        },
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to fetch vehicle data");
      }

      const data = await response.json();
      console.log('Vehicle assignments response:', data);
      
      if (data.success && data.data) {
        // Extract vehicle numbers from the response
        const vehicleNumbers = data.data.map(vehicleAssignment => ({
          vehicleId: vehicleAssignment.vehicleId,
          vehicleNumber: vehicleAssignment.vehicleNumber,
          vehicleMake: vehicleAssignment.vehicleMake,
          vehicleModel: vehicleAssignment.vehicleModel,
          vehicleType: vehicleAssignment.vehicleType,
          vehicleStatus: vehicleAssignment.vehicleStatus
        }));
        
        console.log('Vehicle Numbers:', vehicleNumbers);
        setVehicles(vehicleNumbers);
      } else {
        setVehicles([]);
      }
      setLoading(false);
    } catch (err) {
      console.error('Error fetching vehicles:', err);
      setError(err.message);
      setLoading(false);
    }
  };

  // Function to handle file upload
  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Check if file is Excel format
      const validTypes = [
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      ];
      
      if (!validTypes.includes(file.type)) {
        setUploadError("Please upload a valid Excel file (.xls or .xlsx)");
        return;
      }
      
      setUploadedFile(file);
      setUploadError("");
    }
  };

  // Function to process Excel file
  const processExcelFile = async () => {
    if (!uploadedFile) return;

    setUploadLoading(true);
    setUploadError("");

    try {
      // Read the Excel file
      const fileData = await uploadedFile.arrayBuffer();
      const workbook = XLSX.read(fileData, { type: 'array' });
      
      // Get the first worksheet
      const worksheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[worksheetName];
      
      // Convert worksheet to JSON
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      console.log('Raw Excel data:', jsonData);
      console.log('First few rows for debugging:');
      jsonData.slice(0, 5).forEach((row, index) => {
        console.log(`Row ${index}:`, row);
        if (index > 0 && row.length > 1) {
          console.log(`  Sample cell values:`, row.map((cell, i) => `Col${i}: ${cell} (${typeof cell})`));
        }
      });
      
      if (jsonData.length < 2) {
        throw new Error('Excel file must contain at least a header row and one data row');
      }
      
      // Get headers (first row)
      const headers = jsonData[0].map(header => header ? String(header).trim() : '');
      console.log('Excel headers:', headers);
      
      // Find column indices for required fields
      const vehicleNumberIndex = headers.findIndex(h => 
        h.toLowerCase().includes('vehicle') && h.toLowerCase().includes('number')
      );
      const rcIndex = headers.findIndex(h => h.toLowerCase().includes('rc'));
      const pucIndex = headers.findIndex(h => h.toLowerCase().includes('puc'));
      const nationalPermitIndex = headers.findIndex(h => 
        h.toLowerCase().includes('national') && h.toLowerCase().includes('permit')
      );
      const statePermitIndex = headers.findIndex(h => 
        h.toLowerCase().includes('state') && h.toLowerCase().includes('permit')
      );
      const insuranceIndex = headers.findIndex(h => h.toLowerCase().includes('insurance'));
      
      console.log('Column indices:', {
        vehicleNumber: vehicleNumberIndex,
        rc: rcIndex,
        puc: pucIndex,
        nationalPermit: nationalPermitIndex,
        statePermit: statePermitIndex,
        insurance: insuranceIndex
      });
      
      if (vehicleNumberIndex === -1) {
        throw new Error('Vehicle Number column not found. Please ensure your Excel file has a "Vehicle Number" column.');
      }
      
      // Process data rows (skip header row)
      const processedData = [];
      const errors = [];
      
      for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i];
        const vehicleNumber = row[vehicleNumberIndex] ? String(row[vehicleNumberIndex]).trim() : '';
        
        if (!vehicleNumber) {
          errors.push(`Row ${i + 1}: Vehicle number is missing`);
          continue;
        }
        
        // Helper function to process date from Excel
        const processExcelDate = (cellValue, columnName) => {
          if (!cellValue && cellValue !== 0) return null;
          
          console.log(`Processing ${columnName} for vehicle ${vehicleNumber}:`, cellValue, typeof cellValue);
          
          // Convert to string first
          let dateStr = String(cellValue).trim();
          
          // If it's a number, check if it's already in DDMMYYYY format or an Excel date serial
          if (!isNaN(cellValue) && typeof cellValue === 'number') {
            // If it's an 8-digit number, it's likely already in DDMMYYYY format
            if (dateStr.length === 8 && /^\d{8}$/.test(dateStr)) {
              console.log(`Number appears to be DDMMYYYY format: ${dateStr}`);
              // Keep as is, it's already in DDMMYYYY format
            }
            // If it's a small number (like Excel date serial), convert it
            else if (cellValue > 1 && cellValue < 100000) {
              console.log(`Number appears to be Excel date serial: ${cellValue}`);
              try {
                // Excel date serial number - convert to JavaScript date
                const excelDate = new Date((cellValue - 25569) * 86400 * 1000);
                if (!isNaN(excelDate.getTime())) {
                  const day = String(excelDate.getDate()).padStart(2, '0');
                  const month = String(excelDate.getMonth() + 1).padStart(2, '0');
                  const year = excelDate.getFullYear();
                  dateStr = `${day}${month}${year}`;
                  console.log(`Converted Excel serial ${cellValue} to ${dateStr}`);
                }
              } catch (e) {
                console.warn(`Failed to convert Excel date serial ${cellValue}:`, e);
                return null;
              }
            }
          } else if (dateStr.includes('/') || dateStr.includes('-')) {
            // Handle DD/MM/YYYY, MM/DD/YYYY, or DD-MM-YYYY format
            const dateParts = dateStr.split(/[\/\-]/);
            if (dateParts.length === 3) {
              // Try DD/MM/YYYY first (most common)
              let day = dateParts[0].padStart(2, '0');
              let month = dateParts[1].padStart(2, '0');
              let year = dateParts[2];
              
              // If year is 2-digit, assume 20xx
              if (year.length === 2) {
                year = '20' + year;
              }
              
              dateStr = `${day}${month}${year}`;
              console.log(`Converted date parts to ${dateStr}`);
            }
          }
          
          // Validate DDMMYYYY format
          if (dateStr.length !== 8 || !/^\d{8}$/.test(dateStr)) {
            errors.push(`Row ${i + 1}: Invalid date format for ${columnName} in vehicle ${vehicleNumber}. Expected DDMMYYYY format, got "${dateStr}".`);
            return null;
          }
          
          // Validate the actual date values
          const day = parseInt(dateStr.substring(0, 2));
          const month = parseInt(dateStr.substring(2, 4));
          const year = parseInt(dateStr.substring(4, 8));
          
          if (day < 1 || day > 31 || month < 1 || month > 12 || year < 2000 || year > 2100) {
            errors.push(`Row ${i + 1}: Invalid date values for ${columnName} in vehicle ${vehicleNumber}. Day: ${day}, Month: ${month}, Year: ${year}.`);
            return null;
          }
          
          // Test if it's a valid date
          const testDate = new Date(year, month - 1, day);
          if (testDate.getFullYear() !== year || testDate.getMonth() !== month - 1 || testDate.getDate() !== day) {
            errors.push(`Row ${i + 1}: Invalid date for ${columnName} in vehicle ${vehicleNumber}. ${day}/${month}/${year} is not a valid date.`);
            return null;
          }
          
          console.log(`Successfully processed ${columnName} for ${vehicleNumber}: ${dateStr}`);
          return dateStr;
        };
        
        const documents = {};
        
        // Process each document type if the column exists
        if (rcIndex !== -1) {
          const rcDate = processExcelDate(row[rcIndex], 'RC');
          if (rcDate) documents.RC = rcDate;
        }
        
        if (pucIndex !== -1) {
          const pucDate = processExcelDate(row[pucIndex], 'PUC');
          if (pucDate) documents.PUC = pucDate;
        }
        
        if (nationalPermitIndex !== -1) {
          const npDate = processExcelDate(row[nationalPermitIndex], 'National Permit');
          if (npDate) documents['National Permit'] = npDate;
        }
        
        if (statePermitIndex !== -1) {
          const spDate = processExcelDate(row[statePermitIndex], 'State Permit');
          if (spDate) documents['State Permit'] = spDate;
        }
        
        if (insuranceIndex !== -1) {
          const insDate = processExcelDate(row[insuranceIndex], 'Insurance');
          if (insDate) documents.Insurance = insDate;
        }
        
        // Only add if we have at least one valid document
        if (Object.keys(documents).length > 0) {
          processedData.push({
            vehicleNumber,
            documents
          });
        } else {
          errors.push(`Row ${i + 1}: No valid document dates found for vehicle ${vehicleNumber}`);
        }
      }
      
      console.log('Processed Excel data:', processedData);
      console.log('Processing errors:', errors);
      
      if (processedData.length === 0) {
        throw new Error('No valid data found in Excel file. Please check the format and try again.');
      }
      
      if (errors.length > 0) {
        console.warn('Some rows had errors:', errors);
        // You can choose to show warnings or stop here
        // For now, we'll continue with valid data
      }

      // Call backend API for bulk update
      const response = await fetch("https://api.veyza.in/veyza-api/v0/vehicles/bulk-update-documents", {
        method: 'POST',
        headers: {
          "Content-Type": "application/json",
          "Authorization": token ? `Bearer ${token}` : "",
        },
        credentials: "include",
        body: JSON.stringify({ vehicleDocuments: processedData })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('API Error Response:', errorData);
        
        if (errorData.errors && Array.isArray(errorData.errors)) {
          throw new Error(`API Error: ${errorData.errors.join('; ')}`);
        } else if (errorData.message) {
          throw new Error(`API Error: ${errorData.message}`);
        } else {
          throw new Error(`API call failed with status: ${response.status}`);
        }
      }

      const apiResult = await response.json();
      
      if (!apiResult.success) {
        console.error('API Result Error:', apiResult);
        
        let errorMessage = 'Bulk update failed';
        if (apiResult.errors && Array.isArray(apiResult.errors)) {
          errorMessage = apiResult.errors.join('; ');
        } else if (apiResult.message) {
          errorMessage = apiResult.message;
        }
        
        // If vehicles were not found, show specific guidance
        if (apiResult.notFoundVehicles && apiResult.notFoundVehicles.length > 0) {
          errorMessage += `\n\nVehicles not found in your account: ${apiResult.notFoundVehicles.join(', ')}`;
          errorMessage += `\nTotal vehicles in your account: ${apiResult.totalVehiclesInDatabase || 0}`;
        }
        
        throw new Error(errorMessage);
      }

      console.log('Bulk update result:', apiResult);

      // Fetch updated vehicle documents to refresh the frontend
      await fetchVehicleDocuments();
      
      setUploadSuccess(true);
      setUploadLoading(false);
      
      // Close dialog after 2 seconds
      setTimeout(() => {
        setUploadDialogOpen(false);
        setUploadSuccess(false);
        setUploadedFile(null);
      }, 2000);

    } catch (error) {
      console.error('Error processing file:', error);
      setUploadError(`Failed to process Excel file: ${error.message}`);
      setUploadLoading(false);
    }
  };

  // Function to get document status for a vehicle
  const getDocumentStatus = (vehicleNumber, documentType) => {
    const vehicleDocs = vehicleDocuments[vehicleNumber];
    if (!vehicleDocs || !vehicleDocs[documentType]) {
      return { 
        status: 'No Data', 
        className: 'text-gray-500',
        display: 'No Data',
        daysLeft: null
      };
    }

    const doc = vehicleDocs[documentType];
    
    // Use the enhanced data from the new API
    if (doc.daysLeft !== undefined) {
      // Data from new API with pre-calculated values
      let className = 'text-gray-500';
      let status = 'No Data';
      
      if (doc.isExpired) {
        className = 'text-red-600 font-medium';
        status = 'Expired';
      } else if (doc.isCritical) {
        className = 'text-red-600 font-medium';
        status = 'Critical';
      } else if (doc.isExpiringSoon) {
        className = 'text-yellow-600 font-medium';
        status = 'Expiring Soon';
      } else if (doc.isValid) {
        className = 'text-green-600 font-medium';
        status = 'Valid';
      }

      return {
        status: status,
        className: className,
        display: doc.formattedExpiryDate || formatDateDisplay(doc.expiryDate),
        daysLeft: doc.daysLeft,
        daysLeftDisplay: doc.daysLeft !== null ? 
          `${doc.daysLeft} days ${doc.daysLeft < 0 ? 'overdue' : 'left'}` : 
          'No Data'
      };
    }

    // Fallback to old calculation if new API data not available
    const daysLeft = calculateDaysLeft(doc.expiryDate);
    const displayText = formatDateDisplay(doc.expiryDate);
    
    if (daysLeft === null) {
      return { 
        status: 'No Data', 
        className: 'text-gray-500',
        display: 'Invalid Date',
        daysLeft: null
      };
    }
    
    if (daysLeft < 0) {
      return { 
        status: 'Expired', 
        className: 'text-red-600 font-medium',
        display: displayText,
        daysLeft: daysLeft
      };
    } else if (daysLeft < 15) {
      return { 
        status: 'Critical', 
        className: 'text-red-600 font-medium',
        display: displayText,
        daysLeft: daysLeft
      };
    } else if (daysLeft < 30) {
      return { 
        status: 'Expiring Soon', 
        className: 'text-yellow-600 font-medium',
        display: displayText,
        daysLeft: daysLeft
      };
    } else {
      return { 
        status: 'Valid', 
        className: 'text-green-600 font-medium',
        display: displayText,
        daysLeft: daysLeft
      };
    }
  };

  // Function to convert DDMMYYYY to Date object
  const parseDDMMYYYY = (dateStr) => {
    if (!dateStr || dateStr.length !== 8) return null;
    
    const day = parseInt(dateStr.substring(0, 2));
    const month = parseInt(dateStr.substring(2, 4)) - 1; // Month is 0-indexed
    const year = parseInt(dateStr.substring(4, 8));
    
    return new Date(year, month, day);
  };

  // Function to calculate days left until expiry
  const calculateDaysLeft = (expiryDate) => {
    if (!expiryDate) return null;
    
    const today = new Date();
    const expiry = typeof expiryDate === 'string' ? parseDDMMYYYY(expiryDate) : expiryDate;
    
    if (!expiry) return null;
    
    const timeDiff = expiry.getTime() - today.getTime();
    const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
    
    return daysDiff;
  };

  // Function to format date display
  const formatDateDisplay = (expiryDate) => {
    if (!expiryDate) return 'No Data';
    
    const daysLeft = calculateDaysLeft(expiryDate);
    
    if (daysLeft === null) return 'Invalid Date';
    
    if (daysLeft < 0) {
      return `Expired ${Math.abs(daysLeft)} days ago`;
    } else if (daysLeft === 0) {
      return 'Expires Today';
    } else if (daysLeft <= 30) {
      return `${daysLeft} days left`;
    } else {
      return `${daysLeft} days left`;
    }
  };

  // Function to get status based on days left
  const getStatusFromDaysLeft = (daysLeft) => {
    if (daysLeft === null) return 'No Data';
    if (daysLeft < 0) return 'Expired';
    if (daysLeft < 15) return 'Critical'; // Less than 15 days - Red
    if (daysLeft < 30) return 'Expiring Soon'; // Less than 30 days - Yellow
    return 'Valid'; // More than 30 days - Green
  };

  // Function to calculate vehicle status counts for summary cards and filters
  const calculateStatusCounts = () => {
    let expired = 0;
    let critical = 0;
    let expiringSoon = 0;
    let valid = 0;

    allVehicles.forEach(vehicle => {
      const vehicleDocs = vehicleDocuments[vehicle.vehicleNumber];
      if (!vehicleDocs) return;

      const documentTypes = ['RC', 'PUC', 'National Permit', 'State Permit', 'Insurance'];
      
      let hasExpired = false;
      let hasCritical = false;
      let hasExpiringSoon = false;
      
      documentTypes.forEach(docType => {
        const docStatus = getDocumentStatus(vehicle.vehicleNumber, docType);
        if (docStatus.status === 'Expired') hasExpired = true;
        else if (docStatus.status === 'Critical') hasCritical = true;
        else if (docStatus.status === 'Expiring Soon') hasExpiringSoon = true;
      });

      if (hasExpired) expired++;
      else if (hasCritical) critical++;
      else if (hasExpiringSoon) expiringSoon++;
      else valid++;
    });

    return { expired, critical, expiringSoon, valid };
  };

  // Function to handle editing documents
  const handleEditDocument = (vehicle) => {
    setSelectedVehicle(vehicle);
    
    // Pre-fill existing dates if available
    const existingDocs = vehicleDocuments[vehicle.vehicleNumber] || {};
    setEditingDocument({
      RC: existingDocs.RC?.expiryDate || '',
      PUC: existingDocs.PUC?.expiryDate || '',
      'National Permit': existingDocs['National Permit']?.expiryDate || '',
      'State Permit': existingDocs['State Permit']?.expiryDate || '',
      Insurance: existingDocs.Insurance?.expiryDate || ''
    });
    
    setEditDialogOpen(true);
  };

  // Function to save document dates
  const saveDocumentDates = async () => {
    if (!selectedVehicle) return;

    try {
      const documentsToUpdate = {};
      
      Object.keys(editingDocument).forEach(docType => {
        const dateStr = editingDocument[docType];
        if (dateStr && dateStr.length === 8 && isValidDDMMYYYY(dateStr)) {
          documentsToUpdate[docType] = dateStr;
        }
      });

      // Call backend API to update vehicle documents
      const response = await fetch(`https://api.veyza.in/veyza-api/v0/vehicles/${selectedVehicle.vehicleNumber}/documents`, {
        method: 'PUT',
        headers: {
          "Content-Type": "application/json",
          "Authorization": token ? `Bearer ${token}` : "",
        },
        credentials: "include",
        body: JSON.stringify({ documents: documentsToUpdate })
      });

      if (!response.ok) {
        throw new Error(`API call failed: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to update documents');
      }

      // Update local state with the response data
      if (result.data && result.data.documents) {
        setVehicleDocuments(prev => ({
          ...prev,
          [selectedVehicle.vehicleNumber]: result.data.documents
        }));
      }

      setEditDialogOpen(false);
      setSelectedVehicle(null);
      setEditingDocument({
        RC: '',
        PUC: '',
        'National Permit': '',
        'State Permit': '',
        Insurance: ''
      });

    } catch (error) {
      console.error('Error saving document dates:', error);
      // You might want to show an error message to the user here
      alert(`Error saving documents: ${error.message}`);
    }
  };

  // Function to handle date input change
  const handleDateInputChange = (docType, value) => {
    // Remove any non-numeric characters and limit to 8 digits
    const numericValue = value.replace(/\D/g, '').substring(0, 8);
    
    setEditingDocument(prev => ({
      ...prev,
      [docType]: numericValue
    }));
  };

  // Function to validate DDMMYYYY format
  const isValidDDMMYYYY = (dateStr) => {
    if (dateStr.length !== 8) return false;
    
    const day = parseInt(dateStr.substring(0, 2));
    const month = parseInt(dateStr.substring(2, 4));
    const year = parseInt(dateStr.substring(4, 8));
    
    // Basic validation
    if (day < 1 || day > 31 || month < 1 || month > 12 || year < 1900 || year > 2100) {
      return false;
    }
    
    // Create date object to check if it's valid
    const testDate = new Date(year, month - 1, day);
    return testDate.getFullYear() === year && 
           testDate.getMonth() === month - 1 && 
           testDate.getDate() === day;
  };

  // Function to generate and download Excel template
  const generateExcelTemplate = () => {
    // Create worksheet data
    const headers = ['Vehicle Number', 'RC', 'PUC', 'National Permit', 'State Permit', 'Insurance'];
    const worksheetData = [headers];
    
    // Add each vehicle number with empty fields for documents
    vehicles.forEach(vehicle => {
      const row = [
        vehicle.vehicleNumber || '',
        '', // RC - empty for user to fill (DDMMYYYY format)
        '', // PUC - empty for user to fill (DDMMYYYY format)
        '', // National Permit - empty for user to fill (DDMMYYYY format)
        '', // State Permit - empty for user to fill (DDMMYYYY format)
        ''  // Insurance - empty for user to fill (DDMMYYYY format)
      ];
      worksheetData.push(row);
    });

    // Add a few example rows with sample dates for demonstration
    if (vehicles.length > 0) {
      worksheetData.push([
        'Example: TN01AB1234',
        '15082025', // 15th Aug 2025
        '20122024', // 20th Dec 2024
        '30062026', // 30th Jun 2026
        '10012025', // 10th Jan 2025
        '25032025'  // 25th Mar 2025
      ]);
    }

    // Create workbook and worksheet
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
    
    // Set column widths
    worksheet['!cols'] = [
      { wch: 15 }, // Vehicle Number
      { wch: 12 }, // RC
      { wch: 12 }, // PUC
      { wch:15 }, // National Permit
      { wch:15 }, // State Permit
      { wch: 12 }  // Insurance
    ];
    
    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Vehicle Documents');
    
    // Generate Excel file and download
    XLSX.writeFile(workbook, 'vehicle_documents_template.xlsx');
  };

  useEffect(() => {
    const loadData = async () => {
      await fetchVehicleNumbers();
      await fetchVehicleDocuments();
    };
    
    loadData();
  }, [token]);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardBody>
          <div className="flex justify-between items-center mb-4">
            <Typography variant="h6">Vehicle Documents</Typography>
            <Button 
              color="blue"
              className="flex items-center gap-2"
              onClick={() => setUploadDialogOpen(true)}
            >
              <DocumentArrowUpIcon className="w-4 h-4" />
              Bulk Upload
            </Button>
          </div>
          
          {loading ? (
            <Typography>Loading vehicles...</Typography>
          ) : error ? (
            <Typography color="red">Error: {error}</Typography>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-max table-auto text-left">
                <thead>
                  <tr className="bg-blue-gray-50">
                    <th className="p-3">Vehicle Number</th>
                    <th className="p-3">RC</th>
                    <th className="p-3">PUC</th>
                    <th className="p-3">National Permit</th>
                    <th className="p-3">State Permit</th>
                    <th className="p-3">Insurance</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {vehicles.map((vehicle, index) => (
                    <tr className="even:bg-blue-gray-50/50" key={vehicle.vehicleId || index}>
                      <td className="p-3 font-semibold">{vehicle.vehicleNumber || "N/A"}</td>
                      <td className="p-3">
                        <div className="space-y-1">
                          <span className={getDocumentStatus(vehicle.vehicleNumber, 'RC').className}>
                            {getDocumentStatus(vehicle.vehicleNumber, 'RC').display}
                          </span>
                          {getDocumentStatus(vehicle.vehicleNumber, 'RC').daysLeft !== null && (
                            <div className="text-xs text-gray-600">
                              {getDocumentStatus(vehicle.vehicleNumber, 'RC').daysLeftDisplay}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="space-y-1">
                          <span className={getDocumentStatus(vehicle.vehicleNumber, 'PUC').className}>
                            {getDocumentStatus(vehicle.vehicleNumber, 'PUC').display}
                          </span>
                          {getDocumentStatus(vehicle.vehicleNumber, 'PUC').daysLeft !== null && (
                            <div className="text-xs text-gray-600">
                              {getDocumentStatus(vehicle.vehicleNumber, 'PUC').daysLeftDisplay}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="space-y-1">
                          <span className={getDocumentStatus(vehicle.vehicleNumber, 'National Permit').className}>
                            {getDocumentStatus(vehicle.vehicleNumber, 'National Permit').display}
                          </span>
                          {getDocumentStatus(vehicle.vehicleNumber, 'National Permit').daysLeft !== null && (
                            <div className="text-xs text-gray-600">
                              {getDocumentStatus(vehicle.vehicleNumber, 'National Permit').daysLeftDisplay}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="space-y-1">
                          <span className={getDocumentStatus(vehicle.vehicleNumber, 'State Permit').className}>
                            {getDocumentStatus(vehicle.vehicleNumber, 'State Permit').display}
                          </span>
                          {getDocumentStatus(vehicle.vehicleNumber, 'State Permit').daysLeft !== null && (
                            <div className="text-xs text-gray-600">
                              {getDocumentStatus(vehicle.vehicleNumber, 'State Permit').daysLeftDisplay}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="space-y-1">
                          <span className={getDocumentStatus(vehicle.vehicleNumber, 'Insurance').className}>
                            {getDocumentStatus(vehicle.vehicleNumber, 'Insurance').display}
                          </span>
                          {getDocumentStatus(vehicle.vehicleNumber, 'Insurance').daysLeft !== null && (
                            <div className="text-xs text-gray-600">
                              {getDocumentStatus(vehicle.vehicleNumber, 'Insurance').daysLeftDisplay}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <Button
                          size="sm"
                          variant="outlined"
                          color="blue"
                          className="flex items-center gap-2"
                          onClick={() => handleEditDocument(vehicle)}
                        >
                          <PencilIcon className="w-4 h-4" />
                          Edit Dates
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {vehicles.length === 0 && (
                <Typography className="text-center py-4 text-gray-500">
                  No vehicles found
                </Typography>
              )}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Bulk Upload Dialog */}
      <Dialog open={uploadDialogOpen} handler={setUploadDialogOpen} size="md">
        <DialogHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <DocumentArrowUpIcon className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <Typography variant="h5" className="text-gray-900">
                Bulk Upload Documents
              </Typography>
              <Typography variant="small" className="text-gray-600 font-normal">
                Upload Excel file with vehicle document information
              </Typography>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="px-6 py-4">
          {uploadSuccess ? (
            <div className="text-center py-8">
              <CheckCircleIcon className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <Typography variant="h6" className="text-green-600 mb-2">
                Upload Successful!
              </Typography>
              <Typography variant="small" className="text-gray-600">
                Document data has been processed and updated successfully.
              </Typography>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <ArrowDownTrayIcon className="w-5 h-5 text-green-600" />
                    <div>
                      <Typography variant="small" className="font-semibold text-green-800">
                        Download Template
                      </Typography>
                      <Typography variant="small" className="text-green-600">
                        Get a pre-filled template with all vehicle numbers
                      </Typography>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outlined"
                    color="green"
                    className="flex items-center gap-2"
                    onClick={generateExcelTemplate}
                  >
                    <ArrowDownTrayIcon className="w-4 h-4" />
                    Download Template
                  </Button>
                </div>
              </div>

              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8">
                <div className="text-center">
                  <CloudArrowUpIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <Typography variant="h6" className="text-gray-700 mb-2">
                    {uploadedFile ? uploadedFile.name : "Choose Excel File"}
                  </Typography>
                  <Typography variant="small" className="text-gray-500 mb-4">
                    Supported formats: .xls, .xlsx
                  </Typography>
                  
                  <input
                    type="file"
                    id="excel-upload"
                    accept=".xlsx,.xls"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <label
                    htmlFor="excel-upload"
                    className="inline-flex items-center px-4 py-2 bg-blue-50 text-blue-600 rounded-lg cursor-pointer hover:bg-blue-100 transition-colors"
                  >
                    <DocumentArrowUpIcon className="w-4 h-4 mr-2" />
                    Browse Files
                  </label>
                </div>
              </div>

              {uploadError && (
                <Alert color="red">
                  <Typography variant="small">{uploadError}</Typography>
                </Alert>
              )}

              {uploadedFile && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <CheckCircleIcon className="w-5 h-5 text-green-600" />
                    <div>
                      <Typography variant="small" className="font-semibold text-green-800">
                        File Selected: {uploadedFile.name}
                      </Typography>
                      <Typography variant="small" className="text-green-600">
                        Size: {(uploadedFile.size / 1024).toFixed(2)} KB
                      </Typography>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogBody>

        <DialogFooter className="flex justify-between items-center px-6 py-4 bg-gray-50">
          <Typography variant="small" className="text-gray-500">
            {uploadedFile ? "Ready to upload" : "No file selected"}
          </Typography>

          <div className="flex gap-3">
            <Button
              variant="outlined"
              color="gray"
              onClick={() => {
                setUploadDialogOpen(false);
                setUploadedFile(null);
                setUploadError("");
                setUploadSuccess(false);
              }}
              className="px-6"
              disabled={uploadLoading}
            >
              Cancel
            </Button>
            <Button
              variant="filled"
              color="blue"
              onClick={processExcelFile}
              disabled={!uploadedFile || uploadLoading || uploadSuccess}
              className="px-6 flex items-center gap-2"
            >
              {uploadLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Processing...
                </>
              ) : (
                <>
                  <CloudArrowUpIcon className="w-4 h-4" />
                  Upload & Process
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </Dialog>

      {/* Edit Document Dates Dialog */}
      <Dialog open={editDialogOpen} handler={setEditDialogOpen} size="lg">
        <DialogHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <PencilIcon className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <Typography variant="h5" className="text-gray-900">
                Edit Document Expiry Dates
              </Typography>
              <Typography variant="small" className="text-gray-600 font-normal">
                Vehicle: {selectedVehicle?.vehicleNumber}
              </Typography>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="px-6 py-4">
          <div className="space-y-6">
            <Alert color="blue" className="flex items-start gap-3">
              <ExclamationTriangleIcon className="w-5 h-5 mt-0.5" />
              <div>
                <Typography variant="small" className="font-semibold">
                  Date Format: DDMMYYYY
                </Typography>
                <Typography variant="small" className="mt-1">
                  Enter dates in DDMMYYYY format (e.g., 15082025 for 15th August 2025)
                </Typography>
              </div>
            </Alert>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.keys(editingDocument).map((docType) => (
                <div key={docType} className="space-y-2">
                  <Typography variant="small" className="font-semibold text-gray-700">
                    {docType} Expiry Date
                  </Typography>
                  <Input
                    type="text"
                    placeholder="DDMMYYYY (e.g., 15082025)"
                    value={editingDocument[docType]}
                    onChange={(e) => handleDateInputChange(docType, e.target.value)}
                    maxLength={8}
                    className="!border-gray-300"
                    labelProps={{ className: "!text-gray-600" }}
                  />
                  {editingDocument[docType] && editingDocument[docType].length === 8 && (
                    <div className="flex items-center gap-2">
                      {isValidDDMMYYYY(editingDocument[docType]) ? (
                        <>
                          <CheckCircleIcon className="w-4 h-4 text-green-600" />
                          <Typography variant="small" className="text-green-600">
                            {formatDateDisplay(editingDocument[docType])}
                          </Typography>
                        </>
                      ) : (
                        <>
                          <ExclamationTriangleIcon className="w-4 h-4 text-red-600" />
                          <Typography variant="small" className="text-red-600">
                            Invalid date format
                          </Typography>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </DialogBody>

        <DialogFooter className="flex justify-between items-center px-6 py-4 bg-gray-50">
          <Typography variant="small" className="text-gray-500">
            Enter expiry dates for vehicle documents
          </Typography>

          <div className="flex gap-3">
            <Button
              variant="outlined"
              color="gray"
              onClick={() => {
                setEditDialogOpen(false);
                setSelectedVehicle(null);
                setEditingDocument({
                  RC: '',
                  PUC: '',
                  'National Permit': '',
                  'State Permit': '',
                  Insurance: ''
                });
              }}
              className="px-6"
            >
              Cancel
            </Button>
            <Button
              variant="filled"
              color="blue"
              onClick={saveDocumentDates}
              className="px-6 flex items-center gap-2"
            >
              <CheckCircleIcon className="w-4 h-4" />
              Save Dates
            </Button>
          </div>
        </DialogFooter>
      </Dialog>
    </div>
  )
}

export default Documents
import React, { useEffect, useState } from 'react'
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

  // Function to fetch vehicle documents from backend
  const fetchVehicleDocuments = async () => {
    try {
      // Use the new API with days left calculation
      const response = await fetch("https://api.veyza.in/veyza-api/v0/vehicles/documents-with-days-left", {
        headers: {
          "Content-Type": "application/json",
          "Authorization": token ? `Bearer ${token}` : "",
        },
        credentials: "include",
      });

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
            status: vehicle.vehicleInfo?.status || 'N/A',
            summary: vehicle.summary
          }));
          
          setAllVehicles(processedVehicles);
          setVehicles(processedVehicles); // Initially show all vehicles
        }
      }
    } catch (error) {
      console.error('Error fetching vehicle documents:', error);
    }
  };

  // Function to filter vehicles based on status
  const filterVehicles = (status) => {
    setFilterStatus(status);
    
    if (status === 'all') {
      setVehicles(allVehicles);
      return;
    }

    const filtered = allVehicles.filter(vehicle => {
      switch (status) {
        case 'expired':
          return vehicle.summary?.hasExpired;
        case 'critical':
          return vehicle.summary?.hasCritical;
        case 'expiring-soon':
          return vehicle.summary?.hasExpiringSoon;
        case 'valid':
          return !vehicle.summary?.hasExpired && !vehicle.summary?.hasCritical && !vehicle.summary?.hasExpiringSoon;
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
      // Create FormData to send file
      const formData = new FormData();
      formData.append('file', uploadedFile);

      // TODO: Parse Excel file and extract data
      // For now, we'll simulate the upload process with proper DDMMYYYY format
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate Excel parsing

      // Mock processed data with DDMMYYYY format - replace this with actual Excel parsing
      const mockExcelData = [
        {
          vehicleNumber: 'TN01AB1234',
          RC: '15122025',        // 15th Dec 2025
          PUC: '10062025',       // 10th Jun 2025
          'National Permit': '20032024',  // 20th Mar 2024 (expired)
          'State Permit': '30092025',     // 30th Sep 2025
          Insurance: '15082025'           // 15th Aug 2025
        },
        {
          vehicleNumber: 'TN02CD5678',
          RC: '20012026',        // 20th Jan 2026
          PUC: '05122024',       // 5th Dec 2024 (expired)
          'National Permit': '18112025',  // 18th Nov 2025
          'State Permit': '25102025',     // 25th Oct 2025
          Insurance: '14022026'           // 14th Feb 2026
        }
      ];

      // Transform data for API call
      const vehicleDocuments = mockExcelData.map(row => ({
        vehicleNumber: row.vehicleNumber,
        documents: {
          RC: row.RC,
          PUC: row.PUC,
          'National Permit': row['National Permit'],
          'State Permit': row['State Permit'],
          Insurance: row.Insurance
        }
      }));

      // Call backend API for bulk update
      const response = await fetch("https://api.veyza.in/veyza-api/v0/vehicles/bulk-update-documents", {
        method: 'POST',
        headers: {
          "Content-Type": "application/json",
          "Authorization": token ? `Bearer ${token}` : "",
        },
        credentials: "include",
        body: JSON.stringify({ vehicleDocuments })
      });

      if (!response.ok) {
        throw new Error(`API call failed: ${response.status}`);
      }

      const apiResult = await response.json();
      
      if (!apiResult.success) {
        throw new Error(apiResult.message || 'API call failed');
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
    // Create CSV content with headers and vehicle numbers
    const headers = ['Vehicle Number', 'RC', 'PUC', 'National Permit', 'State Permit', 'Insurance'];
    let csvContent = headers.join(',') + '\n';
    
    // Add each vehicle number with empty fields for documents
    vehicles.forEach(vehicle => {
      const row = [
        vehicle.vehicleNumber || '',
        '', // RC - empty for user to fill
        '', // PUC - empty for user to fill
        '', // National Permit - empty for user to fill
        '', // State Permit - empty for user to fill
        ''  // Insurance - empty for user to fill
      ];
      csvContent += row.join(',') + '\n';
    });

    // Create and download the file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', 'vehicle_documents_template.csv');
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
      {/* Summary Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
        <Card className="border-l-4 border-l-red-500">
          <CardBody className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <Typography variant="small" className="text-gray-600">
                  Expired Documents
                </Typography>
                <Typography variant="h4" className="text-red-600 font-bold">
                  {vehicles.filter(v => v.summary?.hasExpired).length}
                </Typography>
              </div>
              <div className="p-3 bg-red-100 rounded-full">
                <ExclamationTriangleIcon className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </CardBody>
        </Card>

        <Card className="border-l-4 border-l-orange-500">
          <CardBody className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <Typography variant="small" className="text-gray-600">
                  Critical (&lt; 15 days)
                </Typography>
                <Typography variant="h4" className="text-orange-600 font-bold">
                  {vehicles.filter(v => v.summary?.hasCritical).length}
                </Typography>
              </div>
              <div className="p-3 bg-orange-100 rounded-full">
                <ClockIcon className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </CardBody>
        </Card>

        <Card className="border-l-4 border-l-yellow-500">
          <CardBody className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <Typography variant="small" className="text-gray-600">
                  Expiring Soon (&lt; 30 days)
                </Typography>
                <Typography variant="h4" className="text-yellow-600 font-bold">
                  {vehicles.filter(v => v.summary?.hasExpiringSoon).length}
                </Typography>
              </div>
              <div className="p-3 bg-yellow-100 rounded-full">
                <ExclamationTriangleIcon className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </CardBody>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardBody className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <Typography variant="small" className="text-gray-600">
                  Valid Documents
                </Typography>
                <Typography variant="h4" className="text-green-600 font-bold">
                  {vehicles.filter(v => !v.summary?.hasExpired && !v.summary?.hasCritical && !v.summary?.hasExpiringSoon).length}
                </Typography>
              </div>
              <div className="p-3 bg-green-100 rounded-full">
                <CheckCircleIcon className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Filter Buttons */}
      <Card>
        <CardBody className="p-4">
          <div className="flex flex-wrap gap-2 items-center">
            <Typography variant="small" className="text-gray-600 mr-4">
              Filter by Status:
            </Typography>
            <Button
              size="sm"
              variant={filterStatus === 'all' ? 'filled' : 'outlined'}
              color="blue"
              onClick={() => filterVehicles('all')}
              className="min-w-0"
            >
              All ({allVehicles.length})
            </Button>
            <Button
              size="sm"
              variant={filterStatus === 'expired' ? 'filled' : 'outlined'}
              color="red"
              onClick={() => filterVehicles('expired')}
              className="min-w-0"
            >
              Expired ({allVehicles.filter(v => v.summary?.hasExpired).length})
            </Button>
            <Button
              size="sm"
              variant={filterStatus === 'critical' ? 'filled' : 'outlined'}
              color="orange"
              onClick={() => filterVehicles('critical')}
              className="min-w-0"
            >
              Critical ({allVehicles.filter(v => v.summary?.hasCritical).length})
            </Button>
            <Button
              size="sm"
              variant={filterStatus === 'expiring-soon' ? 'filled' : 'outlined'}
              color="yellow"
              onClick={() => filterVehicles('expiring-soon')}
              className="min-w-0"
            >
              Expiring Soon ({allVehicles.filter(v => v.summary?.hasExpiringSoon).length})
            </Button>
            <Button
              size="sm"
              variant={filterStatus === 'valid' ? 'filled' : 'outlined'}
              color="green"
              onClick={() => filterVehicles('valid')}
              className="min-w-0"
            >
              Valid ({allVehicles.filter(v => !v.summary?.hasExpired && !v.summary?.hasCritical && !v.summary?.hasExpiringSoon).length})
            </Button>
          </div>
        </CardBody>
      </Card>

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
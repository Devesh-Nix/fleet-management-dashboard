import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  Typography,
  Button,
  Input,
  Select,
  Option,
  Textarea,
  Alert,
  Card,
  List,
  ListItem,
} from '@material-tailwind/react';
import { EXPENSE_TYPES, validateExpenseForm, validateFile, getCurrentDateTime, formatDateTimeForForm } from '../../utils/expenseUtils';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorMessage from '../common/ErrorMessage';

const ExpenseForm = ({ 
  vehicles = [], 
  drivers = [], 
  onSubmit, 
  onCancel, 
  loading = false,
  initialData = null 
}) => {
  const [formData, setFormData] = useState({
    vehicleNumber: initialData?.vehicleNumber || '',
    driverName: initialData?.driverName || '',
    expenseType: initialData?.expenseType || '',
    expenseDate: initialData?.expenseDate ? formatDateTimeForForm(initialData.expenseDate) : '',
    originalAmount: initialData?.originalAmount || '',
    remarks: initialData?.remarks || '',
    uploadedFile: null,
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);  const [vehicleDriverAssignments, setVehicleDriverAssignments] = useState({});
  const [vehicleSearchTerm, setVehicleSearchTerm] = useState('');
  const [showVehicleDropdown, setShowVehicleDropdown] = useState(false);
  const vehicleDropdownRef = useRef(null);
  const [showDateTimePicker, setShowDateTimePicker] = useState(false);
  const [tempDateTime, setTempDateTime] = useState('');
  const dateTimePickerRef = useRef(null);

  // Fetch vehicle-driver assignments on component mount using same logic as VehicleTab
  useEffect(() => {
    const fetchVehicleDriverAssignments = async () => {
      try {
        const token = localStorage.getItem("authToken");
        if (!token) return;

        // Use the same endpoint and logic as VehicleTab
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
        console.log('ExpenseForm: Vehicle assignments response:', data);
        
        if (data.success && data.data) {
          // Transform the data exactly like VehicleTab does
          const assignmentMap = {};
          
          data.data.forEach(vehicleAssignment => {
            const vehicleNumber = vehicleAssignment.vehicleNumber;
            
            // Check if this vehicle has assigned drivers
            if (vehicleAssignment.assignedDrivers && vehicleAssignment.assignedDrivers.length > 0) {
              // Take the first assigned driver (in case there are multiple)
              const driver = vehicleAssignment.assignedDrivers[0];
              assignmentMap[vehicleNumber] = {
                driverName: driver.driverName,
                driverContact: driver.mobile,
                driverId: driver.driverId
              };
            }
          });
          
          console.log('ExpenseForm: Assignment map created:', assignmentMap);
          setVehicleDriverAssignments(assignmentMap);
        } else {
          console.error('ExpenseForm: Invalid response structure:', data);
          setVehicleDriverAssignments({});
        }
      } catch (error) {
        console.error('ExpenseForm: Error fetching vehicle assignments:', error);
        setVehicleDriverAssignments({});
      }
    };    fetchVehicleDriverAssignments();
  }, []);

  // Initialize vehicle search term when form loads with initial data
  useEffect(() => {
    if (initialData?.vehicleNumber) {
      setVehicleSearchTerm(initialData.vehicleNumber);
    }
  }, [initialData?.vehicleNumber]);

  // Handle clicks outside dropdown to close it
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (vehicleDropdownRef.current && !vehicleDropdownRef.current.contains(event.target)) {
        setShowVehicleDropdown(false);
        // Reset search term to selected vehicle or empty
        setVehicleSearchTerm(formData.vehicleNumber || '');
      }
      
      // Handle clicks outside date/time picker
      if (dateTimePickerRef.current && !dateTimePickerRef.current.contains(event.target)) {
        setShowDateTimePicker(false);
        // Reset temp date/time if not confirmed
        setTempDateTime(formData.expenseDate || '');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [formData.vehicleNumber, formData.expenseDate]);

  const handleInputChange = useCallback((name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // If vehicle is selected, automatically set the assigned driver
    if (name === 'vehicleNumber' && value && vehicleDriverAssignments[value]) {
      setFormData(prev => ({ 
        ...prev, 
        [name]: value,
        driverName: vehicleDriverAssignments[value].driverName
      }));
    }
    
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  }, [errors, vehicleDriverAssignments]);

  // Filter vehicles based on search term
  const getFilteredVehicles = useCallback(() => {
    if (!vehicleSearchTerm.trim()) {
      return vehicles;
    }
    return vehicles.filter(vehicle => 
      vehicle.vehicleNumber.toLowerCase().includes(vehicleSearchTerm.toLowerCase())
    );
  }, [vehicles, vehicleSearchTerm]);

  // Handle vehicle selection from filtered list
  const handleVehicleSelect = useCallback((vehicleNumber) => {
    handleInputChange('vehicleNumber', vehicleNumber);
    setVehicleSearchTerm(vehicleNumber);
    setShowVehicleDropdown(false);
  }, [handleInputChange]);

  // Handle search input focus
  const handleVehicleSearchFocus = useCallback(() => {
    setShowVehicleDropdown(true);
    if (formData.vehicleNumber) {
      setVehicleSearchTerm('');
    }
  }, [formData.vehicleNumber]);

  // Handle search input change
  const handleVehicleSearchChange = useCallback((e) => {
    const value = e.target.value;
    setVehicleSearchTerm(value);
    setShowVehicleDropdown(true);
    
    // Clear vehicle selection if search term doesn't match current selection
    if (formData.vehicleNumber && !formData.vehicleNumber.toLowerCase().includes(value.toLowerCase())) {
      handleInputChange('vehicleNumber', '');
    }
  }, [formData.vehicleNumber, handleInputChange]);

  // Handle date/time picker functions
  const handleDateTimeClick = useCallback(() => {
    setTempDateTime(formData.expenseDate || '');
    setShowDateTimePicker(true);
  }, [formData.expenseDate]);

  const handleDateTimeChange = useCallback((e) => {
    setTempDateTime(e.target.value);
  }, []);

  const handleDateTimeConfirm = useCallback(() => {
    handleInputChange('expenseDate', tempDateTime);
    setShowDateTimePicker(false);
  }, [tempDateTime, handleInputChange]);

  const handleDateTimeCancel = useCallback(() => {
    setTempDateTime(formData.expenseDate || '');
    setShowDateTimePicker(false);
  }, [formData.expenseDate]);

  // Auto-close date/time picker when user selects both date and time
  useEffect(() => {
    if (tempDateTime && tempDateTime.length === 16) { // Full datetime-local format: YYYY-MM-DDTHH:MM
      const timer = setTimeout(() => {
        handleDateTimeConfirm();
      }, 6000); // Auto-close after 1 second of inactivity
      
      return () => clearTimeout(timer);
    }
  }, [tempDateTime, handleDateTimeConfirm]);

  // Handle keyboard shortcuts for date/time picker
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (showDateTimePicker) {
        if (event.key === 'Enter' && tempDateTime) {
          event.preventDefault();
          handleDateTimeConfirm();
        } else if (event.key === 'Escape') {
          event.preventDefault();
          handleDateTimeCancel();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showDateTimePicker, tempDateTime, handleDateTimeConfirm, handleDateTimeCancel]);

  const handleFileUpload = useCallback((e) => {
    const file = e.target.files[0];
    
    if (file) {
      const validation = validateFile(file);
      if (validation.isValid) {
        setFormData(prev => ({ ...prev, uploadedFile: file }));
        if (errors.uploadedFile) {
          setErrors(prev => ({ ...prev, uploadedFile: null }));
        }
      } else {
        setErrors(prev => ({ ...prev, uploadedFile: validation.errors.join(', ') }));
      }
    }
  }, [errors]);

  const removeFile = useCallback(() => {
    setFormData(prev => ({ ...prev, uploadedFile: null }));
    if (errors.uploadedFile) {
      setErrors(prev => ({ ...prev, uploadedFile: null }));
    }
  }, [errors]);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError(null);
    
    // First check if vehicle has assigned driver
    if (formData.vehicleNumber && !vehicleDriverAssignments[formData.vehicleNumber]) {
      setSubmitError('Cannot create expense: This vehicle has no assigned driver. Please assign a driver to this vehicle first in Vehicle Management.');
      return;
    }
    
    // Validate form
    const validation = validateExpenseForm(formData);
    
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    // Additional validation: ensure driver name is populated from assignment
    if (!formData.driverName || formData.driverName.trim() === '') {
      setErrors({ driverName: 'Driver name is required and must be automatically assigned from vehicle' });
      return;
    }

    // Clear errors
    setErrors({});

    // Create FormData for submission
    const submitData = new FormData();
    
    console.log('=== FRONTEND FORM SUBMISSION DEBUG ===');
    console.log('Form data before processing:', formData);
    console.log('Vehicle driver assignments:', vehicleDriverAssignments);
    
    // Handle driver information - convert driverName to driver object with mobile
    if (formData.vehicleNumber && vehicleDriverAssignments[formData.vehicleNumber]) {
      const driverInfo = vehicleDriverAssignments[formData.vehicleNumber];
      const driverData = {
        mobile: driverInfo.driverContact,
        name: driverInfo.driverName
      };
      submitData.append('driver', JSON.stringify(driverData));
      console.log('Driver data being sent:', driverData);
    } else if (formData.driverName) {
      // Fallback - try to find driver by name in assignments
      const assignment = Object.values(vehicleDriverAssignments).find(
        assign => assign.driverName === formData.driverName
      );
      if (assignment) {
        const driverData = {
          mobile: assignment.driverContact,
          name: assignment.driverName
        };
        submitData.append('driver', JSON.stringify(driverData));
        console.log('Driver data (fallback) being sent:', driverData);
      } else {
        // If no assignment found, we can't proceed
        setSubmitError('Driver information not found. Please select a valid vehicle with an assigned driver.');
        return;
      }
    } else {
      setSubmitError('Driver information is required. Please select a vehicle with an assigned driver.');
      return;
    }

    // Handle vehicle information
    if (formData.vehicleNumber) {
      const vehicleData = {
        number: formData.vehicleNumber
      };
      submitData.append('vehicle', JSON.stringify(vehicleData));
      console.log('Vehicle data being sent:', vehicleData);
    }

    // Add other form fields - ENSURE ALL REQUIRED FIELDS ARE ADDED
    const requiredFields = ['expenseType', 'expenseDate', 'originalAmount'];
    const missingRequiredFields = [];
    
    requiredFields.forEach(field => {
      if (formData[field]) {
        if (field === 'expenseDate') {
          // Convert datetime-local input to proper timestamp
          // IMPORTANT: Always treat the input as IST time regardless of browser timezone
          const inputDateTime = formData[field]; // e.g., "2025-07-09T14:05"
          
          // Parse the date components manually to avoid browser timezone issues
          const [datePart, timePart] = inputDateTime.split('T');
          const [year, month, day] = datePart.split('-').map(Number);
          const [hours, minutes] = timePart.split(':').map(Number);
          
          // Create a Date object representing IST time
          // We'll create it as if it's UTC, then add IST offset
          const istDate = new Date(Date.UTC(year, month - 1, day, hours, minutes));
          
          // IST is UTC+5:30, so we subtract 5.5 hours to convert IST to UTC
          const istOffsetMs = 5.5 * 60 * 60 * 1000; // 5.5 hours in milliseconds
          const utcDate = new Date(istDate.getTime() - istOffsetMs);
          const utcISOString = utcDate.toISOString();
          
          console.log('DateTime conversion (forced IST to UTC):', {
            userInput: inputDateTime,
            parsedComponents: { year, month, day, hours, minutes },
            istDate: istDate.toISOString(),
            utcISOString: utcISOString,
            verification: `When displayed back as IST: ${utcDate.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })}`
          });
          
          submitData.append(field, utcISOString);
        } else {
          submitData.append(field, formData[field]);
        }
      } else {
        missingRequiredFields.push(field);
      }
    });

    if (missingRequiredFields.length > 0) {
      console.error(`Missing required fields: ${missingRequiredFields.join(', ')}`);
      setSubmitError(`Missing required fields: ${missingRequiredFields.join(', ')}`);
      return;
    }

    // Add optional fields
    if (formData.remarks) {
      submitData.append('remarks', formData.remarks);
    }

    // Handle file upload
    if (formData.uploadedFile) {
      submitData.append('receiptFile', formData.uploadedFile);
    }

    // Add metadata - CRITICAL: This must be sent as a required field
    submitData.append('createdBy', 'Admin'); // This should come from auth context

    // Debug: Log what we're sending to help troubleshoot
    console.log('=== EXPENSE FORM SUBMISSION DEBUG ===');
    console.log('Form data before submission:', formData);
    console.log('Driver assignment for vehicle:', formData.vehicleNumber, vehicleDriverAssignments[formData.vehicleNumber]);
    
    // Final validation before submission
    const finalValidation = {
      driver: formData.vehicleNumber && vehicleDriverAssignments[formData.vehicleNumber],
      expenseType: formData.expenseType,
      expenseDate: formData.expenseDate,
      originalAmount: formData.originalAmount,
      createdBy: 'Admin'
    };
    
    console.log('Final validation check:', finalValidation);
    
    const missingFields = Object.entries(finalValidation)
      .filter(([key, value]) => !value)
      .map(([key]) => key);
    
    if (missingFields.length > 0) {
      console.error('Missing fields detected:', missingFields);
      setSubmitError(`Missing required fields: ${missingFields.join(', ')}`);
      return;
    }

    // Debug: Log FormData contents that will be sent to backend
    console.log('=== FINAL FORMDATA BEING SENT TO BACKEND ===');
    for (let [key, value] of submitData.entries()) {
      if (value instanceof File) {
        console.log(`  ${key}: [File] ${value.name} (${value.size} bytes, ${value.type})`);
      } else {
        console.log(`  ${key}:`, value);
      }
    }
    
    // Log total FormData entries count
    const entriesArray = Array.from(submitData.entries());
    console.log(`Total FormData entries: ${entriesArray.length}`);
    
    // Verify all required fields are present in FormData
    const requiredFormDataFields = ['driver', 'expenseType', 'expenseDate', 'originalAmount', 'createdBy'];
    const missingFormDataFields = requiredFormDataFields.filter(field => 
      !entriesArray.some(([key]) => key === field)
    );
    
    if (missingFormDataFields.length > 0) {
      console.error('Missing required fields in FormData:', missingFormDataFields);
      setSubmitError(`Missing required fields in submission: ${missingFormDataFields.join(', ')}`);
      return;
    }
    
    console.log('✅ All required fields present in FormData');

    try {
      console.log('🚀 Submitting to backend...');
      const result = await onSubmit(submitData);
      console.log('📤 Backend response:', result);
      
      if (result && !result.success) {
        console.error('❌ Backend rejected submission:', result.error);
        setSubmitError(result.error);
      } else {
        console.log('✅ Expense created successfully');
      }
    } catch (error) {
      console.error('💥 Form submission error:', error);
      setSubmitError(error.message || 'Failed to submit form');
    }
  };

  const resetForm = () => {
    setFormData({
      vehicleNumber: '',
      driverName: '',
      expenseType: '',
      expenseDate: '',
      originalAmount: '',
      remarks: '',
      uploadedFile: null,
    });
    setErrors({});
    setSubmitError(null);
    setVehicleSearchTerm('');
    setShowVehicleDropdown(false);
    setShowDateTimePicker(false);
    setTempDateTime('');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {submitError && (
        <ErrorMessage 
          error={submitError} 
          onRetry={() => setSubmitError(null)} 
        />
      )}

      {/* Vehicle and Driver Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">        <div>
          <Typography variant="small" className="mb-2 font-semibold text-gray-700">
            Select Vehicle *
          </Typography>
          <div className="relative" ref={vehicleDropdownRef}>
            <Input
              value={vehicleSearchTerm || formData.vehicleNumber}
              onChange={handleVehicleSearchChange}
              onFocus={handleVehicleSearchFocus}
              label="Search and select vehicle"
              placeholder="Type to search vehicles..."
              error={!!errors.vehicleNumber}
              icon={
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              }
            />
            
            {showVehicleDropdown && (
              <Card className="absolute z-10 mt-1 w-full max-h-60 overflow-auto shadow-lg">
                <List className="p-0">
                  {getFilteredVehicles().length > 0 ? (
                    getFilteredVehicles().map((vehicle, index) => (
                      <ListItem
                        key={index}
                        className="px-3 py-2 hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                        onClick={() => handleVehicleSelect(vehicle.vehicleNumber)}
                      >
                        <div className="flex flex-col">
                          <Typography variant="small" className="font-semibold text-gray-900">
                            {vehicle.vehicleNumber}
                          </Typography>
                          {vehicle.make && vehicle.model && (
                            <Typography variant="small" className="text-gray-500">
                              {vehicle.make} {vehicle.model}
                            </Typography>
                          )}
                        </div>
                      </ListItem>
                    ))
                  ) : (
                    <ListItem className="px-3 py-2 text-gray-500">
                      <Typography variant="small">
                        No vehicles found matching "{vehicleSearchTerm}"
                      </Typography>
                    </ListItem>
                  )}
                </List>
              </Card>
            )}
          </div>
          {errors.vehicleNumber && (
            <Typography variant="small" color="red" className="mt-1">
              {errors.vehicleNumber}
            </Typography>
          )}
        </div><div>
          <Typography variant="small" className="mb-2 font-semibold text-gray-700">
            Driver Name *
          </Typography>
          {formData.vehicleNumber && vehicleDriverAssignments[formData.vehicleNumber] ? (
            // Show assigned driver (read-only)
            <div className="relative">
              <Input
                value={formData.driverName}
                label="Assigned Driver"
                disabled
                className="bg-blue-50"
              />
              <Typography variant="small" className="mt-1 text-blue-600">
                📍 Assigned to {formData.vehicleNumber}
                <br />
                📞 Contact: {vehicleDriverAssignments[formData.vehicleNumber].driverContact}
              </Typography>
            </div>
          ) : formData.vehicleNumber ? (
            // No driver assigned to selected vehicle - block expense creation
            <div className="relative">
              <Input
                value="No driver assigned to this vehicle"
                label="Driver Status"
                disabled
                className="bg-red-50"
              />
              <Typography variant="small" className="mt-1 text-red-600">
                ⚠️ This vehicle has no assigned driver. Please assign a driver to this vehicle first in Vehicle Management.
              </Typography>
            </div>
          ) : (
            // No vehicle selected yet
            <div className="relative">
              <Input
                value=""
                label="Select vehicle first"
                disabled
                className="bg-gray-50"
              />
              <Typography variant="small" className="mt-1 text-gray-500">
                💡 Please select a vehicle first to see the assigned driver
              </Typography>
            </div>
          )}
          {errors.driverName && (
            <Typography variant="small" color="red" className="mt-1">
              {errors.driverName}
            </Typography>          )}
        </div>
      </div>

      {/* Expense Type and Date */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <Typography variant="small" className="mb-2 font-semibold text-gray-700">
            Expense Type *
          </Typography>
          <Select
            value={formData.expenseType}
            onChange={(value) => handleInputChange('expenseType', value)}
            label="Select Expense Type"
            error={!!errors.expenseType}
          >
            {EXPENSE_TYPES.map((type) => (
              <Option key={type.value} value={type.value}>
                {type.label}
              </Option>
            ))}
          </Select>
          {errors.expenseType && (
            <Typography variant="small" color="red" className="mt-1">
              {errors.expenseType}
            </Typography>
          )}
        </div>        <div>
          <Typography variant="small" className="mb-2 font-semibold text-gray-700">
            Expense Date/Time *
          </Typography>
          <div className="relative" ref={dateTimePickerRef}>
            {/* Display Field */}
            <Input
              value={formData.expenseDate ? 
                new Date(formData.expenseDate).toLocaleString('en-US', {
                  timeZone: 'Asia/Kolkata',
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true
                }).replace(/,/g, '') : ''
              }
              onClick={handleDateTimeClick}
              label="Select Date & Time"
              placeholder="Click to select date and time"
              error={!!errors.expenseDate}
              readOnly
              className="cursor-pointer"
              icon={
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              }
            />
            
            {/* DateTime Picker Modal */}
            {showDateTimePicker && (
              <Card className="absolute z-20 mt-1 w-full p-4 shadow-lg border">
                <div className="space-y-3">
                  <Typography variant="small" className="font-semibold text-gray-700">
                    Select Date & Time
                  </Typography>
                  
                  <Input
                    type="datetime-local"
                    value={tempDateTime}
                    onChange={handleDateTimeChange}
                    max={new Date().toISOString().slice(0, 16)} // Prevent future dates/times
                    className="w-full"
                    autoFocus
                  />
                  
                  <div className="flex justify-between items-center mt-3">
                    <Button
                      size="md"
                      className="px-6 py-3 text-xs bg-gradient-to-r from-purple-200 to-purple-300 text-purple-700 border-2 border-purple-300 font-medium rounded-lg hover:shadow-md transition-all duration-200"
                      onClick={() => {
                        const currentDateTime = getCurrentDateTime();
                        setTempDateTime(currentDateTime);
                      }}
                      style={{ 
                        minWidth: '140px',
                        height: '40px',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      <span className="inline-block">Set to Current Time</span>
                    </Button>
                    <div className="flex gap-2">
                      <Button
                        size="md"
                        className="px-6 py-3 text-xs bg-gradient-to-r from-purple-200 to-purple-300 text-purple-700 border-2 border-purple-300 font-medium rounded-lg hover:shadow-md transition-all duration-200"
                        onClick={handleDateTimeCancel}
                        style={{ 
                          minWidth: '100px',
                          height: '40px',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        <span className="inline-block">Cancel</span>
                      </Button>
                      <Button
                        size="md"
                        className="px-6 py-3 text-xs bg-gradient-to-r from-purple-400 to-purple-500 text-white font-medium rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
                        onClick={handleDateTimeConfirm}
                        disabled={!tempDateTime}
                        style={{ 
                          backgroundColor: 'rgb(125, 0, 255)',
                          minWidth: '100px',
                          height: '40px',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        <span className="inline-block">Set</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            )}
          </div>
          
          {/* Quick Action Buttons */}
                  <div className="flex gap-2 mt-2">
                    <Button
                      size="md"
                      className="px-6 py-3 text-xs bg-gradient-to-r from-purple-200 to-purple-300 text-purple-700 border-2 border-purple-300 font-medium rounded-lg hover:shadow-md transition-all duration-200"
                      onClick={() => {
                        const currentDateTime = getCurrentDateTime();
                        handleInputChange('expenseDate', currentDateTime);
                      }}
                      style={{ 
                        minWidth: '140px',
                        height: '40px',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      <span className="inline-block">Set Current Time</span>
                    </Button>
                    {formData.expenseDate && (
                      <Button
                        size="md"
                        className="px-6 py-3 text-xs bg-gradient-to-r from-red-200 to-red-300 text-red-700 border-2 border-red-300 font-medium rounded-lg hover:shadow-md transition-all duration-200"
                        onClick={() => handleInputChange('expenseDate', '')}
                        style={{ 
                          minWidth: '100px',
                          height: '40px',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        <span className="inline-block">Clear</span>
                      </Button>
                    )}
                  </div>          {errors.expenseDate && (
            <Typography variant="small" color="red" className="mt-1">
              {errors.expenseDate}
            </Typography>
          )}
          
          {formData.expenseDate && (
            <Typography variant="small" className="mt-1 text-gray-500">
              Selected: {new Date(formData.expenseDate).toLocaleString('en-US', {
                timeZone: 'Asia/Kolkata',
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
              })}
            </Typography>
          )}
        </div>
      </div>

      {/* Amount and File Upload */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <Typography variant="small" className="mb-2 font-semibold text-gray-700">
            Expense Amount *
          </Typography>
          <Input
            type="number"
            step="0.01"
            min="0"
            value={formData.originalAmount}
            onChange={(e) => handleInputChange('originalAmount', e.target.value)}
            placeholder="Enter amount"
            error={!!errors.originalAmount}
          />
          {errors.originalAmount && (
            <Typography variant="small" color="red" className="mt-1">
              {errors.originalAmount}
            </Typography>
          )}
        </div>

        <div>
          <Typography variant="small" className="mb-2 font-semibold text-gray-700">
            Upload Receipt
          </Typography>
          {!formData.uploadedFile ? (
            <label className="block border-2 border-dashed border-gray-300 rounded-lg p-4 text-center cursor-pointer hover:border-blue-400 transition-colors">
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={handleFileUpload}
                className="hidden"
              />
              <div className="text-gray-500 text-sm">
                Click to upload or drag file here
                <br />
                <span className="text-xs">Max 5MB. JPG, PNG, PDF allowed</span>
              </div>
            </label>
          ) : (
            <div className="border border-gray-300 rounded-lg p-3 bg-gray-50">
              <div className="flex justify-between items-center">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {formData.uploadedFile.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {(formData.uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <Button
                  size="md"
                  className="ml-2 flex-shrink-0 px-6 py-3 text-xs bg-gradient-to-r from-red-200 to-red-300 text-red-700 border-2 border-red-300 font-medium rounded-lg hover:shadow-md transition-all duration-200"
                  onClick={removeFile}
                  style={{ 
                    minWidth: '100px',
                    height: '40px',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <span className="inline-block">Remove</span>
                </Button>
              </div>
            </div>
          )}
          {errors.uploadedFile && (
            <Typography variant="small" color="red" className="mt-1">
              {errors.uploadedFile}
            </Typography>
          )}
        </div>
      </div>

      {/* Remarks */}
      <div>
        <Typography variant="small" className="mb-2 font-semibold text-gray-700">
          Remarks
        </Typography>
        <Textarea
          value={formData.remarks}
          onChange={(e) => handleInputChange('remarks', e.target.value)}
          placeholder="Enter any additional remarks..."
          rows={4}
          maxLength={500}
        />
        <Typography variant="small" className="text-gray-500 mt-1">
          {formData.remarks.length}/500 characters
        </Typography>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end gap-3 pt-4">
        <Button
          size="md"
          className="px-6 py-3 text-xs bg-gradient-to-r from-purple-200 to-purple-300 text-purple-700 border-2 border-purple-300 font-medium rounded-lg hover:shadow-md transition-all duration-200"
          onClick={onCancel}
          disabled={loading}
          style={{ 
            minWidth: '120px',
            height: '40px',
            whiteSpace: 'nowrap'
          }}
        >
          <span className="inline-block">Cancel</span>
        </Button>
        <Button
          size="md"
          className="px-6 py-3 text-xs bg-gradient-to-r from-purple-200 to-purple-300 text-purple-700 border-2 border-purple-300 font-medium rounded-lg hover:shadow-md transition-all duration-200"
          onClick={resetForm}
          disabled={loading}
          style={{ 
            minWidth: '120px',
            height: '40px',
            whiteSpace: 'nowrap'
          }}
        >
          <span className="inline-block">Reset</span>
        </Button>
        <Button
          type="submit"
          size="md"
          className="flex items-center justify-center gap-2 px-6 py-3 text-xs bg-gradient-to-r from-purple-400 to-purple-500 text-white font-medium rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
          disabled={loading || (formData.vehicleNumber && !vehicleDriverAssignments[formData.vehicleNumber])}
          style={{ 
            backgroundColor: 'rgb(125, 0, 255)',
            minWidth: '160px',
            height: '40px',
            whiteSpace: 'nowrap'
          }}
        >
          {loading && <LoadingSpinner size="sm" />}
          <span className="inline-block">{initialData ? 'Update Expense' : 'Add Expense'}</span>
        </Button>
      </div>
    </form>
  );
};

export default ExpenseForm;

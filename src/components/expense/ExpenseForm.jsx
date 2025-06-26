import React, { useState, useCallback } from 'react';
import {
  Typography,
  Button,
  Input,
  Select,
  Option,
  Textarea,
  Alert,
} from '@material-tailwind/react';
import { EXPENSE_TYPES, validateExpenseForm, validateFile } from '../../utils/expenseUtils';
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
    expenseDate: initialData?.expenseDate || '',
    originalAmount: initialData?.originalAmount || '',
    remarks: initialData?.remarks || '',
    uploadedFile: null,
  });

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);

  const handleInputChange = useCallback((name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  }, [errors]);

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
    
    // Validate form
    const validation = validateExpenseForm(formData);
    
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    // Clear errors
    setErrors({});

    // Create FormData for submission
    const submitData = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      if (key === 'uploadedFile' && value) {
        submitData.append('receiptFile', value);
      } else if (value !== null && value !== '') {
        submitData.append(key, value);
      }
    });

    // Add metadata
    submitData.append('createdBy', 'Admin'); // This should come from auth context

    try {
      const result = await onSubmit(submitData);
      if (result && !result.success) {
        setSubmitError(result.error);
      }
    } catch (error) {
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
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <Typography variant="small" className="mb-2 font-semibold text-gray-700">
            Select Vehicle *
          </Typography>
          <Select
            value={formData.vehicleNumber}
            onChange={(value) => handleInputChange('vehicleNumber', value)}
            label="Select Vehicle"
            error={!!errors.vehicleNumber}
          >
            {vehicles.map((vehicle, index) => (
              <Option key={index} value={vehicle.vehicleNumber}>
                {vehicle.vehicleNumber}
              </Option>
            ))}
          </Select>
          {errors.vehicleNumber && (
            <Typography variant="small" color="red" className="mt-1">
              {errors.vehicleNumber}
            </Typography>
          )}
        </div>        <div>
          <Typography variant="small" className="mb-2 font-semibold text-gray-700">
            Driver Name *
          </Typography>
          {drivers.length > 0 ? (
            <Select
              value={formData.driverName}
              onChange={(value) => handleInputChange('driverName', value)}
              label="Select Driver"
              error={!!errors.driverName}
            >
              {drivers.map((driver, index) => (
                <Option 
                  key={index} 
                  value={driver.name || driver.driverName || `Driver ${driver.id}`}
                >
                  {driver.name || driver.driverName || `Driver ${driver.id}`}
                </Option>
              ))}
            </Select>
          ) : (
            <Input
              value={formData.driverName}
              onChange={(e) => handleInputChange('driverName', e.target.value)}
              label="Enter Driver Name"
              error={!!errors.driverName}
              placeholder="Enter driver name"
            />
          )}
          {errors.driverName && (
            <Typography variant="small" color="red" className="mt-1">
              {errors.driverName}
            </Typography>
          )}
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
        </div>

        <div>
          <Typography variant="small" className="mb-2 font-semibold text-gray-700">
            Expense Date *
          </Typography>
          <Input
            type="date"
            value={formData.expenseDate}
            onChange={(e) => handleInputChange('expenseDate', e.target.value)}
            error={!!errors.expenseDate}
            max={new Date().toISOString().split('T')[0]} // Prevent future dates
          />
          {errors.expenseDate && (
            <Typography variant="small" color="red" className="mt-1">
              {errors.expenseDate}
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
                  size="sm"
                  variant="text"
                  color="red"
                  onClick={removeFile}
                  className="ml-2 flex-shrink-0"
                >
                  Remove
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
          variant="outlined"
          color="gray"
          onClick={onCancel}
          disabled={loading}
        >
          Cancel
        </Button>
        <Button
          variant="outlined"
          onClick={resetForm}
          disabled={loading}
        >
          Reset
        </Button>
        <Button
          type="submit"
          color="blue"
          disabled={loading}
          className="flex items-center gap-2"
        >
          {loading && <LoadingSpinner size="sm" />}
          {initialData ? 'Update Expense' : 'Add Expense'}
        </Button>
      </div>
    </form>
  );
};

export default ExpenseForm;

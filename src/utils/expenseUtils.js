// Expense type configurations
export const EXPENSE_TYPES = [
  { value: "maintenance", label: "Maintenance", category: "vehicle_maintenance" },
  { value: "repair", label: "Repair", category: "vehicle_maintenance" },
  { value: "service", label: "Service", category: "vehicle_maintenance" },
  { value: "toll", label: "Toll tax or Green Tax", category: "operational" },
  { value: "fuel", label: "CNG or Diesel", category: "vehicle_maintenance" },
  { value: "labour", label: "Labour Charges", category: "driver_expense" },
  { value: "conveyance", label: "Conveyance", category: "driver_expense" },
  { value: "fine", label: "Police Challan", category: "operational" },
  { value: "pass", label: "Monthly Entry Pass", category: "operational" },
  { value: "insurance", label: "Insurance", category: "vehicle_maintenance" },
  { value: "food", label: "Food", category: "driver_expense" },
  { value: "salary", label: "Salary", category: "driver_expense" },
  { value: "parking", label: "Parking", category: "operational" },
  { value: "advance", label: "Advance Payment", category: "driver_expense" },
  { value: "tyre", label: "Tyre", category: "vehicle_maintenance" },
];

// Status configurations
export const EXPENSE_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  PARTIALLY_APPROVED: 'partially_approved',
};

export const STATUS_LABELS = {
  [EXPENSE_STATUS.PENDING]: 'Pending',
  [EXPENSE_STATUS.APPROVED]: 'Approved',
  [EXPENSE_STATUS.REJECTED]: 'Rejected',
  [EXPENSE_STATUS.PARTIALLY_APPROVED]: 'Partially Approved',
};

// File upload constraints
export const FILE_UPLOAD = {
  MAX_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'],
  ALLOWED_EXTENSIONS: ['.jpg', '.jpeg', '.png', '.pdf'],
};

// Pagination defaults
export const PAGINATION_DEFAULTS = {
  PAGE: 1,
  LIMIT: 10,
  LIMIT_OPTIONS: [10, 25, 50, 100],
};

// Helper functions
export const formatCurrency = (amount, currency = '₹') => {
  if (typeof amount !== 'number') return '-';
  return `${currency}${amount.toFixed(2)}`;
};

export const formatDate = (date, options = {}) => {
  if (!date) return '-';
  
  const defaultOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  };
  
  return new Date(date).toLocaleDateString('en-IN', { ...defaultOptions, ...options });
};

export const formatDateTime = (date) => {
  if (!date) return '-';
  
  const dateObj = new Date(date);
  if (isNaN(dateObj.getTime())) return 'Invalid Date';
  
  // Format with IST timezone - properly handle UTC to IST conversion
  return dateObj.toLocaleString('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).replace(/,/g, '');
};

export const getExpenseTypeLabel = (value) => {
  const type = EXPENSE_TYPES.find(t => t.value === value);
  return type ? type.label : value;
};

export const getExpenseCategory = (expenseType) => {
  const type = EXPENSE_TYPES.find(t => t.value === expenseType);
  return type ? type.category : 'administrative';
};

export const validateFile = (file) => {
  const errors = [];
  
  if (!file) {
    return { isValid: true, errors: [] };
  }
  
  if (file.size > FILE_UPLOAD.MAX_SIZE) {
    errors.push(`File size must be less than ${FILE_UPLOAD.MAX_SIZE / 1024 / 1024}MB`);
  }
  
  if (!FILE_UPLOAD.ALLOWED_TYPES.includes(file.type)) {
    errors.push(`File type not allowed. Allowed types: ${FILE_UPLOAD.ALLOWED_EXTENSIONS.join(', ')}`);
  }
  
  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateExpenseForm = (formData) => {
  const errors = {};
  
  if (!formData.vehicleNumber?.trim()) {
    errors.vehicleNumber = 'Vehicle is required';
  }
  
  if (!formData.driverName?.trim()) {
    errors.driverName = 'Driver is required';
  }
  
  if (!formData.expenseType?.trim()) {
    errors.expenseType = 'Expense type is required';
  }
  
  if (!formData.expenseDate) {
    errors.expenseDate = 'Expense date is required';
  } else if (new Date(formData.expenseDate) > new Date()) {
    errors.expenseDate = 'Expense date cannot be in the future';
  }
  
  if (!formData.originalAmount) {
    errors.originalAmount = 'Amount is required';
  } else if (parseFloat(formData.originalAmount) <= 0) {
    errors.originalAmount = 'Amount must be greater than 0';
  }
  
  if (formData.uploadedFile) {
    const fileValidation = validateFile(formData.uploadedFile);
    if (!fileValidation.isValid) {
      errors.uploadedFile = fileValidation.errors.join(', ');
    }
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const getStatusColor = (status) => {
  const colors = {
    [EXPENSE_STATUS.PENDING]: 'yellow',
    [EXPENSE_STATUS.APPROVED]: 'green',
    [EXPENSE_STATUS.REJECTED]: 'red',
    [EXPENSE_STATUS.PARTIALLY_APPROVED]: 'amber',
  };
  
  return colors[status] || 'gray';
};

export const calculateSavings = (originalAmount, approvedAmount) => {
  const savings = originalAmount - approvedAmount;
  return {
    amount: savings,
    percentage: originalAmount > 0 ? (savings / originalAmount) * 100 : 0,
    isSaving: savings > 0,
    isLoss: savings < 0,
  };
};

export const groupExpensesByCategory = (expenses) => {
  return expenses.reduce((groups, expense) => {
    const category = getExpenseCategory(expense.expenseType);
    if (!groups[category]) {
      groups[category] = [];
    }
    groups[category].push(expense);
    return groups;
  }, {});
};

export const getFinancialYear = (date = new Date()) => {
  const year = date.getFullYear();
  const month = date.getMonth();
  
  // Financial year starts from April (month 3 in 0-indexed)
  if (month >= 3) {
    return `${year}-${year + 1}`;
  } else {
    return `${year - 1}-${year}`;
  }
};

export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

export const downloadAsCSV = (data, filename) => {
  if (!data || data.length === 0) return;
  
  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        // Escape values that contain commas or quotes
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      }).join(',')
    )
  ].join('\n');
  
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const clearStatusFilter = (currentFilters) => {
  const { status, ...otherFilters } = currentFilters;
  return otherFilters;
};

export const setStatusFilter = (currentFilters, statusValue) => {
  if (!statusValue || statusValue === "") {
    return clearStatusFilter(currentFilters);
  }
  return { ...currentFilters, status: statusValue };
};

// Helper functions for displaying expense data
export const getVehicleNumber = (expense) => {
  // Handle different data structures
  if (expense.vehicleNumber) return expense.vehicleNumber;
  if (expense.vehicleData?.vehicleNumber) return expense.vehicleData.vehicleNumber;
  if (expense.vehicle?.vehicleNumber) return expense.vehicle.vehicleNumber;
  return '-';
};

export const getDriverName = (expense) => {
  // Handle different data structures
  if (expense.driverName) return expense.driverName;
  if (expense.driverData?.driverName) return expense.driverData.driverName;
  if (expense.driver?.driverName) return expense.driver.driverName;
  return '-';
};

export const getDriverMobile = (expense) => {
  // Handle different data structures
  if (expense.driverMobile) return expense.driverMobile;
  if (expense.driverData?.mobile) return expense.driverData.mobile;
  if (expense.driver?.mobile) return expense.driver.mobile;
  return '-';
};

export const getCurrentDateTime = () => {
  // Always return current IST time regardless of user's system timezone
  const now = new Date();
  
  // Convert current UTC time to IST
  const istTime = new Date(now.getTime() + (5.5 * 60 * 60 * 1000)); // Add IST offset
  
  const year = istTime.getUTCFullYear();
  const month = String(istTime.getUTCMonth() + 1).padStart(2, '0');
  const day = String(istTime.getUTCDate()).padStart(2, '0');
  const hours = String(istTime.getUTCHours()).padStart(2, '0');
  const minutes = String(istTime.getUTCMinutes()).padStart(2, '0');
  
  const istDateTime = `${year}-${month}-${day}T${hours}:${minutes}`;
  console.log('getCurrentDateTime: Current IST time:', istDateTime, '| UTC time:', now.toISOString());
  
  return istDateTime;
};

export const formatDateTimeForForm = (date) => {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

export const getDurationDifference = (start, end) => {
  if (!start || !end) return '-';

  const startTime = new Date(start);
  const endTime = new Date(end);
  
  // Validate dates
  if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
    return 'Invalid Date';
  }
  
  const diffMs = endTime - startTime;

  if (diffMs < 0) return 'Invalid Duration';

  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) return `${diffDays} day${diffDays > 1 ? 's' : ''}`;
  if (diffHours > 0) return `${diffHours} hour${diffHours > 1 ? 's' : ''}`;
  if (diffMins > 0) return `${diffMins} min${diffMins > 1 ? 's' : ''}`;
  return 'Just now';
};

export const formatStatsForDisplay = (stats) => {
  return {
    total: stats.total || 0,
    pending: stats.pending || 0,
    approved: stats.approved || 0,
    rejected: stats.rejected || 0,
    partially_approved: stats.partially_approved || 0,
    totalOriginalAmount: stats.totalOriginalAmount || 0,
    totalApprovedAmount: stats.totalApprovedAmount || 0,
    totalPendingAmount: stats.totalPendingAmount || 0,
    totalRejectedAmount: stats.totalRejectedAmount || 0,
    totalSavings: stats.totalSavings || 0,
  };
};

// Format payment ID for display or filename purposes
export const formatPaymentId = (paymentId, purpose = 'display') => {
  if (!paymentId) return 'N/A';
  
  if (purpose === 'filename') {
    // Replace special characters for safe filename
    return paymentId.replace(/[\/\\:*?"<>|]/g, '_');
  }
  
  return paymentId;
};

// Validate payment ID format (FTPL/YY-YY/NNNNN)
export const validatePaymentIdFormat = (paymentId) => {
  if (!paymentId) return false;
  
  const pattern = /^FTPL\/\d{2}-\d{2}\/\d{5}$/;
  return pattern.test(paymentId);
};
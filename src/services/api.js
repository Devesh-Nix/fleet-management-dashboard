// API base configuration
const API_BASE_URL = 'https://api.veyza.in/veyza-api/v0';

// Generic API request function
const apiRequest = async (endpoint, options = {}) => {
  const config = {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || `HTTP error! status: ${response.status}`);
    }
    
    return data;
  } catch (error) {
    console.error(`API request failed for ${endpoint}:`, error);
    throw error;
  }
};

// Expense API service
export const expenseAPI = {
  // Create new expense
  createExpense: async (formData) => {
    return apiRequest('/expense/create', {
      method: 'POST',
      body: formData, // FormData object for file upload
      headers: {}, // Remove Content-Type for FormData
    });
  },

  // Get all expenses with filters
  getExpenses: async (filters = {}) => {
    const queryParams = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.append(key, value);
      }
    });

    const queryString = queryParams.toString();
    const endpoint = `/expense/list${queryString ? `?${queryString}` : ''}`;
    
    return apiRequest(endpoint);
  },

  // Get expense statistics
  getExpenseStats: async (filters = {}) => {
    const queryParams = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.append(key, value);
      }
    });

    const queryString = queryParams.toString();
    const endpoint = `/expense/stats${queryString ? `?${queryString}` : ''}`;
    
    return apiRequest(endpoint);
  },

  // Update expense status
  updateExpenseStatus: async (expenseId, statusData) => {
    return apiRequest(`/expense/${expenseId}/status`, {
      method: 'PATCH',
      body: JSON.stringify(statusData),
    });
  },

  // Get single expense
  getExpenseById: async (expenseId) => {
    return apiRequest(`/expense/${expenseId}`);
  },

  // Delete expense
  deleteExpense: async (expenseId) => {
    return apiRequest(`/expense/${expenseId}`, {
      method: 'DELETE',
    });
  },

  // Get monthly report
  getMonthlyReport: async (year, vehicleNumber = null) => {
    const queryParams = new URLSearchParams();
    if (year) queryParams.append('year', year);
    if (vehicleNumber) queryParams.append('vehicleNumber', vehicleNumber);
    
    const queryString = queryParams.toString();
    const endpoint = `/expense/monthly-report${queryString ? `?${queryString}` : ''}`;
    
    return apiRequest(endpoint);
  },

  // Get expense file URL
  getExpenseFileUrl: (expenseId) => {
    return `${API_BASE_URL}/expense/${expenseId}/file`;
  },
};

// Vehicle API service
export const vehicleAPI = {
  getLiveLocation: async () => {
    return apiRequest('/get-live-location');
  },
};

// Driver API service
export const driverAPI = {
  getAllDrivers: async () => {
    return apiRequest('/driver/all-locations');
  },
};

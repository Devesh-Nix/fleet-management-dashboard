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
    
    // Check if response is ok before trying to parse JSON
    if (!response.ok) {
      // Try to get error message from response
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
      } catch (parseError) {
        // If JSON parsing fails, use the status error
      }
      throw new Error(errorMessage);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    // Handle network errors or JSON parsing errors
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error: Unable to connect to server. Please check your internet connection.');
    }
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

// API base configuration
const API_BASE_URL = 'https://api.veyza.in/veyza-api/v0';

// Generic API request function
const apiRequest = async (endpoint, options = {}) => {
  // Get auth token from localStorage
  const token = localStorage.getItem('authToken');
  // const accountID = localStorage.getItem('accountId');
  
  const config = {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  };

  // Remove Content-Type for FormData requests to let browser set it
  if (options.body instanceof FormData) {
    delete config.headers['Content-Type'];
  }

  console.log(`🌐 API Request: ${config.method} ${API_BASE_URL}${endpoint}`);
  console.log('📝 Request config:', {
    method: config.method,
    headers: config.headers,
    bodyType: config.body ? config.body.constructor.name : 'none'
  });

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    
    console.log(`📡 Response status: ${response.status} ${response.statusText}`);
    console.log('📋 Response headers:', Object.fromEntries(response.headers.entries()));
    
    // Check if response is ok before trying to parse JSON
    if (!response.ok) {
      // Try to get error message from response
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
        console.error('❌ API Error Response:', errorData);
      } catch (parseError) {
        // If JSON parsing fails, try to get text
        try {
          const errorText = await response.text();
          console.error('❌ API Error Text:', errorText);
          errorMessage = errorText || errorMessage;
        } catch (textError) {
          console.error('❌ Could not parse error response');
        }
      }
      throw new Error(errorMessage);
    }

    const data = await response.json();
    console.log('✅ API Success Response:', data);
    return data;
  } catch (error) {
    // Handle network errors or JSON parsing errors
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      const networkError = 'Network error: Unable to connect to server. Please check your internet connection.';
      console.error('🌐 Network Error:', networkError);
      throw new Error(networkError);
    }
    console.error(`💥 API request failed for ${endpoint}:`, error);
    throw error;
  }
};

// Expense API service
export const expenseAPI = {
  // Create new expense
  createExpense: async (formData) => {
    console.log('💰 API Service: Creating expense...');
    
    // Debug FormData contents
    console.log('📦 API Service: FormData entries being sent:');
    const entries = Array.from(formData.entries());
    entries.forEach(([key, value]) => {
      if (value instanceof File) {
        console.log(`  📄 ${key}: File(${value.name}, ${value.size} bytes, ${value.type})`);
      } else {
        console.log(`  📝 ${key}:`, value);
      }
    });
    
    console.log(`📊 Total entries: ${entries.length}`);
    
    // Verify required fields are present
    const requiredFields = ['driver', 'expenseType', 'expenseDate', 'originalAmount', 'createdBy'];
    const presentFields = entries.map(([key]) => key);
    const missingFields = requiredFields.filter(field => !presentFields.includes(field));
    
    if (missingFields.length > 0) {
      console.error('❌ Missing required fields in FormData:', missingFields);
    } else {
      console.log('✅ All required fields present in FormData');
    }
    
    return apiRequest('/expense/create', {
      method: 'POST',
      body: formData, // FormData object for file upload
      headers: {
        ...(localStorage.getItem('authToken') && {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        })
      }, // Remove Content-Type for FormData to let browser set it
      credentials: 'include',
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
    
    return apiRequest(endpoint, {
      headers: {
        ...(localStorage.getItem('authToken') && {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        })
      },
      credentials: 'include',
    });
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
  
  getAllVehicleNumbers: async () => {
    return apiRequest('/test-vehicle-numbers');
  },
  
  getAllVehicles: async () => {
    const token = localStorage.getItem('authToken');
    return apiRequest('/vehicles', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
  },
};

// Driver API service
export const driverAPI = {
  getAllDrivers: async () => {
    return apiRequest('/driver/all-locations');
  },
};

// Attendance API service
export const attendanceAPI = {
  getAllDriverAttendance: async () => {
    return apiRequest('/attendance/all');
  },
  
  recordAttendance: async (mobile, lat, lng) => {
    return apiRequest('/driver/attendance', {
      method: 'POST',
      body: JSON.stringify({
        mobile,
        lat,
        lng
      })
    });
  },
  
  getDriverAttendance: async (mobile) => {
    return apiRequest(`/driver/${mobile}/attendance`);
  },
};

// Subscription Payments API
export const subscriptionPaymentAPI = {
  // Create a new subscription payment
  createPayment: async (paymentData) => {
    return apiRequest('/subscription-payments/create', {
      method: 'POST',
      body: JSON.stringify(paymentData)
    });
  },

  // Get payment history for an account
  getPaymentHistory: async (accountId, params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/subscription-payments/history/${accountId}`);
  },
//comment
  // Get all payments (admin view)
  getAllPayments: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/subscription-payments/all${query ? '?' + query : ''}`);
  },

  // Update payment status (approve/reject)
  updatePaymentStatus: async (paymentId, statusData) => {
    return apiRequest(`/subscription-payments/status/${paymentId}`, {
      method: 'PUT',
      body: JSON.stringify(statusData)
    });
  },

  // Get vehicle subscriptions for an account
  getVehicleSubscriptions: async (accountId) => {
    return apiRequest(`/subscription-payments/subscriptions/${accountId}`);
  },

  // Get payment details by ID
  getPaymentById: async (paymentId) => {
    return apiRequest(`/subscription-payments/payment/${paymentId}`);
  },

  // Get payment analytics
  getPaymentAnalytics: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/subscription-payments/analytics${query ? '?' + query : ''}`);
  },

  // Upload transaction image
  uploadTransactionImage: async (paymentId, imageData) => {
    return apiRequest(`/subscription-payments/upload/${paymentId}`, {
      method: 'POST',
      body: JSON.stringify(imageData)
    });
  },

  // Update payment with image details
  updatePaymentImage: async (paymentId, imageDetails) => {
    return apiRequest(`/subscription-payments/image/${paymentId}`, {
      method: 'PUT',
      body: JSON.stringify(imageDetails)
    });
  }
};

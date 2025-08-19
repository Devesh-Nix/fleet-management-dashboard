// src/pages/Subscription.jsx
import React, { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardBody,
  Tabs,
  TabsHeader,
  TabsBody,
  Tab,
  TabPanel,
  Typography,
  Button,
  Input,
  Select,
  Option,
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
  IconButton,
} from "@material-tailwind/react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { vehicleAPI, subscriptionPaymentAPI, accountAPI } from "../services/api";
import { generateReceipt } from "../utils/receiptGenerator";

// Constants
const PLAN_DURATION = {
  monthly: 1,
  "semi-annual": 6,
  annual: 12,
};

const DAYS_LEFT_THRESHOLDS = {
  CRITICAL: 15,
  WARNING: 30,
};

export default function Subscription() {
  // Use localStorage to persist tab
  const getInitialTab = () => localStorage.getItem("subscriptionActiveTab") || "order-subscription";
  const [activeTab, setActiveTab] = useState(getInitialTab());

  // Save tab to localStorage on change
  useEffect(() => {
    localStorage.setItem("subscriptionActiveTab", activeTab);
  }, [activeTab]);

  const token = localStorage.getItem("authToken");
  const accountID = localStorage.getItem("accountId");
  const accountData = JSON.parse(localStorage.getItem("accountData"));
  // State management
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedVehicles, setSelectedVehicles] = useState([]);
  
  // Payment flow states
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [isPaymentMode, setIsPaymentMode] = useState(false);
  const [showVehicleDropdown, setShowVehicleDropdown] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [completedTransactionId, setCompletedTransactionId] = useState('');
  // const [accountData, setAccountData] = useState(null);
  const [orderDetails, setOrderDetails] = useState({
    selectedVehicles: [],
    plan: 'Monthly',
    pricePerVehicle: 200, // Default price, will be updated from account
    gstRate: 0.18,
    totalAmount: 0,
    totalWithGst: 0
  });
  
  // Dynamic pricing state
  const [subscriptionPricing, setSubscriptionPricing] = useState({
    pricePerVehicle: 200, // Default fallback
    plan: 'Monthly'
  });
  const [paymentData, setPaymentData] = useState({
    paymentMethod: 'UPI',
    transactionId: '',
    notes: '',
    transactionImage: null
  });

  // New state for subscription data
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [vehicleSubscriptions, setVehicleSubscriptions] = useState([]);
  const [subscriptionPlanInfo, setSubscriptionPlanInfo] = useState({
    plan: 'Monthly',
    daysPerPayment: 30
  });
  const [loadingPayments, setLoadingPayments] = useState(false);

  // Pagination and search states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Generate QR code URL for UPI payment
  const upiAmount = orderDetails.totalWithGst ? Number(orderDetails.totalWithGst).toFixed(2) : "";
  const upiString = `upi://pay?pa=fleetmindtech@idfcbank&pn=FLEETMIND TECHNOLOGIES PRIVATE LIMITED&am=${upiAmount}&cu=INR&tn=Veyza Subscription Payment`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiString)}`;

  // Merge vehicles with subscription data for display
  const getMergedVehicleData = useCallback(() => {
    if (!vehicles.length) return [];
    
    return vehicles.map(vehicle => {
      // Find subscription data for this vehicle
      const subscription = vehicleSubscriptions.find(sub => 
        sub.vehicle_id === vehicle._id || sub.vehicle_number === vehicle.vehicleNumber
      );
      
      if (subscription) {
        // Vehicle has active subscription
        return {
          ...vehicle,
          ...subscription,
          hasSubscription: true,
          subscription_status: subscription.is_active ? 'Active' : 'Expired'
        };
      } else {
        // Vehicle without subscription
        return {
          ...vehicle,
          hasSubscription: false,
          subscription_status: 'Not Subscribed',
          plan_type: 'None',
          subscription_start_date: null,
          subscription_end_date: null,
          days_remaining: 0,
          is_active: false,
          approved_payments_count: 0
        };
      }
    });
  }, [vehicles, vehicleSubscriptions]);

  // Computed values
  // const displayedVehicles = vehicles; // Show all vehicles
  // const isAllSelected =
  //   displayedVehicles.length > 0 &&
  //   displayedVehicles.every((v) => selectedVehicles.includes(v._id));
  // const isIndeterminate = selectedVehicles.length > 0 && !isAllSelected;

  // Filter and search vehicles
  const getFilteredVehicleData = useCallback(() => {
    const mergedData = getMergedVehicleData();
    
    // Apply search filter
    let filteredData = mergedData.filter(vehicle => {
      const vehicleNumber = (vehicle.vehicleNumber || vehicle.vehicle_number || "").toLowerCase();
      const make = (vehicle.make || "").toLowerCase();
      const model = (vehicle.model || "").toLowerCase();
      const searchTerm = searchQuery.toLowerCase();
      
      return vehicleNumber.includes(searchTerm) || 
             make.includes(searchTerm) || 
             model.includes(searchTerm);
    });

    // Apply status filter
    if (statusFilter !== "all") {
      filteredData = filteredData.filter(vehicle => {
        switch (statusFilter) {
          case "subscribed":
            return vehicle.hasSubscription && vehicle.is_active;
          case "expired":
            return vehicle.hasSubscription && !vehicle.is_active;
          case "not-subscribed":
            return !vehicle.hasSubscription;
          default:
            return true;
        }
      });
    }

    return filteredData;
  }, [getMergedVehicleData, searchQuery, statusFilter]);

  // Pagination logic
  const filteredVehicles = getFilteredVehicleData();
  const totalPages = Math.ceil(filteredVehicles.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentVehicles = filteredVehicles.slice(startIndex, endIndex);

  // Reset to first page when search or filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter]);

  // Fetch vehicles function (moved outside useEffect for reusability)
  const fetchVehicles = async () => {
    try {
      setLoading(true);
      const data = await vehicleAPI.getAllVehicles();
      console.log(data);
      setVehicles(Array.isArray(data) ? data : data.data || []);
      setError("");
    } catch (err) {
      setError(err.message || "Failed to fetch vehicles");
    } finally {
      setLoading(false);
    }
  };

  // Fetch vehicles on component mount
  useEffect(() => {
    fetchVehicles();
  }, []);

  // Fetch account data on component mount
  // useEffect(() => {
  //   const fetchAccountData = async () => {
  //     try {
  //       const token = localStorage.getItem("authToken");
  //       if (!token) return;

  //       // Decode JWT token to get user info
  //       const payload = JSON.parse(atob(token.split('.')[1]));
  //       const userId = payload.userId;
  //       const accountId = payload.accountId;

  //       // Fetch account details from backend
  //       const response = await fetch(`https://api.veyza.in/veyza-api/v0/account/account-details/${accountId}`, {
  //         headers: {
  //           'Authorization': `Bearer ${token}`,
  //           'Content-Type': 'application/json'
  //         }
  //       });

  //       if (response.ok) {
  //         const account = await response.json();
  //         console.log('✅ Account data fetched successfully:', account);
  //         setAccountData({
  //           _id: accountId,
  //           accountName: account.account_name || "Unknown Company",
  //           contactEmail: account.primary_contact_email || "N/A",
  //           contactPhone: account.primary_contact_phone || "N/A",
  //           address: `${account.address || "Address not provided"}`,
  //           accountType: account.account_type || "Standard"
  //         });
  //       } else {
  //         // Fallback to mock data if API fails
  //         console.warn("Failed to fetch account data, using fallback. Status:", response.status);
  //         setAccountData({
  //           _id: "demo_account_id",
  //           accountName: "Demo Company Ltd",
  //           contactEmail: "admin@democompany.com", 
  //           contactPhone: "+91 9876543210",
  //           address: "123 Business Park, Mumbai, India",
  //           accountType: "Standard"
  //         });
  //       }
  //     } catch (err) {
  //       console.error("Failed to fetch account data:", err);
  //       // Fallback to mock data
  //       setAccountData({
  //         _id: "demo_account_id",
  //         accountName: "Demo Company Ltd",
  //         contactEmail: "admin@democompany.com", 
  //         contactPhone: "+91 9876543210",
  //         address: "123 Business Park, Mumbai, India",
  //         accountType: "Standard"
  //       });
  //     }
  //   };

  //   fetchAccountData();
  // }, []);

  // Fetch payment history and vehicle subscriptions
  const fetchPaymentData = async () => {
    console.log('fetchPaymentData called, accountID:', accountID);
    if (!accountID) {
      console.warn('No accountID found, skipping fetchPaymentData');
      return;
    }
    try {
      // setLoadingPayments(true);
      // Fetch payment history
      try {
        const paymentHistoryResponse = await subscriptionPaymentAPI.getPaymentHistory(accountID);
        console.log('paymentHistoryResponse:', paymentHistoryResponse);
        setPaymentHistory(paymentHistoryResponse.data?.payments || []);
      } catch (paymentError) {
        console.warn("Payment history API not available yet:", paymentError.message);
        setPaymentHistory([]); // Set empty array if API not available
      }
      // Fetch vehicle subscriptions
      try {
        const subscriptionsResponse = await subscriptionPaymentAPI.getVehicleSubscriptions(accountID);
        console.log('subscriptionsResponse:', subscriptionsResponse);
        setVehicleSubscriptions(subscriptionsResponse.data?.vehicleSubscriptions || []);
        
        // Update subscription plan info
        if (subscriptionsResponse.data) {
          setSubscriptionPlanInfo({
            plan: subscriptionsResponse.data.subscriptionPlan || 'Monthly',
            daysPerPayment: subscriptionsResponse.data.daysPerPayment || 30
          });
        }
      } catch (subscriptionError) {
        console.warn("Vehicle subscriptions API not available yet:", subscriptionError.message);
        setVehicleSubscriptions([]); // Set empty array if API not available
      }
    } catch (error) {
      console.error("Error fetching payment data:", error);
      // Set empty arrays as fallback
      setPaymentHistory([]);
      setVehicleSubscriptions([]);
    } finally {
      setLoadingPayments(false);
    }
  };
//comment
  useEffect(() => {
    fetchPaymentData();
  }, [accountData]);

  // Event handlers
  const handleSelectAll = useCallback((e) => {
    if (e.target.checked) {
      setSelectedVehicles(filteredVehicles.map((v) => v._id));
    } else {
      setSelectedVehicles([]);
    }
  }, [filteredVehicles]);

  const handleSelectVehicle = useCallback((vehicleId) => {
    setSelectedVehicles((prev) =>
      prev.includes(vehicleId)
        ? prev.filter((id) => id !== vehicleId)
        : [...prev, vehicleId]
    );
  }, []);

  // Fetch account pricing on component mount
  const fetchAccountPricing = async () => {
    if (!accountID) {
      console.warn('No accountID found, using default pricing');
      return;
    }
    
    try {
      const response = await accountAPI.getAccountPricing(accountID);
      // console.log('Account pricing fetched:', response);
      
      if (response.success && response.data) {
        setSubscriptionPricing({
          pricePerVehicle: response.data.subscription_price || 200,
          plan: response.data.subscription_plan || 'Monthly'
        });
        
        // Update order details with new pricing
        setOrderDetails(prev => ({
          ...prev,
          pricePerVehicle: response.data.subscription_price || 200
        }));
        
        console.log('✅ Updated pricing to:', response.data.subscription_price || 200);
      }
    } catch (error) {
      console.warn('Failed to fetch account pricing, using defaults:', error);
      // Keep default pricing on error
    }
  };

  useEffect(() => {
    fetchAccountPricing();
  }, [accountID]);

  // Calculate total amount including GST (using dynamic pricing)
  const calculateTotalAmount = (vehicleCount) => {
    const baseAmount = vehicleCount * subscriptionPricing.pricePerVehicle;
    const gstAmount = baseAmount * 0.18; // 18% GST
    const totalWithGst = baseAmount + gstAmount;
    return { baseAmount, gstAmount, totalWithGst };
  };

  // Payment flow handlers
  const handleProceedToPayment = () => {
    const selectedVehicleDetails = vehicles.filter(v => selectedVehicles.includes(v._id));
    const { baseAmount, gstAmount, totalWithGst } = calculateTotalAmount(selectedVehicles.length);

    setOrderDetails({
      selectedVehicles: selectedVehicleDetails,
      plan: subscriptionPricing.plan || 'Monthly',
      pricePerVehicle: subscriptionPricing.pricePerVehicle,
      gstRate: 0.18,
      totalAmount: baseAmount,
      gstAmount: gstAmount,
      totalWithGst: totalWithGst
    });
    
    setShowOrderModal(true);
  };

  const handleCompletePayment = async () => {
    // Validate transaction ID
    if (!paymentData.transactionId.trim()) {
      alert('Please enter a transaction ID or reference number');
      return;
    }
    if (!accountData?._id || selectedVehicles.length === 0) {
      alert('Please select vehicles and ensure account is loaded.');
      return;
    }

    try {
      setShowOrderModal(false);
      setShowVehicleDropdown(false);

      // Prepare vehicles data for API
      const vehiclesPayload = selectedVehicles.map((vehicleId) => {
        const vehicle = vehicles.find((v) => v._id === vehicleId);
        return {
          vehicle_id: vehicle._id,
          vehicle_number: vehicle.vehicleNumber,
          price_per_vehicle: subscriptionPricing.pricePerVehicle
        };
      });

      // Prepare payment payload
      const paymentPayload = {
        account_id: accountID,
        vehicles: vehiclesPayload,
        payment_method: paymentData.paymentMethod || 'UPI',
        transaction_id: paymentData.transactionId,
        notes: paymentData.notes,
        amount: {
          baseAmount: orderDetails.totalAmount,
          gstAmount: orderDetails.gstAmount,
          totalAmount: orderDetails.totalWithGst
        },
        subscription_plan: {
          plan_name: orderDetails.plan,
          billing_cycle: 'Monthly',
          duration_months: 1
        },
        // Include transaction image if uploaded
        ...(paymentData.transactionImage && { transactionImage: paymentData.transactionImage })
        // Note: created_by will be set automatically by the backend from JWT token
      };

      console.log("payload",paymentPayload);

      console.log('🔥 Attempting payment creation with payload:', paymentPayload);

      try {
        // Call backend API to create payment
        const response = await subscriptionPaymentAPI.createPayment(paymentPayload);
        if (response.success) {
          setCompletedTransactionId(paymentData.transactionId);
          setShowSuccessModal(true);
          setSelectedVehicles([]);
          resetPaymentData();
          
          // Refresh data after successful payment
          await Promise.all([
            fetchPaymentData(),
            fetchVehicles()
          ]);
          
          console.log('✅ Payment created successfully:', response);
          return;
        } else {
          throw new Error(response.message || 'Payment creation failed');
        }
      } catch (apiError) {
        console.warn('❌ Subscription payment API failed:', apiError.message);
        
        // Check if it's a 404 (API not deployed)
        if (apiError.message.includes('404') || apiError.message.includes('Not Found')) {
          alert(`⚠️ Payment System Notice:\n\nThe subscription payment API endpoints are not yet deployed to production.\n\nTransaction ID: ${paymentData.transactionId}\nAmount: ₹${orderDetails.totalWithGst}\nVehicles: ${vehiclesPayload.length}\n\nPlease notify the development team to deploy the backend updates.`);
          
          // Store payment details locally for now
          const tempPayment = {
            ...paymentPayload,
            tempId: Date.now(),
            status: 'pending_deployment',
            created_at: new Date().toISOString()
          };
          
          // Store in localStorage for recovery
          const existingPayments = JSON.parse(localStorage.getItem('pendingPayments') || '[]');
          existingPayments.push(tempPayment);
          localStorage.setItem('pendingPayments', JSON.stringify(existingPayments));
          
          setCompletedTransactionId(paymentData.transactionId);
          setShowSuccessModal(true);
          setSelectedVehicles([]);
          resetPaymentData();
          return;
        } else {
          throw apiError;
        }
      }
    } catch (error) {
      console.error('Error creating payment:', error);
      
      // Show different message based on error type
      if (error.message.includes('404') || error.message.includes('Not Found')) {
        alert('Payment system is currently under maintenance. Please try again later or contact support.');
      } else {
        alert('Failed to process payment. Please try again.');
      }
      
      setShowSuccessModal(false);
    }
  };

  const handleDownloadInvoice = async (payment) => {
    try {
      console.log('Downloading invoice for payment:', payment.payment_id);
      
      // Check if accountData is available
      if (!accountData) {
        alert('Account data not available. Please refresh the page and try again.');
        return;
      }
      
      // Transform payment data to match generateReceipt function expected format
      const orderDetails = {
        selectedVehicles: (payment.vehicles || []).map(v => ({
          vehicleNumber: v.vehicle_number || v.vehicleNumber || 'Unknown Vehicle',
          _id: v.vehicle_id || v._id
        })),
        totalAmount: payment.amount?.baseAmount || 0,
        gstAmount: payment.amount?.gstAmount || 0,
        totalWithGst: payment.amount?.totalAmount || 0,
        plan: payment.subscription_plan?.plan_name || 'Monthly',
        pricePerVehicle: payment.vehicles?.[0]?.price_per_vehicle || subscriptionPricing.pricePerVehicle
      };

      const paymentData = {
        payment_id: payment.payment_id, // Ensure payment_id is included
        transactionId: payment.transaction_id,
        paymentMethod: payment.payment_method,
        notes: payment.notes || ''
      };
      
      // Use the receipt generator to create and download invoice
      console.log('Generating receipt with data:', { orderDetails, accountData, paymentData });
      console.log('✅ Payment ID being used for invoice:', paymentData.payment_id);
      
      generateReceipt(orderDetails, accountData, paymentData);
      console.log('Receipt generation completed successfully');
      
    } catch (error) {
      console.error('Error downloading invoice:', error);
      alert('Failed to download invoice. Please try again.');
    }
  };

  const handlePaymentSubmit = () => {
    try {
      // Generate and download receipt
      // const receiptInfo = generateReceipt(orderDetails, accountData, paymentData);
      // console.log("Receipt generated:", receiptInfo);
      
      // Here you would typically process the payment
      // For now, just close the modals and show success
      setIsPaymentMode(false);
      setActiveTab("order-subscription");
      setSelectedVehicles([]);
      resetPaymentData();
      
      // Show success modal with receipt info
      setShowSuccessModal(true);
      
      // Auto-close success modal after 3 seconds (longer to allow PDF download)
      setTimeout(() => {
        setShowSuccessModal(false);
      }, 3000);
      
    } catch (error) {
      console.error("Error generating receipt:", error);
      // Still show success but without receipt
      setShowSuccessModal(true);
      setTimeout(() => {
        setShowSuccessModal(false);
      }, 2000);
    }
  };

  // Helper function to reset payment data
  const resetPaymentData = () => {
    setPaymentData({
      paymentMethod: '',
      transactionId: '',
      notes: '',
      transactionImage: null
    });
  };

  // Handle file upload for transaction image
  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
      if (!validTypes.includes(file.type)) {
        alert('Please upload a valid image file (JPEG, PNG, or GIF)');
        return;
      }
      
      // Validate file size (max 5MB)
      const maxSize = 5 * 1024 * 1024;
      if (file.size > maxSize) {
        alert('File size must be less than 5MB');
        return;
      }
      
      setPaymentData(prev => ({
        ...prev,
        transactionImage: file
      }));
    }
  };

  // Remove uploaded image
  const handleRemoveImage = () => {
    setPaymentData(prev => ({
      ...prev,
      transactionImage: null
    }));
  };

  // Render helpers
  const renderSearchAndFilters = () => (
    <div className="mb-6 space-y-4">
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search Input */}
        <div className="flex-1">
          <Input
            type="text"
            placeholder="Search vehicles by number, make, or model..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full"
            icon={
              <svg className="h-5 w-5 text-blue-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            }
          />
        </div>

        {/* Status Filter */}
        <div className="w-full sm:w-48">
          <Select
            value={statusFilter}
            onChange={(value) => setStatusFilter(value)}
            label="Filter by Status"
          >
            <Option value="all">All Vehicles</Option>
            <Option value="subscribed">Active Subscription</Option>
            <Option value="expired">Expired Subscription</Option>
            <Option value="not-subscribed">Not Subscribed</Option>
          </Select>
        </div>
      </div>

      {/* Results Summary */}
      <div className="flex justify-between items-center text-sm text-blue-gray-600">
        <span>
          Showing {startIndex + 1} to {Math.min(endIndex, filteredVehicles.length)} of {filteredVehicles.length} vehicles
          {searchQuery && ` (filtered from ${vehicles.length} total)`}
        </span>
        {searchQuery && (
          <Button
            variant="text"
            size="md"
            onClick={() => setSearchQuery("")}
            className="px-6 py-3 bg-gradient-to-r from-purple-200 to-purple-300"
            style={{ 
              color: 'rgb(125, 0, 255)',
              minWidth: '120px'
            }}
          >
            Clear Search
          </Button>
        )}
      </div>
    </div>
  );

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const getPageNumbers = () => {
      const pages = [];
      const maxVisiblePages = 5;
      
      if (totalPages <= maxVisiblePages) {
        for (let i = 1; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        if (currentPage <= 3) {
          for (let i = 1; i <= 4; i++) {
            pages.push(i);
          }
          pages.push('...');
          pages.push(totalPages);
        } else if (currentPage >= totalPages - 2) {
          pages.push(1);
          pages.push('...');
          for (let i = totalPages - 3; i <= totalPages; i++) {
            pages.push(i);
          }
        } else {
          pages.push(1);
          pages.push('...');
          for (let i = currentPage - 1; i <= currentPage + 1; i++) {
            pages.push(i);
          }
          pages.push('...');
          pages.push(totalPages);
        }
      }
      
      return pages;
    };

    return (
      <div className="mt-6 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Button
            variant="outlined"
            size="md"
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-200 to-purple-300"
            style={{ 
              borderColor: 'rgb(125, 0, 255)', 
              color: 'rgb(125, 0, 255)',
              minWidth: '120px'
            }}
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Previous
          </Button>

          <div className="flex items-center space-x-1">
            {getPageNumbers().map((page, index) => (
              <Button
                key={index}
                variant={page === currentPage ? "filled" : "text"}
                size="md"
                onClick={() => typeof page === 'number' && setCurrentPage(page)}
                disabled={page === '...'}
                className={`min-w-[40px] px-3 py-3 ${
                  page === '...' 
                    ? "cursor-default" 
                    : page === currentPage
                    ? "bg-gradient-to-r from-purple-400 to-purple-500 text-white"
                    : "bg-gradient-to-r from-purple-200 to-purple-300"
                }`}
                style={{
                  color: page === currentPage ? 'white' : 'rgb(125, 0, 255)',
                  minWidth: '40px'
                }}
              >
                {page}
              </Button>
            ))}
          </div>

          <Button
            variant="outlined"
            size="md"
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-200 to-purple-300"
            style={{ 
              borderColor: 'rgb(125, 0, 255)', 
              color: 'rgb(125, 0, 255)',
              minWidth: '120px'
            }}
          >
            Next
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Button>
        </div>

        <Typography variant="small" className="text-blue-gray-600">
          Page {currentPage} of {totalPages}
        </Typography>
      </div>
    );
  };

  const renderTableHeader = () => (
    <thead>
      <tr className="bg-blue-gray-50">
        <th className="p-2 w-12 text-center border-b border-blue-gray-100">
          <input
            type="checkbox"
            // Checked if all filtered vehicles are selected
            checked={filteredVehicles.length > 0 && filteredVehicles.every((v) => selectedVehicles.includes(v._id))}
            ref={(el) => {
              if (el) {
                const hasSelection = selectedVehicles.length > 0;
                const allSelected = filteredVehicles.length > 0 && filteredVehicles.every((v) => selectedVehicles.includes(v._id));
                el.indeterminate = hasSelection && !allSelected;
              }
            }}
            onChange={handleSelectAll}
            aria-label="Select all vehicles"
            className="rounded"
          />
        </th>
        <th className="p-2 w-32 text-left border-b border-blue-gray-100">
          <Typography variant="small" className="font-semibold text-blue-gray-700">
            Vehicle Number
          </Typography>
        </th>
        <th className="p-2 w-40 text-left border-b border-blue-gray-100">
          <Typography variant="small" className="font-semibold text-blue-gray-700">
            Subscription Plan
          </Typography>
        </th>
        <th className="p-2 w-28 text-left border-b border-blue-gray-100">
          <Typography variant="small" className="font-semibold text-blue-gray-700">
            Date Started
          </Typography>
        </th>
        <th className="p-2 w-28 text-left border-b border-blue-gray-100">
          <Typography variant="small" className="font-semibold text-blue-gray-700">
            Date Expiry
          </Typography>
        </th>
        <th className="p-2 w-20 text-center border-b border-blue-gray-100">
          <Typography variant="small" className="font-semibold text-blue-gray-700">
            Days Left
          </Typography>
        </th>
        <th className="p-2 w-24 text-center border-b border-blue-gray-100">
          <Typography variant="small" className="font-semibold text-blue-gray-700">
            Status
          </Typography>
        </th>
      </tr>
    </thead>
  );

  const renderTableBody = () => {
    if (loading) {
      return (
        <tbody>
          <tr>
            <td colSpan={7} className="p-8 text-center border-b border-blue-gray-100">
              <Typography variant="small" className="text-blue-gray-600">
                Loading vehicles...
              </Typography>
            </td>
          </tr>
        </tbody>
      );
    }

    if (error) {
      return (
        <tbody>
          <tr>
            <td colSpan={7} className="p-8 text-center border-b border-blue-gray-100">
              <Typography variant="small" className="text-red-600">
                Error: {error}
              </Typography>
            </td>
          </tr>
        </tbody>
      );
    }

    // Use merged vehicle data to show all vehicles with their subscription status
    const displayData = currentVehicles;

    if (displayData.length === 0) {
      const message = searchQuery || statusFilter !== "all" 
        ? "No vehicles found matching your search criteria" 
        : "No vehicles found";
      
      return (
        <tbody>
          <tr>
            <td colSpan={7} className="p-8 text-center border-b border-blue-gray-100">
              <Typography variant="small" className="text-blue-gray-600">
                {message}
              </Typography>
              {(searchQuery || statusFilter !== "all") && (
                <Button
                  variant="text"
                  size="md"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                  }}
                  className="mt-2 px-6 py-3 bg-gradient-to-r from-purple-200 to-purple-300"
                  style={{ 
                    color: 'rgb(125, 0, 255)',
                    minWidth: '120px'
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </td>
          </tr>
        </tbody>
      );
    }

    return (
      <tbody>
        {displayData.map((item, index) => {
          // All items now have consistent structure from getMergedVehicleData
          const vehicleNumber = item.vehicleNumber || item.vehicle_number;
          const vehicleId = item._id || item.vehicle_id;
          
              // Calculate days left for subscriptions
              let daysLeft = "N/A";
              let statusColor = "text-blue-gray-500";
              
              if (item.hasSubscription && item.subscription_end_date) {
                if (item.days_remaining !== undefined) {
                  daysLeft = item.days_remaining > 0 ? item.days_remaining : "Expired";
                  if (item.days_remaining <= DAYS_LEFT_THRESHOLDS.CRITICAL) {
                    statusColor = "text-red-600";
                  } else if (item.days_remaining <= DAYS_LEFT_THRESHOLDS.WARNING) {
                    statusColor = "text-yellow-600";
                  } else {
                    statusColor = "text-green-600";
                  }
                }
              }

              // Calculate total extended days from approved payments using dynamic days per payment
              const daysPerPayment = item.days_per_payment || subscriptionPlanInfo.daysPerPayment || 30;
              const extendedDays = (item.approved_payments_count || 0) * daysPerPayment;          return (
            <tr 
              key={vehicleId} 
              className={`${index % 2 === 1 ? "bg-blue-gray-50/50" : ""} hover:bg-blue-gray-50 transition-colors`}
            >
              <td className="p-2 text-center border-b border-blue-gray-100">
                {!item.hasSubscription && (
                  <input
                    type="checkbox"
                    checked={selectedVehicles.includes(vehicleId)}
                    onChange={() => handleSelectVehicle(vehicleId)}
                    aria-label={`Select vehicle ${vehicleNumber}`}
                    className="rounded"
                  />
                )}
                {item.hasSubscription && (
                  <div className={`w-3 h-3 rounded-full ${item.is_active ? 'bg-green-500' : 'bg-red-500'}`} 
                       title={item.is_active ? 'Active' : 'Inactive'} />
                )}
              </td>
              
              <td className="p-2 border-b border-blue-gray-100">
                <Typography variant="small" className="font-medium text-blue-gray-900">
                  {vehicleNumber || "-"}
                </Typography>
                <Typography variant="small" className="text-blue-gray-500 text-xs">
                  {item.make} {item.model}
                </Typography>
              </td>
              
              <td className="p-2 border-b border-blue-gray-100">
                <div className="flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full ${
                    item.hasSubscription && item.is_active ? 'bg-green-500' : 
                    item.hasSubscription && !item.is_active ? 'bg-red-500' : 'bg-gray-400'
                  }`} />
                  <Typography variant="small" className="text-blue-gray-500">
                    {item.plan_type || "Not Subscribed"}
                  </Typography>
                </div>
              </td>
              
              <td className="p-2 border-b border-blue-gray-100">
                <Typography variant="small" className="text-blue-gray-500">
                  {item.subscription_start_date ? new Date(item.subscription_start_date).toLocaleDateString() : "N/A"}
                </Typography>
              </td>
              
              <td className="p-2 border-b border-blue-gray-100">
                <div className="space-y-1">
                  <Typography variant="small" className="text-blue-gray-500">
                    {item.subscription_end_date ? new Date(item.subscription_end_date).toLocaleDateString() : "N/A"}
                  </Typography>
                  {item.hasSubscription && item.approved_payments_count > 0 && (
                    <Typography variant="small" className="text-green-600 text-xs">
                      +{extendedDays} days from {item.approved_payments_count || 0} payments
                    </Typography>
                  )}
                </div>
              </td>
              
              <td className="p-2 text-center border-b border-blue-gray-100">
                <div className="space-y-1">
                  <Typography variant="small" className={`font-medium ${statusColor}`}>
                    {daysLeft}
                  </Typography>
                  {item.hasSubscription && item.approved_payments_count > 0 && (
                    <Typography variant="small" className="text-blue-gray-400 text-xs">
                      (Base + {extendedDays})
                    </Typography>
                  )}
                </div>
              </td>
              
              <td className="p-2 text-center border-b border-blue-gray-100">
                <div className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                  item.hasSubscription && item.is_active ? 'bg-green-100 text-green-800' :
                  item.hasSubscription && !item.is_active ? 'bg-red-100 text-red-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {item.hasSubscription && item.is_active ? 'Active' :
                   item.hasSubscription && !item.is_active ? 'Expired' :
                   'Not Subscribed'}
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    );
  };

  return (
    <div className="p-6">
      {/* System Status Notice */}
      {paymentHistory.length === 0 && !loadingPayments && (
        <div className="mb-6 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <Typography variant="small" className="text-blue-800 font-medium">
                Payment System Information
              </Typography>
              <Typography variant="small" className="text-blue-700 mt-1">
                You can select vehicles and proceed with subscription orders.
              </Typography>
            </div>
          </div>
        </div>
      )}
      
      <Card className="rounded-xl shadow-lg border border-blue-gray-100">
        <CardBody className="p-6">
          <Tabs value={activeTab}>
            <TabsHeader
              className="rounded-lg bg-blue-gray-50 p-1"
              indicatorProps={{
                className: "bg-gradient-to-r from-[#b39ddb] to-[#7e57c2] shadow-md rounded-md",
              }}
            >
              <Tab
                value="order-subscription"
                className="text-blue-gray-700 font-medium"
                onClick={() => setActiveTab("order-subscription")}
              >
                Order Subscription
              </Tab>
              <Tab
                value="payments"
                className="text-blue-gray-700 font-medium"
                onClick={() => setActiveTab("payments")}
              >
                Payments
              </Tab>
              <Tab
                value="payout"
                className="text-blue-gray-700 font-medium"
                onClick={() => setActiveTab("payout")}
              >
                Payout
              </Tab>
            </TabsHeader>
            
            <TabsBody className="mt-6">
              <TabPanel value="order-subscription" className="p-0">
                <Card className="shadow-sm border border-blue-gray-100">
                  <CardBody className="p-6">
                    <Typography variant="h6" className="mb-4 text-blue-gray-900">
                      Vehicle Subscriptions
                    </Typography>
                    
                    {/* Subscription Counter Information Panel */}
                    {vehicleSubscriptions.length > 0 && (
                      <div className="mb-6 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-4">
                        <div className="flex items-center space-x-3 mb-3">
                          <div className="flex-shrink-0">
                            <svg className="h-5 w-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                          </div>
                          <div>
                            <Typography variant="small" className="text-green-800 font-bold">
                              Subscription Status
                            </Typography>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="bg-white rounded-lg p-3 border border-green-200">
                            <Typography variant="small" className="text-green-700 font-medium">
                              Approved Payments
                            </Typography>
                            <Typography variant="h6" className="text-green-800 font-bold">
                              {vehicleSubscriptions[0]?.approved_payments_count || 0}
                            </Typography>
                            <Typography variant="small" className="text-green-600">
                              Total payments approved
                            </Typography>
                          </div>
                          <div className="bg-white rounded-lg p-3 border border-green-200">
                            <Typography variant="small" className="text-green-700 font-medium">
                              Extended Days
                            </Typography>
                            <Typography variant="h6" className="text-green-800 font-bold">
                              {(vehicleSubscriptions[0]?.approved_payments_count || 0) * (subscriptionPlanInfo.daysPerPayment || 30)}
                            </Typography>
                            <Typography variant="small" className="text-green-600">
                              Days ({subscriptionPlanInfo.daysPerPayment || 30} days per {subscriptionPlanInfo.plan || 'Monthly'} payment)
                            </Typography>
                          </div>
                          <div className="bg-white rounded-lg p-3 border border-green-200">
                            <Typography variant="small" className="text-green-700 font-medium">
                              Active Vehicles
                            </Typography>
                            <Typography variant="h6" className="text-green-800 font-bold">
                              {vehicleSubscriptions.filter(v => v.is_active).length}/{vehicleSubscriptions.length}
                            </Typography>
                            <Typography variant="small" className="text-green-600">
                              Currently subscribed
                            </Typography>
                          </div>
                        </div>
                        <Typography variant="small" className="text-green-700 mt-3 italic">
                          💡 Each approved payment extends all vehicle subscriptions by {subscriptionPlanInfo.daysPerPayment || 30} days from their start date ({subscriptionPlanInfo.plan || 'Monthly'} plan)
                        </Typography>
                      </div>
                    )}
                    
                    {/* Search and Filters */}
                    {renderSearchAndFilters()}
                    
                    <div className="overflow-x-auto rounded-lg border border-blue-gray-100">
                      <table className="w-full min-w-max table-auto text-left">
                        {renderTableHeader()}
                        {renderTableBody()}
                      </table>
                    </div>
                    
                    {/* Pagination */}
                    {renderPagination()}
                    
                    {selectedVehicles.length > 0 && (
                      <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="flex items-center justify-between">
                          <div className="flex flex-col">
                            <Typography variant="small" className="text-blue-800">
                              {selectedVehicles.length} vehicle{selectedVehicles.length > 1 ? 's' : ''} selected
                            </Typography>
                            <Typography variant="small" className="text-green-700 font-semibold mt-1">
                              Total Value: ₹{calculateTotalAmount(selectedVehicles.length).baseAmount.toLocaleString('en-IN')} + ₹{calculateTotalAmount(selectedVehicles.length).gstAmount.toLocaleString('en-IN')}(GST) = ₹{calculateTotalAmount(selectedVehicles.length).totalWithGst.toLocaleString('en-IN')}
                            </Typography>
                          </div>
                          <Button
                            size="md"
                            onClick={handleProceedToPayment}
                            className="px-6 py-3 bg-gradient-to-r from-purple-400 to-purple-500 text-white"
                            style={{ 
                              minWidth: '160px'
                            }}
                          >
                            Proceed to Payment
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardBody>
                </Card>
              </TabPanel>
              
              <TabPanel value="payments" className="p-0">
                <Card className="shadow-sm border border-blue-gray-100">
                  <CardBody className="p-6">
                    {isPaymentMode ? (
                      <div className="space-y-6">
                        {/* Payment Header */}
                        <div className="text-center">
                          <Typography variant="h4" className="text-blue-gray-900 mb-2">
                            Complete Your Payment
                          </Typography>
                          <Typography variant="small" className="text-blue-gray-600">
                            Scan the QR code below to pay via UPI
                          </Typography>
                        </div>

                        <div>
                          <Typography variant="h6" className="text-blue-gray-900">
                            Payment History
                          </Typography>
                          <Typography variant="small" className="mt-2 text-blue-gray-600">
                            Payment management features coming soon...
                          </Typography>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <Typography variant="h6" className="text-blue-gray-900">
                            Payment History
                          </Typography>
                          <Button
                            size="md"
                            onClick={() => window.location.reload()}
                            className="px-6 py-3 bg-gradient-to-r from-purple-400 to-purple-500 text-white"
                            style={{ 
                              minWidth: '120px'
                            }}
                          >
                            Refresh
                          </Button>
                        </div>
                        
                        {loadingPayments ? (
                          <div className="text-center py-8">
                            <Typography variant="small" className="text-blue-gray-600">
                              Loading payment history...
                            </Typography>
                          </div>
                        ) : paymentHistory.length === 0 ? (
                          <div className="text-center py-8">
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                              <svg className="mx-auto h-12 w-12 text-blue-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                              <Typography variant="h6" className="text-blue-gray-900 mb-2">
                                No Payment History Available
                              </Typography>
                              <Typography variant="small" className="text-blue-gray-600">
                                Payment history will appear here once you make your first subscription payment.
                              </Typography>
                            </div>
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full min-w-max table-auto text-left border border-blue-gray-100 rounded-lg">
                              <thead>
                                <tr className="bg-blue-gray-50">
                                  <th className="border-b border-blue-gray-100 bg-blue-gray-50 p-3">
                                    <Typography variant="small" color="blue-gray" className="font-bold opacity-70">
                                      Payment ID
                                    </Typography>
                                  </th>
                                  <th className="border-b border-blue-gray-100 bg-blue-gray-50 p-3">
                                    <Typography variant="small" color="blue-gray" className="font-bold opacity-70">
                                      Date
                                    </Typography>
                                  </th>
                                  <th className="border-b border-blue-gray-100 bg-blue-gray-50 p-3">
                                    <Typography variant="small" color="blue-gray" className="font-bold opacity-70">
                                      Vehicles
                                    </Typography>
                                  </th>
                                  <th className="border-b border-blue-gray-100 bg-blue-gray-50 p-3">
                                    <Typography variant="small" color="blue-gray" className="font-bold opacity-70">
                                      Amount
                                    </Typography>
                                  </th>
                                  <th className="border-b border-blue-gray-100 bg-blue-gray-50 p-3">
                                    <Typography variant="small" color="blue-gray" className="font-bold opacity-70">
                                      Transaction ID
                                    </Typography>
                                  </th>
                                  <th className="border-b border-blue-gray-100 bg-blue-gray-50 p-3">
                                    <Typography variant="small" color="blue-gray" className="font-bold opacity-70">
                                      Status
                                    </Typography>
                                  </th>
                                  <th className="border-b border-blue-gray-100 bg-blue-gray-50 p-3">
                                    <Typography variant="small" color="blue-gray" className="font-bold opacity-70">
                                      Method
                                    </Typography>
                                  </th>
                                  <th className="border-b border-blue-gray-100 bg-blue-gray-50 p-3">
                                    <Typography variant="small" color="blue-gray" className="font-bold opacity-70">
                                      Actions
                                    </Typography>
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {paymentHistory.map((payment, index) => (
                                  <tr key={payment._id} className={index % 2 === 0 ? "bg-blue-gray-50/50" : ""}>
                                    <td className="p-3 border-b border-blue-gray-50">
                                      <Typography variant="small" color="blue-gray" className="font-normal">
                                        {payment.payment_id}
                                      </Typography>
                                    </td>
                                    <td className="p-3 border-b border-blue-gray-50">
                                      <Typography variant="small" color="blue-gray" className="font-normal">
                                        {new Date(payment.payment_date).toLocaleDateString()}
                                      </Typography>
                                    </td>
                                    <td className="p-3 border-b border-blue-gray-50">
                                      <Typography variant="small" color="blue-gray" className="font-normal">
                                        {payment.vehicles.length} vehicle{payment.vehicles.length > 1 ? 's' : ''}
                                      </Typography>
                                    </td>
                                    <td className="p-3 border-b border-blue-gray-50">
                                      <Typography variant="small" color="blue-gray" className="font-normal">
                                        ₹{payment.amount.totalAmount.toLocaleString('en-IN')}
                                      </Typography>
                                    </td>
                                    <td className="p-3 border-b border-blue-gray-50">
                                      <Typography variant="small" color="blue-gray" className="font-normal">
                                        {payment.transaction_id}
                                      </Typography>
                                    </td>
                                    <td className="p-3 border-b border-blue-gray-50">
                                      <div className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                                        payment.status === 'approved' ? 'bg-green-100 text-green-800' :
                                        payment.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                        payment.status === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'
                                      }`}>
                                        {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                                      </div>
                                    </td>
                                    <td className="p-3 border-b border-blue-gray-50">
                                      <Typography variant="small" color="blue-gray" className="font-normal">
                                        {payment.payment_method}
                                      </Typography>
                                    </td>
                                    <td className="p-3 border-b border-blue-gray-50">
                                      <div className="flex items-center space-x-2">
                                        {payment.status === 'approved' && (
                                          <button
                                            onClick={() => handleDownloadInvoice(payment)}
                                            className="p-2 rounded bg-gradient-to-r from-purple-200 to-purple-300 transition-colors"
                                            style={{ 
                                              color: 'rgb(125, 0, 255)',
                                              minWidth: '40px'
                                            }}
                                            title="Download Invoice"
                                          >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                            </svg>
                                          </button>
                                        )}
                                        <Typography variant="small" color="blue-gray" className="font-normal text-xs">
                                          {payment.status === 'approved' ? 'Invoice Available' : 'No Invoice'}
                                        </Typography>
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}
                  </CardBody>
                </Card>
              </TabPanel>
              
              <TabPanel value="payout" className="p-0">
                <Card className="shadow-sm border border-blue-gray-100">
                  <CardBody className="p-6">
                    <Typography variant="h6" className="text-blue-gray-900">
                      Payout Settings
                    </Typography>
                    <Typography variant="small" className="mt-2 text-blue-gray-600">
                      Payout configuration features coming soon...
                    </Typography>
                  </CardBody>
                </Card>
              </TabPanel>
            </TabsBody>
          </Tabs>
        </CardBody>
      </Card>

      {/* Order Summary Modal */}
      <Dialog open={showOrderModal} handler={() => {
        setShowOrderModal(false);
        setShowVehicleDropdown(false);
      }} size="lg" className="max-h-[90vh]">
        <DialogHeader className="flex items-center justify-between border-b border-blue-gray-100">
          <Typography variant="h5" className="text-blue-gray-900">
            Order Summary
          </Typography>
          <IconButton
            variant="text"
            size="md"
            onClick={() => {
              setShowOrderModal(false);
              setShowVehicleDropdown(false);
            }}
            className="p-2 bg-gradient-to-r from-purple-200 to-purple-300"
            style={{ 
              color: 'rgb(125, 0, 255)',
              minWidth: '40px'
            }}
          >
            <XMarkIcon className="h-5 w-5" />
          </IconButton>
        </DialogHeader>
        <DialogBody className="p-0 max-h-[70vh] overflow-y-auto">
          <div className="p-6 space-y-6">
            {/* Account Information with Subscription Plan */}
            {accountData ? (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-lg border border-blue-200">
                {console.log('🔍 Account data in modal:', accountData)}
                <Typography variant="h6" className="text-blue-gray-900 mb-4 flex items-center">
                  <svg className="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  Account Details
                </Typography>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start">
                      <span className="text-sm font-medium text-blue-gray-700 w-20">Company:</span>
                      <span className="text-sm text-blue-gray-900 font-semibold">{accountData.account_name || "Loading..."}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-sm font-medium text-blue-gray-700 w-20">Email:</span>
                      <span className="text-sm text-blue-gray-900">{accountData.primary_contact_email || "Loading..."}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-sm font-medium text-blue-gray-700 w-20">Plan:</span>
                      <span className="text-sm text-blue-gray-900 font-semibold">{accountData.subscription_plan || "Loading..."}</span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-start">
                      <span className="text-sm font-medium text-blue-gray-700 w-20">Phone:</span>
                      <span className="text-sm text-blue-gray-900">{accountData.primary_contact_phone || "Loading..."}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-sm font-medium text-blue-gray-700 w-20">Type:</span>
                      <span className="text-sm text-blue-gray-900">{accountData.account_type || "Loading..."}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-sm font-medium text-blue-gray-700 w-20">Duration:</span>
                      <span className="text-sm text-blue-gray-900 font-semibold">1 Month</span>
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <div className="flex items-start">
                      <span className="text-sm font-medium text-blue-gray-700 w-20">Address:</span>
                      <span className="text-sm text-blue-gray-900">{accountData.address || accountData.industry || "Loading..."}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-lg border border-blue-200">
                <Typography variant="h6" className="text-blue-gray-900 mb-4 flex items-center">
                  <svg className="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  Account Details
                </Typography>
                <div className="text-center py-4">
                  <span className="text-sm text-blue-gray-500">Loading account information...</span>
                </div>
              </div>
            )}

            {/* Payment Methods */}
            <div className="bg-green-50 p-6 rounded-lg border border-green-200">
              <Typography variant="h6" className="text-blue-gray-900 mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
                Payment Methods
              </Typography>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* UPI Payment */}
                <div className="bg-white p-4 rounded-lg border border-green-200">
                  <Typography variant="h6" className="text-green-700 mb-3 flex items-center">
                    <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                    </svg>
                    UPI Payment
                  </Typography>
                  <div className="text-center mb-4">
                    {qrCodeUrl ? (
                      <img 
                        src={qrCodeUrl} 
                        alt="UPI Payment QR Code" 
                        className="w-32 h-32 border border-gray-300 rounded-lg mx-auto mb-2"
                      />
                    ) : (
                      <div className="w-32 h-32 bg-gray-100 border border-gray-300 rounded-lg flex items-center justify-center mx-auto mb-2">
                        <Typography variant="small" className="text-gray-500">Loading...</Typography>
                      </div>
                    )}
                  </div>
                  <Typography variant="small" className="text-green-600 text-center">
                    Scan QR code with any UPI app
                  </Typography>
                </div>

                {/* Bank Transfer */}
                <div className="bg-white p-4 rounded-lg border border-green-200">
                  <Typography variant="h6" className="text-green-700 mb-3 flex items-center">
                    <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M11.5 1L2 6v2h20V6m-5 4v7h3v-7M2 17v2h20v-2M2 13v2h20v-2m-5 4v7h3v-7"/>
                    </svg>
                    Bank Transfer / RTGS
                  </Typography>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Company:</span>
                      <span className="font-semibold text-green-700">FLEETMIND TECHNOLOGIES PRIVATE LIMITED</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Account No:</span>
                      <span className="font-semibold">50201202598</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">IFSC:</span>
                      <span className="font-semibold">IDFB0021003</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">SWIFT:</span>
                      <span className="font-semibold">IDFBINBBMUM</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Bank:</span>
                      <span className="font-semibold">IDFC FIRST</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Branch:</span>
                      <span className="font-semibold">Gurgaon Sector 14</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Transaction Details */}
            <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
              <Typography variant="h6" className="text-blue-gray-900 mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Transaction Details
              </Typography>
              
              <div className="space-y-4">
                {/* Transaction ID Input */}
                <div>
                  <label className="block text-sm font-medium text-blue-gray-700 mb-2">
                    Transaction ID / Reference Number *
                  </label>
                  <Input
                    value={paymentData.transactionId}
                    onChange={(e) => setPaymentData(prev => ({
                      ...prev,
                      transactionId: e.target.value
                    }))}
                    placeholder="Enter transaction ID from your payment app"
                    className="w-full"
                    size="lg"
                    required
                  />
                  <Typography variant="small" className="text-blue-gray-500 mt-1">
                    Enter the transaction ID or reference number from your UPI app or bank
                  </Typography>
                </div>

                {/* Transaction Image Upload */}
                <div>
                  <label className="block text-sm font-medium text-blue-gray-700 mb-2">
                    Transaction Screenshot (Optional)
                  </label>
                  
                  {!paymentData.transactionImage ? (
                    <div className="border-2 border-dashed border-blue-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
                      <svg className="mx-auto h-12 w-12 text-blue-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      <Typography variant="small" className="text-blue-gray-600 mb-2">
                        Upload transaction screenshot
                      </Typography>
                      <Typography variant="small" className="text-blue-gray-500 mb-4">
                        PNG, JPG, GIF up to 5MB
                      </Typography>
                      <label className="inline-flex items-center px-6 py-3 rounded-lg cursor-pointer transition-colors bg-gradient-to-r from-purple-400 to-purple-500 text-white" style={{ minWidth: '120px' }}>
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        Choose File
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  ) : (
                    <div className="border border-blue-300 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <Typography variant="small" className="text-blue-gray-700 font-medium">
                          {paymentData.transactionImage.name}
                        </Typography>
                        <button
                          onClick={handleRemoveImage}
                          className="p-2 rounded bg-gradient-to-r from-purple-200 to-purple-300 transition-colors"
                          style={{ 
                            color: 'rgb(125, 0, 255)',
                            minWidth: '40px'
                          }}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                      <div className="flex items-center text-sm text-blue-gray-500">
                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 002 2v12a2 2 0 002 2z" />
                        </svg>
                        Size: {(paymentData.transactionImage.size / 1024 / 1024).toFixed(2)} MB
                      </div>
                    </div>
                  )}
                </div>

                {/* Additional Notes */}
                <div>
                  <label className="block text-sm font-medium text-blue-gray-700 mb-2">
                    Additional Notes (Optional)
                  </label>
                  <textarea
                    value={paymentData.notes}
                    onChange={(e) => setPaymentData(prev => ({
                      ...prev,
                      notes: e.target.value
                    }))}
                    placeholder="Any additional information about the payment..."
                    rows={3}
                    className="w-full px-3 py-2 border border-blue-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Order Summary */}
            <div className="bg-yellow-50 p-6 rounded-lg border border-yellow-200">
              <Typography variant="h6" className="text-blue-gray-900 mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                Order Summary
              </Typography>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-yellow-200">
                  <span className="text-sm text-yellow-700">Vehicles Selected:</span>
                  <span className="font-bold text-yellow-800">{orderDetails.selectedVehicles.length}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-yellow-200">
                  <span className="text-sm text-yellow-700">Price per Vehicle:</span>
                  <span className="font-bold text-yellow-800">₹{subscriptionPricing.pricePerVehicle?.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-yellow-200">
                  <span className="text-sm text-yellow-700">Base Amount:</span>
                  <span className="font-bold text-yellow-800">₹{orderDetails.totalAmount?.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-yellow-200">
                  <span className="text-sm text-yellow-700">GST (18%):</span>
                  <span className="font-bold text-yellow-800">₹{orderDetails.gstAmount?.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between items-center py-3 bg-gradient-to-r from-green-100 to-emerald-100 px-4 rounded-lg border-l-4 border-green-500">
                  <span className="font-bold text-lg text-green-700">Total Amount:</span>
                  <span className="font-bold text-2xl text-green-700">₹{orderDetails.totalWithGst?.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>
        </DialogBody>
        <DialogFooter className="border-t border-blue-gray-100 space-x-2">
          <Button 
            variant="text" 
            size="md"
            onClick={() => {
              setShowOrderModal(false);
              setShowVehicleDropdown(false);
            }}
            className="px-6 py-3 bg-gradient-to-r from-purple-200 to-purple-300"
            style={{ 
              color: 'rgb(125, 0, 255)',
              minWidth: '120px'
            }}
          >
            Cancel
          </Button>
          <Button
            size="md"
            className={`px-6 py-3 ${
              paymentData.transactionId.trim() 
                ? "bg-gradient-to-r from-purple-400 to-purple-500" 
                : "bg-gray-400 cursor-not-allowed"
            }`}
            style={{ 
              color: 'white',
              minWidth: '160px'
            }}
            onClick={handleCompletePayment}
            disabled={!paymentData.transactionId.trim()}
          >
            {paymentData.transactionId.trim() ? "Complete Payment" : "Enter Transaction ID"}
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Success Modal */}
      <Dialog 
        open={showSuccessModal} 
        handler={() => setShowSuccessModal(false)} 
        size="sm"
        className="bg-transparent shadow-none"
      >
        <div className="mx-auto bg-white rounded-lg shadow-xl border-0 overflow-hidden relative">
          {/* Close button */}
          <IconButton
            variant="text"
            size="md"
            className="absolute top-2 right-2 z-10 p-2 bg-gradient-to-r from-purple-200 to-purple-300"
            style={{ 
              color: 'rgb(125, 0, 255)',
              minWidth: '40px'
            }}
            onClick={() => setShowSuccessModal(false)}
          >
            <XMarkIcon className="h-5 w-5" />
          </IconButton>
          
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-8 text-center">
            <div className="mx-auto w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <Typography variant="h5" className="text-white font-bold mb-2">
              Payment Successful!
            </Typography>
            <Typography variant="small" className="text-green-100 mb-2">
              Your subscription order has been placed successfully
            </Typography>
            {completedTransactionId && (
            <Typography variant="small" className="text-green-100 mb-2">
              Transaction ID: {completedTransactionId}
            </Typography>
            )}
            <Typography variant="small" className="text-green-100 mb-2">
              🎉 All vehicle subscriptions extended by {subscriptionPlanInfo.daysPerPayment || 30} days ({subscriptionPlanInfo.plan || 'Monthly'} plan)!
            </Typography>
            <Typography variant="small" className="text-green-100 mb-4">
              📄 Receipt is downloading automatically...
            </Typography>            {/* Auto-close countdown indicator */}
            <div className="flex items-center justify-center space-x-2 text-green-100">
              <div className="w-4 h-4 border-2 border-green-300 border-t-transparent rounded-full animate-spin"></div>
              <Typography variant="small" className="text-green-100">
                Closing automatically...
              </Typography>
            </div>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

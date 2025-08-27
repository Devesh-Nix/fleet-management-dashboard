import React, { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardBody,
  Typography,
  Input,
  Select,
  Option,
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
  IconButton,
} from "@material-tailwind/react";
import { useTranslation } from "react-i18next";
import Button from "../components/common/Button";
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
  const { t } = useTranslation();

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

      console.log("payload", paymentPayload);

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
            placeholder={t('subscription.filters.searchPlaceholder')}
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
            label={t('subscription.filters.statusLabel')}
          >
            <Option value="all">{t('subscription.filters.allVehicles')}</Option>
            <Option value="subscribed">{t('subscription.filters.activeSubscription')}</Option>
            <Option value="expired">{t('subscription.filters.expiredSubscription')}</Option>
            <Option value="not-subscribed">{t('subscription.filters.notSubscribed')}</Option>
          </Select>
        </div>
      </div>

      {/* Results Summary */}
      <div className="flex justify-between items-center text-sm text-blue-gray-600">
        <span>
          {t('subscription.filters.showing', {
            start: startIndex + 1,
            end: Math.min(endIndex, filteredVehicles.length),
            total: filteredVehicles.length,
            filtered: searchQuery ? ` (${t('subscription.filters.filteredFrom', { total: vehicles.length })})` : ''
          })}
        </span>
        {searchQuery && (
          <Button
            variant="ghost"
            size="md"
            onClick={() => setSearchQuery("")}
            className="min-w-[120px]"
          >
            {t('subscription.filters.clearSearch')}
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
      <div className="mt-8 flex items-center justify-between border-t pt-6">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="md"
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="flex items-center gap-2 min-w-[110px]"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Previous
          </Button>

          <div className="flex items-center gap-1">
            {getPageNumbers().map((page, index) => (
              <Button
                key={index}
                variant={page === currentPage ? "primary" : "ghost"}
                size="md"
                onClick={() => typeof page === 'number' && setCurrentPage(page)}
                disabled={page === '...'}
                className={`min-w-[44px] h-10 ${page === '...'
                  ? "cursor-default hover:scale-100 active:scale-100 opacity-60"
                  : ""
                  } ${page === currentPage
                    ? "font-bold shadow-lg"
                    : "font-medium"
                  }`}
              >
                {page}
              </Button>
            ))}
          </div>

          <Button
            variant="outline"
            size="md"
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="flex items-center gap-2 min-w-[110px]"
          >
            Next
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </Button>
        </div>

        <div className="text-sm text-gray-600 font-medium bg-gray-50 px-4 py-2 rounded-lg">
          Page <span className="font-bold text-[#064737]">{currentPage}</span> of <span className="font-bold text-[#064737]">{totalPages}</span>
        </div>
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
            {t('subscription.table.vehicleNumber')}
          </Typography>
        </th>
        <th className="p-2 w-40 text-left border-b border-blue-gray-100">
          <Typography variant="small" className="font-semibold text-blue-gray-700">
            {t('subscription.table.subscriptionPlan')}
          </Typography>
        </th>
        <th className="p-2 w-28 text-left border-b border-blue-gray-100">
          <Typography variant="small" className="font-semibold text-blue-gray-700">
            {t('subscription.table.dateStarted')}
          </Typography>
        </th>
        <th className="p-2 w-28 text-left border-b border-blue-gray-100">
          <Typography variant="small" className="font-semibold text-blue-gray-700">
            {t('subscription.table.dateExpiry')}
          </Typography>
        </th>
        <th className="p-2 w-20 text-center border-b border-blue-gray-100">
          <Typography variant="small" className="font-semibold text-blue-gray-700">
            {t('subscription.table.daysLeft')}
          </Typography>
        </th>
        <th className="p-2 w-24 text-center border-b border-blue-gray-100">
          <Typography variant="small" className="font-semibold text-blue-gray-700">
            {t('subscription.table.status')}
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
                  variant="ghost"
                  size="md"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                  }}
                  className="mt-2 min-w-[120px]"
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
          const extendedDays = (item.approved_payments_count || 0) * daysPerPayment; return (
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
                  <div className={`w-2 h-2 rounded-full ${item.hasSubscription && item.is_active ? 'bg-green-500' :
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
                <div className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${item.hasSubscription && item.is_active ? 'bg-green-100 text-green-800' :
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
          {/* Custom Tab Navigation */}
          <div className="mb-8">
            <div className="flex items-center gap-2 p-1 bg-gray-50 rounded-xl border">
              <Button
                variant={activeTab === "order-subscription" ? "primary" : "ghost"}
                size="md"
                onClick={() => setActiveTab("order-subscription")}
                className={`flex-1 ${activeTab === "order-subscription"
                  ? "shadow-lg"
                  : "hover:bg-gray-100"
                  }`}
              >
                {t('subscription.tabs.orderSubscription')}
              </Button>
              <Button
                variant={activeTab === "payments" ? "primary" : "ghost"}
                size="md"
                onClick={() => setActiveTab("payments")}
                className={`flex-1 ${activeTab === "payments"
                  ? "shadow-lg"
                  : "hover:bg-gray-100"
                  }`}
              >
                {t('subscription.tabs.payments')}
              </Button>
              <Button
                variant={activeTab === "payout" ? "primary" : "ghost"}
                size="md"
                onClick={() => setActiveTab("payout")}
                className={`flex-1 ${activeTab === "payout"
                  ? "shadow-lg"
                  : "hover:bg-gray-100"
                  }`}
              >
                {t('subscription.tabs.payout')}
              </Button>
            </div>
          </div>

          {/* Tab Content */}
          {activeTab === "order-subscription" && (
            <div className="p-0">
              <Card className="shadow-sm border border-blue-gray-100">
                <CardBody className="p-6">
                  <Typography variant="h6" className="mb-4 text-blue-gray-900">
                    {t('subscription.vehicleSubscriptions.title')}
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
                            {t('subscription.status.title')}
                          </Typography>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-white rounded-lg p-3 border border-green-200">
                          <Typography variant="small" className="text-green-700 font-medium">
                            {t('subscription.status.approvedPayments')}
                          </Typography>
                          <Typography variant="h6" className="text-green-800 font-bold">
                            {vehicleSubscriptions[0]?.approved_payments_count || 0}
                          </Typography>
                          <Typography variant="small" className="text-green-600">
                            {t('subscription.status.totalPaymentsApproved')}
                          </Typography>
                        </div>
                        <div className="bg-white rounded-lg p-3 border border-green-200">
                          <Typography variant="small" className="text-green-700 font-medium">
                            {t('subscription.status.extendedDays')}
                          </Typography>
                          <Typography variant="h6" className="text-green-800 font-bold">
                            {(vehicleSubscriptions[0]?.approved_payments_count || 0) * (subscriptionPlanInfo.daysPerPayment || 30)}
                          </Typography>
                          <Typography variant="small" className="text-green-600">
                            {t('subscription.status.daysDescription', {
                              daysPerPayment: subscriptionPlanInfo.daysPerPayment || 30,
                              plan: subscriptionPlanInfo.plan || 'Monthly'
                            })}
                          </Typography>
                        </div>
                        <div className="bg-white rounded-lg p-3 border border-green-200">
                          <Typography variant="small" className="text-green-700 font-medium">
                            {t('subscription.status.activeVehicles')}
                          </Typography>
                          <Typography variant="h6" className="text-green-800 font-bold">
                            {vehicleSubscriptions.filter(v => v.is_active).length}/{vehicleSubscriptions.length}
                          </Typography>
                          <Typography variant="small" className="text-green-600">
                            {t('subscription.status.currentlySubscribed')}
                          </Typography>
                        </div>
                      </div>
                      <Typography variant="small" className="text-green-700 mt-3 italic">
                        {t('subscription.status.paymentExtensionNote', {
                          daysPerPayment: subscriptionPlanInfo.daysPerPayment || 30,
                          plan: subscriptionPlanInfo.plan || 'Monthly'
                        })}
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
                            {t('subscription.summary.vehiclesSelected', {
                              count: selectedVehicles.length,
                              plural: selectedVehicles.length > 1 ? 's' : ''
                            })}
                          </Typography>
                          <Typography variant="small" className="text-green-700 font-semibold mt-1">
                            {t('subscription.summary.totalValue', {
                              baseAmount: calculateTotalAmount(selectedVehicles.length).baseAmount.toLocaleString('en-IN'),
                              gstAmount: calculateTotalAmount(selectedVehicles.length).gstAmount.toLocaleString('en-IN'),
                              totalAmount: calculateTotalAmount(selectedVehicles.length).totalWithGst.toLocaleString('en-IN')
                            })}
                          </Typography>
                        </div>
                        <Button
                          size="md"
                          variant="primary"
                          onClick={handleProceedToPayment}
                          className="min-w-[160px]"
                        >
                          {t('subscription.buttons.proceedToPayment')}
                        </Button>
                      </div>
                    </div>
                  )}
                </CardBody>
              </Card>
            </div>
          )}

          {activeTab === "payments" && (
            <div className="p-0">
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
                          {t('subscription.paymentHistory.title')}
                        </Typography>
                        <Button
                          size="md"
                          variant="outline"
                          onClick={() => window.location.reload()}
                          className="min-w-[120px]"
                        >
                          {t('subscription.buttons.refresh')}
                        </Button>
                      </div>

                      {loadingPayments ? (
                        <div className="text-center py-8">
                          <Typography variant="small" className="text-blue-gray-600">
                            {t('subscription.paymentHistory.loading')}
                          </Typography>
                        </div>
                      ) : paymentHistory.length === 0 ? (
                        <div className="text-center py-8">
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                            <svg className="mx-auto h-12 w-12 text-blue-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <Typography variant="h6" className="text-blue-gray-900 mb-2">
                              {t('subscription.paymentHistory.noDataTitle')}
                            </Typography>
                            <Typography variant="small" className="text-blue-gray-600">
                              {t('subscription.paymentHistory.noDataMessage')}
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
                                    {t('subscription.paymentHistory.table.paymentId')}
                                  </Typography>
                                </th>
                                <th className="border-b border-blue-gray-100 bg-blue-gray-50 p-3">
                                  <Typography variant="small" color="blue-gray" className="font-bold opacity-70">
                                    {t('subscription.paymentHistory.table.date')}
                                  </Typography>
                                </th>
                                <th className="border-b border-blue-gray-100 bg-blue-gray-50 p-3">
                                  <Typography variant="small" color="blue-gray" className="font-bold opacity-70">
                                    {t('subscription.paymentHistory.table.vehicles')}
                                  </Typography>
                                </th>
                                <th className="border-b border-blue-gray-100 bg-blue-gray-50 p-3">
                                  <Typography variant="small" color="blue-gray" className="font-bold opacity-70">
                                    {t('subscription.paymentHistory.table.amount')}
                                  </Typography>
                                </th>
                                <th className="border-b border-blue-gray-100 bg-blue-gray-50 p-3">
                                  <Typography variant="small" color="blue-gray" className="font-bold opacity-70">
                                    {t('subscription.paymentHistory.table.transactionId')}
                                  </Typography>
                                </th>
                                <th className="border-b border-blue-gray-100 bg-blue-gray-50 p-3">
                                  <Typography variant="small" color="blue-gray" className="font-bold opacity-70">
                                    {t('subscription.paymentHistory.table.status')}
                                  </Typography>
                                </th>
                                <th className="border-b border-blue-gray-100 bg-blue-gray-50 p-3">
                                  <Typography variant="small" color="blue-gray" className="font-bold opacity-70">
                                    {t('subscription.paymentHistory.table.method')}
                                  </Typography>
                                </th>
                                <th className="border-b border-blue-gray-100 bg-blue-gray-50 p-3">
                                  <Typography variant="small" color="blue-gray" className="font-bold opacity-70">
                                    {t('subscription.paymentHistory.table.actions')}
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
                                    <div className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${payment.status === 'approved' ? 'bg-green-100 text-green-800' :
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
                                        <Button
                                          onClick={() => handleDownloadInvoice(payment)}
                                          title="Download Invoice"
                                        >
                                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                          </svg>
                                        </Button>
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
            </div>
          )}

          {activeTab === "payout" && (
            <div className="p-0">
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
            </div>
          )}
        </CardBody>
      </Card>

      {/* Order Summary Modal */}
      <Dialog
        open={showOrderModal}
        handler={() => {
          setShowOrderModal(false);
          setShowVehicleDropdown(false);
        }}
        className="w-[98vw] max-w-none sm:w-[90vw] sm:max-w-4xl lg:max-w-5xl h-[95vh] max-h-none overflow-hidden"
      >
        <div className="flex flex-col h-full">
          <DialogHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-blue-gray-100 p-3 sm:p-4 lg:p-6 space-y-2 sm:space-y-0 shrink-0">
            <Typography variant="h5" className="text-blue-gray-900 text-base sm:text-lg lg:text-xl font-semibold">
              {t('subscription.orderSummary.title')}
            </Typography>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowOrderModal(false);
                setShowVehicleDropdown(false);
              }}
              className="p-2 min-w-[36px] h-9"
            >
              <XMarkIcon className="h-5 w-5" />
            </Button>
          </DialogHeader>

          <DialogBody className="flex-1 p-0 overflow-y-auto">
            <div className="p-3 sm:p-4 lg:p-6 space-y-3 sm:space-y-4 lg:space-y-6">
              {/* Account Information with Subscription Plan */}
              {accountData ? (
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-3 sm:p-4 lg:p-6 rounded-lg border border-blue-200">
                  {console.log('🔍 Account data in modal:', accountData)}
                  <Typography variant="h6" className="text-blue-gray-900 mb-3 flex items-center text-sm sm:text-base font-medium">
                    <svg className="w-4 h-4 mr-2 text-blue-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                    {t('subscription.accountDetails.title')}
                  </Typography>

                  <div className="space-y-2 sm:space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4">
                      <div className="space-y-2">
                        <div className="flex flex-col space-y-1">
                          <span className="text-xs font-medium text-blue-gray-600">
                            {t('subscription.accountDetails.company')}:
                          </span>
                          <span className="text-xs sm:text-sm text-blue-gray-900 font-semibold break-words">
                            {accountData.account_name || t('subscription.accountDetails.loading')}
                          </span>
                        </div>
                        <div className="flex flex-col space-y-1">
                          <span className="text-xs font-medium text-blue-gray-600">
                            {t('subscription.accountDetails.email')}:
                          </span>
                          <span className="text-xs sm:text-sm text-blue-gray-900 break-all">
                            {accountData.primary_contact_email || t('subscription.accountDetails.loading')}
                          </span>
                        </div>
                        <div className="flex flex-col space-y-1">
                          <span className="text-xs font-medium text-blue-gray-600">
                            {t('subscription.accountDetails.plan')}:
                          </span>
                          <span className="text-xs sm:text-sm text-blue-gray-900 font-semibold">
                            {accountData.subscription_plan || t('subscription.accountDetails.loading')}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex flex-col space-y-1">
                          <span className="text-xs font-medium text-blue-gray-600">
                            {t('subscription.accountDetails.phone')}:
                          </span>
                          <span className="text-xs sm:text-sm text-blue-gray-900">
                            {accountData.primary_contact_phone || t('subscription.accountDetails.loading')}
                          </span>
                        </div>
                        <div className="flex flex-col space-y-1">
                          <span className="text-xs font-medium text-blue-gray-600">
                            {t('subscription.accountDetails.type')}:
                          </span>
                          <span className="text-xs sm:text-sm text-blue-gray-900">
                            {accountData.account_type || t('subscription.accountDetails.loading')}
                          </span>
                        </div>
                        <div className="flex flex-col space-y-1">
                          <span className="text-xs font-medium text-blue-gray-600">
                            {t('subscription.accountDetails.duration')}:
                          </span>
                          <span className="text-xs sm:text-sm text-blue-gray-900 font-semibold">
                            {t('subscription.accountDetails.oneMonth')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col space-y-1">
                      <span className="text-xs font-medium text-blue-gray-600">
                        {t('subscription.accountDetails.address')}:
                      </span>
                      <span className="text-xs sm:text-sm text-blue-gray-900 break-words">
                        {accountData.address || accountData.industry || t('subscription.accountDetails.loading')}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-3 sm:p-4 lg:p-6 rounded-lg border border-blue-200">
                  <Typography variant="h6" className="text-blue-gray-900 mb-3 flex items-center text-sm sm:text-base font-medium">
                    <svg className="w-4 h-4 mr-2 text-blue-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                    {t('subscription.accountDetails.title')}
                  </Typography>
                  <div className="text-center py-4">
                    <span className="text-xs sm:text-sm text-blue-gray-500">
                      {t('subscription.accountDetails.loadingInfo')}
                    </span>
                  </div>
                </div>
              )}

              {/* Payment Methods */}
              <div className="bg-green-50 p-3 sm:p-4 lg:p-6 rounded-lg border border-green-200">
                <Typography variant="h6" className="text-blue-gray-900 mb-3 flex items-center text-sm sm:text-base font-medium">
                  <svg className="w-4 h-4 mr-2 text-green-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                  {t('subscription.paymentMethods.title')}
                </Typography>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
                  {/* UPI Payment */}
                  <div className="bg-white p-3 rounded-lg border border-green-200">
                    <Typography variant="h6" className="text-green-700 mb-2 flex items-center text-sm font-medium">
                      <svg className="w-3 h-3 mr-2 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                      </svg>
                      {t('subscription.paymentMethods.upiPayment')}
                    </Typography>
                    <div className="text-center mb-2">
                      {qrCodeUrl ? (
                        <img
                          src={qrCodeUrl}
                          alt={t('subscription.paymentMethods.qrCodeAlt')}
                          className="w-20 h-20 sm:w-24 sm:h-24 lg:w-28 lg:h-28 border border-gray-300 rounded-lg mx-auto mb-2"
                        />
                      ) : (
                        <div className="w-20 h-20 sm:w-24 sm:h-24 lg:w-28 lg:h-28 bg-gray-100 border border-gray-300 rounded-lg flex items-center justify-center mx-auto mb-2">
                          <Typography variant="small" className="text-gray-500 text-xs">
                            {t('subscription.accountDetails.loading')}
                          </Typography>
                        </div>
                      )}
                    </div>
                    <Typography variant="small" className="text-green-600 text-center text-xs">
                      {t('subscription.paymentMethods.scanQrCode')}
                    </Typography>
                  </div>

                  {/* Bank Transfer */}
                  <div className="bg-white p-3 rounded-lg border border-green-200">
                    <Typography variant="h6" className="text-green-700 mb-2 flex items-center text-sm font-medium">
                      <svg className="w-3 h-3 mr-2 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M11.5 1L2 6v2h20V6m-5 4v7h3v-7M2 17v2h20v-2M2 13v2h20v-2m-5 4v7h3v-7" />
                      </svg>
                      {t('subscription.paymentMethods.bankTransfer')}
                    </Typography>
                    <div className="space-y-1 text-xs">
                      <div className="flex flex-col">
                        <span className="text-gray-600 font-medium">
                          {t('subscription.paymentMethods.company')}:
                        </span>
                        <span className="font-semibold text-green-700 break-words text-xs">
                          FLEETMIND TECHNOLOGIES PRIVATE LIMITED
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 font-medium">
                          {t('subscription.paymentMethods.accountNo')}:
                        </span>
                        <span className="font-semibold">50201202598</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 font-medium">
                          {t('subscription.paymentMethods.ifsc')}:
                        </span>
                        <span className="font-semibold">IDFB0021003</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 font-medium">
                          {t('subscription.paymentMethods.swift')}:
                        </span>
                        <span className="font-semibold">IDFBINBBMUM</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 font-medium">
                          {t('subscription.paymentMethods.bank')}:
                        </span>
                        <span className="font-semibold">IDFC FIRST</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 font-medium">
                          {t('subscription.paymentMethods.branch')}:
                        </span>
                        <span className="font-semibold">Gurgaon Sector 14</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Transaction Details */}
              <div className="bg-blue-50 p-3 sm:p-4 lg:p-6 rounded-lg border border-blue-200">
                <Typography variant="h6" className="text-blue-gray-900 mb-3 flex items-center text-sm sm:text-base font-medium">
                  <svg className="w-4 h-4 mr-2 text-blue-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  {t('subscription.transactionDetails.title')}
                </Typography>

                <div className="space-y-3">
                  {/* Transaction ID Input */}
                  <div>
                    <label className="block text-sm font-semibold text-blue-gray-800 mb-2">
                      {t('subscription.transactionDetails.transactionIdLabel')} *
                    </label>
                    <div className="relative">
                      <Input
                        value={paymentData.transactionId}
                        onChange={(e) => setPaymentData(prev => ({
                          ...prev,
                          transactionId: e.target.value
                        }))}
                        placeholder={t('subscription.transactionDetails.transactionIdPlaceholder')}
                        className="w-full text-sm border-2 rounded-lg py-2 px-3 bg-white"
                        size="md"
                        required
                      />
                      {paymentData.transactionId.trim() && (
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                          <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <Typography variant="small" className="text-blue-600 mt-1 text-xs font-medium">
                      {t('subscription.transactionDetails.transactionIdHelp')}
                    </Typography>
                  </div>

                  {/* Transaction Image Upload */}
                  <div>
                    <label className="block text-sm font-medium text-blue-gray-700 mb-2">
                      {t('subscription.transactionDetails.screenshotLabel')}
                    </label>

                    {!paymentData.transactionImage ? (
                      <div className="border-2 border-dashed border-blue-300 rounded-lg p-4 text-center hover:border-blue-400 transition-colors">
                        <svg className="mx-auto h-8 w-8 text-blue-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                        <Typography variant="small" className="text-blue-gray-600 mb-1 text-xs">
                          {t('subscription.transactionDetails.uploadScreenshot')}
                        </Typography>
                        <Typography variant="small" className="text-blue-gray-500 mb-2 text-xs">
                          {t('subscription.transactionDetails.fileFormats')}
                        </Typography>
                        <Button
                          className="inline-flex items-center px-4 py-2 rounded-lg cursor-pointer transition-colors text-white text-xs"
                          onClick={() => document.getElementById('file-input').click()}
                        >
                          <svg className="w-3 h-3 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                          </svg>
                          {t('subscription.transactionDetails.chooseFile')}
                        </Button>
                        <input
                          id="file-input"
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </div>
                    ) : (
                      <div className="border border-blue-300 rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <Typography variant="small" className="text-blue-gray-700 font-medium text-xs break-all mr-2 flex-1">
                            {paymentData.transactionImage.name}
                          </Typography>
                          <button
                            onClick={handleRemoveImage}
                            className="p-2 rounded bg-gradient-to-r from-purple-200 to-purple-300 transition-colors shrink-0"
                            style={{
                              color: 'rgb(125, 0, 255)',
                              minWidth: '32px',
                              minHeight: '32px'
                            }}
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                        <div className="flex items-center text-xs text-blue-gray-500">
                          <svg className="w-3 h-3 mr-1 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                      rows={2}
                      className="w-full px-3 py-2 border border-blue-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Order Summary */}
              <div className="bg-yellow-50 p-3 sm:p-4 lg:p-6 rounded-lg border border-yellow-200">
                <Typography variant="h6" className="text-blue-gray-900 mb-3 flex items-center text-sm sm:text-base font-medium">
                  <svg className="w-4 h-4 mr-2 text-yellow-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  {t('subscription.orderSummary.title')}
                </Typography>
                <div className="space-y-2">
                  <div className="flex justify-between items-center py-1 border-b border-yellow-200">
                    <span className="text-xs text-yellow-700">
                      {t('subscription.orderSummary.vehiclesSelected')}:
                    </span>
                    <span className="font-bold text-yellow-800 text-sm">
                      {orderDetails.selectedVehicles.length}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-yellow-200">
                    <span className="text-xs text-yellow-700">
                      {t('subscription.orderSummary.pricePerVehicle')}:
                    </span>
                    <span className="font-bold text-yellow-800 text-sm">
                      ₹{subscriptionPricing.pricePerVehicle?.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-yellow-200">
                    <span className="text-xs text-yellow-700">
                      {t('subscription.orderSummary.baseAmount')}:
                    </span>
                    <span className="font-bold text-yellow-800 text-sm">
                      ₹{orderDetails.totalAmount?.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-yellow-200">
                    <span className="text-xs text-yellow-700">
                      {t('subscription.orderSummary.gst')}:
                    </span>
                    <span className="font-bold text-yellow-800 text-sm">
                      ₹{orderDetails.gstAmount?.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 bg-gradient-to-r from-green-100 to-emerald-100 px-3 rounded-lg border-l-4 border-green-500">
                    <span className="font-bold text-sm text-green-700">
                      {t('subscription.orderSummary.totalAmount')}:
                    </span>
                    <span className="font-bold text-lg text-green-700">
                      ₹{orderDetails.totalWithGst?.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </DialogBody>

          <DialogFooter className="border-t border-blue-gray-100 p-3 sm:p-4 bg-white shrink-0">
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto sm:ml-auto">
              <Button
                variant="outlined"
                size="md"
                onClick={() => {
                  setShowOrderModal(false);
                  setShowVehicleDropdown(false);
                }}
                className="w-full sm:w-auto min-w-[100px] px-4 py-2 text-xs sm:text-sm font-medium border-2 border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-colors rounded-lg"
              >
                {t('subscription.buttons.cancel')}
              </Button>
              <Button
                size="md"
                onClick={handleCompletePayment}
                disabled={!paymentData.transactionId.trim()}
                className={`w-full sm:w-auto min-w-[140px] px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${paymentData.transactionId.trim()
                  ? 'text-white shadow-md hover:shadow-lg'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed border-2 border-gray-200'
                  }`}
              >
                {paymentData.transactionId.trim() ?
                  t('subscription.buttons.completePayment') :
                  t('subscription.buttons.enterTransactionId')
                }
              </Button>
            </div>
          </DialogFooter>
        </div>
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
              {t('subscription.success.title')}
            </Typography>
            <Typography variant="small" className="text-green-100 mb-2">
              {t('subscription.success.message')}
            </Typography>
            {completedTransactionId && (
              <Typography variant="small" className="text-green-100 mb-2">
                {t('subscription.success.transactionId', { id: completedTransactionId })}
              </Typography>
            )}
            <Typography variant="small" className="text-green-100 mb-2">
              {t('subscription.success.subscriptionExtended', {
                days: subscriptionPlanInfo.daysPerPayment || 30,
                plan: subscriptionPlanInfo.plan || 'Monthly'
              })}
            </Typography>
            <Typography variant="small" className="text-green-100 mb-4">
              {t('subscription.success.receiptDownloading')}
            </Typography>            {/* Auto-close countdown indicator */}
            <div className="flex items-center justify-center space-x-2 text-green-100">
              <div className="w-4 h-4 border-2 border-green-300 border-t-transparent rounded-full animate-spin"></div>
              <Typography variant="small" className="text-green-100">
                {t('subscription.success.closingAutomatically')}
              </Typography>
            </div>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

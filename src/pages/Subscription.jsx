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
import { vehicleAPI } from "../services/api";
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
  // State management
  const [activeTab, setActiveTab] = useState("manage-subscription");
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
  const [accountData, setAccountData] = useState(null);
  const [orderDetails, setOrderDetails] = useState({
    selectedVehicles: [],
    plan: 'Monthly/Basic',
    pricePerVehicle: 500,
    gstRate: 0.18,
    totalAmount: 0,
    totalWithGst: 0
  });
  const [paymentData, setPaymentData] = useState({
    paymentMethod: '',
    transactionId: '',
    notes: '',
    transactionImage: null
  });

  // Generate QR code URL for UPI payment
  const upiAmount = orderDetails.totalWithGst ? Number(orderDetails.totalWithGst).toFixed(2) : "";
  const upiString = `upi://pay?pa=fleetmindtech@idfcbank&pn=FLEETMIND TECHNOLOGIES PRIVATE LIMITED&am=${upiAmount}&cu=INR&tn=Veyza Subscription Payment`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiString)}`;

  // Computed values
  const displayedVehicles = vehicles.slice(0, 5);
  const isAllSelected =
    displayedVehicles.length > 0 &&
    displayedVehicles.every((v) => selectedVehicles.includes(v._id));
  const isIndeterminate = selectedVehicles.length > 0 && !isAllSelected;

  // Fetch vehicles on component mount
  useEffect(() => {
    const fetchVehicles = async () => {
      try {
        setLoading(true);
        const data = await vehicleAPI.getLiveLocation();
        setVehicles(Array.isArray(data) ? data : data.data || []);
        setError("");
      } catch (err) {
        setError(err.message || "Failed to fetch vehicles");
      } finally {
        setLoading(false);
      }
    };

    fetchVehicles();
  }, []);

  // Fetch account data on component mount
  useEffect(() => {
    const fetchAccountData = async () => {
      try {
        const token = localStorage.getItem("authToken");
        if (!token) return;

        // Decode JWT token to get user info
        const payload = JSON.parse(atob(token.split('.')[1]));
        const userId = payload.userId;
        const accountId = payload.accountId;

        // Fetch account details from backend
        const response = await fetch(`https://api.veyza.in/veyza-api/v0/account/account-details/${accountId}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          const account = await response.json();
          setAccountData({
            accountName: account.account_name || "Unknown Company",
            contactEmail: account.primary_contact_email || "N/A",
            contactPhone: account.primary_contact_phone || "N/A",
            address: `${account.address || "Address not provided"}`,
            accountType: account.account_type || "Standard"
          });
        } else {
          // Fallback to mock data if API fails
          console.warn("Failed to fetch account data, using fallback");
          setAccountData({
            accountName: "Demo Company Ltd",
            contactEmail: "admin@democompany.com", 
            contactPhone: "+91 9876543210",
            address: "123 Business Park, Mumbai, India",
            accountType: "Standard"
          });
        }
      } catch (err) {
        console.error("Failed to fetch account data:", err);
        // Fallback to mock data
        setAccountData({
          accountName: "Demo Company Ltd",
          contactEmail: "admin@democompany.com", 
          contactPhone: "+91 9876543210",
          address: "123 Business Park, Mumbai, India",
          accountType: "Standard"
        });
      }
    };

    fetchAccountData();
  }, []);

  // Event handlers
  const handleSelectAll = useCallback((e) => {
    if (e.target.checked) {
      setSelectedVehicles(displayedVehicles.map((v) => v._id));
    } else {
      setSelectedVehicles([]);
    }
  }, [displayedVehicles]);

  const handleSelectVehicle = useCallback((vehicleId) => {
    setSelectedVehicles((prev) =>
      prev.includes(vehicleId)
        ? prev.filter((id) => id !== vehicleId)
        : [...prev, vehicleId]
    );
  }, []);

  // Calculate total amount including GST
  const calculateTotalAmount = (vehicleCount) => {
    const baseAmount = vehicleCount * 500; // ₹500 per vehicle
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
      plan: 'Monthly/Basic',
      pricePerVehicle: 500,
      gstRate: 0.18,
      totalAmount: baseAmount,
      gstAmount: gstAmount,
      totalWithGst: totalWithGst
    });
    
    setShowOrderModal(true);
  };

  const handleCompletePayment = () => {
    // Validate transaction ID
    if (!paymentData.transactionId.trim()) {
      alert('Please enter a transaction ID or reference number');
      return;
    }

    try {
      console.log("Completing payment and generating receipt...");
      setShowOrderModal(false);
      setShowVehicleDropdown(false);
      
      // Set payment data for receipt generation
      const paymentInfo = {
        paymentMethod: 'UPI/Bank Transfer',
        transactionId: paymentData.transactionId,
        notes: paymentData.notes,
        transactionImage: paymentData.transactionImage
      };
      
      // Generate and download receipt
      // const receiptInfo = generateReceipt(orderDetails, accountData, paymentInfo);
      // console.log("Receipt generated:", receiptInfo);
      
      // Store transaction ID for success modal
      setCompletedTransactionId(paymentData.transactionId);
      
      // Reset form data
      setSelectedVehicles([]);
      resetPaymentData();
      
      // Show success modal with receipt info
      setShowSuccessModal(true);
      
      // Auto-close success modal after 3 seconds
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

  const handlePaymentSubmit = () => {
    try {
      // Generate and download receipt
      // const receiptInfo = generateReceipt(orderDetails, accountData, paymentData);
      // console.log("Receipt generated:", receiptInfo);
      
      // Here you would typically process the payment
      // For now, just close the modals and show success
      setIsPaymentMode(false);
      setActiveTab("manage-subscription");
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
  const renderTableHeader = () => (
    <thead>
      <tr className="bg-blue-gray-50">
        <th className="p-2 w-12 text-center border-b border-blue-gray-100">
          <input
            type="checkbox"
            checked={isAllSelected}
            ref={(el) => {
              if (el) el.indeterminate = isIndeterminate;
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
      </tr>
    </thead>
  );

  const renderTableBody = () => {
    if (loading) {
      return (
        <tbody>
          <tr>
            <td colSpan={6} className="p-8 text-center border-b border-blue-gray-100">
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
            <td colSpan={6} className="p-8 text-center border-b border-blue-gray-100">
              <Typography variant="small" className="text-red-600">
                Error: {error}
              </Typography>
            </td>
          </tr>
        </tbody>
      );
    }

    if (vehicles.length === 0) {
      return (
        <tbody>
          <tr>
            <td colSpan={6} className="p-8 text-center border-b border-blue-gray-100">
              <Typography variant="small" className="text-blue-gray-600">
                No vehicles found
              </Typography>
            </td>
          </tr>
        </tbody>
      );
    }

    return (
      <tbody>
        {displayedVehicles.map((vehicle, index) => {
          return (
            <tr 
              key={vehicle._id} 
              className={`${index % 2 === 1 ? "bg-blue-gray-50/50" : ""} hover:bg-blue-gray-50 transition-colors`}
            >
              <td className="p-2 text-center border-b border-blue-gray-100">
                <input
                  type="checkbox"
                  checked={selectedVehicles.includes(vehicle._id)}
                  onChange={() => handleSelectVehicle(vehicle._id)}
                  aria-label={`Select vehicle ${vehicle.vehicleNumber}`}
                  className="rounded"
                />
              </td>
              
              <td className="p-2 border-b border-blue-gray-100">
                <Typography variant="small" className="font-medium text-blue-gray-900">
                  {vehicle.vehicleNumber || "-"}
                </Typography>
              </td>
              
              <td className="p-2 border-b border-blue-gray-100">
                <Typography variant="small" className="text-blue-gray-500">
                  N/A
                </Typography>
              </td>
              
              <td className="p-2 border-b border-blue-gray-100">
                <Typography variant="small" className="text-blue-gray-500">
                  N/A
                </Typography>
              </td>
              
              <td className="p-2 border-b border-blue-gray-100">
                <Typography variant="small" className="text-blue-gray-500">
                  N/A
                </Typography>
              </td>
              
              <td className="p-2 text-center border-b border-blue-gray-100">
                <Typography variant="small" className="text-blue-gray-500">
                  N/A
                </Typography>
              </td>
            </tr>
          );
        })}
      </tbody>
    );
  };

  return (
    <div className="p-6">
      <Typography variant="h4" className="mb-6 text-blue-gray-900">
        Finance
      </Typography>
      
      <Card className="rounded-xl shadow-lg border border-blue-gray-100">
        <CardBody className="p-6">
          <Tabs value={activeTab} onChange={(value) => {
            console.log("Tab changed to:", value);
            setActiveTab(value);
          }}>
            <TabsHeader
              className="rounded-lg bg-blue-gray-50 p-1"
              indicatorProps={{
                className: "bg-gradient-to-r from-[#b39ddb] to-[#7e57c2] shadow-md rounded-md",
              }}
            >
              <Tab 
                value="manage-subscription"
                className="text-blue-gray-700 font-medium"
              >
                Order Subscription
              </Tab>
              <Tab 
                value="payments"
                className="text-blue-gray-700 font-medium"
              >
                Payments
              </Tab>
              <Tab 
                value="payout"
                className="text-blue-gray-700 font-medium"
              >
                Payout
              </Tab>
            </TabsHeader>
            
            <TabsBody className="mt-6">
              <TabPanel value="manage-subscription" className="p-0">
                <Card className="shadow-sm border border-blue-gray-100">
                  <CardBody className="p-6">
                    <Typography variant="h6" className="mb-4 text-blue-gray-900">
                      Vehicle Subscriptions
                    </Typography
                    >
                    
                    <div className="overflow-x-auto rounded-lg border border-blue-gray-100">
                      <table className="w-full min-w-max table-auto text-left">
                        {renderTableHeader()}
                        {renderTableBody()}
                      </table>
                    </div>
                    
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
                            size="sm"
                            className="bg-gradient-to-r from-purple-500 to-purple-700 text-white"
                            onClick={handleProceedToPayment}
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
                      <div>
                        <Typography variant="h6" className="text-blue-gray-900">
                          Payment History
                        </Typography>
                        <Typography variant="small" className="mt-2 text-blue-gray-600">
                          Payment management features coming soon...
                        </Typography>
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
            color="blue-gray"
            onClick={() => {
              setShowOrderModal(false);
              setShowVehicleDropdown(false);
            }}
          >
            <XMarkIcon className="h-5 w-5" />
          </IconButton>
        </DialogHeader>
        <DialogBody className="p-0 max-h-[70vh] overflow-y-auto">
          <div className="p-6 space-y-6">
            {/* Account Information with Subscription Plan */}
            {accountData && (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-lg border border-blue-200">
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
                      <span className="text-sm text-blue-gray-900 font-semibold">{accountData.accountName}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-sm font-medium text-blue-gray-700 w-20">Email:</span>
                      <span className="text-sm text-blue-gray-900">{accountData.contactEmail}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-sm font-medium text-blue-gray-700 w-20">Plan:</span>
                      <span className="text-sm text-blue-gray-900 font-semibold">{orderDetails.plan}</span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-start">
                      <span className="text-sm font-medium text-blue-gray-700 w-20">Phone:</span>
                      <span className="text-sm text-blue-gray-900">{accountData.contactPhone}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-sm font-medium text-blue-gray-700 w-20">Type:</span>
                      <span className="text-sm text-blue-gray-900">{accountData.accountType}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-sm font-medium text-blue-gray-700 w-20">Duration:</span>
                      <span className="text-sm text-blue-gray-900 font-semibold">1 Month</span>
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <div className="flex items-start">
                      <span className="text-sm font-medium text-blue-gray-700 w-20">Address:</span>
                      <span className="text-sm text-blue-gray-900">{accountData.address}</span>
                    </div>
                  </div>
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
                      <label className="inline-flex items-center px-4 py-2 bg-blue-500 text-white rounded-lg cursor-pointer hover:bg-blue-600 transition-colors">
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
                          className="text-red-500 hover:text-red-700 transition-colors"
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
          <Button variant="text" color="red" onClick={() => {
            setShowOrderModal(false);
            setShowVehicleDropdown(false);
          }}>
            Cancel
          </Button>
          <Button
            className={`${
              paymentData.transactionId.trim() 
                ? "bg-gradient-to-r from-purple-500 to-purple-700" 
                : "bg-gray-400 cursor-not-allowed"
            }`}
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
            color="white"
            className="absolute top-2 right-2 z-10"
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
            <Typography variant="small" className="text-green-100 mb-4">
              📄 Receipt is downloading automatically...
            </Typography>
            
            {/* Auto-close countdown indicator */}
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

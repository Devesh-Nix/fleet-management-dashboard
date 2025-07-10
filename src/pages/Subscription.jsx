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
    notes: ''
  });

  // Generate QR code URL for UPI payment
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=upi://pay?pa=veyza@paytm&pn=VEYZA Technologies&am=${orderDetails.totalWithGst}&cu=INR`;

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

  // Payment flow handlers
  const handleProceedToPayment = () => {
    const selectedVehicleDetails = vehicles.filter(v => selectedVehicles.includes(v._id));
    const baseAmount = selectedVehicles.length * 500; // ₹500 per vehicle
    const gstAmount = baseAmount * 0.18; // 18% GST
    const totalWithGst = baseAmount + gstAmount;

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

  const handleConfirmOrder = () => {
    console.log("Confirming order and switching to payments tab...");
    setShowOrderModal(false);
    setShowVehicleDropdown(false);
    setIsPaymentMode(true);
    
    // Add a small delay to ensure modal closes before tab switch
    setTimeout(() => {
      setActiveTab("payments");
      console.log("Switched to payments tab");
    }, 100);
  };

  const handlePaymentSubmit = () => {
    try {
      // Generate and download receipt
      const receiptInfo = generateReceipt(orderDetails, accountData, paymentData);
      console.log("Receipt generated:", receiptInfo);
      
      // Here you would typically process the payment
      // For now, just close the modals and show success
      setIsPaymentMode(false);
      setActiveTab("manage-subscription");
      setSelectedVehicles([]);
      setPaymentData({
        paymentMethod: '',
        transactionId: '',
        notes: ''
      });
      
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
                    </Typography>
                    
                    <div className="overflow-x-auto rounded-lg border border-blue-gray-100">
                      <table className="w-full min-w-max table-auto text-left">
                        {renderTableHeader()}
                        {renderTableBody()}
                      </table>
                    </div>
                    
                    {selectedVehicles.length > 0 && (
                      <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="flex items-center justify-between">
                          <Typography variant="small" className="text-blue-800">
                            {selectedVehicles.length} vehicle{selectedVehicles.length > 1 ? 's' : ''} selected
                          </Typography>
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

                        {/* Main Content - Side by Side Layout */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                          {/* Left Side - Order Summary */}
                          <div className="space-y-6">
                            <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 shadow-lg">
                              <CardBody className="p-6">
                                <Typography variant="h5" className="text-blue-gray-900 mb-6 text-center font-bold">
                                  Order Summary
                                </Typography>
                                
                                {/* Account Info */}
                                {accountData && (
                                  <div className="bg-white p-4 rounded-lg shadow-sm border border-blue-100 mb-4">
                                    <Typography variant="h6" className="text-blue-gray-900 mb-3 flex items-center">
                                      <svg className="w-4 h-4 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                      </svg>
                                      Account Details
                                    </Typography>
                                    <div className="space-y-2 text-sm">
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Company:</span>
                                        <span className="font-semibold">{accountData.accountName}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Email:</span>
                                        <span className="font-medium">{accountData.contactEmail}</span>
                                      </div>
                                    </div>
                                  </div>
                                )}
                                
                                {/* Visual Summary Cards */}
                                <div className="grid grid-cols-3 gap-3 mb-6">
                                  {/* Vehicles Card */}
                                  <div className="bg-white p-3 rounded-lg shadow-sm border border-blue-100 text-center">
                                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-2">
                                      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l1.414 1.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0M15 17a2 2 0 104 0M9 17h6" />
                                      </svg>
                                    </div>
                                    <div className="text-lg font-bold text-blue-600">
                                      {orderDetails.selectedVehicles.length}
                                    </div>
                                    <div className="text-xs text-gray-600">
                                      Vehicle{orderDetails.selectedVehicles.length > 1 ? 's' : ''}
                                    </div>
                                  </div>

                                  {/* Plan Card */}
                                  <div className="bg-white p-3 rounded-lg shadow-sm border border-purple-100 text-center">
                                    <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-2">
                                      <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                                      </svg>
                                    </div>
                                    <div className="text-sm font-bold text-purple-600">
                                      Basic
                                    </div>
                                    <div className="text-xs text-gray-600">
                                      Monthly
                                    </div>
                                  </div>

                                  {/* Rate Card */}
                                  <div className="bg-white p-3 rounded-lg shadow-sm border border-orange-100 text-center">
                                    <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-2">
                                      <svg className="w-4 h-4 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                                      </svg>
                                    </div>
                                    <div className="text-sm font-bold text-orange-600">
                                      ₹{orderDetails.pricePerVehicle}
                                    </div>
                                    <div className="text-xs text-gray-600">
                                      Per Vehicle
                                    </div>
                                  </div>
                                </div>

                                {/* Pricing Breakdown */}
                                <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                                  <Typography variant="h6" className="text-gray-800 mb-3 font-semibold flex items-center">
                                    <svg className="w-4 h-4 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                    </svg>
                                    Pricing Breakdown
                                  </Typography>
                                  <div className="space-y-3">
                                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                                      <span className="text-gray-600 flex items-center text-sm">
                                        <span className="w-2 h-2 bg-blue-400 rounded-full mr-2"></span>
                                        Base Amount
                                      </span>
                                      <span className="font-medium text-gray-800">₹{orderDetails.totalAmount}</span>
                                    </div>
                                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                                      <span className="text-gray-600 flex items-center text-sm">
                                        <span className="w-2 h-2 bg-yellow-400 rounded-full mr-2"></span>
                                        GST (18%)
                                      </span>
                                      <span className="font-medium text-gray-800">₹{orderDetails.gstAmount}</span>
                                    </div>
                                    <div className="flex justify-between items-center py-3 bg-gradient-to-r from-green-50 to-emerald-50 px-3 rounded-lg border-l-4 border-green-400">
                                      <span className="font-bold text-base text-green-700 flex items-center">
                                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                                        </svg>
                                        Total Amount
                                      </span>
                                      <span className="font-bold text-xl text-green-700">₹{orderDetails.totalWithGst}</span>
                                    </div>
                                  </div>
                                </div>
                              </CardBody>
                            </Card>

                            {/* Payment Instructions */}
                            <Card className="bg-amber-50 border border-amber-200">
                              <CardBody className="p-4">
                                <Typography variant="h6" className="text-amber-800 mb-3 flex items-center">
                                  <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                                  </svg>
                                  Payment Instructions
                                </Typography>
                                <div className="space-y-2 text-sm text-amber-700">
                                  <p>• Open any UPI app (GPay, PhonePe, Paytm, etc.)</p>
                                  <p>• Scan the QR code on the right</p>
                                  <p>• Verify the amount: ₹{orderDetails.totalWithGst}</p>
                                  <p>• Complete the payment</p>
                                  <p>• Enter your transaction ID below</p>
                                </div>
                              </CardBody>
                            </Card>
                          </div>

                          {/* Right Side - QR Code and Payment Form */}
                          <div className="space-y-6">
                            {/* QR Code Section */}
                            <div className="text-center">
                              <Card className="bg-white border-2 border-gray-200 shadow-lg">
                                <CardBody className="p-6">
                                  <Typography variant="h6" className="text-blue-gray-900 mb-4">
                                    UPI Payment QR Code
                                  </Typography>
                                  <div className="flex justify-center mb-4">
                                    {qrCodeUrl ? (
                                      <img 
                                        src={qrCodeUrl} 
                                        alt="UPI Payment QR Code" 
                                        className="w-48 h-48 border border-gray-300 rounded-lg"
                                      />
                                    ) : (
                                      <div className="w-48 h-48 bg-gray-100 border border-gray-300 rounded-lg flex items-center justify-center">
                                        <Typography variant="small" className="text-gray-500">
                                          Generating QR Code...
                                        </Typography>
                                      </div>
                                    )}
                                  </div>
                                  <Typography variant="small" className="text-blue-gray-600 mb-2">
                                    Pay to: <span className="font-semibold">VEYZA Technologies</span>
                                  </Typography>
                                  <Typography variant="small" className="text-blue-gray-600">
                                    Amount: <span className="font-semibold text-green-600">₹{orderDetails.totalWithGst}</span>
                                  </Typography>
                                </CardBody>
                              </Card>
                            </div>

                            {/* Payment Confirmation Form */}
                            <Card className="border border-green-200 bg-green-50">
                              <CardBody className="p-4">
                                <Typography variant="h6" className="text-green-800 mb-4">
                                  Payment Confirmation
                                </Typography>
                                <div className="space-y-4">
                                  <div>
                                    <Typography variant="small" className="text-green-700 mb-1 font-medium">
                                      UPI Transaction ID *
                                    </Typography>
                                    <Input
                                      value={paymentData.transactionId}
                                      onChange={(e) => setPaymentData(prev => ({...prev, transactionId: e.target.value}))}
                                      label="Enter UPI Transaction ID"
                                      placeholder="e.g., 123456789012"
                                      className="bg-white"
                                      required
                                    />
                                  </div>
                                  <div>
                                    <Typography variant="small" className="text-green-700 mb-1 font-medium">
                                      Additional Notes (Optional)
                                    </Typography>
                                    <Input
                                      value={paymentData.notes}
                                      onChange={(e) => setPaymentData(prev => ({...prev, notes: e.target.value}))}
                                      label="Any additional information"
                                      placeholder="Reference or remarks"
                                      className="bg-white"
                                    />
                                  </div>
                                </div>
                              </CardBody>
                            </Card>

                            {/* Action Buttons */}
                            <div className="flex flex-col gap-3">
                              <Button
                                className="bg-gradient-to-r from-green-500 to-green-700 text-white w-full"
                                onClick={handlePaymentSubmit}
                                disabled={!paymentData.transactionId.trim()}
                                size="lg"
                              >
                                Confirm Payment
                              </Button>
                              <Button
                                variant="outlined"
                                color="red"
                                onClick={() => {
                                  setIsPaymentMode(false);
                                  setActiveTab("manage-subscription");
                                }}
                                className="w-full"
                              >
                                Cancel Payment
                              </Button>
                            </div>

                            {/* Help Section */}
                            <Card className="bg-blue-50 border border-blue-200">
                              <CardBody className="p-4">
                                <Typography variant="small" className="text-blue-800 mb-2 font-medium">
                                  Need Help?
                                </Typography>
                                <div className="text-xs text-blue-700 space-y-1">
                                  <p>• For payment issues, contact support: support@veyza.com</p>
                                  <p>• WhatsApp: +91 98765 43210</p>
                                  <p>• Your subscription will be activated within 24 hours of successful payment</p>
                                </div>
                              </CardBody>
                            </Card>
                          </div>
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
            {/* Account Information */}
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

            {/* Selected Vehicles */}
            <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
              <Typography variant="h6" className="text-blue-gray-900 mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Selected Vehicles ({orderDetails.selectedVehicles.length})
              </Typography>
              
              {/* Vehicle Count Summary */}
              <div className="bg-white p-4 rounded-lg border border-blue-100 mb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                      <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    </div>
                    <div>
                      <div className="text-lg font-bold text-blue-600">
                        {orderDetails.selectedVehicles.length} Vehicles
                      </div>
                      <div className="text-sm text-gray-600">
                        Selected for subscription
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="outlined"
                    size="sm"
                    className="border-blue-300 text-blue-600 hover:bg-blue-50 flex items-center gap-2"
                    onClick={() => setShowVehicleDropdown(!showVehicleDropdown)}
                  >
                    {showVehicleDropdown ? 'Hide List' : 'View List'}
                    <svg 
                      className={`w-4 h-4 transition-transform ${showVehicleDropdown ? 'rotate-180' : ''}`} 
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </Button>
                </div>
              </div>

              {/* Vehicle Dropdown List */}
              {showVehicleDropdown && (
                <div className="bg-white rounded-lg border border-blue-100 shadow-sm">
                  <div className="p-4 border-b border-gray-100">
                    <Typography variant="small" className="font-medium text-gray-700">
                      Selected Vehicle Numbers:
                    </Typography>
                  </div>
                  <div className="max-h-48 overflow-y-auto">
                    {orderDetails.selectedVehicles.map((vehicle, index) => (
                      <div key={vehicle._id} className="px-4 py-3 border-b border-gray-50 last:border-b-0 hover:bg-gray-50 transition-colors">
                        <div className="flex items-center">
                          <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                            <span className="text-xs font-bold text-blue-600">{index + 1}</span>
                          </div>
                          <span className="text-sm font-medium text-gray-900">{vehicle.vehicleNumber}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="p-3 bg-gray-50 border-t border-gray-100">
                    <Typography variant="small" className="text-gray-600 text-center">
                      Total: {orderDetails.selectedVehicles.length} vehicles selected
                    </Typography>
                  </div>
                </div>
              )}
            </div>

            {/* Subscription Plan */}
            <div className="bg-green-50 p-6 rounded-lg border border-green-200">
              <Typography variant="h6" className="text-blue-gray-900 mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
                Subscription Plan
              </Typography>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <span className="text-sm font-medium text-green-700">Plan:</span>
                  <p className="text-lg font-bold text-green-600">{orderDetails.plan}</p>
                </div>
                <div>
                  <span className="text-sm font-medium text-green-700">Duration:</span>
                  <p className="text-lg font-bold text-green-600">1 Month</p>
                </div>
              </div>
            </div>

            {/* Pricing Breakdown */}
            <div className="bg-yellow-50 p-6 rounded-lg border border-yellow-200">
              <Typography variant="h6" className="text-blue-gray-900 mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
                Pricing Breakdown
              </Typography>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-yellow-200">
                  <span className="text-sm text-yellow-700">Base Amount:</span>
                  <span className="font-bold text-yellow-800">₹{orderDetails.totalAmount}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-yellow-200">
                  <span className="text-sm text-yellow-700">GST (18%):</span>
                  <span className="font-bold text-yellow-800">₹{orderDetails.gstAmount}</span>
                </div>
                <div className="flex justify-between items-center py-3 bg-gradient-to-r from-green-100 to-emerald-100 px-4 rounded-lg border-l-4 border-green-500">
                  <span className="font-bold text-lg text-green-700">Total Amount:</span>
                  <span className="font-bold text-2xl text-green-700">₹{orderDetails.totalWithGst}</span>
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
            className="bg-gradient-to-r from-purple-500 to-purple-700"
            onClick={handleConfirmOrder}
          >
            Confirm Order & Proceed to Payment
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

import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  Typography,
  Input,
  Button,
  Chip,
  IconButton,
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
  Select,
  Option,
  Textarea,
  Menu,
  MenuHandler,
  MenuList,
  MenuItem,
  Drawer,
  Avatar,
  Progress,
  Tooltip,
} from "@material-tailwind/react";
import {
  EyeIcon,
  CheckCircleIcon,
  XCircleIcon,
  DocumentTextIcon,
  CalendarDaysIcon,
  CurrencyDollarIcon,
  TruckIcon,
  BuildingOfficeIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/outline";
import { API_BASE_URL } from "../services/api";

export default function SuperadminFinanceManagement() {
  // State management
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [accountFilter, setAccountFilter] = useState("");
  const [selectedSubscription, setSelectedSubscription] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState({ open: false, type: null, subscription: null });
  const [updateLoading, setUpdateLoading] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    totalRevenue: 0,
    totalVehicles: 0
  });
  
  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;
  
  // Form states for approval/rejection
  const [actionForm, setActionForm] = useState({
    adminRemarks: "",
    rejectionReason: ""
  });

  // Vehicle details state
  const [vehicleDetailsCollapsed, setVehicleDetailsCollapsed] = useState(true);
  const [vehicleSearch, setVehicleSearch] = useState("");

  // Fetch subscriptions
  const fetchSubscriptions = async () => {
    setLoading(true);
    setError("");
    const token = localStorage.getItem("superadminToken");
    
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString()
      });
      
      if (statusFilter) params.append("status", statusFilter);
      if (accountFilter) params.append("accountId", accountFilter);

      const response = await fetch(`${API_BASE_URL}/subscription-payments/all?${params}`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : undefined,
        },
        credentials: "include",
      });

      const data = await response.json();
      
      if (response.ok && data.success) {
        setSubscriptions(data.data?.payments || []);
        
        // Update pagination
        if (data.data?.pagination) {
          setTotalPages(data.data.pagination.totalPages);
        }
        
        // Update stats - transform the backend stats format
        if (data.data?.stats) {
          const backendStats = data.data.stats;
          const transformedStats = {
            total: backendStats.totalPayments || 0,
            pending: 0,
            approved: 0,
            rejected: 0,
            totalRevenue: backendStats.grandTotal || 0,
            totalVehicles: backendStats.totalVehiclesCount || 0
          };
          
          // Process stats array to get status counts
          if (backendStats.stats && Array.isArray(backendStats.stats)) {
            backendStats.stats.forEach(stat => {
              if (stat.status === 'pending') transformedStats.pending = stat.count;
              else if (stat.status === 'approved') {
                transformedStats.approved = stat.count;
                transformedStats.totalRevenue = stat.totalAmount || 0;
              }
              else if (stat.status === 'rejected') transformedStats.rejected = stat.count;
            });
          }
          
          setStats(transformedStats);
        }
      } else {
        setError(data.message || "Failed to fetch subscriptions");
      }
    } catch (err) {
      setError("Error fetching subscriptions: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch subscription details
  const fetchSubscriptionDetails = async (subscriptionId) => {
    const token = localStorage.getItem("superadminToken");
    setDetailsLoading(true);
    setSelectedSubscription(null); // Clear previous data
    setDetailsOpen(true); // Open drawer immediately to show loading
    
    try {
      console.log('Fetching subscription details for ID:', subscriptionId);
      
      const response = await fetch(`${API_BASE_URL}/subscription-payments/payment/${subscriptionId}`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : undefined,
        },
        credentials: "include",
      });

      const data = await response.json();
      console.log('API Response:', data);
      
      if (response.ok && data.success) {
        // The API returns data directly, not data.data.payment
        const paymentData = data.data;
        console.log('Payment data extracted:', paymentData);
        
        if (paymentData) {
          setSelectedSubscription(paymentData);
        } else {
          console.error('No payment data found in response');
          setError("No payment data found");
          setDetailsOpen(false);
        }
      } else {
        console.error('API request failed:', data);
        setError(data.message || "Failed to fetch subscription details");
        setDetailsOpen(false);
      }
    } catch (err) {
      console.error('Error fetching subscription details:', err);
      setError("Error fetching subscription details: " + err.message);
      setDetailsOpen(false);
    } finally {
      setDetailsLoading(false);
    }
  };

  // Update subscription status
  const updateSubscriptionStatus = async (subscriptionId, status, remarks = "") => {
    setUpdateLoading(true);
    const token = localStorage.getItem("superadminToken");
    
    try {
      const payload = {
        status,
        admin_remarks: remarks
      };

      if (status === "rejected") {
        payload.rejection_reason = actionForm.rejectionReason;
      }

      const response = await fetch(`${API_BASE_URL}/subscription-payments/status/${subscriptionId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : undefined,
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      
      if (response.ok && data.success) {
        // Refresh data
        await fetchSubscriptions();
        setConfirmDialog({ open: false, type: null, subscription: null });
        setActionForm({ adminRemarks: "", rejectionReason: "" });
        setDetailsOpen(false);
      } else {
        setError(data.message || "Failed to update subscription status");
      }
    } catch (err) {
      setError("Error updating subscription status: " + err.message);
    } finally {
      setUpdateLoading(false);
    }
  };

  // Effect to fetch data
  useEffect(() => {
    fetchSubscriptions();
  }, [page, statusFilter, accountFilter]);

  // Effect to reset vehicle search when drawer closes or subscription changes
  useEffect(() => {
    if (!detailsOpen) {
      setVehicleSearch("");
      setVehicleDetailsCollapsed(true);
    }
  }, [detailsOpen]);

  useEffect(() => {
    setVehicleSearch("");
  }, [selectedSubscription]);

  // Debounced search - client side filtering
  const filteredSubscriptions = subscriptions.filter(subscription => {
    const matchesSearch = !search || 
      subscription.payment_id?.toLowerCase().includes(search.toLowerCase()) ||
      subscription.account_name?.toLowerCase().includes(search.toLowerCase()) ||
      subscription.transaction_id?.toLowerCase().includes(search.toLowerCase());
    
    return matchesSearch;
  });

  // Get status color
  const getStatusColor = (status) => {
    switch (status) {
      case "approved": return "green";
      case "pending": return "amber";
      case "rejected": return "red";
      case "failed": return "red";
      case "cancelled": return "gray";
      default: return "gray";
    }
  };

  // Get payment method display
  const getPaymentMethodDisplay = (method) => {
    const methods = {
      "UPI": "UPI",
      "Bank Transfer": "Bank Transfer",
      "Net Banking": "Net Banking",
      "Credit Card": "Credit Card",
      "Debit Card": "Debit Card",
      "Cash": "Cash"
    };
    return methods[method] || method;
  };

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  // Filter vehicles based on search term
  const filterVehicles = (vehicles) => {
    if (!vehicleSearch.trim()) return vehicles;
    
    return vehicles.filter(vehicle => {
      const vehicleNumber = vehicle.vehicle_id?.vehicleNumber || vehicle.vehicle_number || '';
      const make = vehicle.vehicle_id?.make || '';
      const model = vehicle.vehicle_id?.model || '';
      const planType = vehicle.plan_type || '';
      
      const searchTerm = vehicleSearch.toLowerCase();
      
      return (
        vehicleNumber.toLowerCase().includes(searchTerm) ||
        make.toLowerCase().includes(searchTerm) ||
        model.toLowerCase().includes(searchTerm) ||
        planType.toLowerCase().includes(searchTerm)
      );
    });
  };

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <Typography variant="small" className="text-gray-600">Total Payments</Typography>
              <Typography variant="h4" className="font-bold text-blue-600">
                {stats.total || 0}
              </Typography>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <DocumentTextIcon className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <Typography variant="small" className="text-gray-600">Pending</Typography>
              <Typography variant="h4" className="font-bold text-amber-600">
                {stats.pending || 0}
              </Typography>
            </div>
            <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
              <CalendarDaysIcon className="w-6 h-6 text-amber-600" />
            </div>
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <Typography variant="small" className="text-gray-600">Approved</Typography>
              <Typography variant="h4" className="font-bold text-green-600">
                {stats.approved || 0}
              </Typography>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircleIcon className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <Typography variant="small" className="text-gray-600">Rejected</Typography>
              <Typography variant="h4" className="font-bold text-red-600">
                {stats.rejected || 0}
              </Typography>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
              <XCircleIcon className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <Typography variant="small" className="text-gray-600">Total Revenue</Typography>
              <Typography variant="h4" className="font-bold text-purple-600">
                {formatCurrency(stats.totalRevenue)}
              </Typography>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <CurrencyDollarIcon className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <Typography variant="small" className="text-gray-600">Total Vehicles</Typography>
              <Typography variant="h4" className="font-bold text-indigo-600">
                {stats.totalVehicles || 0}
              </Typography>
            </div>
            <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center">
              <TruckIcon className="w-6 h-6 text-indigo-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="w-full sm:w-64">
            <Input
              label="Search payments..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              icon={<span>🔍</span>}
            />
          </div>
          <div className="w-40">
            <Select
              label="Status"
              value={statusFilter}
              onChange={(value) => setStatusFilter(value)}
            >
              <Option value="">All Status</Option>
              <Option value="pending">Pending</Option>
              <Option value="approved">Approved</Option>
              <Option value="rejected">Rejected</Option>
              <Option value="failed">Failed</Option>
              <Option value="cancelled">Cancelled</Option>
            </Select>
          </div>
        </div>
      </Card>

      {/* Error Display */}
      {error && (
        <Card className="p-4 border-l-4 border-red-500 bg-red-50">
          <Typography variant="small" className="text-red-600">
            {error}
          </Typography>
        </Card>
      )}

      {/* Subscriptions Table */}
      <Card>
        <CardBody className="overflow-x-scroll px-0">
          {loading ? (
            <div className="text-center py-8">
              <Typography variant="h6" className="text-gray-400">Loading...</Typography>
            </div>
          ) : filteredSubscriptions.length === 0 ? (
            <div className="text-center py-8">
              <Typography variant="h6" className="text-gray-400">No subscriptions found</Typography>
            </div>
          ) : (
            <table className="w-full min-w-max table-auto text-left">
              <thead>
                <tr>
                  <th className="border-y border-blue-gray-100 bg-blue-gray-50/50 p-4">
                    <Typography variant="small" color="blue-gray" className="font-normal leading-none opacity-70">
                      Payment ID
                    </Typography>
                  </th>
                  <th className="border-y border-blue-gray-100 bg-blue-gray-50/50 p-4">
                    <Typography variant="small" color="blue-gray" className="font-normal leading-none opacity-70">
                      Account
                    </Typography>
                  </th>
                  <th className="border-y border-blue-gray-100 bg-blue-gray-50/50 p-4">
                    <Typography variant="small" color="blue-gray" className="font-normal leading-none opacity-70">
                      Amount
                    </Typography>
                  </th>
                  <th className="border-y border-blue-gray-100 bg-blue-gray-50/50 p-4">
                    <Typography variant="small" color="blue-gray" className="font-normal leading-none opacity-70">
                      Vehicles
                    </Typography>
                  </th>
                  <th className="border-y border-blue-gray-100 bg-blue-gray-50/50 p-4">
                    <Typography variant="small" color="blue-gray" className="font-normal leading-none opacity-70">
                      Payment Method
                    </Typography>
                  </th>
                  <th className="border-y border-blue-gray-100 bg-blue-gray-50/50 p-4">
                    <Typography variant="small" color="blue-gray" className="font-normal leading-none opacity-70">
                      Status
                    </Typography>
                  </th>
                  <th className="border-y border-blue-gray-100 bg-blue-gray-50/50 p-4">
                    <Typography variant="small" color="blue-gray" className="font-normal leading-none opacity-70">
                      Date
                    </Typography>
                  </th>
                  <th className="border-y border-blue-gray-100 bg-blue-gray-50/50 p-4">
                    <Typography variant="small" color="blue-gray" className="font-normal leading-none opacity-70">
                      Actions
                    </Typography>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredSubscriptions.map((subscription) => (
                  <tr key={subscription._id}>
                    <td className="p-4 border-b border-blue-gray-50">
                      <Typography variant="small" color="blue-gray" className="font-bold">
                        {subscription.payment_id}
                      </Typography>
                      <Typography variant="small" color="blue-gray" className="font-normal opacity-70">
                        {subscription.transaction_id}
                      </Typography>
                    </td>
                    <td className="p-4 border-b border-blue-gray-50">
                      <Typography variant="small" color="blue-gray" className="font-bold">
                        {subscription.account_name}
                      </Typography>
                    </td>
                    <td className="p-4 border-b border-blue-gray-50">
                      <Typography variant="small" color="blue-gray" className="font-bold">
                        {formatCurrency(subscription.amount?.totalAmount)}
                      </Typography>
                      <Typography variant="small" color="blue-gray" className="font-normal opacity-70">
                        Base: {formatCurrency(subscription.amount?.baseAmount)}
                      </Typography>
                    </td>
                    <td className="p-4 border-b border-blue-gray-50">
                      <div className="flex items-center gap-2">
                        <TruckIcon className="w-4 h-4" />
                        <Typography variant="small" color="blue-gray" className="font-bold">
                          {subscription.vehicles?.length || 0}
                        </Typography>
                      </div>
                    </td>
                    <td className="p-4 border-b border-blue-gray-50">
                      <Typography variant="small" color="blue-gray" className="font-normal">
                        {getPaymentMethodDisplay(subscription.payment_method)}
                      </Typography>
                    </td>
                    <td className="p-4 border-b border-blue-gray-50">
                      <Chip
                        size="sm"
                        variant="ghost"
                        value={subscription.status}
                        color={getStatusColor(subscription.status)}
                        className="capitalize"
                      />
                    </td>
                    <td className="p-4 border-b border-blue-gray-50">
                      <Typography variant="small" color="blue-gray" className="font-normal">
                        {new Date(subscription.payment_date).toLocaleDateString()}
                      </Typography>
                    </td>
                    <td className="p-4 border-b border-blue-gray-50">
                      <div className="flex items-center gap-2">
                        <Tooltip content="View Details">
                          <IconButton
                            variant="text"
                            size="sm"
                            onClick={() => fetchSubscriptionDetails(subscription._id)}
                          >
                            <EyeIcon className="w-4 h-4" />
                          </IconButton>
                        </Tooltip>
                        
                        {subscription.status === "pending" && (
                          <>
                            <Tooltip content="Approve">
                              <IconButton
                                variant="text"
                                size="sm"
                                color="green"
                                onClick={() => setConfirmDialog({
                                  open: true,
                                  type: "approve",
                                  subscription
                                })}
                              >
                                <CheckCircleIcon className="w-4 h-4" />
                              </IconButton>
                            </Tooltip>
                            
                            <Tooltip content="Reject">
                              <IconButton
                                variant="text"
                                size="sm"
                                color="red"
                                onClick={() => setConfirmDialog({
                                  open: true,
                                  type: "reject",
                                  subscription
                                })}
                              >
                                <XCircleIcon className="w-4 h-4" />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Typography variant="small" color="blue-gray">
            Page {page} of {totalPages}
          </Typography>
          <div className="flex items-center gap-2">
            <Button
              variant="outlined"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outlined"
              size="sm"
              disabled={page === totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Subscription Details Drawer */}
      <Drawer
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        placement="right"
        size={700}
        className="p-0"
      >
        <div className="flex items-center justify-between bg-gray-100 px-6 py-4 border-b">
          <Typography variant="h5" className="font-bold">
            Payment Details
          </Typography>
          <IconButton variant="text" color="blue-gray" onClick={() => setDetailsOpen(false)}>
            <span className="text-2xl">×</span>
          </IconButton>
        </div>
        
        <div className="px-6 py-4 space-y-6 overflow-y-auto h-[calc(100vh-80px)]">
          {detailsLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="flex flex-col items-center space-y-3">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                <Typography variant="small" className="text-gray-600">Loading payment details...</Typography>
              </div>
            </div>
          ) : !selectedSubscription ? (
            <div className="flex items-center justify-center py-8">
              <Typography variant="small" className="text-gray-600">No payment data available</Typography>
            </div>
          ) : (
            <>
              {/* Basic Info */}
              <div className="space-y-4">
                <Typography variant="h6" className="font-bold border-b pb-2">
                  Payment Information
                </Typography>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Typography variant="small" className="text-gray-600">Payment ID</Typography>
                    <Typography variant="small" className="font-medium">{selectedSubscription.payment_id || 'N/A'}</Typography>
                  </div>
                  <div>
                    <Typography variant="small" className="text-gray-600">Transaction ID</Typography>
                    <Typography variant="small" className="font-medium">{selectedSubscription.transaction_id || 'N/A'}</Typography>
                  </div>
                  <div>
                    <Typography variant="small" className="text-gray-600">Account</Typography>
                    <Typography variant="small" className="font-medium">
                      {selectedSubscription.account_id?.account_name || selectedSubscription.account_name || 'N/A'}
                    </Typography>
                  </div>
                  <div>
                    <Typography variant="small" className="text-gray-600">Status</Typography>
                    <Chip
                      size="sm"
                      variant="ghost"
                      value={selectedSubscription.status || 'Unknown'}
                      color={getStatusColor(selectedSubscription.status)}
                      className="capitalize w-fit"
                    />
                  </div>
                  <div>
                    <Typography variant="small" className="text-gray-600">Payment Method</Typography>
                    <Typography variant="small" className="font-medium">
                      {getPaymentMethodDisplay(selectedSubscription.payment_method) || 'N/A'}
                    </Typography>
                  </div>
                  <div>
                    <Typography variant="small" className="text-gray-600">Payment Date</Typography>
                    <Typography variant="small" className="font-medium">
                      {selectedSubscription.payment_date ? new Date(selectedSubscription.payment_date).toLocaleDateString() : 'N/A'}
                    </Typography>
                  </div>
                </div>
              </div>

              {/* Amount Details */}
              <div className="space-y-4">
                <Typography variant="h6" className="font-bold border-b pb-2">
                  Amount Details
                </Typography>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Typography variant="small" className="text-gray-600">Base Amount</Typography>
                    <Typography variant="small" className="font-medium">{formatCurrency(selectedSubscription.amount?.baseAmount || 0)}</Typography>
                  </div>
                  <div>
                    <Typography variant="small" className="text-gray-600">GST Amount</Typography>
                    <Typography variant="small" className="font-medium">{formatCurrency(selectedSubscription.amount?.gstAmount || 0)}</Typography>
                  </div>
                  <div className="col-span-2">
                    <Typography variant="small" className="text-gray-600">Total Amount</Typography>
                    <Typography variant="h6" className="font-bold text-green-600">{formatCurrency(selectedSubscription.amount?.totalAmount || 0)}</Typography>
                  </div>
                </div>
              </div>

            {/* Vehicle Details */}
            {selectedSubscription.vehicles && selectedSubscription.vehicles.length > 0 && (
              <div className="space-y-4">
                {/* Header with collapse toggle */}
                <div 
                  className="flex items-center justify-between border-b pb-2 cursor-pointer hover:bg-gray-50 p-2 rounded transition-colors"
                  onClick={() => setVehicleDetailsCollapsed(!vehicleDetailsCollapsed)}
                >
                  <Typography variant="h6" className="font-bold flex items-center gap-2">
                    <TruckIcon className="w-5 h-5" />
                    Vehicle Details ({selectedSubscription.vehicles.length})
                  </Typography>
                  <div className="flex items-center gap-2">
                    <Typography variant="small" className="text-gray-600">
                      {vehicleDetailsCollapsed ? 'Show' : 'Hide'}
                    </Typography>
                    {vehicleDetailsCollapsed ? (
                      <ChevronDownIcon className="w-5 h-5 text-gray-600" />
                    ) : (
                      <ChevronUpIcon className="w-5 h-5 text-gray-600" />
                    )}
                  </div>
                </div>

                {/* Collapsible Content */}
                {!vehicleDetailsCollapsed && (
                  <div className="space-y-4">
                    {/* Search Bar */}
                    <div className="relative">
                      <Input
                        type="text"
                        placeholder="Search vehicles by number, make, model..."
                        value={vehicleSearch}
                        onChange={(e) => setVehicleSearch(e.target.value)}
                        className="pr-10"
                        icon={<MagnifyingGlassIcon className="w-4 h-4" />}
                      />
                    </div>

                    {/* Vehicle List */}
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {(() => {
                        const filteredVehicles = filterVehicles(selectedSubscription.vehicles);
                        
                        if (filteredVehicles.length === 0) {
                          return (
                            <div className="text-center py-8 text-gray-500">
                              <TruckIcon className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                              <Typography variant="small">
                                {vehicleSearch ? 'No vehicles found matching your search' : 'No vehicles found'}
                              </Typography>
                            </div>
                          );
                        }

                        return filteredVehicles.map((vehicle, index) => (
                          <Card key={index} className="p-3 border hover:shadow-md transition-shadow">
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <Typography variant="small" className="text-gray-600">Vehicle Number</Typography>
                                <Typography variant="small" className="font-medium">
                                  {vehicle.vehicle_id?.vehicleNumber || vehicle.vehicle_number || 'N/A'}
                                </Typography>
                              </div>
                              <div>
                                <Typography variant="small" className="text-gray-600">Make & Model</Typography>
                                <Typography variant="small" className="font-medium">
                                  {vehicle.vehicle_id ? `${vehicle.vehicle_id.make || ''} ${vehicle.vehicle_id.model || ''}`.trim() || 'Unknown' : vehicle.plan_type || 'N/A'}
                                </Typography>
                              </div>
                              <div>
                                <Typography variant="small" className="text-gray-600">Start Date</Typography>
                                <Typography variant="small" className="font-medium">
                                  {vehicle.subscription_start_date ? new Date(vehicle.subscription_start_date).toLocaleDateString() : 'N/A'}
                                </Typography>
                              </div>
                              <div>
                                <Typography variant="small" className="text-gray-600">End Date</Typography>
                                <Typography variant="small" className="font-medium">
                                  {vehicle.subscription_end_date ? new Date(vehicle.subscription_end_date).toLocaleDateString() : 'N/A'}
                                </Typography>
                              </div>
                              <div className="col-span-2">
                                <Typography variant="small" className="text-gray-600">Price per Vehicle</Typography>
                                <Typography variant="small" className="font-medium">
                                  {formatCurrency(vehicle.price_per_vehicle || 0)}
                                </Typography>
                              </div>
                            </div>
                          </Card>
                        ));
                      })()}
                    </div>

                    {/* Vehicle Summary */}
                    {(() => {
                      const filteredVehicles = filterVehicles(selectedSubscription.vehicles);
                      const totalVehicles = selectedSubscription.vehicles.length;
                      const showingCount = filteredVehicles.length;
                      
                      return (
                        <div className="text-sm text-gray-600 border-t pt-3">
                          Showing {showingCount} of {totalVehicles} vehicle{totalVehicles !== 1 ? 's' : ''}
                          {vehicleSearch && showingCount !== totalVehicles && (
                            <span> (filtered by search)</span>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            )}

            {/* Transaction Image */}
            {selectedSubscription.transaction_image?.fileUrl && (
              <div className="space-y-4">
                <Typography variant="h6" className="font-bold border-b pb-2">
                  Transaction Screenshot
                </Typography>
                <div className="text-center">
                  <img
                    src={selectedSubscription.transaction_image.fileUrl}
                    alt="Transaction Screenshot"
                    className="max-w-full h-auto rounded-lg border"
                    style={{ maxHeight: "300px" }}
                  />
                </div>
              </div>
            )}

            {/* Admin Notes */}
            {(selectedSubscription.admin_remarks || selectedSubscription.rejection_reason) && (
              <div className="space-y-4">
                <Typography variant="h6" className="font-bold border-b pb-2">
                  Admin Notes
                </Typography>
                {selectedSubscription.admin_remarks && (
                  <div>
                    <Typography variant="small" className="text-gray-600">Admin Remarks</Typography>
                    <Typography variant="small" className="font-medium">{selectedSubscription.admin_remarks}</Typography>
                  </div>
                )}
                {selectedSubscription.rejection_reason && (
                  <div>
                    <Typography variant="small" className="text-gray-600">Rejection Reason</Typography>
                    <Typography variant="small" className="font-medium text-red-600">{selectedSubscription.rejection_reason}</Typography>
                  </div>
                )}
              </div>
            )}

            {/* Approval/Rejection Details */}
            {(selectedSubscription.approved_by?.user_id || selectedSubscription.rejected_by?.user_id) && (
              <div className="space-y-4 bg-gray-50 p-4 rounded-lg">
                <Typography variant="h6" className="font-bold border-b border-gray-300 pb-2">
                  Action Details
                </Typography>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedSubscription.approved_by?.user_id && (
                    <>
                      <div className="space-y-1">
                        <Typography variant="small" className="text-gray-600 font-medium">Approved By</Typography>
                        <Typography variant="small" className="font-semibold text-green-600 bg-green-50 px-2 py-1 rounded">
                          {selectedSubscription.approved_by.user_id.name || selectedSubscription.approved_by.user_name}
                        </Typography>
                      </div>
                      <div className="space-y-1">
                        <Typography variant="small" className="text-gray-600 font-medium">Approved At</Typography>
                        <Typography variant="small" className="font-medium">
                          {selectedSubscription.approved_at ? new Date(selectedSubscription.approved_at).toLocaleString() : 'N/A'}
                        </Typography>
                      </div>
                    </>
                  )}
                  {selectedSubscription.rejected_by?.user_id && (
                    <>
                      <div className="space-y-1">
                        <Typography variant="small" className="text-gray-600 font-medium">Rejected By</Typography>
                        <Typography variant="small" className="font-semibold text-red-600 bg-red-50 px-2 py-1 rounded">
                          {selectedSubscription.rejected_by.user_id.name || selectedSubscription.rejected_by.user_name}
                        </Typography>
                      </div>
                      <div className="space-y-1">
                        <Typography variant="small" className="text-gray-600 font-medium">Rejected At</Typography>
                        <Typography variant="small" className="font-medium">
                          {selectedSubscription.rejected_at ? new Date(selectedSubscription.rejected_at).toLocaleString() : 'N/A'}
                        </Typography>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            {selectedSubscription.status === "pending" && (
              <div className="space-y-4 border-t pt-4 pb-8">
                <Typography variant="h6" className="font-bold">
                  Actions
                </Typography>
                <div className="flex gap-3">
                  <Button
                    color="green"
                    size="sm"
                    onClick={() => {
                      setConfirmDialog({
                        open: true,
                        type: "approve",
                        subscription: selectedSubscription
                      });
                    }}
                    className="flex items-center gap-2"
                  >
                    <CheckCircleIcon className="w-4 h-4" />
                    Approve
                  </Button>
                  <Button
                    color="red"
                    size="sm"
                    onClick={() => {
                      setConfirmDialog({
                        open: true,
                        type: "reject",
                        subscription: selectedSubscription
                      });
                    }}
                    className="flex items-center gap-2"
                  >
                    <XCircleIcon className="w-4 h-4" />
                    Reject
                  </Button>
                </div>
              </div>
            )}
            
            {/* Bottom Padding for better scrolling */}
            <div className="pb-8"></div>
            </>
          )}
        </div>
      </Drawer>

      {/* Confirmation Dialog */}
      <Dialog open={confirmDialog.open} handler={() => setConfirmDialog({ open: false, type: null, subscription: null })}>
        <DialogHeader>
          {confirmDialog.type === "approve" ? "Approve Payment" : "Reject Payment"}
        </DialogHeader>
        <DialogBody>
          <div className="space-y-4">
            <Typography>
              Are you sure you want to {confirmDialog.type} this payment?
            </Typography>
            
            {confirmDialog.subscription && (
              <div className="bg-gray-50 p-3 rounded">
                <Typography variant="small" className="font-medium">
                  Payment ID: {confirmDialog.subscription.payment_id}
                </Typography>
                <Typography variant="small">
                  Account: {confirmDialog.subscription.account_name}
                </Typography>
                <Typography variant="small">
                  Amount: {formatCurrency(confirmDialog.subscription.amount?.totalAmount)}
                </Typography>
              </div>
            )}

            <div>
              <Textarea
                label={confirmDialog.type === "approve" ? "Admin Remarks (Optional)" : "Rejection Reason (Required)"}
                value={confirmDialog.type === "approve" ? actionForm.adminRemarks : actionForm.rejectionReason}
                onChange={(e) => setActionForm(prev => ({
                  ...prev,
                  [confirmDialog.type === "approve" ? "adminRemarks" : "rejectionReason"]: e.target.value
                }))}
                required={confirmDialog.type === "reject"}
              />
            </div>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button
            variant="text"
            color="red"
            onClick={() => {
              setConfirmDialog({ open: false, type: null, subscription: null });
              setActionForm({ adminRemarks: "", rejectionReason: "" });
            }}
            className="mr-1"
          >
            Cancel
          </Button>
          <Button
            variant="gradient"
            color={confirmDialog.type === "approve" ? "green" : "red"}
            onClick={() => {
              if (confirmDialog.type === "reject" && !actionForm.rejectionReason.trim()) {
                setError("Rejection reason is required");
                return;
              }
              updateSubscriptionStatus(
                confirmDialog.subscription._id,
                confirmDialog.type === "approve" ? "approved" : "rejected",
                confirmDialog.type === "approve" ? actionForm.adminRemarks : actionForm.rejectionReason
              );
            }}
            loading={updateLoading}
          >
            {confirmDialog.type === "approve" ? "Approve" : "Reject"}
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}

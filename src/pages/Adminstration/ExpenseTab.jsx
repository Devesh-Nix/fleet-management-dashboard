import React, { useState, useEffect } from "react";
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
  Dialog,
  Select,
  Option,
  Textarea,
} from "@material-tailwind/react";

// Constants
const EXPENSE_TYPES = [
  { value: "fuel", label: "Fuel" },
  { value: "maintenance", label: "Maintenance" },
  { value: "toll", label: "Toll" },
  { value: "parking", label: "Parking" },
  { value: "food", label: "Food" },
  { value: "other", label: "Other" },
];

const EXPENSE_STATUS = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
  PARTIALLY_APPROVED: "partially_approved",
};

// Status Badge Component
const StatusBadge = ({ status }) => {
  const getStatusColor = (status) => {
    switch (status) {
      case "pending": return "bg-yellow-100 text-yellow-800";
      case "approved": return "bg-green-100 text-green-800";
      case "rejected": return "bg-red-100 text-red-800";
      case "partially_approved": return "bg-amber-100 text-amber-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(status)}`}>
      {status.replace('_', ' ').toUpperCase()}
    </span>
  );
};

// Stats Card Component
const StatsCard = ({ title, value, subtitle, color, icon, onClick }) => {
  const getColorClass = (color) => {
    switch (color) {
      case "green": return "bg-green-50 border-green-200";
      case "red": return "bg-red-50 border-red-200";
      case "yellow": return "bg-yellow-50 border-yellow-200";
      case "amber": return "bg-amber-50 border-amber-200";
      default: return "bg-gray-50 border-gray-200";
    }
  };

  return (
    <div 
      className={`p-4 rounded-lg border ${getColorClass(color)} ${onClick ? 'cursor-pointer hover:shadow-md' : ''}`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div>
          <Typography variant="small" className="text-gray-600">{title}</Typography>
          <Typography variant="h6" className="font-bold">{value}</Typography>
          {subtitle && <Typography variant="small" className="text-gray-500">{subtitle}</Typography>}
        </div>
        <span className="text-2xl">{icon}</span>
      </div>
    </div>
  );
};

export default function ExpenseTab() {
  // State management
  const [activeTab, setActiveTab] = useState("add-expense");
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [vehicleDriverAssignments, setVehicleDriverAssignments] = useState({});
  
  // Form data
  const [formData, setFormData] = useState({
    vehicleNumber: "",
    driverName: "",
    expenseType: "",
    expenseDate: "",
    originalAmount: "",
    remarks: "",
    uploadedFile: null,
  });

  // Edit data
  const [editData, setEditData] = useState({
    approvedAmount: "",
    adminRemarks: "",
  });

  // Filters
  const [filters, setFilters] = useState({
    status: "",
    vehicleNumber: "",
    expenseType: "",
    startDate: "",
    endDate: "",
  });

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    partially_approved: 0,
  });

  const token = localStorage.getItem("authToken");
  // Fetch initial data
  useEffect(() => {
    fetchInitialData();
    fetchExpenses();
    fetchVehicleDriverAssignments();
  }, []);

  // Fetch vehicle-driver assignments
  const fetchVehicleDriverAssignments = async () => {
    try {
      const token = localStorage.getItem("authToken");
      if (!token) return;

      const response = await fetch("https://api.veyza.in/veyza-api/v0/vehicle-driver-assignments", {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        const assignments = data.assignments || [];
        
        // Create a map of vehicle number to driver info
        const assignmentMap = {};
        assignments.forEach(assignment => {
          // Extract vehicle number from populated vehicleId
          let vehicleNumber = null;
          if (assignment.vehicleId && typeof assignment.vehicleId === 'object') {
            vehicleNumber = assignment.vehicleId.vehicleNumber;
          } else {
            console.warn('ExpenseTab: Assignment missing populated vehicleId:', assignment);
            return; // Skip this assignment
          }
          
          // Extract driver info from populated driverId  
          let driverInfo = null;
          if (assignment.driverId && typeof assignment.driverId === 'object') {
            driverInfo = {
              driverName: assignment.driverId.driverName,
              driverContact: assignment.driverId.mobile
            };
          } else {
            console.warn('ExpenseTab: Assignment missing populated driverId:', assignment);
            return; // Skip this assignment
          }
          
          if (vehicleNumber && driverInfo && assignment.isActive) {
            assignmentMap[vehicleNumber] = driverInfo;
          }
        });
        
        setVehicleDriverAssignments(assignmentMap);
      }
    } catch (error) {
      console.error('Failed to fetch vehicle driver assignments:', error);
    }
  };

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      
      // Fetch vehicles
      const vehiclesResponse = await fetch("https://api.veyza.in/veyza-api/v0/get-live-location", {
        headers: { "Content-Type": "application/json" },
      });
      if (vehiclesResponse.ok) {
        const vehiclesData = await vehiclesResponse.json();
        setVehicles(vehiclesData?.slice(0, 100) || []);
      }
      
      // Fetch drivers
      const driversResponse = await fetch("https://api.veyza.in/veyza-api/v0/driver/all-locations", {
        headers: {
          "Content-Type": "application/json",
          "Authorization": token ? `Bearer ${token}` : "",
        },
      });
      if (driversResponse.ok) {
        const driversData = await driversResponse.json();
        setDrivers(driversData?.data || []);
      }
    } catch (err) {
      console.error("Error fetching initial data:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchExpenses = async () => {
    try {      setLoading(true);
      // Mock data for now - replace with actual API call
      const mockExpenses = [
        {
          _id: "1",
          vehicleNumber: "MH12AB3456",
          driverName: "John Doe",
          expenseType: "fuel",
          expenseDate: "2025-01-15T10:30:00",
          originalAmount: 1000,
          approvedAmount: 1000,
          status: "pending",
          remarks: "Fuel expense",
          adminRemarks: "",
          receiptFile: null,
          approvalDate: null,
          createdAt: "2025-01-15T10:30:00",
          updatedAt: "2025-01-15T10:30:00",
        },
      ];
      setExpenses(mockExpenses);
      
      // Calculate stats
      const newStats = {
        total: mockExpenses.length,
        pending: mockExpenses.filter(e => e.status === "pending").length,
        approved: mockExpenses.filter(e => e.status === "approved").length,
        rejected: mockExpenses.filter(e => e.status === "rejected").length,
        partially_approved: mockExpenses.filter(e => e.status === "partially_approved").length,
      };
      setStats(newStats);
    } catch (err) {
      console.error("Error fetching expenses:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  // Handlers
  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // If vehicle is selected, automatically set the assigned driver
    if (field === 'vehicleNumber' && value && vehicleDriverAssignments[value]) {
      setFormData(prev => ({ 
        ...prev, 
        [field]: value,
        driverName: vehicleDriverAssignments[value].driverName
      }));
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData(prev => ({ ...prev, uploadedFile: file }));
    }
  };

  const removeFile = () => {
    setFormData(prev => ({ ...prev, uploadedFile: null }));
  };
  const handleAddExpense = async () => {
    // Check if vehicle has assigned driver
    if (formData.vehicleNumber && !vehicleDriverAssignments[formData.vehicleNumber]) {
      alert("Cannot create expense: This vehicle has no assigned driver. Please assign a driver to this vehicle first in Vehicle Management.");
      return;
    }
    
    if (!formData.vehicleNumber || !formData.expenseType || !formData.originalAmount) {
      alert("Please fill all required fields");
      return;
    }
    
    if (!formData.driverName || formData.driverName.trim() === '') {
      alert("Driver name is required and must be automatically assigned from vehicle");
      return;
    }

    try {
      setLoading(true);
      // Add to local state for now - replace with actual API call
      const newExpense = {
        _id: Date.now().toString(),
        ...formData,
        originalAmount: parseFloat(formData.originalAmount),
        approvedAmount: parseFloat(formData.originalAmount),
        status: "pending",
        adminRemarks: "",
      };
      
      setExpenses(prev => [newExpense, ...prev]);
        // Reset form
      setFormData({
        vehicleNumber: "",
        driverName: "",
        expenseType: "",
        expenseDate: "",
        originalAmount: "",
        remarks: "",
        uploadedFile: null,
      });
      
      setActiveTab("all-expenses");
      alert("Expense added successfully!");
    } catch (err) {
      console.error("Error adding expense:", err);
      alert("Error adding expense");
    } finally {
      setLoading(false);
    }
  };
  const updateExpenseStatus = async (expenseId, status) => {
    setExpenses(prev => 
      prev.map(expense => 
        expense._id === expenseId 
          ? { 
              ...expense, 
              status,
              approvalDate: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            }
          : expense
      )
    );
  };

  const handleFilterChange = (name, value) => {
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const clearFilters = () => {
    setFilters({
      status: "",
      vehicleNumber: "",
      expenseType: "",
      startDate: "",
      endDate: "",
    });
  };

  const handleEditChange = (field, value) => {
    setEditData(prev => ({ ...prev, [field]: value }));
  };

  const handlePartialClick = (expense) => {
    setEditingExpenseId(expense._id);
    setEditData({
      approvedAmount: expense.originalAmount.toString(),
      adminRemarks: "",
    });
  };
  const savePartialUpdate = async (expenseId) => {
    setExpenses(prev => 
      prev.map(expense => 
        expense._id === expenseId 
          ? { 
              ...expense, 
              status: "partially_approved",
              approvedAmount: parseFloat(editData.approvedAmount),
              adminRemarks: editData.adminRemarks,
              approvalDate: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            }
          : expense
      )
    );
    setEditingExpenseId(null);
  };

  const handlePreview = (expense) => {
    if (expense.receiptFile) {
      setPreviewFile(expense.receiptFile);
      setPreviewOpen(true);
    }
  };

  // Render functions
  const renderForm = () => (
    <div className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          Error: {error}
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <Typography variant="small" className="mb-2 font-semibold text-gray-700">
            Select Vehicle *
          </Typography>
          <Select
            value={formData.vehicleNumber}
            onChange={(value) => handleInputChange("vehicleNumber", value)}
            label="Select Vehicle"
          >
            {vehicles.map((vehicle, index) => (
              <Option key={index} value={vehicle.vehicleNumber}>
                {vehicle.vehicleNumber}
              </Option>
            ))}
          </Select>
        </div>          <div>
          <Typography variant="small" className="mb-2 font-semibold text-gray-700">
            Select Driver *
          </Typography>
          {formData.vehicleNumber && vehicleDriverAssignments[formData.vehicleNumber] ? (
            // Show assigned driver (read-only)
            <div className="relative">
              <Input
                value={formData.driverName}
                label="Assigned Driver"
                disabled
                className="bg-blue-50"
              />
              <Typography variant="small" className="mt-1 text-blue-600">
                📍 Automatically assigned to {formData.vehicleNumber}
                <br />
                📞 Contact: {vehicleDriverAssignments[formData.vehicleNumber].driverContact}
              </Typography>
            </div>
          ) : formData.vehicleNumber ? (
            // No driver assigned to selected vehicle - block expense creation
            <div className="relative">
              <Input
                value="No driver assigned to this vehicle"
                label="Driver Status"
                disabled
                className="bg-red-50"
              />
              <Typography variant="small" className="mt-1 text-red-600">
                ⚠️ This vehicle has no assigned driver. Please assign a driver to this vehicle first in Vehicle Management.
              </Typography>
            </div>
          ) : (
            // No vehicle selected yet
            <div className="relative">
              <Input
                value=""
                label="Select vehicle first"
                disabled
                className="bg-gray-50"
              />
              <Typography variant="small" className="mt-1 text-gray-500">
                💡 Please select a vehicle first to see the assigned driver
              </Typography>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <Typography variant="small" className="mb-2 font-semibold text-gray-700">
            Select Expense Type *
          </Typography>
          <Select
            value={formData.expenseType}
            onChange={(value) => handleInputChange("expenseType", value)}
            label="Select Expense Type"
          >
            {EXPENSE_TYPES.map((type) => (
              <Option key={type.value} value={type.value}>
                {type.label}
              </Option>
            ))}
          </Select>
        </div>
          <div>
          <Typography variant="small" className="mb-2 font-semibold text-gray-700">
            Expense Date/Time *
          </Typography>
          <Input
            type="datetime-local"
            value={formData.expenseDate}
            onChange={(e) => handleInputChange("expenseDate", e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <Typography variant="small" className="mb-2 font-semibold text-gray-700">
            Expense Amount *
          </Typography>
          <Input
            type="number"
            value={formData.originalAmount}
            onChange={(e) => handleInputChange("originalAmount", e.target.value)}
            placeholder="Enter amount"
          />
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
              <div className="text-gray-500 text-sm">Click to upload file</div>
            </label>
          ) : (
            <div className="flex justify-between items-center border border-gray-300 p-3 rounded-lg bg-gray-50">
              <div>
                <p className="text-sm font-medium text-gray-900">{formData.uploadedFile.name}</p>
                <p className="text-xs text-gray-500">{(formData.uploadedFile.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              <Button size="sm" variant="text" color="red" onClick={removeFile}>
                Remove
              </Button>
            </div>
          )}
        </div>
      </div>

      <div>
        <Typography variant="small" className="mb-2 font-semibold text-gray-700">
          Remarks
        </Typography>
        <Textarea
          value={formData.remarks}
          onChange={(e) => handleInputChange("remarks", e.target.value)}
          placeholder="Enter any remarks..."
          rows={4}
        />
      </div>
    </div>
  );

  const renderStats = () => (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
      <StatsCard 
        title="Total" 
        value={stats.total} 
        color="gray" 
        icon="📊"
        onClick={() => handleFilterChange("status", "")}
      />
      <StatsCard 
        title="Pending" 
        value={stats.pending} 
        color="yellow" 
        icon="⏳"
        onClick={() => handleFilterChange("status", "pending")}
      />
      <StatsCard 
        title="Approved" 
        value={stats.approved} 
        color="green" 
        icon="✅"
        onClick={() => handleFilterChange("status", "approved")}
      />
      <StatsCard 
        title="Rejected" 
        value={stats.rejected} 
        color="red" 
        icon="❌"
        onClick={() => handleFilterChange("status", "rejected")}
      />
      <StatsCard 
        title="Partial" 
        value={stats.partially_approved} 
        color="amber" 
        icon="⚠️"
        onClick={() => handleFilterChange("status", "partially_approved")}
      />
    </div>
  );

  const renderFilters = () => (
    <div className="mb-6 p-4 bg-gray-50 rounded-lg">
      <Typography variant="h6" className="mb-4">Filters</Typography>
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <Select
          value={filters.status}
          onChange={(value) => handleFilterChange("status", value)}
          label="Status"
        >
          <Option value="">All Status</Option>
          <Option value="pending">Pending</Option>
          <Option value="approved">Approved</Option>
          <Option value="rejected">Rejected</Option>
          <Option value="partially_approved">Partially Approved</Option>
        </Select>

        <Select
          value={filters.vehicleNumber}
          onChange={(value) => handleFilterChange("vehicleNumber", value)}
          label="Vehicle"
        >
          <Option value="">All Vehicles</Option>
          {vehicles.map((vehicle, index) => (
            <Option key={index} value={vehicle.vehicleNumber}>
              {vehicle.vehicleNumber}
            </Option>
          ))}
        </Select>

        <Select
          value={filters.expenseType}
          onChange={(value) => handleFilterChange("expenseType", value)}
          label="Expense Type"
        >
          <Option value="">All Types</Option>
          {EXPENSE_TYPES.map((type) => (
            <Option key={type.value} value={type.value}>
              {type.label}
            </Option>
          ))}
        </Select>        <Input
          type="datetime-local"
          value={filters.startDate}
          onChange={(e) => handleFilterChange("startDate", e.target.value)}
          label="Start Date/Time"
        />

        <Input
          type="datetime-local"
          value={filters.endDate}
          onChange={(e) => handleFilterChange("endDate", e.target.value)}
          label="End Date/Time"
        />
      </div>
      
      <div className="mt-4 flex gap-2">
        <Button size="sm" onClick={clearFilters} variant="outlined">
          Clear Filters
        </Button>
      </div>
    </div>
  );

  return (
    <div className="w-full max-w-7xl mx-auto">
      <Card>
        <CardBody>
          <Tabs value={activeTab} onChange={setActiveTab}>
            <TabsHeader
              indicatorProps={{
                className:
                  "bg-gradient-to-r from-[#b39ddb] to-[#7e57c2]",
              }}
            >
              <Tab value="add-expense">Add Expense</Tab>
              <Tab value="all-expenses">All Expenses</Tab>
            </TabsHeader>
            <TabsBody>
              <TabPanel value="add-expense">
                {renderForm()}
                <div className="flex justify-end mt-6 gap-3">
                  <Button 
                    variant="outlined" 
                    color="gray" 
                    onClick={() => setActiveTab("all-expenses")}
                    disabled={loading}
                  >
                    Cancel
                  </Button>                  <Button 
                    color="blue" 
                    onClick={handleAddExpense}
                    disabled={loading || (formData.vehicleNumber && !vehicleDriverAssignments[formData.vehicleNumber])}
                  >
                    {loading ? "Adding..." : "Add Expense"}
                  </Button>
                </div>
              </TabPanel>
              
              <TabPanel value="all-expenses">
                {renderStats()}
                {renderFilters()}
                
                {loading ? (
                  <div className="flex justify-center py-8">
                    <div className="text-gray-500">Loading...</div>
                  </div>
                ) : error ? (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                    Error: {error}
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
                    <table className="min-w-full table-auto text-sm text-gray-700 bg-white">                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="px-4 py-3 text-left">Action</th>
                          <th className="px-4 py-3 text-left">Vehicle</th>
                          <th className="px-4 py-3 text-left">Driver</th>
                          <th className="px-4 py-3 text-left">Date/Time</th>
                          <th className="px-4 py-3 text-left">Type</th>
                          <th className="px-4 py-3 text-left">Original Amount</th>
                          <th className="px-4 py-3 text-left">Approved Amount</th>
                          <th className="px-4 py-3 text-left">Action Date/Time</th>
                          <th className="px-4 py-3 text-left">Remarks</th>
                          <th className="px-4 py-3 text-left">File</th>
                        </tr>
                      </thead>
                      <tbody>
                        {expenses.map((expense) => (
                          <tr key={expense._id} className="hover:bg-gray-50 border-b">
                            <td className="px-4 py-3">
                              {expense.status === "pending" ? (
                                editingExpenseId === expense._id ? (
                                  <div className="flex flex-col gap-2 min-w-48">
                                    <Input
                                      type="number"
                                      value={editData.approvedAmount}
                                      onChange={(e) => handleEditChange("approvedAmount", e.target.value)}
                                      size="sm"
                                      label="Approved Amount"
                                    />
                                    <Input
                                      type="text"
                                      value={editData.adminRemarks}
                                      onChange={(e) => handleEditChange("adminRemarks", e.target.value)}
                                      size="sm"
                                      label="Admin Remarks"
                                    />
                                    <div className="flex gap-1">
                                      <Button
                                        size="sm"
                                        color="amber"
                                        className="text-xs"
                                        onClick={() => savePartialUpdate(expense._id)}
                                        disabled={loading}
                                      >
                                        Save
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outlined"
                                        className="text-xs"
                                        onClick={() => setEditingExpenseId(null)}
                                      >
                                        Cancel
                                      </Button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex flex-wrap gap-1">
                                    <Button
                                      size="sm"
                                      variant="outlined"
                                      color="green"
                                      className="text-xs"
                                      onClick={() => updateExpenseStatus(expense._id, "approved")}
                                      disabled={loading}
                                    >
                                      Approve
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outlined"
                                      color="red"
                                      className="text-xs"
                                      onClick={() => updateExpenseStatus(expense._id, "rejected")}
                                      disabled={loading}
                                    >
                                      Reject
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outlined"
                                      color="amber"
                                      className="text-xs"
                                      onClick={() => handlePartialClick(expense)}
                                    >
                                      Partial
                                    </Button>
                                  </div>
                                )
                              ) : (
                                <StatusBadge status={expense.status} />
                              )}
                            </td>                            <td className="px-4 py-3">{expense.vehicleNumber || "-"}</td>
                            <td className="px-4 py-3">{expense.driverName || "-"}</td>
                            <td className="px-4 py-3">
                              {expense.expenseDate ? new Date(expense.expenseDate).toLocaleString('en-US', {
                                timeZone: 'Asia/Kolkata',
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: true
                              }).replace(/,/g, '') : '-'}
                            </td>
                            <td className="px-4 py-3 capitalize">
                              {expense.expenseType.replace('_', ' ')}
                            </td>
                            <td className="px-4 py-3">₹{expense.originalAmount.toFixed(2)}</td>                            <td className="px-4 py-3">
                              <span className={expense.originalAmount !== expense.approvedAmount ? 'text-amber-600 font-medium' : ''}>
                                ₹{expense.approvedAmount.toFixed(2)}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              {expense.status !== 'pending' && expense.approvalDate ? 
                                new Date(expense.approvalDate).toLocaleString('en-US', {
                                  timeZone: 'Asia/Kolkata',
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  hour12: true
                                }).replace(/,/g, '') : 
                                expense.status !== 'pending' && expense.updatedAt ? 
                                new Date(expense.updatedAt).toLocaleString('en-US', {
                                  timeZone: 'Asia/Kolkata',
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  hour12: true
                                }).replace(/,/g, '') : 
                                "-"
                              }
                            </td>
                            <td className="px-4 py-3 max-w-xs">
                              <div className="truncate" title={expense.remarks || expense.adminRemarks}>
                                {expense.adminRemarks || expense.remarks || "-"}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              {expense.receiptFile ? (
                                <button
                                  onClick={() => handlePreview(expense)}
                                  className="text-blue-600 underline text-sm hover:text-blue-800"
                                >
                                  View File
                                </button>
                              ) : (
                                "-"
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    
                    {expenses.length === 0 && (
                      <div className="text-center py-8 text-gray-500">
                        No expenses found
                      </div>
                    )}
                  </div>
                )}
              </TabPanel>
            </TabsBody>
          </Tabs>
        </CardBody>
      </Card>

      {/* File Preview Modal */}
      <Dialog 
        open={previewOpen} 
        size="lg" 
        handler={() => setPreviewOpen(false)}
      >
        <div className="flex justify-between items-center px-4 py-2 border-b">
          <Typography variant="h6">File Preview</Typography>
          <Button 
            size="sm" 
            variant="text" 
            color="red" 
            onClick={() => setPreviewOpen(false)}
          >
            Close
          </Button>
        </div>
        <div className="p-4">
          {previewFile ? (
            <div className="text-center">
              <Typography>File preview would appear here</Typography>
            </div>
          ) : (
            <Typography className="text-center">No file to preview</Typography>
          )}
        </div>
      </Dialog>
    </div>
  );
}
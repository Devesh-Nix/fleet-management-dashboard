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
  Dialog,
  Select,
  Option,
} from "@material-tailwind/react";
import { vehicleAPI, driverAPI } from "../../services/api";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import ErrorMessage from "../../components/common/ErrorMessage";
import StatsCard from "../../components/common/StatsCard";
import ExpenseForm from "../../components/expense/ExpenseForm";
import ExpenseTable from "../../components/expense/ExpenseTable";
import useExpenses from "../../hooks/useExpenses";
import { 
  EXPENSE_TYPES, 
  EXPENSE_STATUS, 
  formatCurrency,
  downloadAsCSV 
} from "../../utils/expenseUtils";

export default function ExpenseTabs() {
  // State management
  const [activeTab, setActiveTab] = useState("add-expense");
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState(null);
  
  // File preview state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  
  // Use our custom hook for expense management
  const {
    expenses,
    stats,
    loading,
    error,
    pagination,
    filters,
    createExpense,
    updateExpenseStatus,
    deleteExpense,
    updateFilters,
    resetFilters,
    changePage,
    retry,
  } = useExpenses();

  // Fetch initial data
  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoadingData(true);
      setDataError(null);
      
      const [vehiclesResponse, driversResponse] = await Promise.all([
        vehicleAPI.getLiveLocation(),
        driverAPI.getAllDrivers(),
      ]);
      
      setVehicles(vehiclesResponse?.slice(0, 100) || []);
      
      if (driversResponse?.status && driversResponse?.data) {
        setDrivers(driversResponse.data);
      }
    } catch (err) {
      setDataError(err.message);
      console.error("Error fetching initial data:", err);
    } finally {
      setLoadingData(false);
    }
  };

  // Handlers
  const handleExpenseSubmit = async (formData) => {
    const result = await createExpense(formData);
    if (result.success) {
      setActiveTab("all-expenses");
    }
    return result;
  };

  const handleStatusUpdate = async (expenseId, statusData) => {
    return await updateExpenseStatus(expenseId, statusData);
  };

  const handleExpenseDelete = async (expenseId) => {
    return await deleteExpense(expenseId);
  };

  const handleFilePreview = (expense) => {
    if (expense.receiptFile) {
      // Create URL for file preview
      const fileUrl = `https://api.veyza.in/veyza-api/v0/expense/${expense._id}/file`;
      setPreviewFile(fileUrl);
      setPreviewOpen(true);
    }
  };

  const handleFilterChange = useCallback((name, value) => {
    updateFilters({ [name]: value });
  }, [updateFilters]);

  const handleExportCSV = () => {
    if (expenses.length === 0) {
      alert("No data to export");
      return;
    }

    const exportData = expenses.map(expense => ({
      'Vehicle Number': expense.vehicleNumber,
      'Driver Name': expense.driverName,
      'Expense Type': expense.expenseType,
      'Expense Date': new Date(expense.expenseDate).toLocaleDateString(),
      'Original Amount': expense.originalAmount,
      'Approved Amount': expense.approvedAmount,
      'Status': expense.status,
      'Remarks': expense.remarks || '',
      'Admin Remarks': expense.adminRemarks || '',
      'Created Date': new Date(expense.createdAt).toLocaleDateString(),
    }));

    downloadAsCSV(exportData, `expenses_${new Date().toISOString().split('T')[0]}`);
  };

  // Render functions
  const renderFilters = () => (
    <div className="mb-6 p-4 bg-gray-50 rounded-lg">
      <div className="flex justify-between items-center mb-4">
        <Typography variant="h6">Filters</Typography>
        <div className="flex gap-2">
          <Button size="sm" onClick={resetFilters} variant="outlined">
            Clear Filters
          </Button>
          <Button size="sm" onClick={handleExportCSV} color="green" variant="outlined">
            Export CSV
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <Select
          value={filters.status || ""}
          onChange={(value) => handleFilterChange("status", value)}
          label="Status"
        >
          <Option value="">All Status</Option>
          <Option value={EXPENSE_STATUS.PENDING}>Pending</Option>
          <Option value={EXPENSE_STATUS.APPROVED}>Approved</Option>
          <Option value={EXPENSE_STATUS.REJECTED}>Rejected</Option>
          <Option value={EXPENSE_STATUS.PARTIALLY_APPROVED}>Partially Approved</Option>
        </Select>

        <Select
          value={filters.vehicleNumber || ""}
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
          value={filters.expenseType || ""}
          onChange={(value) => handleFilterChange("expenseType", value)}
          label="Expense Type"
        >
          <Option value="">All Types</Option>
          {EXPENSE_TYPES.map((type) => (
            <Option key={type.value} value={type.value}>
              {type.label}
            </Option>
          ))}
        </Select>

        <Input
          type="date"
          value={filters.startDate || ""}
          onChange={(e) => handleFilterChange("startDate", e.target.value)}
          label="Start Date"
        />

        <Input
          type="date"
          value={filters.endDate || ""}
          onChange={(e) => handleFilterChange("endDate", e.target.value)}
          label="End Date"
        />
      </div>
    </div>
  );

  const renderStats = () => (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
      <StatsCard
        title="Total Expenses"
        value={stats.total}
        subtitle={formatCurrency(stats.totalOriginalAmount || 0)}
        color="gray"
        icon="📊"
      />
      <StatsCard
        title="Pending"
        value={stats.pending}
        color="yellow"
        icon="⏳"
        onClick={() => handleFilterChange("status", EXPENSE_STATUS.PENDING)}
      />
      <StatsCard
        title="Approved"
        value={stats.approved}
        subtitle={formatCurrency(stats.totalApprovedAmount || 0)}
        color="green"
        icon="✅"
        onClick={() => handleFilterChange("status", EXPENSE_STATUS.APPROVED)}
      />
      <StatsCard
        title="Rejected"
        value={stats.rejected}
        color="red"
        icon="❌"
        onClick={() => handleFilterChange("status", EXPENSE_STATUS.REJECTED)}
      />
      <StatsCard
        title="Partial"
        value={stats.partially_approved}
        subtitle={`Saved: ${formatCurrency(stats.totalSavings || 0)}`}
        color="amber"
        icon="⚠️"
        onClick={() => handleFilterChange("status", EXPENSE_STATUS.PARTIALLY_APPROVED)}
      />
    </div>
  );

  const renderPagination = () => (
    <div className="flex justify-between items-center mt-6">
      <Typography variant="small" className="text-gray-600">
        Page {pagination.currentPage} of {pagination.totalPages}
      </Typography>
      
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outlined"
          disabled={pagination.currentPage === 1 || loading}
          onClick={() => changePage(pagination.currentPage - 1)}
        >
          Previous
        </Button>
        <Button
          size="sm"
          variant="outlined"
          disabled={pagination.currentPage === pagination.totalPages || loading}
          onClick={() => changePage(pagination.currentPage + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );

  const tabsData = [
    { label: "Add Expense", value: "add-expense" },
    { label: "All Expenses", value: "all-expenses" },
  ];

  // Show loading spinner while fetching initial data
  if (loadingData) {
    return (
      <div className="w-full max-w-7xl mx-auto p-4">
        <Card>
          <CardBody>
            <div className="flex justify-center items-center py-8">
              <LoadingSpinner size="lg" />
              <Typography className="ml-4">Loading expenses data...</Typography>
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto p-4">
      <Card>
        <CardBody>
          {dataError && (
            <ErrorMessage error={dataError} onRetry={fetchInitialData} className="mb-4" />
          )}
          
          <Tabs value={activeTab} onChange={setActiveTab}>
            <TabsHeader>
              {tabsData.map(({ label, value }) => (
                <Tab key={value} value={value}>
                  <Typography variant="h6">{label}</Typography>
                </Tab>
              ))}
            </TabsHeader>
            
            <TabsBody>
              <TabPanel value="add-expense">
                <ExpenseForm
                  vehicles={vehicles}
                  drivers={drivers}
                  onSubmit={handleExpenseSubmit}
                  onCancel={() => setActiveTab("all-expenses")}
                  loading={loading}
                />
              </TabPanel>
              
              <TabPanel value="all-expenses">
                {renderStats()}
                {renderFilters()}
                
                {error && <ErrorMessage error={error} onRetry={retry} className="mb-4" />}
                
                <ExpenseTable
                  expenses={expenses}
                  loading={loading}
                  onStatusUpdate={handleStatusUpdate}
                  onDelete={handleExpenseDelete}
                  onFilePreview={handleFilePreview}
                />
                
                {renderPagination()}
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
        className="max-h-[90vh] overflow-hidden"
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
        <div className="p-4 max-h-[80vh] overflow-auto">
          {previewFile ? (
            <iframe
              src={previewFile}
              title="File Preview"
              className="w-full h-[70vh] border rounded"
              onError={(e) => {
                console.log('iframe error, trying as image');
                e.target.style.display = 'none';
                const img = document.createElement('img');
                img.src = previewFile;
                img.className = "w-full max-h-[70vh] object-contain rounded";
                img.alt = "Preview";
                img.onerror = () => {
                  img.style.display = 'none';
                  const errorDiv = document.createElement('div');
                  errorDiv.textContent = 'Unable to preview this file type';
                  errorDiv.className = 'text-center text-gray-500 p-8';
                  e.target.parentNode.appendChild(errorDiv);
                };
                e.target.parentNode.appendChild(img);
              }}
            />
          ) : (
            <Typography className="text-center">Invalid or missing file</Typography>
          )}
        </div>
      </Dialog>
    </div>
  );
}

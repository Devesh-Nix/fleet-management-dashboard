import React, { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardBody,
  Typography,
  Input,
  Dialog,
  Select,
  Option,
} from "@material-tailwind/react";
import { Button } from "../../components/common";
import { vehicleAPI, driverAPI } from "../../services/api";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import ErrorMessage from "../../components/common/ErrorMessage";
import StatsCard from "../../components/common/StatsCard";
import ExpenseForm from "../../components/expense/ExpenseForm";
import ExpenseTable from "../../components/expense/ExpenseTable";
import useExpenses from "../../hooks/useExpenses";
import { useTranslation } from "react-i18next";
import {
  EXPENSE_TYPES,
  EXPENSE_STATUS,
  formatCurrency,
  downloadAsCSV,
  formatDateTime, // Import formatDateTime
  getDurationDifference // Import getDurationDifference
} from "../../utils/expenseUtils";
import { downloadCSV } from "../../utils/downloadUtils";

export default function ExpenseTabs() {
  const { t } = useTranslation();
  
  // State management
  const [activeTab, setActiveTab] = useState("add-expense");
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState(null);
  // File preview state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const [previewFileType, setPreviewFileType] = useState(null);

  // Success popup state
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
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

      console.log("ExpenseTab: Fetching vehicles from database...");

      // Fetch vehicles from database instead of hardcoded data
      try {
        const vehiclesResponse = await vehicleAPI.getLiveLocation();
        console.log("ExpenseTab: Raw vehicles response:", vehiclesResponse);

        // Handle different response formats
        let vehiclesData = [];
        if (Array.isArray(vehiclesResponse)) {
          vehiclesData = vehiclesResponse.map(vehicle => ({
            vehicleNumber: vehicle.vehicleNumber || vehicle.vehicle_number,
            source: vehicle.source || 'database',
            make: vehicle.make,
            model: vehicle.model,
            location: vehicle.location
          }));
        } else if (vehiclesResponse?.data) {
          vehiclesData = Array.isArray(vehiclesResponse.data)
            ? vehiclesResponse.data.map(vehicle => ({
              vehicleNumber: vehicle.vehicleNumber || vehicle.vehicle_number,
              source: vehicle.source || 'database',
              make: vehicle.make,
              model: vehicle.model,
              location: vehicle.location
            }))
            : [];
        }

        // Filter out vehicles without valid vehicle numbers
        vehiclesData = vehiclesData.filter(vehicle => vehicle.vehicleNumber);

        // Sort vehicles by vehicle number for consistent ordering
        vehiclesData.sort((a, b) => a.vehicleNumber.localeCompare(b.vehicleNumber));

        setVehicles(vehiclesData);
        console.log("ExpenseTab: Processed vehicles:", vehiclesData.length, "vehicles");
        console.log("ExpenseTab: Vehicle numbers:", vehiclesData.map(v => v.vehicleNumber));

      } catch (vehicleErr) {
        console.warn("Could not fetch vehicles from API, trying fallback method", vehicleErr);

        // Fallback: Try to get vehicle numbers only
        try {
          const vehicleNumbersResponse = await vehicleAPI.getAllVehicleNumbers();
          console.log("ExpenseTab: Fallback vehicle numbers response:", vehicleNumbersResponse);

          if (vehicleNumbersResponse?.success && vehicleNumbersResponse?.data) {
            const vehiclesData = vehicleNumbersResponse.data.map(vehicleNumber => ({
              vehicleNumber: vehicleNumber,
              source: 'database-fallback'
            }));
            setVehicles(vehiclesData);
            console.log("ExpenseTab: Using fallback vehicle numbers:", vehiclesData.length, "vehicles");
          } else {
            throw new Error("Failed to fetch vehicle numbers");
          }
        } catch (fallbackErr) {
          console.error("Both vehicle API calls failed, using empty list", fallbackErr);
          setVehicles([]);
        }
      }

      // Try to fetch drivers from API, fallback to empty array if failed
      try {
        const driversResponse = await driverAPI.getAllDrivers();
        console.log("ExpenseTab: Raw driver response:", driversResponse);

        // Handle different response formats
        let driversData = [];
        if (Array.isArray(driversResponse)) {
          driversData = driversResponse;
        } else if (driversResponse?.data) {
          driversData = Array.isArray(driversResponse.data) ? driversResponse.data : [];
        } else if (driversResponse?.drivers) {
          driversData = Array.isArray(driversResponse.drivers) ? driversResponse.drivers : [];
        }

        setDrivers(driversData);
        console.log("ExpenseTab: Processed drivers:", driversData.length, "drivers");
      } catch (driverErr) {
        console.warn("Could not fetch drivers from API, using empty list", driverErr);
        setDrivers([]);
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
    console.log('🎯 ExpenseTabOptimized: Handling expense submission...');
    console.log('📦 ExpenseTabOptimized: FormData received:', formData);

    // Log FormData contents for debugging
    console.log('📋 ExpenseTabOptimized: FormData entries:');
    for (let [key, value] of formData.entries()) {
      if (value instanceof File) {
        console.log(`   📄 ${key}: File(${value.name}, ${value.size} bytes)`);
      } else {
        console.log(`   📝 ${key}:`, value);
      }
    }

    const result = await createExpense(formData);

    console.log('📨 ExpenseTabOptimized: Create expense result:', result);

    if (result.success) {
      console.log('✅ ExpenseTabOptimized: Expense created successfully');
      setShowSuccessPopup(true);
      setActiveTab("all-expenses");
      // Auto hide popup after 3 seconds
      setTimeout(() => setShowSuccessPopup(false), 3000);
    } else {
      console.error('❌ ExpenseTabOptimized: Failed to create expense:', result.error);
    }
    return result;
  };
  const handleStatusUpdate = async (expenseId, statusData) => {
    // Add approvedBy field - you can replace 'Admin' with actual logged in user
    const updatedStatusData = {
      ...statusData,
      approvedBy: 'Admin'
    };
    return await updateExpenseStatus(expenseId, updatedStatusData);
  };

  const handleFilePreview = (expense) => {
    if (expense.receiptFile && expense.receiptFile.fileUrl) {
      // Use direct S3 URL instead of authenticated endpoint
      const fileUrl = expense.receiptFile.fileUrl;
      console.log('🖼️ Opening file preview:', fileUrl);
      setPreviewFile(fileUrl);
      setPreviewFileType(expense.receiptFile.mimetype);
      setPreviewOpen(true);
    } else {
      console.warn('❌ No file URL found for expense:', expense._id);
    }
  };

  const handleFilterChange = useCallback((name, value) => {
    updateFilters({ [name]: value });
  }, [updateFilters]);

  const handleExportCSV = () => {
    if (expenses.length === 0) {
      alert(t('administration.expenses.exportCSV.noData'));
      return;
    }

    const exportData = expenses.map(expense => ({
      'Vehicle Number': expense.vehicleNumber || '-',
      'Driver Name': expense.driverName || '-',
      'Expense Type': expense.expenseType || '-',
      'Expense Date/Time': expense.expenseDate ? formatDateTime(expense.expenseDate) : '-',
      'Original Amount': expense.originalAmount || 0,
      'Approved Amount': expense.approvedAmount || 0,
      'Status': expense.status || '-',
      'Remarks': expense.remarks || '',
      'Admin Remarks': expense.adminRemarks || '',
      'Created Date/Time': expense.createdAt ? formatDateTime(expense.createdAt) : '-',
      'Action Date/Time': (expense.status !== 'pending' && (expense.approvalDate || expense.updatedAt))
        ? formatDateTime(expense.approvalDate || expense.updatedAt)
        : '-',
      'Processing Duration': expense.expenseDate && (expense.approvalDate || (expense.status !== 'pending' ? expense.updatedAt : null))
        ? getDurationDifference(expense.expenseDate, expense.approvalDate || expense.updatedAt)
        : (expense.status === 'pending' ? 'Still Pending' : '-'),
    }));

    downloadAsCSV(exportData, `expenses_${new Date().toISOString().split('T')[0]}`);
  };

  // Render functions
  const renderFilters = () => (
    <div className="mb-6 p-4 bg-gray-50 rounded-lg">
      <div className="flex justify-between items-center mb-4">
        <Typography variant="h6">{t('administration.expenses.filters.title')}</Typography>
        <div className="flex gap-2">
          <Button 
            size="md" 
            onClick={resetFilters} 
            variant="outline"
            className="min-w-[120px]"
          >
            {t('administration.expenses.filters.clearFilters')}
          </Button>
          <Button 
            size="md" 
            onClick={handleExportCSV} 
            variant="outline"
            className="min-w-[120px]"
          >
            {t('administration.expenses.filters.exportCSV')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <Select
          value={filters.status || ""}
          onChange={(value) => handleFilterChange("status", value)}
          label={t('administration.expenses.filters.status')}
        >
          <Option value="">{t('administration.expenses.filters.allStatus')}</Option>
          <Option value={EXPENSE_STATUS.PENDING}>{t('administration.expenses.status.pending')}</Option>
          <Option value={EXPENSE_STATUS.APPROVED}>{t('administration.expenses.status.approved')}</Option>
          <Option value={EXPENSE_STATUS.REJECTED}>{t('administration.expenses.status.rejected')}</Option>
          <Option value={EXPENSE_STATUS.PARTIALLY_APPROVED}>{t('administration.expenses.status.partiallyApproved')}</Option>
        </Select>

        <Select
          value={filters.vehicleNumber || ""}
          onChange={(value) => handleFilterChange("vehicleNumber", value)}
          label={t('administration.expenses.filters.vehicle')}
        >
          <Option value="">{t('administration.expenses.filters.allVehicles')}</Option>
          {vehicles.map((vehicle, index) => (
            <Option key={index} value={vehicle.vehicleNumber}>
              {vehicle.vehicleNumber}
            </Option>
          ))}
        </Select>

        <Select
          value={filters.expenseType || ""}
          onChange={(value) => handleFilterChange("expenseType", value)}
          label={t('administration.expenses.filters.expenseType')}
        >
          <Option value="">{t('administration.expenses.filters.allTypes')}</Option>
          {EXPENSE_TYPES.map((type) => (
            <Option key={type.value} value={type.value}>
              {type.label}
            </Option>
          ))}
        </Select>
        <Input
          type="datetime-local"
          value={filters.startDate || ""}
          onChange={(e) => handleFilterChange("startDate", e.target.value)}
          label={t('administration.expenses.filters.startDate')}
        />

        <Input
          type="datetime-local"
          value={filters.endDate || ""}
          onChange={(e) => handleFilterChange("endDate", e.target.value)}
          label={t('administration.expenses.filters.endDate')}
        />
      </div>
    </div>
  );

  const renderStats = () => (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
      <StatsCard
        title={t('administration.expenses.stats.totalExpenses')}
        value={stats.total}
        subtitle={formatCurrency(stats.totalOriginalAmount || 0)}
        color="gray"
        icon=""
        onClick={() => handleFilterChange("status", "")}
      />      <StatsCard
        title={t('administration.expenses.stats.pending')}
        value={stats.pending}
        subtitle={formatCurrency(stats.totalPendingAmount || 0)}
        color="yellow"
        icon=""
        onClick={() => handleFilterChange("status", EXPENSE_STATUS.PENDING)}
      />
      <StatsCard
        title={t('administration.expenses.stats.approved')}
        value={stats.approved}
        subtitle={formatCurrency(stats.totalApprovedAmount || 0)}
        color="green"
        icon=""
        onClick={() => handleFilterChange("status", EXPENSE_STATUS.APPROVED)}
      />
      <StatsCard
        title={t('administration.expenses.stats.rejected')}
        value={stats.rejected}
        subtitle={formatCurrency(stats.totalRejectedAmount || 0)}
        color="red"
        icon=""
        onClick={() => handleFilterChange("status", EXPENSE_STATUS.REJECTED)}
      />
      <StatsCard
        title={t('administration.expenses.stats.partial')}
        value={stats.partially_approved}
        subtitle={t('administration.expenses.stats.saved', { amount: formatCurrency(stats.totalSavings || 0) })}
        color="amber"
        icon=""
        onClick={() => handleFilterChange("status", EXPENSE_STATUS.PARTIALLY_APPROVED)}
      />
    </div>
  );

  const renderPagination = () => (
    <div className="flex justify-between items-center mt-6">
      <Typography variant="small" className="text-gray-600">
        {t('administration.expenses.pagination.pageInfo', { 
          current: pagination.currentPage, 
          total: pagination.totalPages 
        })}
      </Typography>

      <div className="flex gap-2">
        <Button
          size="md"
          variant="outline"
          disabled={pagination.currentPage === 1 || loading}
          onClick={() => changePage(pagination.currentPage - 1)}
          className="min-w-[120px]"
        >
          {t('administration.expenses.pagination.previous')}
        </Button>
        <Button
          size="md"
          variant="outline"
          disabled={pagination.currentPage === pagination.totalPages || loading}
          onClick={() => changePage(pagination.currentPage + 1)}
          className="min-w-[120px]"
        >
          {t('administration.expenses.pagination.next')}
        </Button>
      </div>
    </div>
  );

  const tabsData = [
    { label: t('administration.expenses.tabs.addExpense'), value: "add-expense" },
    { label: t('administration.expenses.tabs.allExpenses'), value: "all-expenses" },
  ];

  // Show loading spinner while fetching initial data
  if (loadingData) {
    return (
      <div className="w-full max-w-7xl mx-auto p-4">
        <Card>
          <CardBody>
            <div className="flex justify-center items-center py-8">
              <LoadingSpinner size="lg" />
              <Typography className="ml-4">{t('administration.expenses.loading.initialData')}</Typography>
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

          {/* Custom Tab Navigation */}
          <div className="mb-8">
            <div className="flex items-center gap-2 p-1 bg-gray-50 rounded-xl border">
              <Button
                variant={activeTab === "add-expense" ? "primary" : "ghost"}
                size="md"
                onClick={() => setActiveTab("add-expense")}
                className={`flex-1 ${
                  activeTab === "add-expense" 
                    ? "shadow-lg" 
                    : "hover:bg-gray-100"
                }`}
              >
                {t('administration.expenses.tabs.addExpense')}
              </Button>
              <Button
                variant={activeTab === "all-expenses" ? "primary" : "ghost"}
                size="md"
                onClick={() => setActiveTab("all-expenses")}
                className={`flex-1 ${
                  activeTab === "all-expenses" 
                    ? "shadow-lg" 
                    : "hover:bg-gray-100"
                }`}
              >
                {t('administration.expenses.tabs.allExpenses')}
              </Button>
            </div>
          </div>

          {/* Tab Content */}
          {activeTab === "add-expense" && (
            <ExpenseForm
              vehicles={vehicles}
              drivers={drivers}
              onSubmit={handleExpenseSubmit}
              onCancel={() => setActiveTab("all-expenses")}
              loading={loading}
              t={t}
            />
          )}

          {activeTab === "all-expenses" && (
            <div>
              {renderStats()}
              {renderFilters()}

              {error && <ErrorMessage error={error} onRetry={retry} className="mb-4" />}
              <ExpenseTable
                expenses={expenses}
                  loading={loading}
                  onStatusUpdate={handleStatusUpdate}
                  onFilePreview={handleFilePreview}
                  t={t}
                />

                {renderPagination()}
              </div>
            )}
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
          <Typography variant="h6">{t('administration.expenses.filePreview.title')}</Typography>
          <Button
            size="md"
            variant="ghost"
            onClick={() => setPreviewOpen(false)}
            className="min-w-[120px]"
          >
            {t('administration.expenses.filePreview.close')}
          </Button>
        </div>
        <div className="p-4 max-h-[80vh] overflow-auto">
          {previewFile ? (
            <div className="w-full h-[70vh] flex items-center justify-center bg-gray-50 rounded">
              {previewFileType && previewFileType.startsWith('image/') ? (
                <img
                  src={previewFile}
                  alt={t('administration.expenses.filePreview.receiptPreview')}
                  className="max-w-full max-h-full object-contain rounded shadow-lg cursor-zoom-in"
                  style={{ 
                    width: 'auto', 
                    height: 'auto',
                    maxWidth: '100%',
                    maxHeight: '100%'
                  }}
                  onClick={(e) => {
                    // Optional: Add zoom functionality on click
                    if (e.target.style.transform === 'scale(1.5)') {
                      e.target.style.transform = 'scale(2)';
                      e.target.style.cursor = 'zoom-in';
                    } else {
                      e.target.style.transform = 'scale(1.5)';
                      e.target.style.cursor = 'zoom-out';
                    }
                  }}
                />
              ) : (
                <iframe
                  src={previewFile}
                  title={t('administration.expenses.filePreview.title')}
                  className="w-full h-full border rounded"
                />
              )}
            </div>
          ) : (
            <Typography className="text-center">{t('administration.expenses.filePreview.invalidFile')}</Typography>
          )}
        </div>
      </Dialog>

      {/* Success Popup */}
      <Dialog
        open={showSuccessPopup}
        size="sm"
        handler={() => setShowSuccessPopup(false)}
        className="bg-green-50 border-2 border-green-200"
      >
        <div className="p-6 text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
            <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <Typography variant="h5" color="green" className="mb-2">
            {t('administration.expenses.successDialog.title')}
          </Typography>
          <Typography className="text-gray-600 mb-4">
            {t('administration.expenses.successDialog.message')}
          </Typography>
          <Button
            size="md"
            variant="primary"
            onClick={() => setShowSuccessPopup(false)}
            className="min-w-[120px]"
          >
            {t('administration.expenses.successDialog.ok')}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
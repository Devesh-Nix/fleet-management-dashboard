import React, { useState, useEffect } from "react";
import { 
  Card, 
  CardBody, 
  Typography, 
  Button, 
  IconButton,
  Input,
  Select,
  Option,
  Chip
} from "@material-tailwind/react";
import { ChevronLeftIcon, ChevronRightIcon, ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import { fetchDelayReports, formatDate, calculateDuration } from "../utils/delayReasonUtils.js";
import { downloadCSV } from "../utils/downloadUtils";
import SimpleTable from "./SimpleTable";

const DelayReportTable = ({ 
  title = "Delay Report",
  showFilters = true,
  showPagination = true,
  pageSize = 20,
  onDataLoad = null 
}) => {
  const [delayReports, setDelayReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // Pagination state
  const [page, setPage] = useState(1);
  
  // Filter state
  const [vehicleFilter, setVehicleFilter] = useState("");
  const [reasonFilter, setReasonFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFromFilter, setDateFromFilter] = useState("");
  const [dateToFilter, setDateToFilter] = useState("");

  // Fetch delay reports
  const loadDelayReports = async () => {
    setLoading(true);
    setError("");
    
    try {
      const filters = {};
      if (vehicleFilter) filters.vehicleNumber = vehicleFilter;
      if (reasonFilter) filters.delayReason = reasonFilter;
      if (statusFilter !== "all") filters.resolved = statusFilter === "resolved";
      if (dateFromFilter) filters.fromDate = dateFromFilter;
      if (dateToFilter) filters.toDate = dateToFilter;
      
      const reports = await fetchDelayReports(filters);
      setDelayReports(reports);
      
      // Callback for parent component
      if (onDataLoad) {
        onDataLoad(reports);
      }
    } catch (err) {
      setError(err.message);
      console.error("Error loading delay reports:", err);
    } finally {
      setLoading(false);
    }
  };

  // Load reports on component mount and when filters change
  useEffect(() => {
    loadDelayReports();
  }, [vehicleFilter, reasonFilter, statusFilter, dateFromFilter, dateToFilter]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [vehicleFilter, reasonFilter, statusFilter, dateFromFilter, dateToFilter]);  // Prepare table data
  const prepareTableData = () => {
    return delayReports.map(report => {
      const duration = report.resolved && report.resolvedAt 
        ? calculateDuration(report.reportedAt, report.resolvedAt)
        : "Ongoing";
      
      // Split reported date and time
      const reportedDate = new Date(report.reportedAt);
      const reportDate = reportedDate.toLocaleDateString();
      const reportTime = reportedDate.toLocaleTimeString();
      
      // Split resolved date and time
      let resolvedDate = "N/A";
      let resolvedTime = "N/A";
      if (report.resolved && report.resolvedAt) {
        const resolvedDateTime = new Date(report.resolvedAt);
        resolvedDate = resolvedDateTime.toLocaleDateString();
        resolvedTime = resolvedDateTime.toLocaleTimeString();
      }
      
      return [
        report.vehicleNumber,
        report.delayReason,
        reportDate,
        reportTime,
        resolvedDate,
        resolvedTime,
        duration,
        report.resolved ? "Resolved" : "Pending",
        "N/A", // Driver Name - placeholder data
        "N/A", // Contact - placeholder data
        report.location?.address || "N/A"
      ];
    });
  };

  const columns = [
    "Vehicle Number",
    "Delay Reason",
    "Report Date",
    "Report Time", 
    "Resolved Date",
    "Resolved Time",
    "Duration",
    "Status",
    "Driver Name",
    "Contact",
    "Location"
  ];

  const tableData = prepareTableData();
  const totalPages = Math.ceil(tableData.length / pageSize);
  const paginatedData = showPagination 
    ? tableData.slice((page - 1) * pageSize, page * pageSize)
    : tableData;

  // Export functionality
  const exportToCSV = () => {
    const headers = columns.join(",");
    const csvData = tableData.map(row => 
      row.map(cell => `"${cell}"`).join(",")
    ).join("\n");
    
    downloadCSV(`${headers}\n${csvData}`, `delay-report-${new Date().toISOString().split('T')[0]}`);
  };
  // Get unique values for filter dropdowns
  const uniqueVehicles = [...new Set(delayReports.map(r => r.vehicleNumber))];
  const uniqueReasons = [...new Set(delayReports.map(r => r.delayReason))];

  if (loading) {
    return (
      <div className="text-center py-8">
        <Typography>Loading delay reports...</Typography>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="bg-red-50">
        <CardBody>
          <Typography color="red" className="mb-2">
            Error: {error}
          </Typography>
          <Button 
            onClick={loadDelayReports} 
            size="md"
            className="px-6 py-3 bg-gradient-to-r from-purple-400 to-purple-500 text-white font-medium rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
            style={{ backgroundColor: 'rgb(125, 0, 255)', minWidth: '100px' }}
          >
            Retry
          </Button>
        </CardBody>
      </Card>
    );
  }  return (
    <div className="space-y-4">
      {/* Filters */}
      {showFilters && (
        <Card>
          <CardBody>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6 gap-16 mb-4">
              <Input
                label="Vehicle Number"
                value={vehicleFilter}
                onChange={(e) => setVehicleFilter(e.target.value)}
                placeholder="Filter by vehicle"
                className="text-sm w-full"
              />
              
              <Select
                label="Delay Reason"
                value={reasonFilter}
                onChange={(value) => setReasonFilter(value)}
                className="text-sm w-full"
              >
                <Option value="">All Reasons</Option>
                {uniqueReasons.map(reason => (
                  <Option key={reason} value={reason}>{reason}</Option>
                ))}
              </Select>
              
              <Select
                label="Status"
                value={statusFilter}
                onChange={(value) => setStatusFilter(value)}
                className="text-sm w-full"
              >
                <Option value="all">All Status</Option>
                <Option value="resolved">Resolved</Option>
                <Option value="pending">Pending</Option>
              </Select>
              
              <Input
                type="date"
                label="From Date"
                value={dateFromFilter}
                onChange={(e) => setDateFromFilter(e.target.value)}
                className="text-sm w-full"
              />
              
              <Input
                type="date"
                label="To Date"
                value={dateToFilter}
                onChange={(e) => setDateToFilter(e.target.value)}
                className="text-sm w-full"
              />
              
              <div className="flex items-end justify-start col-span-1 sm:col-span-2 md:col-span-2 lg:col-span-3 xl:col-span-1 2xl:col-span-1">
                <Button
                  onClick={exportToCSV}
                  variant="outlined"
                  size="md"
                  className="flex items-center gap-1 sm:gap-2 w-full sm:w-auto text-xs sm:text-sm min-w-0 whitespace-nowrap px-6 py-3 border-2 bg-gradient-to-r from-purple-200 to-purple-300 text-purple-700 border-purple-300 font-medium rounded-lg hover:shadow-md transition-all duration-200"
                  style={{ minWidth: '120px' }}
                >
                  <ArrowDownTrayIcon className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                  <span className="hidden sm:inline truncate">Export CSV</span>
                  <span className="sm:hidden">Export</span>
                </Button>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  size="md"
                  variant="outlined"
                  className="text-xs sm:text-sm whitespace-nowrap px-6 py-3 border-2 bg-gradient-to-r from-purple-200 to-purple-300 text-purple-700 border-purple-300 font-medium rounded-lg hover:shadow-md transition-all duration-200"
                  style={{ minWidth: '120px' }}
                  onClick={() => {
                    setVehicleFilter("");
                    setReasonFilter("");
                    setStatusFilter("all");
                    setDateFromFilter("");
                    setDateToFilter("");
                  }}
                >
                  Clear Filters
                </Button>
              </div>
              
              <Typography variant="small" color="gray" className="text-xs sm:text-sm text-center sm:text-right">
                Showing {paginatedData.length} of {tableData.length} records
              </Typography>
            </div>
          </CardBody>
        </Card>
      )}

      {/* Data Table */}
      {tableData.length > 0 ? (
        <>
          <div className="overflow-x-auto">
            <div className="min-w-full">
              <SimpleTable
                title={title}
                columns={columns}
                data={paginatedData}
              />
            </div>
          </div>
          
          {/* Pagination */}
          {showPagination && totalPages > 1 && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4 p-2 sm:p-0">
              <Typography variant="small" color="gray" className="text-xs sm:text-sm text-center sm:text-left order-2 sm:order-1">
                Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, tableData.length)} of {tableData.length} records
              </Typography>
              <div className="flex items-center justify-center gap-1 sm:gap-2 order-1 sm:order-2">
                <IconButton
                  variant="outlined"
                  size="md"
                  className="w-8 h-8 sm:w-10 sm:h-10 border-2 bg-gradient-to-r from-purple-200 to-purple-300 text-purple-700 border-purple-300 hover:shadow-md transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeftIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                </IconButton>
                <Typography variant="small" className="mx-1 sm:mx-2 text-xs sm:text-sm whitespace-nowrap">
                  <span className="hidden sm:inline">Page </span>{page}<span className="hidden sm:inline"> of {totalPages}</span>
                  <span className="sm:hidden">/{totalPages}</span>
                </Typography>
                <IconButton
                  variant="outlined"
                  size="md"
                  className="w-8 h-8 sm:w-10 sm:h-10 border-2 bg-gradient-to-r from-purple-200 to-purple-300 text-purple-700 border-purple-300 hover:shadow-md transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  <ChevronRightIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                </IconButton>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-8">
          <Typography color="gray" className="text-sm sm:text-base">
            No delay reports found.
          </Typography>
        </div>
      )}
    </div>
  );
};

export default DelayReportTable;

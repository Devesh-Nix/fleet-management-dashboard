import React, { useState, useEffect } from "react";
import { 
  Card, 
  CardBody, 
  Typography, 
  IconButton,
  Input,
  Select,
  Option,
  Chip
} from "@material-tailwind/react";
import { ChevronLeftIcon, ChevronRightIcon, ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import Button from './common/Button';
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
            variant="primary"
            size="md"
            className="min-w-[100px]"
          >
            Retry
          </Button>
        </CardBody>
      </Card>
    );
  }  return (
    <div className="space-y-4">
      {/* Responsive Filters */}
      {showFilters && (
        <Card>
          <CardBody className="p-4">
            {/* Filter Grid - Improved Responsive Layout */}
            <div className="mb-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-4">
                <div className="col-span-1">
                  <Input
                    label="Vehicle Number"
                    value={vehicleFilter}
                    onChange={(e) => setVehicleFilter(e.target.value)}
                    placeholder="Filter by vehicle"
                    className="w-full"
                    containerProps={{ className: "min-w-0" }}
                  />
                </div>
                
                <div className="col-span-1">
                  <Select
                    label="Delay Reason"
                    value={reasonFilter}
                    onChange={(value) => setReasonFilter(value)}
                    className="w-full"
                    containerProps={{ className: "min-w-0" }}
                  >
                    <Option value="">All Reasons</Option>
                    {uniqueReasons.map(reason => (
                      <Option key={reason} value={reason}>{reason}</Option>
                    ))}
                  </Select>
                </div>
                
                <div className="col-span-1">
                  <Select
                    label="Status"
                    value={statusFilter}
                    onChange={(value) => setStatusFilter(value)}
                    className="w-full"
                    containerProps={{ className: "min-w-0" }}
                  >
                    <Option value="all">All Status</Option>
                    <Option value="resolved">Resolved</Option>
                    <Option value="pending">Pending</Option>
                  </Select>
                </div>
                
                <div className="col-span-1">
                  <Input
                    type="date"
                    label="From Date"
                    value={dateFromFilter}
                    onChange={(e) => setDateFromFilter(e.target.value)}
                    className="w-full"
                    containerProps={{ className: "min-w-0" }}
                  />
                </div>
                
                <div className="col-span-1">
                  <Input
                    type="date"
                    label="To Date"
                    value={dateToFilter}
                    onChange={(e) => setDateToFilter(e.target.value)}
                    className="w-full"
                    containerProps={{ className: "min-w-0" }}
                  />
                </div>
              </div>
              
              {/* Action Buttons - Separate Row for Better Mobile Experience */}
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => {
                      setVehicleFilter("");
                      setReasonFilter("");
                      setStatusFilter("all");
                      setDateFromFilter("");
                      setDateToFilter("");
                    }}
                    className="w-full sm:w-auto min-w-[140px]"
                  >
                    Clear Filters
                  </Button>
                  
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={exportToCSV}
                    className="w-full sm:w-auto min-w-[140px] flex items-center gap-2"
                  >
                    <ArrowDownTrayIcon className="w-4 h-4" />
                    Export CSV
                  </Button>
                </div>
                
                <Typography variant="small" color="gray" className="font-medium text-center sm:text-right">
                  Showing <span className="font-bold text-[#064737]">{paginatedData.length}</span> of <span className="font-bold text-[#064737]">{tableData.length}</span> record(s)
                </Typography>
              </div>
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
          
          {/* Enhanced Responsive Pagination */}
          {showPagination && totalPages > 1 && (
            <div className="mt-6 pt-4 border-t border-gray-200">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <Typography variant="small" color="gray" className="font-medium text-center sm:text-left">
                  Showing <span className="font-bold text-[#064737]">{((page - 1) * pageSize) + 1}</span> to <span className="font-bold text-[#064737]">{Math.min(page * pageSize, tableData.length)}</span> of <span className="font-bold text-[#064737]">{tableData.length}</span> delay report(s)
                </Typography>
                
                <div className="flex items-center gap-4">
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="flex items-center gap-2 min-w-[100px]"
                  >
                    <ChevronLeftIcon className="w-4 h-4" />
                    Previous
                  </Button>
                  
                  <div className="text-sm text-gray-600 font-medium bg-gray-50 px-4 py-2 rounded-lg">
                    Page <span className="font-bold text-[#064737]">{page}</span> of <span className="font-bold text-[#064737]">{totalPages}</span>
                  </div>
                  
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="flex items-center gap-2 min-w-[100px]"
                  >
                    Next
                    <ChevronRightIcon className="w-4 h-4" />
                  </Button>
                </div>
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

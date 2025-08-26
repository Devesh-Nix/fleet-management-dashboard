import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  Typography,
  Button,
  Spinner,
  Input,
} from "@material-tailwind/react";
import { MagnifyingGlassIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { attendanceAPI } from "../../services/api";
import { formatDateTime, attendanceUtils } from "../../utils/attendanceUtils";
import { useTranslation } from "react-i18next";

// Status Badge Component (reused from ExpenseTab pattern)
const StatusBadge = ({ status }) => {
  const { t } = useTranslation();
  
  const getStatusColor = (status) => {
    switch (status) {
      case "checked-in": return "bg-green-100 text-green-800";
      case "checked-out": return "bg-blue-100 text-blue-800";
      case "absent": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case "checked-in": return t("administration.attendance.status.checkedIn");
      case "checked-out": return t("administration.attendance.status.checkedOut");
      case "absent": return t("administration.attendance.status.absent");
      default: return t("administration.attendance.status.unknown");
    }
  };

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(status)}`}>
      {getStatusText(status).toUpperCase()}
    </span>
  );
};

// Stats Card Component (reused from ExpenseTab pattern)
const StatsCard = ({ title, value, subtitle, color, icon, onClick }) => {
  const getColorClass = (color) => {
    switch (color) {
      case "green": return "bg-green-50 border-green-200";
      case "blue": return "bg-blue-50 border-blue-200";
      case "red": return "bg-red-50 border-red-200";
      case "yellow": return "bg-yellow-50 border-yellow-200";
      case "gray": return "bg-gray-50 border-gray-200 opacity-70";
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

// Attendance Table Component
const AttendanceTable = ({ data, loading }) => {
  const { t } = useTranslation();
  
  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner color="blue" className="h-8 w-8" />
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max table-auto text-left">
        <thead>
          <tr className="border-b border-blue-gray-100 bg-blue-gray-50/50">
            <th className="p-3 text-left">
              <Typography variant="small" color="blue-gray" className="font-semibold">
                {t("administration.attendance.table.driverName")}
              </Typography>
            </th>
            <th className="p-3 text-left">
              <Typography variant="small" color="blue-gray" className="font-semibold">
                {t("administration.attendance.table.mobile")}
              </Typography>
            </th>
            <th className="p-3 text-left">
              <Typography variant="small" color="blue-gray" className="font-semibold">
                {t("administration.attendance.table.status")}
              </Typography>
            </th>
            <th className="p-3 text-left">
              <Typography variant="small" color="blue-gray" className="font-semibold">
                {t("administration.attendance.table.checkInTime")}
              </Typography>
            </th>
            <th className="p-3 text-left">
              <Typography variant="small" color="blue-gray" className="font-semibold">
                {t("administration.attendance.table.checkOutTime")}
              </Typography>
            </th>
            <th className="p-3 text-left">
              <Typography variant="small" color="blue-gray" className="font-semibold">
                {t("administration.attendance.table.workingHours")}
              </Typography>
            </th>
          </tr>
        </thead>
        <tbody>
          {data && data.length > 0 ? (
            data.map((driver, index) => {
              const status = attendanceUtils.getStatus(driver.attendance);
              const todayAttendance = attendanceUtils.getTodayRecord(driver.attendance);
              const workingHours = attendanceUtils.calculateWorkingHours(
                todayAttendance?.checkInTime,
                todayAttendance?.checkOutTime
              );
              
              return (
                <tr key={driver.mobile || index} className="border-b border-blue-gray-50 hover:bg-blue-gray-50/50">
                  <td className="p-3">
                    <Typography variant="small" color="blue-gray" className="font-medium">
                      {driver.driverName || "N/A"}
                    </Typography>
                  </td>
                  <td className="p-3">
                    <Typography variant="small" color="blue-gray">
                      {driver.mobile || "N/A"}
                    </Typography>
                  </td>
                  <td className="p-3">
                    <StatusBadge status={status} />
                  </td>
                  <td className="p-3">
                    <Typography variant="small" color="blue-gray">
                      {formatDateTime.time(todayAttendance?.checkInTime)}
                    </Typography>
                  </td>
                  <td className="p-3">
                    <Typography variant="small" color="blue-gray">
                      {formatDateTime.time(todayAttendance?.checkOutTime)}
                    </Typography>
                  </td>
                  <td className="p-3">
                    <Typography variant="small" color="blue-gray">
                      {workingHours > 0 ? `${workingHours.toFixed(1)}h` : "-"}
                    </Typography>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan="6" className="p-8 text-center">
                <Typography variant="small" color="gray">
                  {loading ? t("administration.attendance.loading") : t("administration.attendance.noData")}
                </Typography>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default function DriverAttendanceTab() {
  const { t } = useTranslation();
  const [attendanceData, setAttendanceData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filteredData, setFilteredData] = useState([]);
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch all driver attendance data
  const fetchAttendanceData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await attendanceAPI.getAllDriverAttendance();
      setAttendanceData(data.data || []);
      setFilteredData(data.data || []);
    } catch (err) {
      setError(t("administration.attendance.errors.fetchFailed", { message: err.message }));
      console.error("Error fetching attendance data:", err);
      // Set empty data on error to prevent app crash
      setAttendanceData([]);
      setFilteredData([]);
    } finally {
      setLoading(false);
    }
  };

  // Calculate statistics
  const calculateStats = () => {
    const todayAttendance = attendanceData.map(driver => {
      const todayRecord = attendanceUtils.getTodayRecord(driver.attendance);
      return { ...driver, todayRecord };
    });

    const checkedIn = todayAttendance.filter(
      driver => driver.todayRecord?.checkInTime && !driver.todayRecord?.checkOutTime
    ).length;

    const checkedOut = todayAttendance.filter(
      driver => driver.todayRecord?.checkInTime && driver.todayRecord?.checkOutTime
    ).length;

    const absent = attendanceData.length - checkedIn - checkedOut;

    return { checkedIn, checkedOut, absent, total: attendanceData.length };
  };

  // Filter data based on status and search term
  const applyFilters = () => {
    let filtered = attendanceData;

    // Apply status filter
    if (activeFilter !== "all") {
      filtered = filtered.filter(driver => {
        const driverStatus = attendanceUtils.getStatus(driver.attendance);
        return driverStatus === activeFilter;
      });
    }

    // Apply search filter
    if (searchTerm.trim()) {
      filtered = filtered.filter(driver => {
        const name = (driver.driverName || "").toLowerCase();
        const mobile = (driver.mobile || "").toLowerCase();
        const search = searchTerm.toLowerCase();
        return name.includes(search) || mobile.includes(search);
      });
    }

    setFilteredData(filtered);
  };

  // Filter data based on status
  const filterDataByStatus = (status) => {
    setActiveFilter(status);
  };

  // Handle search input change
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  // Handle tile clicks
  const handleTileClick = (filterType) => {
    filterDataByStatus(filterType);
  };

  useEffect(() => {
    console.log("DriverAttendanceTab: Component mounted, fetching data...");
    fetchAttendanceData();
  }, []);

  // Add debug logging for data changes
  useEffect(() => {
    console.log("DriverAttendanceTab: Attendance data updated:", attendanceData.length, "drivers");
  }, [attendanceData]);

  // Update filtered data when attendance data, filter, or search term changes
  useEffect(() => {
    applyFilters();
  }, [attendanceData, activeFilter, searchTerm]);

  const stats = calculateStats();

  // Render Statistics Cards
  const renderStats = () => (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <StatsCard
        title={t("administration.attendance.stats.totalDrivers")}
        value={stats.total}
        icon=""
        color={activeFilter === "all" ? "blue" : "gray"}
        onClick={() => handleTileClick("all")}
      />
      <StatsCard
        title={t("administration.attendance.stats.checkedIn")}
        value={stats.checkedIn}
        subtitle={t("administration.attendance.stats.currentlyWorking")}
        icon=""
        color={activeFilter === "checked-in" ? "green" : "gray"}
        onClick={() => handleTileClick("checked-in")}
      />
      <StatsCard
        title={t("administration.attendance.stats.checkedOut")}
        value={stats.checkedOut}
        subtitle={t("administration.attendance.stats.completedToday")}
        icon=""
        color={activeFilter === "checked-out" ? "blue" : "gray"}
        onClick={() => handleTileClick("checked-out")}
      />
      <StatsCard
        title={t("administration.attendance.stats.absent")}
        value={stats.absent}
        subtitle={t("administration.attendance.stats.notMarkedToday")}
        icon=""
        color={activeFilter === "absent" ? "red" : "gray"}
        onClick={() => handleTileClick("absent")}
      />
    </div>
  );

  if (error) {
    return (
      <Card>
        <CardBody>
          <Typography color="red" className="text-center">
            {t("administration.attendance.error")}: {error}
          </Typography>
          <div className="flex justify-center mt-4">
            <Button 
              onClick={fetchAttendanceData} 
              size="md"
              className="px-6 py-3 bg-gradient-to-r from-purple-400 to-purple-500"
              style={{ 
                color: 'white',
                minWidth: '120px'
              }}
            >
              {t("administration.attendance.retry")}
            </Button>
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* Statistics Cards */}
      {renderStats()}

      {/* Active Filter Indicator */}
      {activeFilter !== "all" && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center justify-between">
            <Typography variant="small" color="blue" className="font-medium">
              {t("administration.attendance.filter.showing")}: {t(`administration.attendance.filter.${activeFilter.replace('-', '')}`)} {t("administration.attendance.filter.drivers")} ({filteredData.length})
            </Typography>
            <Button
              size="md"
              variant="text"
              onClick={() => handleTileClick("all")}
              className="px-6 py-3 bg-gradient-to-r from-purple-200 to-purple-300"
              style={{ 
                color: 'rgb(125, 0, 255)',
                minWidth: '120px'
              }}
            >
              {t("administration.attendance.filter.clear")}
            </Button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="w-full">
        {/* Attendance Table */}
        <Card>
          <CardBody>
            <div className="flex justify-between items-center mb-4">
              <Typography variant="h6">
                {t("administration.attendance.title")}
              </Typography>
              <div className="w-80">
                <Typography variant="small" color="gray" className="mb-1 font-medium">
                  {t("administration.attendance.search.label")}
                </Typography>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
                  </div>
                  <Input
                    placeholder={t("administration.attendance.search.placeholder")}
                    value={searchTerm}
                    onChange={handleSearchChange}
                    className="!border-t-blue-gray-200 focus:!border-t-blue-500 !pl-10 !pr-10"
                    containerProps={{
                      className: "min-w-0",
                    }}
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm("")}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    >
                      <XMarkIcon className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                    </button>
                  )}
                </div>
              </div>
            </div>
            <AttendanceTable
              data={filteredData}
              loading={loading}
            />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

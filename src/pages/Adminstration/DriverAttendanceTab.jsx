import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  Typography,
  Button,
  Select,
  Option,
  Spinner,
} from "@material-tailwind/react";
import { attendanceAPI, driverAPI } from "../../services/api";
import { useLocation, formatDateTime, attendanceUtils } from "../../utils/attendanceUtils";

// Status Badge Component (reused from ExpenseTab pattern)
const StatusBadge = ({ status }) => {
  const getStatusColor = (status) => {
    switch (status) {
      case "checked-in": return "bg-green-100 text-green-800";
      case "checked-out": return "bg-blue-100 text-blue-800";
      case "absent": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(status)}`}>
      {status.replace('-', ' ').toUpperCase()}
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
const AttendanceTable = ({ data, loading, onCheckIn, onCheckOut }) => {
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
                Driver Name
              </Typography>
            </th>
            <th className="p-3 text-left">
              <Typography variant="small" color="blue-gray" className="font-semibold">
                Mobile
              </Typography>
            </th>
            <th className="p-3 text-left">
              <Typography variant="small" color="blue-gray" className="font-semibold">
                Status
              </Typography>
            </th>
            <th className="p-3 text-left">
              <Typography variant="small" color="blue-gray" className="font-semibold">
                Check-in Time
              </Typography>
            </th>
            <th className="p-3 text-left">
              <Typography variant="small" color="blue-gray" className="font-semibold">
                Check-out Time
              </Typography>
            </th>
            <th className="p-3 text-left">
              <Typography variant="small" color="blue-gray" className="font-semibold">
                Working Hours
              </Typography>
            </th>
            <th className="p-3 text-left">
              <Typography variant="small" color="blue-gray" className="font-semibold">
                Actions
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
                  <td className="p-3">
                    <div className="flex gap-2">
                      {status === "absent" && (
                        <Button
                          size="sm"
                          color="green"
                          variant="outlined"
                          onClick={() => onCheckIn(driver.mobile)}
                        >
                          Check In
                        </Button>
                      )}
                      {status === "checked-in" && (
                        <Button
                          size="sm"
                          color="blue"
                          variant="outlined"
                          onClick={() => onCheckOut(driver.mobile)}
                        >
                          Check Out
                        </Button>
                      )}
                      {status === "checked-out" && (
                        <Typography variant="small" color="gray" className="text-center">
                          Complete
                        </Typography>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan="7" className="p-8 text-center">
                <Typography variant="small" color="gray">
                  {loading ? "Loading..." : "No driver attendance data available"}
                </Typography>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

// Manual Check-in/Check-out Form
const ManualAttendanceForm = ({ drivers, onSubmit, loading }) => {
  const [formData, setFormData] = useState({
    mobile: "",
    action: "check-in",
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.mobile && formData.action) {
      onSubmit(formData.mobile, formData.action);
    }
  };

  return (
    <Card>
      <CardBody>
        <Typography variant="h6" className="mb-4">
          Manual Attendance
        </Typography>
        {drivers.length === 0 && (
          <Typography variant="small" color="amber" className="mb-3 block">
            Debug: No drivers loaded. Check console for API response.
          </Typography>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Select Driver"
            value={formData.mobile}
            onChange={(value) => setFormData({ ...formData, mobile: value })}
            required
          >
            {drivers && drivers.length > 0 ? (
              drivers.map((driver) => (
                <Option key={driver.mobile || driver._id || driver.id} value={driver.mobile}>
                  {(driver.driverName || driver.name || driver.fullName || "Unknown Driver")} - {driver.mobile}
                </Option>
              ))
            ) : (
              <Option value="" disabled>
                {loading ? "Loading drivers..." : "No drivers available"}
              </Option>
            )}
          </Select>
          
          <Select
            label="Action"
            value={formData.action}
            onChange={(value) => setFormData({ ...formData, action: value })}
            required
          >
            <Option value="check-in">Check In</Option>
            <Option value="check-out">Check Out</Option>
          </Select>

          <Button
            type="submit"
            color="blue"
            disabled={loading || !formData.mobile}
            className="w-full"
          >
            {loading ? "Processing..." : `Record ${formData.action}`}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
};

export default function DriverAttendanceTab() {
  const [attendanceData, setAttendanceData] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filteredData, setFilteredData] = useState([]);
  const [activeFilter, setActiveFilter] = useState("all");
  const { latitude, longitude, error: locationError, getCurrentLocation } = useLocation();

  // Fetch all driver attendance data
  const fetchAttendanceData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await attendanceAPI.getAllDriverAttendance();
      setAttendanceData(data.data || []);
      setFilteredData(data.data || []);
    } catch (err) {
      setError(`Failed to fetch attendance data: ${err.message}`);
      console.error("Error fetching attendance data:", err);
      // Set empty data on error to prevent app crash
      setAttendanceData([]);
      setFilteredData([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch drivers for manual attendance
  const fetchDrivers = async () => {
    try {
      const response = await driverAPI.getAllDrivers();
      console.log("DriverAttendanceTab: Raw driver data:", response);
      
      // Handle different response formats
      let driversData = [];
      if (Array.isArray(response)) {
        driversData = response;
      } else if (response?.data) {
        driversData = Array.isArray(response.data) ? response.data : [];
      } else if (response?.drivers) {
        driversData = Array.isArray(response.drivers) ? response.drivers : [];
      }
      
      setDrivers(driversData);
      console.log("DriverAttendanceTab: Processed drivers:", driversData.length, "drivers");
    } catch (err) {
      console.error("Error fetching drivers:", err);
      // Set empty array on error
      setDrivers([]);
    }
  };

  // Handle manual check-in/check-out
  const handleAttendanceAction = async (mobile, action) => {
    setLoading(true);
    try {
      // Get current location if available, otherwise use fallback coordinates
      let lat = latitude || 12.9716; // Fallback to Bangalore coordinates
      let lng = longitude || 77.5946;
      
      // If no location available, try to get it
      if (!latitude || !longitude) {
        getCurrentLocation();
        // Use fallback coordinates for immediate processing
      }
      
      await attendanceAPI.recordAttendance(mobile, lat, lng);
      
      // Refresh data
      await fetchAttendanceData();
      setError(null);
    } catch (err) {
      setError(err.message);
      console.error(`Error recording ${action}:`, err);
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

  // Filter data based on status
  const filterDataByStatus = (status) => {
    setActiveFilter(status);
    
    if (status === "all") {
      setFilteredData(attendanceData);
      return;
    }

    const filtered = attendanceData.filter(driver => {
      const driverStatus = attendanceUtils.getStatus(driver.attendance);
      return driverStatus === status;
    });
    
    setFilteredData(filtered);
  };

  // Handle tile clicks
  const handleTileClick = (filterType) => {
    filterDataByStatus(filterType);
  };

  useEffect(() => {
    console.log("DriverAttendanceTab: Component mounted, fetching data...");
    fetchAttendanceData();
    fetchDrivers();
  }, []);

  // Add debug logging for data changes
  useEffect(() => {
    console.log("DriverAttendanceTab: Attendance data updated:", attendanceData.length, "drivers");
  }, [attendanceData]);

  useEffect(() => {
    console.log("DriverAttendanceTab: Drivers data updated:", drivers.length, "drivers");
  }, [drivers]);

  // Update filtered data when attendance data changes
  useEffect(() => {
    if (activeFilter === "all") {
      setFilteredData(attendanceData);
    } else {
      filterDataByStatus(activeFilter);
    }
  }, [attendanceData]);

  const stats = calculateStats();

  // Render Statistics Cards
  const renderStats = () => (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <StatsCard
        title="Total Drivers"
        value={stats.total}
        icon=""
        color={activeFilter === "all" ? "blue" : "gray"}
        onClick={() => handleTileClick("all")}
      />
      <StatsCard
        title="Checked In"
        value={stats.checkedIn}
        subtitle="Currently working"
        icon=""
        color={activeFilter === "checked-in" ? "green" : "gray"}
        onClick={() => handleTileClick("checked-in")}
      />
      <StatsCard
        title="Checked Out"
        value={stats.checkedOut}
        subtitle="Completed today"
        icon=""
        color={activeFilter === "checked-out" ? "blue" : "gray"}
        onClick={() => handleTileClick("checked-out")}
      />
      <StatsCard
        title="Absent"
        value={stats.absent}
        subtitle="Not marked today"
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
            Error: {error}
          </Typography>
          <div className="flex justify-center mt-4">
            <Button onClick={fetchAttendanceData} color="blue">
              Retry
            </Button>
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* Location Warning */}
      {locationError && (
        <Card className="border-l-4 border-amber-500">
          <CardBody className="p-4">
            <Typography variant="small" color="amber" className="font-medium">
              Location Access: {locationError}
            </Typography>
            <Typography variant="small" color="gray" className="mt-1">
              Using default coordinates for attendance tracking. For accurate location tracking, please allow location access.
            </Typography>
          </CardBody>
        </Card>
      )}

      {/* Statistics Cards */}
      {renderStats()}

      {/* Active Filter Indicator */}
      {activeFilter !== "all" && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center justify-between">
            <Typography variant="small" color="blue" className="font-medium">
              Showing: {activeFilter.charAt(0).toUpperCase() + activeFilter.slice(1).replace('-', ' ')} drivers ({filteredData.length})
            </Typography>
            <Button
              size="sm"
              variant="text"
              color="blue"
              onClick={() => handleTileClick("all")}
            >
              Clear Filter
            </Button>
          </div>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Manual Attendance Form */}
        <div className="lg:col-span-1">
          <ManualAttendanceForm
            drivers={drivers}
            onSubmit={handleAttendanceAction}
            loading={loading}
          />
        </div>

        {/* Attendance Table */}
        <div className="lg:col-span-3">
          <Card>
            <CardBody>
              <Typography variant="h6" className="mb-4">
                Driver Attendance
              </Typography>
              <AttendanceTable
                data={filteredData}
                loading={loading}
                onCheckIn={(mobile) => handleAttendanceAction(mobile, "check-in")}
                onCheckOut={(mobile) => handleAttendanceAction(mobile, "check-out")}
              />
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}


import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Card,
  CardBody,
  Typography,
  Button,
  Select,
  Option
} from "@material-tailwind/react";

// Constants
const API_BASE_URL = "https://api.veyza.in/veyza-api/v0";
const DEFAULT_LIMIT = 200;

const PERIOD_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "week", label: "This Week" },
  { value: "month", label: "This Month" },
  { value: "quarter", label: "This Quarter" },
  { value: "year", label: "This Year" }
];

const COLOR_SCHEMES = {
  blue: { bg: "bg-blue-50", border: "border-blue-200", text: "text-blue-700", table: "border-blue-100 bg-blue-50" },
  green: { bg: "bg-green-50", border: "border-green-200", text: "text-green-700", table: "border-green-100 bg-green-50" },
  amber: { bg: "bg-amber-50", border: "border-amber-200", text: "text-amber-700", table: "border-amber-100 bg-amber-50" },
  red: { bg: "bg-red-50", border: "border-red-200", text: "text-red-700", table: "border-red-100 bg-red-50" }
};

// Custom hook for API calls
const useApiCall = (initialData = null) => {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const execute = useCallback(async (apiCall) => {
    setLoading(true);
    setError("");
    try {
      const result = await apiCall();
      setData(result);
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setData(initialData);
    setError("");
    setLoading(false);
  }, [initialData]);

  return { data, loading, error, execute, reset };
};

// Utility functions
const formatCurrency = (amount) => {
  if (!amount || amount === 0) return "₹0";
  return `₹${Number(amount).toLocaleString('en-IN')}`;
};

const formatDateTime = (dateString) => {
  if (!dateString) return "-";

  try {
    let date;
    if (dateString instanceof Date) {
      date = dateString;
    } else {
      date = new Date(dateString);
    }

    if (isNaN(date.getTime())) return "Invalid Date";

    return date.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  } catch (error) {
    console.error('Date formatting error:', error, 'for date:', dateString);
    return "Invalid Date";
  }
};

const getDriverContact = (trip) => {
  let mobile = null;

  if (trip.driver?.id?.mobile) {
    mobile = trip.driver.id.mobile;
  } else if (trip.driver?.mobile) {
    mobile = trip.driver.mobile;
  } else if (trip.driver?.id && typeof trip.driver.id === 'object' && trip.driver.id.mobile) {
    mobile = trip.driver.id.mobile;
  }

  if (mobile) {
    const cleanMobile = mobile.toString().replace(/^\+91|^91/, '').replace(/\D/g, '');
    if (cleanMobile.length === 10) {
      return `+91 ${cleanMobile}`;
    }
    return `+91 ${mobile}`;
  }

  return "Contact not available";
};

const formatStatus = (status) => {
  switch (status) {
    case "scheduled":
      return "Scheduled";
    case "Not Started":
    case "In Progress":
      return "Ongoing";
    case "Completed":
      return "Completed";
    default:
      return "Scheduled";
  }
};

// KPI Card Component
const KPICard = React.memo(({ title, data, color, icon, onClick }) => {
  const colorClasses = COLOR_SCHEMES[color];

  return (
    <div
      className={`p-4 rounded-lg border shadow-sm transition-all hover:shadow-md hover:scale-105 duration-200 cursor-pointer ${colorClasses.bg} ${colorClasses.border}`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between mb-4">
        <Typography variant="small" className={`font-semibold ${colorClasses.text}`}>
          {title}
        </Typography>
        <span className="text-xl">{icon}</span>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="text-center">
          <Typography variant="small" className="text-gray-600 font-medium mb-1">
            FTD
          </Typography>
          <Typography variant="h6" className={`font-bold ${colorClasses.text}`}>
            {data.ftd}
          </Typography>
        </div>

        <div className="text-center border-l border-r border-gray-300">
          <Typography variant="small" className="text-gray-600 font-medium mb-1">
            MTD
          </Typography>
          <Typography variant="h6" className={`font-bold ${colorClasses.text}`}>
            {data.mtd}
          </Typography>
        </div>

        <div className="text-center">
          <Typography variant="small" className="text-gray-700 font-semibold mb-1">
            TOTAL
          </Typography>
          <Typography variant="h5" className={`font-bold ${colorClasses.text}`}>
            {data.total}
          </Typography>
        </div>
      </div>

      <Typography variant="small" className="text-gray-500 text-center">
        {data.subtitle}
      </Typography>
    </div>
  );
});

// Table Component
const DataTable = React.memo(({ title, data, columns, color, icon, onClose, loading, error, emptyStateMessage }) => {
  const colorClasses = COLOR_SCHEMES[color];

  // Safe render function to handle objects
  const safeRender = (value) => {
    if (value === null || value === undefined) {
      return "N/A";
    }
    if (typeof value === 'object') {
      // Log objects to help debug
      console.warn("🚨 Object detected in table rendering:", value);
      
      // Handle location objects or other objects
      if (value.address) return value.address;
      if (value.name) return value.name;
      if (value.latitude && value.longitude) return `${value.latitude}, ${value.longitude}`;
      
      // Fallback to stringified version
      try {
        return JSON.stringify(value);
      } catch (err) {
        return "[Complex Object]";
      }
    }
    return String(value);
  };

  if (loading) {
    return (
      <Card className="w-full mt-6">
        <CardBody>
          <div className="flex items-center justify-center py-12">
            <Typography variant="small" color="gray">
              Loading {title.toLowerCase()}...
            </Typography>
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card className={`w-full mt-6 border ${colorClasses.border} shadow-lg`}>
      <CardBody>
        <div className="flex items-center justify-between mb-4">
          <div>
            <Typography variant="h5" color={color} className="font-bold flex items-center gap-2">
              {icon} {title}
            </Typography>
            <Typography variant="small" color="gray" className="mt-1">
              {data?.length ? `${data.length} entries` : emptyStateMessage}
            </Typography>
          </div>
          <Button
            size="sm"
            variant="text"
            color="gray"
            onClick={onClose}
            className="flex items-center gap-2"
          >
            ✕ Close
          </Button>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <Typography variant="small" color="red" className="font-medium">
              Error: {error}
            </Typography>
            <Typography variant="small" color="gray" className="mt-2">
              This might be due to API endpoint issues. Check console for more details.
            </Typography>
          </div>
        )}

        {!loading && !error && (!data || data.length === 0) && (
          <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <Typography variant="small" color="orange" className="font-medium">
              No data available
            </Typography>
            <Typography variant="small" color="gray" className="mt-2">
              The API might not have data for this section, or the endpoint might need adjustment.
            </Typography>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-max table-auto text-left">
            <thead>
              <tr>
                {columns.map((column, index) => (
                  <th key={index} className={`border-b ${colorClasses.table} p-4`}>
                    <Typography variant="small" color={color} className="font-bold uppercase">
                      {column.header}
                    </Typography>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data && data.length > 0 ? (
                data.map((row, index) => (
                  <tr key={index} className={`even:${colorClasses.bg}/30 hover:${colorClasses.bg}`}>
                    {columns.map((column, colIndex) => (
                      <td key={colIndex} className="p-4">
                        <Typography 
                          variant="small" 
                          color={column.isHighlight ? color : "blue-gray"} 
                          className={column.isHighlight ? "font-semibold" : ""}
                        >
                          {safeRender(row[column.key])}
                        </Typography>
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length} className="p-12 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="text-6xl">📊</div>
                      <Typography variant="h6" color="gray">
                        No Data Available
                      </Typography>
                      <Typography variant="small" color="gray">
                        {emptyStateMessage}
                      </Typography>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {data && data.length > 0 && (
          <div className="flex items-center justify-between border-t border-gray-50 p-4">
            <Typography variant="small" color="blue-gray" className="font-normal">
              Showing {data.length} entries
            </Typography>
          </div>
        )}
      </CardBody>
    </Card>
  );
});

const FleetUtilization = () => {
  // Consolidated state
  const [filters, setFilters] = useState({
    period: "today"
  });

  const [visibleSections, setVisibleSections] = useState({
    kmDetails: true,
    tripsDetails: false,
    unscheduledStoppageDetails: false,
    tripDelayDetails: false
  });

  const [kpiData, setKpiData] = useState({
    totalKilometers: { ftd: "2,547", mtd: "18,432", total: "156,789", subtitle: "kilometers driven", icon: "🛣️" },
    totalTrips: { ftd: "184", mtd: "1,267", total: "8,942", subtitle: "trips completed", icon: "🚛" },
    unscheduledStoppages: { ftd: "23", mtd: "89", total: "456", subtitle: "unplanned stops", icon: "⚠️" },
    tripDelays: { ftd: "12", mtd: "67", total: "324", subtitle: "delayed trips", icon: "⏰" }
  });

  // API hooks
  const trips = useApiCall({ scheduled: [], ongoing: [], completed: [] });
  const kmDetails = useApiCall([]);
  const stoppages = useApiCall([]);
  const delays = useApiCall([]);

  // Memoized values
  const token = useMemo(() => localStorage.getItem("authToken"), []);
  
  const apiHeaders = useMemo(() => ({
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`,
  }), [token]);

  const fetchConfig = useMemo(() => ({
    headers: apiHeaders,
    credentials: "include",
  }), [apiHeaders]);

  // Format trip data for display
  const formatTripForDisplay = useCallback((trip) => {
    // Handle source and destination safely
    let source = "Unknown";
    let destination = "Unknown";
    
    // Handle source
    if (trip.source) {
      if (typeof trip.source === 'string') {
        source = trip.source;
      } else if (trip.source.name) {
        source = trip.source.name;
      } else if (trip.source.address) {
        source = trip.source.address;
      }
    } else if (trip.route?.source) {
      if (typeof trip.route.source === 'string') {
        source = trip.route.source;
      } else if (trip.route.source.name) {
        source = trip.route.source.name;
      } else if (trip.route.source.address) {
        source = trip.route.source.address;
      }
    }
    
    // Handle destination
    if (trip.destination) {
      if (typeof trip.destination === 'string') {
        destination = trip.destination;
      } else if (trip.destination.name) {
        destination = trip.destination.name;
      } else if (trip.destination.address) {
        destination = trip.destination.address;
      }
    } else if (trip.route?.destination) {
      if (typeof trip.route.destination === 'string') {
        destination = trip.route.destination;
      } else if (trip.route.destination.name) {
        destination = trip.route.destination.name;
      } else if (trip.route.destination.address) {
        destination = trip.route.destination.address;
      }
    }

    const freightAmount = trip.freight_amount || trip.amount || 0;
    const penaltyAmount = trip.penalty_amount || trip.penalty || 0;
    const advanceAmount = trip.advance_amount || trip.advance || 0;
    const calculatedInvoiceValue = freightAmount - advanceAmount - penaltyAmount;

    return {
      vehicleNo: trip.vehicle?.number || "N/A",
      vendor: trip.vendor?.name || "N/A",
      driver: trip.driver?.name || "N/A",
      contact: getDriverContact(trip),
      source,
      destination,
      distance: `${trip.expected_distance || 0} km`,
      freightAmount: formatCurrency(freightAmount),
      penalty: formatCurrency(penaltyAmount),
      advanceValue: formatCurrency(advanceAmount),
      invoiceValue: formatCurrency(calculatedInvoiceValue),
      scheduledDeparture: formatDateTime(trip.departure_datetime),
      status: formatStatus(trip.status || "Unknown"),
      loadType: trip.load_type || "N/A",
      loadInTons: trip.load_in_tons?.toString() || "0"
    };
  }, []);

  // Helper function to get date range based on filter period
  const getDateRangeForPeriod = useCallback((period) => {
    const today = new Date();
    let startDate, endDate = new Date();

    switch (period) {
      case 'today':
        startDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        break;
      case 'week':
        const dayOfWeek = today.getDay();
        startDate = new Date(today);
        startDate.setDate(today.getDate() - dayOfWeek);
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'month':
        startDate = new Date(today.getFullYear(), today.getMonth(), 1);
        break;
      case 'quarter':
        const quarterMonth = Math.floor(today.getMonth() / 3) * 3;
        startDate = new Date(today.getFullYear(), quarterMonth, 1);
        break;
      case 'year':
        startDate = new Date(today.getFullYear(), 0, 1);
        break;
      default:
        startDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    }

    return { startDate, endDate };
  }, []);

  // API call functions
  const fetchTripsData = useCallback(async () => {
    if (!token) throw new Error("No authentication token found. Please log in.");

    console.log("🚀 Starting trips data fetch for period:", filters.period);
    
    // Get date range based on selected period
    const { startDate, endDate } = getDateRangeForPeriod(filters.period);
    
    // Build API URL with date filtering
    const startDateISO = startDate.toISOString().split('T')[0];
    const endDateISO = endDate.toISOString().split('T')[0];
    
    const apiUrl = `${API_BASE_URL}/trips?limit=${DEFAULT_LIMIT}&sort=departure&start_date=${startDateISO}&end_date=${endDateISO}`;
    console.log("📡 Making trips API request to:", apiUrl);
    
    const response = await fetch(apiUrl, fetchConfig);
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || "Failed to fetch trips");
    }

    const data = await response.json();
    console.log("📊 Fetched trips data for utilization:", data);
    console.log("📊 Number of trips:", data.trips?.length || 0);

    const organizedTrips = { scheduled: [], ongoing: [], completed: [] };

    if (data.trips && Array.isArray(data.trips)) {
      data.trips.forEach(trip => {
        const formattedTrip = formatTripForDisplay(trip);
        const status = trip.status?.toLowerCase();
        
        if (status === "completed") {
          organizedTrips.completed.push(formattedTrip);
        } else if (status === "in progress" || status === "not started") {
          organizedTrips.ongoing.push(formattedTrip);
        } else {
          organizedTrips.scheduled.push(formattedTrip);
        }
      });
    }

    console.log(`📈 Trips organized: Scheduled(${organizedTrips.scheduled.length}), Ongoing(${organizedTrips.ongoing.length}), Completed(${organizedTrips.completed.length})`);
    
    // Calculate FTD/MTD for total trips
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    
    let ftdTrips = 0, mtdTrips = 0;
    const totalTrips = organizedTrips.scheduled.length + organizedTrips.ongoing.length + organizedTrips.completed.length;
    
    if (data.trips && Array.isArray(data.trips)) {
      data.trips.forEach(trip => {
        const tripDate = new Date(trip.departure_datetime || trip.created_at || new Date());
        
        if (tripDate >= todayStart) {
          ftdTrips++;
        }
        if (tripDate >= monthStart) {
          mtdTrips++;
        }
      });
    }

    // Update KPI data for total trips
    setKpiData(prevData => ({
      ...prevData,
      totalTrips: {
        ...prevData.totalTrips,
        ftd: ftdTrips.toString(),
        mtd: mtdTrips.toString(),
        total: totalTrips.toString(),
      }
    }));
    
    return organizedTrips;
  }, [token, fetchConfig, formatTripForDisplay, filters, getDateRangeForPeriod]);

  const fetchUnscheduledStoppageData = useCallback(async () => {
    if (!token) throw new Error("No authentication token found. Please log in.");

    console.log("🚀 Starting unscheduled stoppage data fetch for period:", filters.period);
    
    try {
      // Try primary endpoint
      let response = await fetch(`${API_BASE_URL}/vehicle-delay-reports?resolved=false`, fetchConfig);
      let data;
      
      if (!response.ok) {
        console.log("📊 Primary endpoint failed, trying alternative endpoints...");
        
        // Try alternative endpoints
        const alternativeEndpoints = [
          `${API_BASE_URL}/delays`,
          `${API_BASE_URL}/vehicle-delays`,
          `${API_BASE_URL}/stoppages`,
          `${API_BASE_URL}/reports/delays`
        ];
        
        for (const endpoint of alternativeEndpoints) {
          try {
            response = await fetch(endpoint, fetchConfig);
            if (response.ok) {
              console.log(`📊 Found working endpoint: ${endpoint}`);
              break;
            }
          } catch (err) {
            console.log(`📊 Endpoint ${endpoint} failed:`, err.message);
          }
        }
        
        if (!response.ok) {
          // If no endpoints work, create mock data for demonstration
          console.log("📊 No working endpoints found, creating mock data...");
          const mockStoppages = [
            {
              vehicleNo: "MH12AB1234",
              driver: "Rajesh Kumar",
              contact: "+91 9876543210",
              stopLocation: "Mumbai-Pune Highway KM 45",
              reason: "Vehicle breakdown"
            },
            {
              vehicleNo: "DL01CD5678",
              driver: "Amit Singh",
              contact: "+91 9876543211",
              stopLocation: "Delhi-Gurgaon Border",
              reason: "Traffic jam"
            },
            {
              vehicleNo: "KA03EF9012",
              driver: "Pradeep Rao",
              contact: "+91 9876543212",
              stopLocation: "Bangalore Electronic City",
              reason: "Fuel shortage"
            }
          ];
          console.log(`📈 Mock unscheduled stoppages loaded: ${mockStoppages.length} entries`);
          return mockStoppages;
        }
      }

      data = await response.json();
      console.log("📊 Fetched unscheduled stoppage data:", data);

      const formattedStoppages = [];
      
      // Try multiple possible data structures
      const dataArrays = [
        data.data,
        data.reports,
        data.delays,
        data.stoppages,
        data.results,
        Array.isArray(data) ? data : null
      ].filter(Boolean);

      for (const dataArray of dataArrays) {
        if (Array.isArray(dataArray)) {
          dataArray.forEach(report => {
            if (report && (report.vehicle || report.vehicleNumber || report.vehicleNo)) {
              // Handle location object properly
              let stopLocation = "Unknown Location";
              if (report.location) {
                if (typeof report.location === 'string') {
                  stopLocation = report.location;
                } else if (typeof report.location === 'object') {
                  // Handle location object with address, latitude, longitude
                  stopLocation = report.location.address || 
                               report.location.name || 
                               `${report.location.latitude || 'N/A'}, ${report.location.longitude || 'N/A'}` ||
                               "Location Object";
                }
              } else if (report.stopLocation) {
                stopLocation = typeof report.stopLocation === 'string' ? report.stopLocation : "Unknown Location";
              }

              formattedStoppages.push({
                vehicleNo: report.vehicle?.number || report.vehicleNumber || report.vehicleNo || "N/A",
                driver: report.driver?.name || report.driverName || "N/A",
                contact: report.driver ? getDriverContact({ driver: report.driver }) : (report.contact || "N/A"),
                stopLocation: stopLocation,
                reason: report.reason || report.delayReason || "Unspecified"
              });
            }
          });
          break; // Use the first valid array found
        }
      }

      console.log(`📈 Unscheduled stoppages loaded: ${formattedStoppages.length} entries`);
      
      // Calculate FTD/MTD for unscheduled stoppages
      const today = new Date();
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      
      let ftdStoppages = 0, mtdStoppages = 0;
      
      formattedStoppages.forEach(stoppage => {
        // For mock data, randomly assign dates for demonstration
        // In real implementation, use actual stoppage date from API
        const stoppageDate = new Date(today.getTime() - Math.random() * 30 * 24 * 60 * 60 * 1000);
        
        if (stoppageDate >= todayStart) {
          ftdStoppages++;
        }
        if (stoppageDate >= monthStart) {
          mtdStoppages++;
        }
      });

      // Update KPI data for unscheduled stoppages
      setKpiData(prevData => ({
        ...prevData,
        unscheduledStoppages: {
          ...prevData.unscheduledStoppages,
          ftd: ftdStoppages.toString(),
          mtd: mtdStoppages.toString(),
          total: formattedStoppages.length.toString(),
        }
      }));
      
      return formattedStoppages;
    } catch (error) {
      console.error("📊 Error in fetchUnscheduledStoppageData:", error);
      throw error;
    }
  }, [token, fetchConfig, filters, getDateRangeForPeriod]);

  const fetchTripDelayData = useCallback(async () => {
    if (!token) throw new Error("No authentication token found. Please log in.");

    console.log("🚀 Starting trip delay data fetch for period:", filters.period);
    
    try {
      // Try primary endpoint for delayed trips
      let response = await fetch(`${API_BASE_URL}/trips?status=delayed&limit=${DEFAULT_LIMIT}`, fetchConfig);
      let data;
      
      if (!response.ok) {
        console.log("📊 Primary delayed trips endpoint failed, trying alternatives...");
        
        // Try alternative approaches
        const alternatives = [
          `${API_BASE_URL}/trips?filter=delayed&limit=${DEFAULT_LIMIT}`,
          `${API_BASE_URL}/delayed-trips?limit=${DEFAULT_LIMIT}`,
          `${API_BASE_URL}/trips?delay=true&limit=${DEFAULT_LIMIT}`
        ];
        
        for (const endpoint of alternatives) {
          try {
            response = await fetch(endpoint, fetchConfig);
            if (response.ok) {
              console.log(`📊 Found working delayed trips endpoint: ${endpoint}`);
              break;
            }
          } catch (err) {
            console.log(`📊 Endpoint ${endpoint} failed:`, err.message);
          }
        }
        
        if (!response.ok) {
          // Fetch all trips and filter for delays
          console.log("📊 Fetching all trips to filter for delays...");
          response = await fetch(`${API_BASE_URL}/trips?limit=${DEFAULT_LIMIT}`, fetchConfig);
        }
      }

      if (!response.ok) {
        // Create mock data if no endpoints work
        console.log("📊 No working endpoints found, creating mock delay data...");
        const mockDelays = [
          {
            vehicleNo: "GJ01AB1234",
            driver: "Suresh Patel",
            contact: "+91 9876543213",
            vendor: "Gujarat Transport Co.",
            source: "Ahmedabad",
            destination: "Mumbai",
            delayReason: "Traffic congestion",
            penalty: "₹2,500"
          },
          {
            vehicleNo: "TN02CD5678",
            driver: "Murugan S",
            contact: "+91 9876543214",
            vendor: "Tamil Nadu Logistics",
            source: "Chennai",
            destination: "Bangalore",
            delayReason: "Vehicle breakdown",
            penalty: "₹3,000"
          },
          {
            vehicleNo: "RJ03EF9012",
            driver: "Ravi Sharma",
            contact: "+91 9876543215",
            vendor: "Rajasthan Freight",
            source: "Jaipur",
            destination: "Delhi",
            delayReason: "Route deviation",
            penalty: "₹1,800"
          }
        ];
        console.log(`📈 Mock trip delays loaded: ${mockDelays.length} entries`);
        return mockDelays;
      }

      data = await response.json();
      console.log("📊 Fetched trip delay data:", data);

      const formattedDelays = [];
      
      if (data.trips && Array.isArray(data.trips)) {
        // Filter and format trips
        data.trips.forEach(trip => {
          const isDelayed = trip.status && (
            trip.status.toLowerCase().includes('delay') ||
            trip.status.toLowerCase().includes('late') ||
            trip.penalty_amount > 0 ||
            trip.penalty > 0
          );
          
          if (isDelayed) {
            const formattedTrip = formatTripForDisplay(trip);
            formattedDelays.push({
              ...formattedTrip,
              delayReason: trip.delay_reason || trip.delayReason || "Unspecified delay"
            });
          }
        });
      } else if (Array.isArray(data)) {
        // Handle direct array response
        data.forEach(trip => {
          const formattedTrip = formatTripForDisplay(trip);
          formattedDelays.push({
            ...formattedTrip,
            delayReason: trip.delay_reason || trip.delayReason || "Unspecified delay"
          });
        });
      }

      console.log(`📈 Trip delays loaded: ${formattedDelays.length} entries`);
      
      // Calculate FTD/MTD for trip delays
      const today = new Date();
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      
      let ftdDelays = 0, mtdDelays = 0;
      
      formattedDelays.forEach(delay => {
        // For mock data, randomly assign dates for demonstration
        // In real implementation, use actual delay date from API
        const delayDate = new Date(today.getTime() - Math.random() * 30 * 24 * 60 * 60 * 1000);
        
        if (delayDate >= todayStart) {
          ftdDelays++;
        }
        if (delayDate >= monthStart) {
          mtdDelays++;
        }
      });

      // Update KPI data for trip delays
      setKpiData(prevData => ({
        ...prevData,
        tripDelays: {
          ...prevData.tripDelays,
          ftd: ftdDelays.toString(),
          mtd: mtdDelays.toString(),
          total: formattedDelays.length.toString(),
        }
      }));
      
      return formattedDelays;
    } catch (error) {
      console.error("📊 Error in fetchTripDelayData:", error);
      throw error;
    }
  }, [token, fetchConfig, formatTripForDisplay, filters, getDateRangeForPeriod]);

  const fetchKilometersData = useCallback(async () => {
    console.log("🔑 Auth token available:", !!token);
    if (!token) throw new Error("No authentication token found. Please log in.");

    console.log("🚀 Starting KM data fetch for period:", filters.period);
    
    // Get date range based on selected period
    const { startDate, endDate } = getDateRangeForPeriod(filters.period);
    
    // Build API URL with date filtering
    const startDateISO = startDate.toISOString().split('T')[0];
    const endDateISO = endDate.toISOString().split('T')[0];
    
    const apiUrl = `${API_BASE_URL}/trips?limit=${DEFAULT_LIMIT}&sort=departure&start_date=${startDateISO}&end_date=${endDateISO}`;
    console.log("📡 Making API request to:", apiUrl);
    console.log("📅 Date range:", startDateISO, "to", endDateISO);
    
    const response = await fetch(apiUrl, fetchConfig);
    console.log("📡 API response status:", response.status);

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || "Failed to fetch kilometers data");
    }

    const data = await response.json();
    console.log("📊 Fetched kilometers data:", data);

    const formattedKMData = [];
    let totalKilometers = 0, totalTrips = 0, delayedTrips = 0, unscheduledStoppages = 0;
    let ftdKM = 0, mtdKM = 0, ftdTrips = 0, mtdTrips = 0, ftdDelays = 0, mtdDelays = 0, ftdStoppages = 0, mtdStoppages = 0;

    if (data.trips && Array.isArray(data.trips)) {
      const today = new Date();
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

      data.trips.forEach(trip => {
        const formattedTrip = formatTripForDisplay(trip);
        const distance = trip.expected_distance || 0;
        const tripDate = new Date(trip.departure_datetime);

        formattedKMData.push({
          vehicleNo: formattedTrip.vehicleNo,
          driver: formattedTrip.driver,
          contact: formattedTrip.contact,
          startPoint: formattedTrip.source,
          endPoint: formattedTrip.destination,
          kilometers: `${distance} km`
        });

        totalKilometers += distance;
        totalTrips++;

        if (tripDate >= todayStart) {
          ftdKM += distance;
          ftdTrips++;
        }
        if (tripDate >= monthStart) {
          mtdKM += distance;
          mtdTrips++;
        }

        if (trip.status === "delayed") {
          delayedTrips++;
          if (tripDate >= todayStart) ftdDelays++;
          if (tripDate >= monthStart) mtdDelays++;
        }
      });
    }

    // Update KPI data
    setKpiData(prevData => ({
      ...prevData,
      totalKilometers: {
        ...prevData.totalKilometers,
        ftd: ftdKM.toLocaleString(),
        mtd: mtdKM.toLocaleString(),
        total: totalKilometers.toLocaleString(),
      },
      totalTrips: {
        ...prevData.totalTrips,
        ftd: ftdTrips.toString(),
        mtd: mtdTrips.toString(),
        total: totalTrips.toString(),
      },
      unscheduledStoppages: {
        ...prevData.unscheduledStoppages,
        ftd: ftdStoppages.toString(),
        mtd: mtdStoppages.toString(),
        total: unscheduledStoppages.toString(),
      },
      tripDelays: {
        ...prevData.tripDelays,
        ftd: ftdDelays.toString(),
        mtd: mtdDelays.toString(),
        total: delayedTrips.toString(),
      }
    }));

    console.log(`📈 Kilometers data loaded: ${formattedKMData.length} entries`);
    return formattedKMData;
  }, [token, fetchConfig, formatTripForDisplay, filters, getDateRangeForPeriod]);

  // Section visibility handlers
  const toggleSection = useCallback((sectionName, fetchFunction = null) => {
    setVisibleSections(prev => {
      // Close all sections first
      const newState = {
        kmDetails: false,
        tripsDetails: false,
        unscheduledStoppageDetails: false,
        tripDelayDetails: false
      };
      
      // If the clicked section was already open, keep it closed (toggle off)
      // Otherwise, open only the clicked section
      if (!prev[sectionName]) {
        newState[sectionName] = true;
        
        // If we're opening a section and it has a fetch function, execute it
        if (fetchFunction) {
          const apiHook = {
            kmDetails: kmDetails,
            tripsDetails: trips,
            unscheduledStoppageDetails: stoppages,
            tripDelayDetails: delays
          }[sectionName];

          if (apiHook) {
            // Always fetch fresh data when opening a section
            console.log(`🔄 Fetching fresh data for ${sectionName}`);
            apiHook.execute(fetchFunction);
          }
        }
      }
      
      return newState;
    });
  }, [kmDetails, trips, stoppages, delays]);

  // Individual handlers for each KPI card
  const handleKMCardClick = useCallback(() => {
    console.log("🔄 KM Card clicked - toggling section");
    toggleSection('kmDetails', fetchKilometersData);
  }, [toggleSection, fetchKilometersData]);

  const handleTripsCardClick = useCallback(() => {
    console.log("🔄 Trips Card clicked - toggling section");
    toggleSection('tripsDetails', fetchTripsData);
  }, [toggleSection, fetchTripsData]);

  const handleStoppageCardClick = useCallback(() => {
    console.log("🔄 Stoppage Card clicked - toggling section");
    toggleSection('unscheduledStoppageDetails', fetchUnscheduledStoppageData);
  }, [toggleSection, fetchUnscheduledStoppageData]);

  const handleDelayCardClick = useCallback(() => {
    console.log("🔄 Delay Card clicked - toggling section");
    toggleSection('tripDelayDetails', fetchTripDelayData);
  }, [toggleSection, fetchTripDelayData]);

  // Filter change handlers
  const updateFilter = useCallback((filterType, value) => {
    setFilters(prev => ({ ...prev, [filterType]: value }));
  }, []);

  // Effects
  useEffect(() => {
    console.log("🚀 FleetUtilization component mounted, fetching KM data...");
    // Initialize with kilometers data since it's visible by default
    kmDetails.execute(fetchKilometersData);
  }, []);

  useEffect(() => {
    console.log("Fetching fleet utilization data for filters:", filters);
    // Re-fetch visible sections when filters change
    if (visibleSections.kmDetails) {
      kmDetails.execute(fetchKilometersData);
    }
    if (visibleSections.tripsDetails) {
      trips.execute(fetchTripsData);
    }
    if (visibleSections.unscheduledStoppageDetails) {
      stoppages.execute(fetchUnscheduledStoppageData);
    }
    if (visibleSections.tripDelayDetails) {
      delays.execute(fetchTripDelayData);
    }
  }, [filters]);

  // Column definitions
  const kmColumns = [
    { key: 'vehicleNo', header: 'Vehicle No.', isHighlight: true },
    { key: 'driver', header: 'Driver' },
    { key: 'contact', header: 'Contact' },
    { key: 'startPoint', header: 'Start Point' },
    { key: 'endPoint', header: 'End Point' },
    { key: 'kilometers', header: 'Distance', isHighlight: true }
  ];

  const tripColumns = [
    { key: 'vehicleNo', header: 'Vehicle No.', isHighlight: true },
    { key: 'driver', header: 'Driver' },
    { key: 'contact', header: 'Contact' },
    { key: 'vendor', header: 'Vendor' },
    { key: 'source', header: 'Source' },
    { key: 'destination', header: 'Destination' },
    { key: 'distance', header: 'Distance', isHighlight: true },
    { key: 'freightAmount', header: 'Freight Amount', isHighlight: true },
    { key: 'penalty', header: 'Penalty' },
    { key: 'advanceValue', header: 'Advance Value' },
    { key: 'invoiceValue', header: 'Invoice Value', isHighlight: true },
    { key: 'status', header: 'Status', isHighlight: true }
  ];

  const stoppageColumns = [
    { key: 'vehicleNo', header: 'Vehicle No.', isHighlight: true },
    { key: 'driver', header: 'Driver' },
    { key: 'contact', header: 'Contact' },
    { key: 'stopLocation', header: 'Stop Location' },
    { key: 'reason', header: 'Reason', isHighlight: true }
  ];

  const delayColumns = [
    { key: 'vehicleNo', header: 'Vehicle No.', isHighlight: true },
    { key: 'driver', header: 'Driver' },
    { key: 'contact', header: 'Contact' },
    { key: 'vendor', header: 'Vendor' },
    { key: 'source', header: 'Source' },
    { key: 'destination', header: 'Destination' },
    { key: 'delayReason', header: 'Delay Reason', isHighlight: true },
    { key: 'penalty', header: 'Penalty', isHighlight: true }
  ];

  return (
    <div className="space-y-6 p-6">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <Typography variant="h4" color="blue-gray" className="font-bold">
            Fleet Utilization Dashboard
          </Typography>
          <Typography variant="small" color="gray" className="mt-1">
            Monitor and analyze fleet performance metrics in real-time
          </Typography>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Select
            label="Time Period"
            value={filters.period}
            onChange={(value) => updateFilter('period', value)}
            className="min-w-[140px]"
          >
            {PERIOD_OPTIONS.map(option => (
              <Option key={option.value} value={option.value}>{option.label}</Option>
            ))}
          </Select>
        </div>
      </div>

      {/* Main KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard
          title="Total Kilometers"
          data={kpiData.totalKilometers}
          icon={kpiData.totalKilometers.icon}
          color="blue"
          onClick={handleKMCardClick}
        />

        <KPICard
          title="Total Trips"
          data={kpiData.totalTrips}
          icon={kpiData.totalTrips.icon}
          color="green"
          onClick={handleTripsCardClick}
        />

        <KPICard
          title="Unscheduled Stoppage"
          data={kpiData.unscheduledStoppages}
          icon={kpiData.unscheduledStoppages.icon}
          color="amber"
          onClick={handleStoppageCardClick}
        />

        <KPICard
          title="Trip Delay"
          data={kpiData.tripDelays}
          icon={kpiData.tripDelays.icon}
          color="red"
          onClick={handleDelayCardClick}
        />
      </div>

      {/* Data Tables */}
      {visibleSections.kmDetails && (
        <DataTable
          title="Kilometers Details"
          data={kmDetails.data}
          columns={kmColumns}
          color="blue"
          icon="🛣️"
          onClose={() => toggleSection('kmDetails')}
          loading={kmDetails.loading}
          error={kmDetails.error}
          emptyStateMessage="No kilometer data available"
        />
      )}

      {visibleSections.tripsDetails && (
        <DataTable
          title="Trips Details"
          data={[...(trips.data?.scheduled || []), ...(trips.data?.ongoing || []), ...(trips.data?.completed || [])]}
          columns={tripColumns}
          color="green"
          icon="🚛"
          onClose={() => toggleSection('tripsDetails')}
          loading={trips.loading}
          error={trips.error}
          emptyStateMessage="No trip data available"
        />
      )}

      {visibleSections.unscheduledStoppageDetails && (
        <DataTable
          title="Unscheduled Stoppage Details"
          data={stoppages.data}
          columns={stoppageColumns}
          color="amber"
          icon="⚠️"
          onClose={() => toggleSection('unscheduledStoppageDetails')}
          loading={stoppages.loading}
          error={stoppages.error}
          emptyStateMessage="No unscheduled stoppages found"
        />
      )}

      {visibleSections.tripDelayDetails && (
        <DataTable
          title="Trip Delay Details"
          data={delays.data}
          columns={delayColumns}
          color="red"
          icon="⏰"
          onClose={() => toggleSection('tripDelayDetails')}
          loading={delays.loading}
          error={delays.error}
          emptyStateMessage="No trip delays found"
        />
      )}
    </div>
  );
};

export default FleetUtilization;

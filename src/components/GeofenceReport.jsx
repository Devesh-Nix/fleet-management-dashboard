import React, { useEffect, useState } from 'react';
import {
  Card,
  CardBody,
  Input,
  Button,
  Typography,
  Chip,
  Select,
  Option,
} from "@material-tailwind/react";
import { enhancedGeofenceAPI } from '../services/api';

// Simplified component - no tab prop needed
const GeofenceEventsReport = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [entityFilter, setEntityFilter] = useState('all'); // 'all', 'vehicle', 'driver'
  const [fromDate, setFromDate] = useState('');
  const [fromTime, setFromTime] = useState('');
  const [toDate, setToDate] = useState('');
  const [toTime, setToTime] = useState('');

  // Fixed columns for all views
  const columns = [
    "entityType", "entityId", "geofenceName", "entryDateTime", "exitDateTime", "duration", "status"
  ];

  // Helper to format timestamp to IST with date and time
  const formatISTDateTime = (timestamp) => {
    if (!timestamp) return "-";
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return "-"; // fallback if not a valid date
    
    // Convert to IST (UTC+5:30)
    const utc = date.getTime() + (date.getTimezoneOffset() * 60000);
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(utc + istOffset);
    
    // Format as DD/MM/YYYY HH:MM:SS
    const day = istDate.getDate().toString().padStart(2, '0');
    const month = (istDate.getMonth() + 1).toString().padStart(2, '0');
    const year = istDate.getFullYear();
    const hours = istDate.getHours().toString().padStart(2, '0');
    const minutes = istDate.getMinutes().toString().padStart(2, '0');
    const seconds = istDate.getSeconds().toString().padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
  };

  // Helper to format duration from milliseconds to readable format
  const formatDuration = (ms) => {
    if (!ms || ms === 0) return "-";
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  };

  // Helper to get row data
  const getRowData = (event) => {
    return columns.map((key) => {
      // Format specific fields first
      switch (key) {
        case "exitDateTime":
          return formatISTDateTime(event.exitTimestamp);
        case "entryDateTime":
          return formatISTDateTime(event.entryTimestamp);
        case "duration":
          return formatDuration(event.totalDurationMs);
        case "status":
          return event.status === 'active' ? 'Active' : 'Completed';
        case "entityType":
          return event.entityType === 'vehicle' ? 'Vehicle' : 'Driver';
        case "entityId":
          return event.entityType === 'vehicle' ? event.vehicleNumber : event.driverMobile;
        case "geofenceName":
          return event.geofenceName || "-";
        default:
          // Handle missing/undefined/null values for other fields
          if (event[key] === undefined || event[key] === null || event[key] === "") {
            return "-";
          }
          return event[key];
      }
    });
  };

  // Fetch logic using the new API
  useEffect(() => {
    const fetchEvents = async () => {
      setLoading(true);
      setError('');
      try {
        // Build query parameters
        const params = {
          page,
          limit: 20,
        };

        // Add entity filter
        if (entityFilter !== 'all') {
          params.entityType = entityFilter;
        }

        // Add date/time filters
        if (fromDate && fromTime) {
          params.startDate = `${fromDate}T${fromTime}:00.000Z`;
        }
        if (toDate && toTime) {
          params.endDate = `${toDate}T${toTime}:59.999Z`;
        }

        const data = await enhancedGeofenceAPI.getEvents(params);
        setEvents(data.data || []);
        setTotalPages(data.pagination?.pages || 1);
      } catch (err) {
        setError('Failed to fetch geofence events: ' + (err.message || err));
        console.error('Fetch error:', err);
      }
      setLoading(false);
    };

    fetchEvents();
  }, [page, entityFilter, fromDate, fromTime, toDate, toTime]);

  // Reset page to 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [entityFilter, fromDate, fromTime, toDate, toTime]);

  // Function to trigger real-time monitoring
  const triggerMonitoring = async () => {
    try {
      setLoading(true);
      await enhancedGeofenceAPI.triggerMonitoring();
      // Refresh data after triggering monitoring
      setPage(1);
    } catch (err) {
      setError('Failed to trigger monitoring: ' + (err.message || err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full shadow-sm">
      <CardBody className="p-2 sm:p-4">
        {/* Filters Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-12 mb-4 w-full">
          <div className="w-full">
            <Select
              label="View Records"
              value={entityFilter}
              onChange={(value) => setEntityFilter(value)}
              className="w-full"
              containerProps={{ className: "min-w-0" }}
            >
              <Option value="all">All (Vehicle & Driver)</Option>
              <Option value="vehicle">Vehicle Based</Option>
              <Option value="driver">Driver Based</Option>
            </Select>
          </div>
          <div className="w-full">
            <Input
              type="date"
              label="From Date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full"
              containerProps={{ className: "min-w-0" }}
            />
          </div>
          <div className="w-full">
            <Input
              type="time"
              label="From Time"
              value={fromTime}
              onChange={(e) => setFromTime(e.target.value)}
              className="w-full"
              containerProps={{ className: "min-w-0" }}
            />
          </div>
          <div className="w-full">
            <Input
              type="date"
              label="To Date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full"
              containerProps={{ className: "min-w-0" }}
            />
          </div>
          <div className="w-full">
            <Input
              type="time"
              label="To Time"
              value={toTime}
              onChange={(e) => setToTime(e.target.value)}
              className="w-full"
              containerProps={{ className: "min-w-0" }}
            />
          </div>
          <div className="flex items-end w-full">
            <Button
              size="md"
              variant="outlined"
              className="w-full px-6 py-3 border-2 bg-gradient-to-r from-purple-200 to-purple-300 text-purple-700 border-purple-300 font-medium rounded-lg hover:shadow-md transition-all duration-200"
              style={{ minWidth: '120px' }}
              onClick={() => {
                setEntityFilter('all');
                setFromDate('');
                setFromTime('');
                setToDate('');
                setToTime('');
                setPage(1);
              }}
            >
              Clear Filters
            </Button>
          </div>
        </div>

        <div className="w-full overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="min-w-[600px] w-full">
            <thead>
              <tr>
                {columns.map((col, idx) => (
                  <th
                    key={idx}
                    className="px-2 sm:px-4 py-2 border-b border-gray-100 bg-gray-50 text-left text-xs font-bold text-gray-700 uppercase"
                  >
                    {col === 'entryDateTime' ? 'Entry Date/Time' : 
                      col === 'exitDateTime' ? 'Exit Date/Time' :
                      col.replace(/([A-Z])/g, ' $1').trim()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-2 sm:px-4 py-4 text-center text-gray-500"
                  >
                    Loading geofence events...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-2 sm:px-4 py-4 text-center text-red-500"
                  >
                    {error}
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-2 sm:px-4 py-4 text-center text-gray-500"
                  >
                    No geofence events found.
                  </td>
                </tr>
              ) : (
                events.map(event => (
                  <tr key={event._id} className="hover:bg-gray-50">
                    {getRowData(event).map((cell, idx) => (
                      <td
                        key={idx}
                        className="px-2 sm:px-4 py-2 border-b border-gray-100 text-xs sm:text-sm text-gray-800 whitespace-nowrap"
                      >
                        {columns[idx] === 'status' ? (
                          <Chip
                            value={cell}
                            color={cell === 'Active' ? 'green' : 'blue'}
                            size="sm"
                            className="w-fit"
                          />
                        ) : columns[idx] === 'entityType' ? (
                          <Chip
                            value={cell}
                            color={cell === 'Vehicle' ? 'blue' : 'purple'}
                            size="sm"
                            className="w-fit"
                          />
                        ) : (
                          cell
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4 mt-4">
          <Button
            size="md"
            variant="outlined"
            className="w-full sm:w-auto px-6 py-3 border-2 bg-gradient-to-r from-purple-200 to-purple-300 text-purple-700 border-purple-300 font-medium rounded-lg hover:shadow-md transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ minWidth: '100px' }}
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1 || loading}
          >
            Prev
          </Button>
          <Typography variant="small" className="text-gray-700">
            Page {page} of {totalPages}
          </Typography>
          <Button
            size="md"
            variant="outlined"
            className="w-full sm:w-auto px-6 py-3 border-2 bg-gradient-to-r from-purple-200 to-purple-300 text-purple-700 border-purple-300 font-medium rounded-lg hover:shadow-md transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ minWidth: '100px' }}
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages || loading}
          >
            Next
          </Button>
        </div>
      </CardBody>
    </Card>
  );
};

export default GeofenceEventsReport;
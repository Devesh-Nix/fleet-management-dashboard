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

// Accept tab prop to control filtering and columns
const GeofenceEventsReport = ({ tab = "vehicle-no" }) => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [entityFilter, setEntityFilter] = useState('all'); // 'all', 'vehicle', 'driver'
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'active', 'completed'

  // Map tab columns to API response headers - enhanced to include driver data
  const tabColumns = {
    "vehicle-no": [
      "entityType", "entityId", "geofenceName", "entryTime", "exitTime", "duration", "status"
    ],
    "driver-info": [
      "entityType", "entityId", "driverName", "geofenceName", "entryTime", "exitTime", "duration", "status"
    ],
    "geofence-name": [
      "geofenceName", "entityType", "entityId", "entryTime", "exitTime", "duration", "status"
    ],
    "entry-time": [
      "entryTime", "entityType", "entityId", "geofenceName", "exitTime", "duration", "status"
    ],
    "exit-time": [
      "exitTime", "entityType", "entityId", "geofenceName", "entryTime", "duration", "status"
    ],
    "duration": [
      "duration", "entityType", "entityId", "geofenceName", "entryTime", "exitTime", "status"
    ],
    "status": [
      "status", "entityType", "entityId", "geofenceName", "entryTime", "exitTime", "duration"
    ],
  };

  // Helper to format time to IST in HH:MM:SS (24-hour)
  const formatISTTime = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString; // fallback if not a valid date
    // Convert to IST (UTC+5:30)
    const utc = date.getTime() + (date.getTimezoneOffset() * 60000);
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(utc + istOffset);
    // Format as HH:MM:SS (24-hour) with date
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

  // Enhanced helper to get row data with new fields
  const getRowData = (event) => {
    return tabColumns[tab].map((key) => {
      // Handle missing/undefined/null values
      if (event[key] === undefined || event[key] === null || event[key] === "") {
        if (key === "exitTime" || key === "duration") {
          return "-";
        }
        return "";
      }
      
      // Format specific fields
      switch (key) {
        case "exitTime":
        case "entryTime":
          return formatISTTime(event[key]);
        case "duration":
          return formatDuration(event[key]);
        case "status":
          return event[key] === 'active' ? 'Active' : 'Completed';
        case "entityType":
          return event[key] === 'vehicle' ? 'Vehicle' : 'Driver';
        case "entityId":
          return event.entityType === 'vehicle' ? event.vehicleNumber : event.driverMobile;
        case "driverName":
          return event.driverName || event.driverMobile || "-";
        default:
          return event[key];
      }
    });
  };

  // Enhanced fetch logic using the new API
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

        // Add filters
        if (entityFilter !== 'all') {
          params.entityType = entityFilter;
        }
        if (statusFilter !== 'all') {
          params.status = statusFilter;
        }
        if (searchQuery.trim()) {
          params.search = searchQuery.trim();
        }

        // Use the enhanced API based on status filter
        let data;
        if (statusFilter === 'active') {
          data = await enhancedGeofenceAPI.getActiveEvents(params);
        } else {
          data = await enhancedGeofenceAPI.getEvents(params);
        }

        setEvents(data.data || []);
        setTotalPages(data.pagination?.pages || 1);
      } catch (err) {
        setError('Failed to fetch enhanced geofence events: ' + (err.message || err));
        console.error('Enhanced fetch error:', err);
      }
      setLoading(false);
    };

    fetchEvents();
  }, [tab, page, entityFilter, searchQuery, statusFilter]);

  // Reset page to 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [tab, entityFilter, searchQuery, statusFilter]);

  // Function to trigger real-time monitoring
  const triggerMonitoring = async () => {
    try {
      setLoading(true);
      await enhancedGeofenceAPI.triggerMonitoring();
      // Refresh data after triggering monitoring
      setPage(1); // This will trigger useEffect to refetch data
    } catch (err) {
      setError('Failed to trigger monitoring: ' + (err.message || err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full shadow-sm">
      <CardBody>
        <div className="flex justify-between items-center mb-4">
          <Typography variant="h6">
            Enhanced Geofence Events Report
          </Typography>
          <Button
            size="sm"
            color="blue"
            onClick={triggerMonitoring}
            disabled={loading}
            className="flex items-center gap-2"
          >
            🔄 Trigger Real-time Check
          </Button>
        </div>

        {/* Filters Section */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <Input
            label="Search (Vehicle/Driver/Geofence)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full"
          />
          <Select
            label="Entity Type"
            value={entityFilter}
            onChange={(value) => setEntityFilter(value)}
          >
            <Option value="all">All Types</Option>
            <Option value="vehicle">Vehicles Only</Option>
            <Option value="driver">Drivers Only</Option>
          </Select>
          <Select
            label="Status"
            value={statusFilter}
            onChange={(value) => setStatusFilter(value)}
          >
            <Option value="all">All Status</Option>
            <Option value="active">Active (In Geofence)</Option>
            <Option value="completed">Completed</Option>
          </Select>
          <div className="flex items-end">
            <Button
              size="sm"
              variant="outlined"
              onClick={() => {
                setSearchQuery('');
                setEntityFilter('all');
                setStatusFilter('all');
                setPage(1);
              }}
              className="w-full"
            >
              Clear Filters
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border border-gray-200 rounded-lg bg-white">
            <thead>
              <tr>
                {tabColumns[tab].map((col, idx) => (
                  <th
                    key={idx}
                    className="px-4 py-2 border-b border-gray-100 bg-gray-50 text-left text-xs font-bold text-gray-700 uppercase"
                  >
                    {col.replace(/([A-Z])/g, ' $1').trim()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={tabColumns[tab].length}
                    className="px-4 py-4 text-center text-gray-500"
                  >
                    Loading enhanced geofence events...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={tabColumns[tab].length}
                    className="px-4 py-4 text-center text-red-500"
                  >
                    {error}
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td
                    colSpan={tabColumns[tab].length}
                    className="px-4 py-4 text-center text-gray-500"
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
                        className="px-4 py-2 border-b border-gray-100 text-sm text-gray-800 whitespace-nowrap"
                      >
                        {/* Add status badge styling */}
                        {tabColumns[tab][idx] === 'status' ? (
                          <Chip
                            value={cell}
                            color={cell === 'Active' ? 'green' : 'blue'}
                            size="sm"
                            className="w-fit"
                          />
                        ) : tabColumns[tab][idx] === 'entityType' ? (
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
        <div className="flex items-center justify-center gap-4 mt-4">
          <Button
            size="sm"
            variant="outlined"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1 || loading}
          >
            Prev
          </Button>
          <Typography variant="small" className="text-gray-700">
            Page {page} of {totalPages}
          </Typography>
          <Button
            size="sm"
            variant="outlined"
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
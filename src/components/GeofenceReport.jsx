import React, { useEffect, useState } from 'react';
import {
  Card,
  CardBody,
  Input,
  Typography,
  Chip,
  Select,
  Option,
} from "@material-tailwind/react";
import Button from './common/Button';
import { useTranslation } from 'react-i18next';
import { enhancedGeofenceAPI } from '../services/api';

// Simplified component - no tab prop needed
const GeofenceEventsReport = () => {
  const { t } = useTranslation();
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
          return event.status === 'active' ? t('reports.geofenceReport.status.active') : t('reports.geofenceReport.status.completed');
        case "entityType":
          return event.entityType === 'vehicle' ? t('reports.geofenceReport.entityType.vehicle') : t('reports.geofenceReport.entityType.driver');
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
        setError(t('reports.geofenceReport.errors.fetchFailed') + ': ' + (err.message || err));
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
      setError(t('reports.geofenceReport.errors.triggerFailed') + ': ' + (err.message || err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full shadow-sm">
      <CardBody className="p-4">
        {/* Responsive Filters Section */}
        <div className="mb-6">
          {/* Filter Grid - Responsive Layout */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-4">
            <div className="col-span-1">
              <Select
                label={t('reports.geofenceReport.filters.viewRecords')}
                value={entityFilter}
                onChange={(value) => setEntityFilter(value)}
                className="w-full"
                containerProps={{ className: "min-w-0" }}
              >
                <Option value="all">{t('reports.geofenceReport.filters.allVehicleDriver')}</Option>
                <Option value="vehicle">{t('reports.geofenceReport.filters.vehicleBased')}</Option>
                <Option value="driver">{t('reports.geofenceReport.filters.driverBased')}</Option>
              </Select>
            </div>
            
            <div className="col-span-1">
              <Input
                type="date"
                label={t('reports.geofenceReport.filters.fromDate')}
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full"
                containerProps={{ className: "min-w-0" }}
              />
            </div>
            
            <div className="col-span-1">
              <Input
                type="time"
                label={t('reports.geofenceReport.filters.fromTime')}
                value={fromTime}
                onChange={(e) => setFromTime(e.target.value)}
                className="w-full"
                containerProps={{ className: "min-w-0" }}
              />
            </div>
            
            <div className="col-span-1">
              <Input
                type="date"
                label={t('reports.geofenceReport.filters.toDate')}
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full"
                containerProps={{ className: "min-w-0" }}
              />
            </div>
            
            <div className="col-span-1">
              <Input
                type="time"
                label={t('reports.geofenceReport.filters.toTime')}
                value={toTime}
                onChange={(e) => setToTime(e.target.value)}
                className="w-full"
                containerProps={{ className: "min-w-0" }}
              />
            </div>
          </div>
          
          {/* Clear Filters Button - Separate Row for Better Mobile Experience */}
          <div className="flex justify-center sm:justify-end">
            <Button
              variant="outline"
              size="md"
              className="w-full sm:w-auto min-w-[140px]"
              onClick={() => {
                setEntityFilter('all');
                setFromDate('');
                setFromTime('');
                setToDate('');
                setToTime('');
                setPage(1);
              }}
            >
              {t('reports.geofenceReport.filters.clearFilters')}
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
                    {t(`reports.geofenceReport.table.${col}`)}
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
                    {t('reports.geofenceReport.loading')}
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
                    {t('reports.geofenceReport.noEvents')}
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
        {/* Enhanced Responsive Pagination */}
        <div className="mt-6 pt-4 border-t border-gray-200">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <Typography variant="small" color="gray" className="font-medium text-center sm:text-left">
              {t('reports.pagination.showing')} <span className="font-bold text-[#064737]">{events.length}</span> {t('reports.geofenceReport.pagination.geofenceEvents')} {t('reports.pagination.onPage')} <span className="font-bold text-[#064737]">{page}</span>
            </Typography>
            
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                size="md"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1 || loading}
                className="flex items-center gap-2 min-w-[100px]"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                {t('reports.pagination.previous')}
              </Button>
              
              <div className="text-sm text-gray-600 font-medium bg-gray-50 px-4 py-2 rounded-lg">
                {t('reports.pagination.page')} <span className="font-bold text-[#064737]">{page}</span> {t('reports.pagination.of')} <span className="font-bold text-[#064737]">{totalPages}</span>
              </div>
              
              <Button
                variant="outline"
                size="md"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages || loading}
                className="flex items-center gap-2 min-w-[100px]"
              >
                {t('reports.pagination.next')}
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Button>
            </div>
          </div>
        </div>
      </CardBody>
    </Card>
  );
};

export default GeofenceEventsReport;
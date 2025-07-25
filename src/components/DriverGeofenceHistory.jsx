import React, { useEffect, useState } from 'react';
import {
  Card,
  CardBody,
  Typography,
  Button,
  Input,
  Select,
  Option,
  Chip,
  Dialog,
  DialogBody,
  DialogHeader,
  DialogFooter,
} from "@material-tailwind/react";
import { enhancedGeofenceAPI } from '../services/api';

const DriverGeofenceHistory = () => {
  const [drivers, setDrivers] = useState([]);
  const [selectedDriver, setSelectedDriver] = useState('');
  const [driverEvents, setDriverEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  });
  const [detailsDialog, setDetailsDialog] = useState({
    open: false,
    event: null
  });

  // Fetch driver events
  const fetchDriverEvents = async (driverMobile) => {
    if (!driverMobile) return;
    
    setLoading(true);
    setError('');
    try {
      const params = {
        page,
        limit: 20,
      };

      // Add date filters if provided
      if (dateRange.startDate) {
        params.startDate = dateRange.startDate;
      }
      if (dateRange.endDate) {
        params.endDate = dateRange.endDate;
      }

      const data = await enhancedGeofenceAPI.getDriverEvents(driverMobile, params);
      setDriverEvents(data.data || []);
      setTotalPages(data.pagination?.pages || 1);
    } catch (err) {
      setError('Failed to fetch driver events: ' + (err.message || err));
      console.error('Driver events fetch error:', err);
    }
    setLoading(false);
  };

  // Handle driver selection
  const handleDriverSelect = (driverMobile) => {
    setSelectedDriver(driverMobile);
    setPage(1);
    fetchDriverEvents(driverMobile);
  };

  // Handle date filter application
  const applyDateFilter = () => {
    if (selectedDriver) {
      setPage(1);
      fetchDriverEvents(selectedDriver);
    }
  };

  // Reset filters
  const resetFilters = () => {
    setDateRange({ startDate: '', endDate: '' });
    setPage(1);
    if (selectedDriver) {
      fetchDriverEvents(selectedDriver);
    }
  };

  // Format time
  const formatTime = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString();
  };

  // Format duration
  const formatDuration = (ms) => {
    if (!ms) return '-';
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

  // Show event details
  const showEventDetails = (event) => {
    setDetailsDialog({
      open: true,
      event
    });
  };

  // Fetch page data
  useEffect(() => {
    if (selectedDriver) {
      fetchDriverEvents(selectedDriver);
    }
  }, [page]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Typography variant="h4" color="blue-gray">
          Driver Geofence History
        </Typography>
        <Typography color="gray" className="mt-1">
          View detailed geofence entry/exit history for specific drivers
        </Typography>
      </div>

      {/* Filters Section */}
      <Card>
        <CardBody>
          <Typography variant="h6" color="blue-gray" className="mb-4">
            Filters
          </Typography>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Driver Selection */}
            <Input
              label="Driver Mobile Number"
              value={selectedDriver}
              onChange={(e) => setSelectedDriver(e.target.value)}
              placeholder="Enter driver mobile"
            />
            
            {/* Start Date */}
            <Input
              type="date"
              label="Start Date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
            />
            
            {/* End Date */}
            <Input
              type="date"
              label="End Date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
            />
            
            {/* Action Buttons */}
            <div className="flex gap-2">
              <Button
                size="sm"
                color="blue"
                onClick={() => handleDriverSelect(selectedDriver)}
                disabled={!selectedDriver.trim() || loading}
                className="flex-1"
              >
                Search
              </Button>
              <Button
                size="sm"
                variant="outlined"
                onClick={resetFilters}
                disabled={loading}
              >
                Reset
              </Button>
            </div>
          </div>
          
          {/* Quick Apply Date Filter */}
          {selectedDriver && (
            <div className="mt-4">
              <Button
                size="sm"
                color="green"
                onClick={applyDateFilter}
                disabled={loading}
              >
                Apply Date Filter
              </Button>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Error Display */}
      {error && (
        <Card>
          <CardBody>
            <Typography color="red" className="text-center">
              {error}
            </Typography>
          </CardBody>
        </Card>
      )}

      {/* Results Section */}
      {selectedDriver && (
        <Card>
          <CardBody>
            <div className="flex justify-between items-center mb-4">
              <Typography variant="h6" color="blue-gray">
                Geofence Events for Driver: {selectedDriver}
              </Typography>
              <Typography variant="small" color="gray">
                Total Events: {driverEvents.length}
              </Typography>
            </div>

            {loading ? (
              <div className="text-center py-8">
                <Typography color="gray">Loading driver events...</Typography>
              </div>
            ) : driverEvents.length === 0 ? (
              <div className="text-center py-8">
                <Typography color="gray">No geofence events found for this driver</Typography>
              </div>
            ) : (
              <>
                {/* Events Table */}
                <div className="overflow-x-auto">
                  <table className="min-w-full border border-gray-200 rounded-lg">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="px-4 py-2 text-left text-xs font-bold text-gray-700 uppercase">
                          Geofence
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-bold text-gray-700 uppercase">
                          Entry Time
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-bold text-gray-700 uppercase">
                          Exit Time
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-bold text-gray-700 uppercase">
                          Duration
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-bold text-gray-700 uppercase">
                          Status
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-bold text-gray-700 uppercase">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {driverEvents.map((event) => (
                        <tr key={event._id} className="hover:bg-gray-50">
                          <td className="px-4 py-2 border-b border-gray-100 text-sm font-medium">
                            {event.geofenceName}
                          </td>
                          <td className="px-4 py-2 border-b border-gray-100 text-sm">
                            {formatTime(event.entryTime)}
                          </td>
                          <td className="px-4 py-2 border-b border-gray-100 text-sm">
                            {formatTime(event.exitTime)}
                          </td>
                          <td className="px-4 py-2 border-b border-gray-100 text-sm">
                            {formatDuration(event.duration)}
                          </td>
                          <td className="px-4 py-2 border-b border-gray-100">
                            <Chip
                              value={event.status === 'active' ? 'Active' : 'Completed'}
                              color={event.status === 'active' ? 'green' : 'blue'}
                              size="sm"
                            />
                          </td>
                          <td className="px-4 py-2 border-b border-gray-100">
                            <Button
                              size="sm"
                              variant="outlined"
                              color="blue"
                              onClick={() => showEventDetails(event)}
                            >
                              Details
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-center gap-4 mt-4">
                  <Button
                    size="sm"
                    variant="outlined"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1 || loading}
                  >
                    Previous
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
              </>
            )}
          </CardBody>
        </Card>
      )}

      {/* Event Details Dialog */}
      <Dialog 
        open={detailsDialog.open} 
        handler={() => setDetailsDialog({ open: false, event: null })}
        size="md"
      >
        <DialogHeader>
          <Typography variant="h5">
            Geofence Event Details
          </Typography>
        </DialogHeader>
        <DialogBody>
          {detailsDialog.event && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Typography variant="small" color="gray" className="font-bold">
                    Geofence Name:
                  </Typography>
                  <Typography>{detailsDialog.event.geofenceName}</Typography>
                </div>
                <div>
                  <Typography variant="small" color="gray" className="font-bold">
                    Driver Mobile:
                  </Typography>
                  <Typography>{detailsDialog.event.driverMobile}</Typography>
                </div>
                <div>
                  <Typography variant="small" color="gray" className="font-bold">
                    Entry Time:
                  </Typography>
                  <Typography>{formatTime(detailsDialog.event.entryTime)}</Typography>
                </div>
                <div>
                  <Typography variant="small" color="gray" className="font-bold">
                    Exit Time:
                  </Typography>
                  <Typography>{formatTime(detailsDialog.event.exitTime)}</Typography>
                </div>
                <div>
                  <Typography variant="small" color="gray" className="font-bold">
                    Duration:
                  </Typography>
                  <Typography>{formatDuration(detailsDialog.event.duration)}</Typography>
                </div>
                <div>
                  <Typography variant="small" color="gray" className="font-bold">
                    Status:
                  </Typography>
                  <Chip
                    value={detailsDialog.event.status === 'active' ? 'Active' : 'Completed'}
                    color={detailsDialog.event.status === 'active' ? 'green' : 'blue'}
                    size="sm"
                  />
                </div>
              </div>
              
              {/* Coordinates if available */}
              {(detailsDialog.event.entryCoordinates || detailsDialog.event.exitCoordinates) && (
                <div className="mt-4">
                  <Typography variant="small" color="gray" className="font-bold mb-2">
                    Coordinates:
                  </Typography>
                  {detailsDialog.event.entryCoordinates && (
                    <Typography variant="small">
                      Entry: {detailsDialog.event.entryCoordinates.lat}, {detailsDialog.event.entryCoordinates.lng}
                    </Typography>
                  )}
                  {detailsDialog.event.exitCoordinates && (
                    <Typography variant="small">
                      Exit: {detailsDialog.event.exitCoordinates.lat}, {detailsDialog.event.exitCoordinates.lng}
                    </Typography>
                  )}
                </div>
              )}
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <Button
            variant="outlined"
            color="gray"
            onClick={() => setDetailsDialog({ open: false, event: null })}
          >
            Close
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
};

export default DriverGeofenceHistory;

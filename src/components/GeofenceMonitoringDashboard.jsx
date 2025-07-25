import React, { useEffect, useState } from 'react';
import {
  Card,
  CardBody,
  Typography,
  Button,
  Chip,
  Alert,
  Progress,
} from "@material-tailwind/react";
import { enhancedGeofenceAPI, geofenceSchedulerAPI } from '../services/api';

const GeofenceMonitoringDashboard = () => {
  const [schedulerStatus, setSchedulerStatus] = useState(null);
  const [activeEvents, setActiveEvents] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdate, setLastUpdate] = useState(null);

  // Fetch all dashboard data
  const fetchDashboardData = async () => {
    setLoading(true);
    setError('');
    try {
      // Fetch scheduler status, active events, and summary in parallel
      const [statusRes, activeRes, summaryRes] = await Promise.all([
        geofenceSchedulerAPI.getStatus().catch(err => ({ error: err.message })),
        enhancedGeofenceAPI.getActiveEvents({ limit: 10 }).catch(err => ({ error: err.message })),
        enhancedGeofenceAPI.getSummary().catch(err => ({ error: err.message }))
      ]);

      // Handle scheduler status
      if (statusRes.error) {
        console.warn('Scheduler status error:', statusRes.error);
        setSchedulerStatus({ status: 'unknown', error: statusRes.error });
      } else {
        setSchedulerStatus(statusRes);
      }

      // Handle active events
      if (activeRes.error) {
        console.warn('Active events error:', activeRes.error);
        setActiveEvents([]);
      } else {
        setActiveEvents(activeRes.data || []);
      }

      // Handle summary
      if (summaryRes.error) {
        console.warn('Summary error:', summaryRes.error);
        setSummary(null);
      } else {
        setSummary(summaryRes);
      }

      setLastUpdate(new Date());
    } catch (err) {
      setError('Failed to fetch dashboard data: ' + (err.message || err));
      console.error('Dashboard fetch error:', err);
    }
    setLoading(false);
  };

  // Start/Stop scheduler
  const toggleScheduler = async () => {
    try {
      setLoading(true);
      if (schedulerStatus?.isRunning) {
        await geofenceSchedulerAPI.stopScheduler();
      } else {
        await geofenceSchedulerAPI.startScheduler();
      }
      // Refresh status after action
      await fetchDashboardData();
    } catch (err) {
      setError('Failed to toggle scheduler: ' + (err.message || err));
    }
  };

  // Trigger manual monitoring
  const triggerManualMonitoring = async () => {
    try {
      setLoading(true);
      await enhancedGeofenceAPI.triggerMonitoring();
      // Refresh data after triggering
      await fetchDashboardData();
    } catch (err) {
      setError('Failed to trigger monitoring: ' + (err.message || err));
    }
  };

  // Auto-refresh data every 30 seconds
  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 30000);
    return () => clearInterval(interval);
  }, []);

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
      return `${hours}h ${minutes % 60}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex justify-between items-center">
        <div>
          <Typography variant="h4" color="blue-gray">
            Enhanced Geofence Monitoring Dashboard
          </Typography>
          <Typography color="gray" className="mt-1">
            Real-time monitoring of driver and vehicle geofence entry/exit events
          </Typography>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            color="blue"
            onClick={triggerManualMonitoring}
            disabled={loading}
          >
            🔄 Manual Check
          </Button>
          <Button
            size="sm"
            onClick={fetchDashboardData}
            disabled={loading}
            variant="outlined"
          >
            ↻ Refresh
          </Button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert color="red" className="mb-4">
          {error}
        </Alert>
      )}

      {/* Status Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Scheduler Status Card */}
        <Card>
          <CardBody>
            <Typography variant="h6" color="blue-gray" className="mb-2">
              Automated Scheduler
            </Typography>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Chip
                  value={schedulerStatus?.isRunning ? 'Running' : 'Stopped'}
                  color={schedulerStatus?.isRunning ? 'green' : 'red'}
                  size="sm"
                />
                <Typography variant="small" color="gray">
                  Status
                </Typography>
              </div>
              
              {schedulerStatus?.interval && (
                <Typography variant="small" color="gray">
                  Interval: {schedulerStatus.interval / 1000}s
                </Typography>
              )}
              
              {schedulerStatus?.lastRun && (
                <Typography variant="small" color="gray">
                  Last Run: {formatTime(schedulerStatus.lastRun)}
                </Typography>
              )}
              
              <Button
                size="sm"
                color={schedulerStatus?.isRunning ? 'red' : 'green'}
                onClick={toggleScheduler}
                disabled={loading}
                className="w-full"
              >
                {schedulerStatus?.isRunning ? 'Stop' : 'Start'} Scheduler
              </Button>
            </div>
          </CardBody>
        </Card>

        {/* Summary Stats Card */}
        <Card>
          <CardBody>
            <Typography variant="h6" color="blue-gray" className="mb-2">
              Today's Summary
            </Typography>
            <div className="space-y-2">
              <div className="flex justify-between">
                <Typography variant="small" color="gray">Total Events:</Typography>
                <Typography variant="small" color="blue-gray" className="font-semibold">
                  {summary?.totalEvents || 0}
                </Typography>
              </div>
              <div className="flex justify-between">
                <Typography variant="small" color="gray">Active Events:</Typography>
                <Typography variant="small" color="green" className="font-semibold">
                  {summary?.activeEvents || 0}
                </Typography>
              </div>
              <div className="flex justify-between">
                <Typography variant="small" color="gray">Vehicles:</Typography>
                <Typography variant="small" color="blue" className="font-semibold">
                  {summary?.vehicleEvents || 0}
                </Typography>
              </div>
              <div className="flex justify-between">
                <Typography variant="small" color="gray">Drivers:</Typography>
                <Typography variant="small" color="purple" className="font-semibold">
                  {summary?.driverEvents || 0}
                </Typography>
              </div>
            </div>
          </CardBody>
        </Card>

        {/* System Health Card */}
        <Card>
          <CardBody>
            <Typography variant="h6" color="blue-gray" className="mb-2">
              System Health
            </Typography>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <Typography variant="small" color="gray">API Status</Typography>
                  <Chip value="Healthy" color="green" size="sm" />
                </div>
              </div>
              
              <div>
                <Typography variant="small" color="gray" className="mb-1">
                  Last Update: {lastUpdate ? formatTime(lastUpdate) : 'Never'}
                </Typography>
              </div>
              
              {loading && (
                <div>
                  <Typography variant="small" color="gray" className="mb-2">
                    Loading...
                  </Typography>
                  <Progress value={50} color="blue" className="h-2" />
                </div>
              )}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Active Events Table */}
      <Card>
        <CardBody>
          <Typography variant="h6" color="blue-gray" className="mb-4">
            Recent Active Events (Currently In Geofence)
          </Typography>
          
          {activeEvents.length === 0 ? (
            <div className="text-center py-8">
              <Typography color="gray">
                No active geofence events found
              </Typography>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full border border-gray-200 rounded-lg">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-4 py-2 text-left text-xs font-bold text-gray-700 uppercase">
                      Entity Type
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-bold text-gray-700 uppercase">
                      Entity ID
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-bold text-gray-700 uppercase">
                      Geofence
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-bold text-gray-700 uppercase">
                      Entry Time
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-bold text-gray-700 uppercase">
                      Duration
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-bold text-gray-700 uppercase">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {activeEvents.map((event) => (
                    <tr key={event._id} className="hover:bg-gray-50">
                      <td className="px-4 py-2 border-b border-gray-100">
                        <Chip
                          value={event.entityType === 'vehicle' ? 'Vehicle' : 'Driver'}
                          color={event.entityType === 'vehicle' ? 'blue' : 'purple'}
                          size="sm"
                        />
                      </td>
                      <td className="px-4 py-2 border-b border-gray-100 text-sm">
                        {event.entityType === 'vehicle' ? event.vehicleNumber : event.driverMobile}
                      </td>
                      <td className="px-4 py-2 border-b border-gray-100 text-sm">
                        {event.geofenceName}
                      </td>
                      <td className="px-4 py-2 border-b border-gray-100 text-sm">
                        {formatTime(event.entryTime)}
                      </td>
                      <td className="px-4 py-2 border-b border-gray-100 text-sm">
                        {formatDuration(event.duration)}
                      </td>
                      <td className="px-4 py-2 border-b border-gray-100">
                        <Chip
                          value="Active"
                          color="green"
                          size="sm"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
};

export default GeofenceMonitoringDashboard;

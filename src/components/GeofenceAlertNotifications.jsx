import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Typography,
  Card,
  CardBody,
  Chip,
  IconButton,
  Dialog,
  DialogBody,
  DialogHeader,
  DialogFooter,
} from "@material-tailwind/react";
import { XMarkIcon, BellIcon, ClockIcon } from "@heroicons/react/24/outline";
import { enhancedGeofenceAPI } from '../services/api';

const GeofenceAlertNotifications = ({ 
  showInline = false, 
  maxAlerts = 5,
  autoRefresh = true,
  refreshInterval = 30000 // 30 seconds
}) => {
  const [alerts, setAlerts] = useState([]);
  const [dismissedAlerts, setDismissedAlerts] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showDialog, setShowDialog] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);

  // Fetch recent alerts (active events as alerts)
  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const data = await enhancedGeofenceAPI.getActiveEvents({ 
        limit: maxAlerts * 2, // Get more to account for dismissed ones
        sortBy: 'entryTime',
        sortOrder: 'desc'
      });
      
      // Filter out dismissed alerts and format as notifications
      const formattedAlerts = (data.data || [])
        .filter(event => !dismissedAlerts.has(event._id))
        .slice(0, maxAlerts)
        .map(event => ({
          id: event._id,
          type: 'entry', // Since these are active events, they're entry alerts
          entityType: event.entityType,
          entityId: event.entityType === 'vehicle' ? event.vehicleNumber : event.driverMobile,
          geofenceName: event.geofenceName,
          timestamp: event.entryTime,
          duration: event.duration,
          status: 'active',
          event: event
        }));

      setAlerts(formattedAlerts);
      setLastUpdate(new Date());
      setError('');
    } catch (err) {
      setError('Failed to fetch alerts: ' + (err.message || err));
      console.error('Alerts fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Dismiss an alert
  const dismissAlert = (alertId) => {
    setDismissedAlerts(prev => new Set([...prev, alertId]));
    setAlerts(prev => prev.filter(alert => alert.id !== alertId));
  };

  // Show alert details
  const showAlertDetails = (alert) => {
    setSelectedAlert(alert);
    setShowDialog(true);
  };

  // Auto-refresh setup
  useEffect(() => {
    fetchAlerts();
    
    if (autoRefresh) {
      const interval = setInterval(fetchAlerts, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [autoRefresh, refreshInterval, maxAlerts]);

  // Format time for display
  const formatTime = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return 'Just now';
  };

  // Format duration
  const formatDuration = (ms) => {
    if (!ms) return '';
    const minutes = Math.floor(ms / 60000);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m`;
    return '<1m';
  };

  // Get alert color based on duration
  const getAlertColor = (duration) => {
    const hours = duration / (1000 * 60 * 60);
    if (hours > 4) return 'red';
    if (hours > 1) return 'orange';
    return 'green';
  };

  // Render inline alerts
  if (showInline) {
    return (
      <div className="space-y-2">
        {error && (
          <Alert color="red" className="mb-2">
            {error}
          </Alert>
        )}
        
        {alerts.length === 0 && !loading ? (
          <Card>
            <CardBody className="py-4">
              <Typography color="gray" className="text-center">
                No active geofence alerts
              </Typography>
            </CardBody>
          </Card>
        ) : (
          alerts.map((alert) => (
            <Alert
              key={alert.id}
              color={getAlertColor(alert.duration)}
              className="flex items-center justify-between"
              action={
                <div className="flex items-center gap-2">
                  <Button
                    size="md"
                    variant="outlined"
                    color="white"
                    className="px-4 py-2 bg-gradient-to-r from-purple-200 to-purple-300 text-purple-700 border-purple-300 font-medium rounded-lg hover:shadow-md transition-all duration-200"
                    style={{ minWidth: '80px' }}
                    onClick={() => showAlertDetails(alert)}
                  >
                    Details
                  </Button>
                  <IconButton
                    size="sm"
                    variant="text"
                    color="white"
                    onClick={() => dismissAlert(alert.id)}
                  >
                    <XMarkIcon className="h-4 w-4" />
                  </IconButton>
                </div>
              }
            >
              <div className="flex items-center gap-2">
                <BellIcon className="h-4 w-4" />
                <div>
                  <Typography variant="small" className="font-medium">
                    {alert.entityType === 'vehicle' ? 'Vehicle' : 'Driver'} {alert.entityId} entered {alert.geofenceName}
                  </Typography>
                  <Typography variant="small" className="opacity-75">
                    {formatTime(alert.timestamp)} • Duration: {formatDuration(alert.duration)}
                  </Typography>
                </div>
              </div>
            </Alert>
          ))
        )}
        
        {lastUpdate && (
          <Typography variant="small" color="gray" className="text-center">
            Last updated: {formatTime(lastUpdate)}
          </Typography>
        )}
      </div>
    );
  }

  // Render as a floating notification panel
  return (
    <>
      {/* Floating Alert Panel */}
      {alerts.length > 0 && (
        <div className="fixed top-20 right-4 z-50 w-96 space-y-2">
          {alerts.slice(0, 3).map((alert) => (
            <Alert
              key={alert.id}
              color={getAlertColor(alert.duration)}
              className="flex items-center justify-between shadow-lg"
              action={
                <IconButton
                  size="sm"
                  variant="text"
                  color="white"
                  onClick={() => dismissAlert(alert.id)}
                >
                  <XMarkIcon className="h-4 w-4" />
                </IconButton>
              }
            >
              <div className="flex items-center gap-2 cursor-pointer" onClick={() => showAlertDetails(alert)}>
                <BellIcon className="h-4 w-4" />
                <div className="flex-1">
                  <Typography variant="small" className="font-medium">
                    {alert.entityType === 'vehicle' ? 'Vehicle' : 'Driver'} {alert.entityId}
                  </Typography>
                  <Typography variant="small" className="opacity-75">
                    Entered {alert.geofenceName} • {formatTime(alert.timestamp)}
                  </Typography>
                </div>
              </div>
            </Alert>
          ))}
          
          {alerts.length > 3 && (
            <Card className="shadow-lg">
              <CardBody className="py-2 px-4">
                <Typography variant="small" color="gray" className="text-center">
                  +{alerts.length - 3} more alerts
                </Typography>
              </CardBody>
            </Card>
          )}
        </div>
      )}

      {/* Alert Details Dialog */}
      <Dialog 
        open={showDialog} 
        handler={() => setShowDialog(false)}
        size="md"
      >
        <DialogHeader>
          <Typography variant="h5">
            Geofence Alert Details
          </Typography>
        </DialogHeader>
        <DialogBody>
          {selectedAlert && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <Chip
                  value={selectedAlert.entityType === 'vehicle' ? 'Vehicle' : 'Driver'}
                  color={selectedAlert.entityType === 'vehicle' ? 'blue' : 'purple'}
                  size="sm"
                />
                <Typography variant="h6">
                  {selectedAlert.entityId}
                </Typography>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Typography variant="small" color="gray" className="font-bold">
                    Geofence:
                  </Typography>
                  <Typography>{selectedAlert.geofenceName}</Typography>
                </div>
                <div>
                  <Typography variant="small" color="gray" className="font-bold">
                    Entry Time:
                  </Typography>
                  <Typography>{new Date(selectedAlert.timestamp).toLocaleString()}</Typography>
                </div>
                <div>
                  <Typography variant="small" color="gray" className="font-bold">
                    Duration in Geofence:
                  </Typography>
                  <Typography>{formatDuration(selectedAlert.duration)}</Typography>
                </div>
                <div>
                  <Typography variant="small" color="gray" className="font-bold">
                    Status:
                  </Typography>
                  <Chip value="Active" color="green" size="sm" />
                </div>
              </div>
              
              {/* Additional event details */}
              {selectedAlert.event && (
                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <Typography variant="small" color="gray" className="font-bold mb-2">
                    Additional Information:
                  </Typography>
                  {selectedAlert.event.driverName && (
                    <Typography variant="small">
                      Driver Name: {selectedAlert.event.driverName}
                    </Typography>
                  )}
                  {selectedAlert.event.entryCoordinates && (
                    <Typography variant="small">
                      Entry Coordinates: {selectedAlert.event.entryCoordinates.lat}, {selectedAlert.event.entryCoordinates.lng}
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
            size="md"
            className="mr-2 px-6 py-3 border-2 bg-gradient-to-r from-purple-200 to-purple-300 text-purple-700 border-purple-300 font-medium rounded-lg hover:shadow-md transition-all duration-200"
            style={{ minWidth: '100px' }}
            onClick={() => setShowDialog(false)}
          >
            Close
          </Button>
          <Button
            color="red"
            size="md"
            className="px-6 py-3 bg-gradient-to-r from-red-400 to-red-500 text-white font-medium rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
            style={{ minWidth: '120px' }}
            onClick={() => {
              if (selectedAlert) {
                dismissAlert(selectedAlert.id);
              }
              setShowDialog(false);
            }}
          >
            Dismiss Alert
          </Button>
        </DialogFooter>
      </Dialog>
    </>
  );
};

export default GeofenceAlertNotifications;

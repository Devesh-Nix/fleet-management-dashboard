import React, { useState, useEffect } from 'react';
import { Chip } from "@material-tailwind/react";
import { BellIcon } from "@heroicons/react/24/outline";
import { vehicleAPI, enhancedGeofenceAPI } from '../services/api';
import { 
  ALERT_TYPES, 
  SEVERITY_LEVELS, 
  ALERT_STATUS,
  calculateSeverity,
  generateAlertId,
  getAlertTypeDisplayName,
  generateAlertDescription,
  calculateIdlingImpact,
  isAlertCritical,
  getTimeDifferenceInMinutes
} from '../utils/alertUtils';

const AlertNotificationBadge = ({ 
  showIcon = true, 
  showCount = true, 
  onClick = null,
  refreshInterval = 60000 // 1 minute default
}) => {
  const [criticalAlertCount, setCriticalAlertCount] = useState(0);
  const [loading, setLoading] = useState(false);

  // Generate alerts from vehicle data (similar to main Alerts component)
  const generateAlertsFromVehicles = (vehiclesData) => {
    const alerts = [];
    const now = new Date();

    vehiclesData.forEach((vehicle) => {
      const status = vehicle.status?.toLowerCase() || '';
      const lastUpdate = vehicle.lastUpdate ? new Date(vehicle.lastUpdate) : new Date(now - Math.random() * 4 * 60 * 60 * 1000);
      const durationMinutes = getTimeDifferenceInMinutes(lastUpdate, now);

      // Only generate critical alerts for the badge
      if (status.includes('no data since') || durationMinutes > 30) {
        const alert = {
          id: generateAlertId(ALERT_TYPES.GPS, vehicle.vehicleNumber, lastUpdate),
          type: ALERT_TYPES.GPS,
          severity: calculateSeverity(durationMinutes),
          duration: durationMinutes,
          startTime: lastUpdate
        };
        
        if (isAlertCritical(alert)) {
          alerts.push(alert);
        }
      }

      if (status === 'idle' && durationMinutes > 15) {
        const alert = {
          type: ALERT_TYPES.IDLING,
          severity: calculateSeverity(durationMinutes),
          duration: durationMinutes,
          startTime: lastUpdate
        };
        
        if (isAlertCritical(alert)) {
          alerts.push(alert);
        }
      }

      if (status === 'parked' && durationMinutes > 30) {
        const isScheduled = Math.random() < 0.3;
        if (!isScheduled) {
          const alert = {
            type: ALERT_TYPES.STOPPAGE,
            severity: calculateSeverity(durationMinutes),
            duration: durationMinutes,
            startTime: lastUpdate
          };
          
          if (isAlertCritical(alert)) {
            alerts.push(alert);
          }
        }
      }
    });

    return alerts;
  };

  // Fetch critical alerts count
  const fetchCriticalAlerts = async () => {
    if (loading) return;
    
    setLoading(true);
    try {
      // Fetch vehicles
      const vehicleResponse = await vehicleAPI.getAllVehicles();
      const vehicles = vehicleResponse?.data || [];
      
      // Fetch geofence events
      const geofenceResponse = await enhancedGeofenceAPI.getActiveEvents({ 
        limit: 50 
      });
      
      const geofenceAlerts = (geofenceResponse.data || []).map(event => {
        const durationMinutes = event.duration ? event.duration / (1000 * 60) : 0;
        return {
          type: ALERT_TYPES.GEOFENCE,
          severity: calculateSeverity(durationMinutes),
          duration: durationMinutes,
          startTime: new Date(event.entryTime)
        };
      });
      
      // Generate vehicle alerts
      const vehicleAlerts = generateAlertsFromVehicles(vehicles);
      
      // Combine and count critical alerts
      const allAlerts = [...geofenceAlerts, ...vehicleAlerts];
      const criticalCount = allAlerts.filter(alert => isAlertCritical(alert)).length;
      
      setCriticalAlertCount(criticalCount);
    } catch (error) {
      console.error('Error fetching critical alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch and setup refresh interval
  useEffect(() => {
    fetchCriticalAlerts();
    
    const interval = setInterval(fetchCriticalAlerts, refreshInterval);
    return () => clearInterval(interval);
  }, [refreshInterval]);

  // Don't render if no critical alerts
  if (criticalAlertCount === 0) {
    return showIcon ? (
      <div className="relative cursor-pointer" onClick={onClick}>
        <BellIcon className="w-6 h-6 text-gray-600" />
      </div>
    ) : null;
  }

  return (
    <div className="relative cursor-pointer" onClick={onClick}>
      {showIcon && (
        <BellIcon className="w-6 h-6 text-red-600" />
      )}
      
      {showCount && criticalAlertCount > 0 && (
        <div className="absolute -top-1 -right-1">
          <Chip
            size="sm"
            value={criticalAlertCount > 99 ? '99+' : criticalAlertCount.toString()}
            className="bg-red-500 text-white text-xs min-w-[18px] h-[18px] flex items-center justify-center rounded-full border-2 border-white"
          />
        </div>
      )}
    </div>
  );
};

export default AlertNotificationBadge;

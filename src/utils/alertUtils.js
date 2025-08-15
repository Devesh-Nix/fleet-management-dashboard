// Utility functions for alert management

// Alert type definitions
export const ALERT_TYPES = {
  GEOFENCE: 'geofence',
  STOPPAGE: 'stoppage', 
  IDLING: 'idling',
  GPS: 'gps'
};

// Severity levels with thresholds (in minutes)
export const SEVERITY_LEVELS = {
  critical: { 
    color: "red", 
    label: "Critical", 
    threshold: 240, // 4+ hours
    priority: 4
  },
  high: { 
    color: "orange", 
    label: "High", 
    threshold: 120, // 2+ hours
    priority: 3
  },
  medium: { 
    color: "amber", 
    label: "Medium", 
    threshold: 60, // 1+ hours
    priority: 2
  },
  low: { 
    color: "green", 
    label: "Low", 
    threshold: 0,
    priority: 1
  }
};

// Alert status definitions
export const ALERT_STATUS = {
  ACTIVE: 'active',
  CRITICAL: 'critical',
  RESOLVED: 'resolved',
  DISMISSED: 'dismissed'
};

// Calculate alert severity based on duration in minutes
export const calculateSeverity = (durationMinutes) => {
  if (durationMinutes >= SEVERITY_LEVELS.critical.threshold) return 'critical';
  if (durationMinutes >= SEVERITY_LEVELS.high.threshold) return 'high';
  if (durationMinutes >= SEVERITY_LEVELS.medium.threshold) return 'medium';
  return 'low';
};

// Format duration to human readable format
export const formatDuration = (minutes) => {
  if (minutes < 1) return '<1m';
  if (minutes < 60) return `${Math.round(minutes)}m`;
  
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = Math.round(minutes % 60);
  
  if (hours < 24) {
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  }
  
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  
  if (remainingHours > 0) {
    return `${days}d ${remainingHours}h`;
  }
  
  return `${days}d`;
};

// Calculate time difference in minutes
export const getTimeDifferenceInMinutes = (startTime, endTime = new Date()) => {
  const start = new Date(startTime);
  const end = new Date(endTime);
  return Math.abs((end - start) / (1000 * 60));
};

// Format time to relative string (e.g., "2 hours ago")
export const formatRelativeTime = (date) => {
  const now = new Date();
  const diffMinutes = getTimeDifferenceInMinutes(date, now);
  
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${Math.round(diffMinutes)}m ago`;
  
  const hours = Math.floor(diffMinutes / 60);
  if (hours < 24) return `${hours}h ago`;
  
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
};

// Generate alert ID
export const generateAlertId = (type, vehicleNumber, timestamp) => {
  return `${type}_${vehicleNumber}_${new Date(timestamp).getTime()}`;
};

// Get alert type display name
export const getAlertTypeDisplayName = (type) => {
  const displayNames = {
    [ALERT_TYPES.GEOFENCE]: 'Geofence Violation',
    [ALERT_TYPES.STOPPAGE]: 'Unscheduled Stoppage',
    [ALERT_TYPES.IDLING]: 'Excessive Idling',
    [ALERT_TYPES.GPS]: 'GPS Disconnection'
  };
  return displayNames[type] || 'Unknown Alert';
};

// Get alert description based on type and context
export const generateAlertDescription = (type, context) => {
  const { vehicleNumber, location, duration, metadata = {} } = context;
  
  switch (type) {
    case ALERT_TYPES.GEOFENCE:
      return `Vehicle ${vehicleNumber} ${metadata.eventType || 'entered'} geofence ${location}`;
    
    case ALERT_TYPES.STOPPAGE:
      return `Vehicle ${vehicleNumber} has been stopped unexpectedly at ${location}`;
    
    case ALERT_TYPES.IDLING:
      return `Vehicle ${vehicleNumber} has been idling for ${formatDuration(duration)} at ${location}`;
    
    case ALERT_TYPES.GPS:
      return `Vehicle ${vehicleNumber} has lost GPS connection since ${formatRelativeTime(metadata.lastUpdate || new Date())}`;
    
    default:
      return `Alert for vehicle ${vehicleNumber}`;
  }
};

// Calculate environmental impact for idling alerts
export const calculateIdlingImpact = (durationMinutes) => {
  const fuelWastedLiters = Math.round(durationMinutes * 0.5); // ~0.5L per minute
  const co2EmissionsKg = Math.round(durationMinutes * 2.3); // ~2.3kg CO2 per minute
  const costImpactUSD = Math.round(fuelWastedLiters * 1.2); // ~$1.2 per liter
  
  return {
    fuelWasted: fuelWastedLiters,
    co2Emissions: co2EmissionsKg,
    estimatedCost: costImpactUSD
  };
};

// Check if an alert should be considered critical
export const isAlertCritical = (alert) => {
  const criticalConditions = [
    alert.severity === 'critical',
    alert.type === ALERT_TYPES.GPS && alert.duration > 120, // GPS down for 2+ hours
    alert.type === ALERT_TYPES.IDLING && alert.duration > 180, // Idling for 3+ hours
    alert.type === ALERT_TYPES.STOPPAGE && alert.duration > 300 // Stopped for 5+ hours
  ];
  
  return criticalConditions.some(condition => condition);
};

// Sort alerts by priority (critical alerts first, then by time)
export const sortAlertsByPriority = (alerts) => {
  return alerts.sort((a, b) => {
    // First, sort by criticality
    const aCritical = isAlertCritical(a);
    const bCritical = isAlertCritical(b);
    
    if (aCritical && !bCritical) return -1;
    if (!aCritical && bCritical) return 1;
    
    // Then by severity priority
    const aSeverityPriority = SEVERITY_LEVELS[a.severity]?.priority || 0;
    const bSeverityPriority = SEVERITY_LEVELS[b.severity]?.priority || 0;
    
    if (aSeverityPriority !== bSeverityPriority) {
      return bSeverityPriority - aSeverityPriority;
    }
    
    // Finally by start time (newest first)
    return new Date(b.startTime) - new Date(a.startTime);
  });
};

// Filter alerts based on criteria
export const filterAlerts = (alerts, filters) => {
  const {
    type = 'all',
    severity = 'all',
    status = 'all',
    vehicleNumber = '',
    dateRange = null,
    searchTerm = ''
  } = filters;
  
  return alerts.filter(alert => {
    // Type filter
    if (type !== 'all' && alert.type !== type) return false;
    
    // Severity filter
    if (severity !== 'all' && alert.severity !== severity) return false;
    
    // Status filter
    if (status !== 'all' && alert.status !== status) return false;
    
    // Vehicle number filter
    if (vehicleNumber && !alert.vehicleNumber.toLowerCase().includes(vehicleNumber.toLowerCase())) {
      return false;
    }
    
    // Date range filter
    if (dateRange && dateRange.start && dateRange.end) {
      const alertDate = new Date(alert.startTime);
      if (alertDate < new Date(dateRange.start) || alertDate > new Date(dateRange.end)) {
        return false;
      }
    }
    
    // Search term filter
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const searchFields = [
        alert.vehicleNumber,
        alert.title,
        alert.description,
        alert.location,
        getAlertTypeDisplayName(alert.type)
      ];
      
      if (!searchFields.some(field => 
        field && field.toLowerCase().includes(searchLower)
      )) {
        return false;
      }
    }
    
    return true;
  });
};

// Get alert statistics
export const getAlertStatistics = (alerts) => {
  const stats = {
    total: alerts.length,
    byType: {},
    bySeverity: {},
    byStatus: {},
    critical: 0,
    avgDuration: 0
  };
  
  // Initialize counters
  Object.values(ALERT_TYPES).forEach(type => {
    stats.byType[type] = 0;
  });
  
  Object.keys(SEVERITY_LEVELS).forEach(severity => {
    stats.bySeverity[severity] = 0;
  });
  
  Object.values(ALERT_STATUS).forEach(status => {
    stats.byStatus[status] = 0;
  });
  
  // Calculate statistics
  let totalDuration = 0;
  
  alerts.forEach(alert => {
    stats.byType[alert.type] = (stats.byType[alert.type] || 0) + 1;
    stats.bySeverity[alert.severity] = (stats.bySeverity[alert.severity] || 0) + 1;
    stats.byStatus[alert.status] = (stats.byStatus[alert.status] || 0) + 1;
    
    if (isAlertCritical(alert)) {
      stats.critical++;
    }
    
    totalDuration += alert.duration || 0;
  });
  
  stats.avgDuration = alerts.length > 0 ? totalDuration / alerts.length : 0;
  
  return stats;
};

// Export default object with all utilities
export default {
  ALERT_TYPES,
  SEVERITY_LEVELS,
  ALERT_STATUS,
  calculateSeverity,
  formatDuration,
  getTimeDifferenceInMinutes,
  formatRelativeTime,
  generateAlertId,
  getAlertTypeDisplayName,
  generateAlertDescription,
  calculateIdlingImpact,
  isAlertCritical,
  sortAlertsByPriority,
  filterAlerts,
  getAlertStatistics
};

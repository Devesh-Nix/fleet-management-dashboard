// Utils for driver information display and formatting
import { 
  getBestAvailableAddress, 
  enhancedReverseGeocode, 
  formatCoordinatesOnly 
} from './addressUtils.js';

/**
 * Calculate how long ago a timestamp was
 * @param {string|Date} timestamp - The timestamp to calculate from
 * @param {Function} t - Translation function (optional)
 * @returns {string} - Formatted time difference
 */
export const getTimeSinceUpdate = (timestamp, t = null) => {
  if (!timestamp) return t ? t('dashboard.status.unknown') : 'Unknown';
  
  const now = new Date();
  const then = new Date(timestamp);
  const diffMs = now - then;
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  
  if (diffMins < 1) return t ? t('dashboard.driverStatus.justNow') : 'Just now';
  if (diffMins < 60) {
    if (t) {
      return diffMins === 1 
        ? `${diffMins} ${t('dashboard.driverStatus.minuteAgo')}`
        : `${diffMins} ${t('dashboard.driverStatus.minutesAgo')}`;
    }
    return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  }
  if (diffHours < 24) {
    if (t) {
      return diffHours === 1
        ? `${diffHours} ${t('dashboard.driverStatus.hourAgo')}`
        : `${diffHours} ${t('dashboard.driverStatus.hoursAgo')}`;
    }
    return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  }
  if (t) {
    return diffDays === 1
      ? `${diffDays} ${t('dashboard.driverStatus.dayAgo')}`
      : `${diffDays} ${t('dashboard.driverStatus.daysAgo')}`;
  }
  return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
};

/**
 * Determine if a driver is online based on their last known location timestamp
 * @param {Object} driver - The driver object
 * @returns {boolean} - True if online, false if offline
 */
export const isDriverOnline = (driver) => {
  if (!driver.lastKnownLocation?.timestamp) return false;
  const lastUpdate = new Date(driver.lastKnownLocation.timestamp);
  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
  return lastUpdate > fifteenMinutesAgo;
};

/**
 * Get driver status with time information
 * @param {Object} driver - The driver object
 * @param {Function} t - Translation function (optional)
 * @returns {Object} - Status object with status, text, and color
 */
export const getDriverStatus = (driver, t = null) => {
  const online = isDriverOnline(driver);
  const timeSince = getTimeSinceUpdate(driver.lastKnownLocation?.timestamp, t);
  
  if (online) {
    return {
      status: 'online',
      text: t ? t('dashboard.status.online') : 'Online',
      color: 'green',
      details: t 
        ? `${t('dashboard.driverStatus.lastUpdated')} ${timeSince}`
        : `Last updated ${timeSince}`
    };
  } else {
    return {
      status: 'offline',
      text: t ? t('dashboard.status.offline') : 'Offline',
      color: 'red',
      details: driver.lastKnownLocation?.timestamp 
        ? (t 
            ? `${t('dashboard.driverStatus.offlineSince')} ${timeSince}`
            : `Offline since ${timeSince}`)
        : (t 
            ? t('dashboard.driverStatus.noRecentLocationData')
            : 'No recent location data')
    };
  }
};

/**
 * Format location coordinates for display
 * @param {Object} location - Location object with latitude and longitude
 * @returns {string} - Formatted coordinates
 */
export const formatCoordinates = (location) => {
  return formatCoordinatesOnly(location);
};

/**
 * Get formatted address from location or coordinates (synchronous)
 * @param {Object} location - Location object
 * @returns {string} - Formatted address
 */
export const getDriverAddress = (location) => {
  const address = getBestAvailableAddress(location);
  if (address) return address;
  return formatCoordinates(location);
};

/**
 * Get formatted address using enhanced reverse geocoding (asynchronous)
 * @param {Object} location - Location object
 * @returns {Promise<string>} - Formatted address
 */
export const getDriverAddressAsync = async (location) => {
  try {
    const address = await enhancedReverseGeocode(location);
    return address;
  } catch (error) {
    console.warn('Enhanced reverse geocoding failed:', error.message);
    // Fallback to synchronous method
    return getDriverAddress(location);
  }
};

/**
 * Find assigned vehicle for a driver
 * @param {Object} driver - The driver object
 * @param {Array} vehicles - Array of vehicles with driver assignments
 * @returns {string|null} - Vehicle number or null if not assigned
 */
export const findAssignedVehicle = (driver, vehicles = []) => {
  if (!driver || !vehicles || vehicles.length === 0) return null;
  
  // Look for vehicles that have this driver assigned
  const assignedVehicle = vehicles.find(vehicle => {
    if (!vehicle.assignedDriver) return false;
    
    // Check if driver names match (case insensitive)
    const vehicleDriverName = vehicle.assignedDriver.driverName?.toLowerCase();
    const driverName = driver.driverName?.toLowerCase();
    
    if (vehicleDriverName === driverName) return true;
    
    // Also check mobile numbers if available
    const vehicleDriverMobile = vehicle.assignedDriver.driverContact;
    const driverMobile = driver.mobile;
    
    if (vehicleDriverMobile && driverMobile && vehicleDriverMobile === driverMobile) {
      return true;
    }
    
    return false;
  });
  
  return assignedVehicle ? assignedVehicle.vehicleNumber : null;
};

/**
 * Generate enhanced driver info window content with async address resolution
 * @param {Object} driver - The driver object
 * @param {Array} vehicles - Array of vehicles for finding assignments
 * @returns {Promise<string>} - HTML content for the info window
 */
export const generateDriverInfoContentAsync = async (driver, vehicles = []) => {
  if (!driver) return '<div>No driver data available</div>';
  
  const status = getDriverStatus(driver);
  const coordinates = formatCoordinates(driver.lastKnownLocation);
  
  // Try to get address using enhanced reverse geocoding
  let address;
  try {
    address = await getDriverAddressAsync(driver.lastKnownLocation);
  } catch (error) {
    console.warn('Failed to get address:', error);
    address = getDriverAddress(driver.lastKnownLocation);
  }
  
  const assignedVehicle = findAssignedVehicle(driver, vehicles);
  const lastUpdated = driver.lastKnownLocation?.timestamp 
    ? new Date(driver.lastKnownLocation.timestamp).toLocaleString()
    : 'Not available';
  
  return `
    <div style="min-width: 280px; font-family: Poppins, sans-serif;">
      <!-- Driver Header -->
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px; border-radius: 8px 8px 0 0; margin: -10px -10px 0 -10px;">
        <div style="display: flex; align-items: center; gap: 8px;">
          <div style="background: rgba(255,255,255,0.2); padding: 6px; border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center;">
            👤
          </div>
          <div>
            <h3 style="margin: 0; font-size: 16px; font-weight: 600;">${driver.driverName || 'Unknown Driver'}</h3>
            <p style="margin: 0; font-size: 12px; opacity: 0.9;">Driver Information</p>
          </div>
        </div>
      </div>
      
      <!-- Status Section -->
      <div style="padding: 12px; background: #f8f9fa; border-left: 4px solid ${status.color === 'green' ? '#10b981' : '#ef4444'};">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
          <span style="width: 8px; height: 8px; background: ${status.color === 'green' ? '#10b981' : '#ef4444'}; border-radius: 50%; display: inline-block;"></span>
          <strong style="color: ${status.color === 'green' ? '#10b981' : '#ef4444'}; font-size: 14px;">${status.text}</strong>
        </div>
        <p style="margin: 0; font-size: 12px; color: #6b7280;">${status.details}</p>
      </div>
      
      <!-- Driver Details -->
      <div style="padding: 12px; background: white;">
        <!-- Mobile Number -->
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px; padding: 6px; background: #f0f9ff; border-radius: 6px;">
          <span style="color: #0ea5e9;">📱</span>
          <div>
            <strong style="font-size: 12px; color: #374151;">Mobile:</strong>
            <p style="margin: 0; font-size: 13px; color: #111827;">${driver.mobile || 'Not available'}</p>
          </div>
        </div>
        
        <!-- Assigned Vehicle -->
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px; padding: 6px; background: ${assignedVehicle ? '#f0fdf4' : '#fef2f2'}; border-radius: 6px;">
          <span style="color: ${assignedVehicle ? '#22c55e' : '#ef4444'};">🚗</span>
          <div>
            <strong style="font-size: 12px; color: #374151;">Assigned Vehicle:</strong>
            <p style="margin: 0; font-size: 13px; color: #111827;">${assignedVehicle || 'Not assigned'}</p>
          </div>
        </div>
        
        <!-- Location/Address -->
        <div style="display: flex; align-items: flex-start; gap: 8px; margin-bottom: 8px; padding: 6px; background: #fef3c7; border-radius: 6px;">
          <span style="color: #f59e0b;">📍</span>
          <div style="flex: 1;">
            <strong style="font-size: 12px; color: #374151;">Address:</strong>
            <p style="margin: 0; font-size: 13px; color: #111827; line-height: 1.4;">${address}</p>
          </div>
        </div>
        
        <!-- Coordinates -->
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px; padding: 6px; background: #f3e8ff; border-radius: 6px;">
          <span style="color: #a855f7;">🌍</span>
          <div>
            <strong style="font-size: 12px; color: #374151;">Coordinates:</strong>
            <p style="margin: 0; font-size: 13px; color: #111827;">${coordinates}</p>
          </div>
        </div>
        
        <!-- Last Updated -->
        <div style="display: flex; align-items: center; gap: 8px; padding: 6px; background: #f1f5f9; border-radius: 6px;">
          <span style="color: #64748b;">🕐</span>
          <div>
            <strong style="font-size: 12px; color: #374151;">Last Updated:</strong>
            <p style="margin: 0; font-size: 13px; color: #111827;">${lastUpdated}</p>
          </div>
        </div>
      </div>
      
      <!-- Footer -->
      <div style="background: #f8f9fa; padding: 8px 12px; border-radius: 0 0 8px 8px; margin: 0 -10px -10px -10px;">
        <p style="margin: 0; font-size: 11px; color: #6b7280; text-align: center;">
          Click to center map on driver location
        </p>
      </div>
    </div>
  `;
};

/**
 * Generate enhanced driver info window content
 * @param {Object} driver - The driver object
 * @param {Array} vehicles - Array of vehicles for finding assignments
 * @returns {string} - HTML content for the info window
 */
export const generateDriverInfoContent = (driver, vehicles = []) => {
  if (!driver) return '<div>No driver data available</div>';
  
  const status = getDriverStatus(driver);
  const coordinates = formatCoordinates(driver.lastKnownLocation);
  const address = getDriverAddress(driver.lastKnownLocation);
  const assignedVehicle = findAssignedVehicle(driver, vehicles);
  const lastUpdated = driver.lastKnownLocation?.timestamp 
    ? new Date(driver.lastKnownLocation.timestamp).toLocaleString()
    : 'Not available';
  
  return `
    <div style="min-width: 280px; font-family: Poppins, sans-serif;">
      <!-- Driver Header -->
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px; border-radius: 8px 8px 0 0; margin: -10px -10px 0 -10px;">
        <div style="display: flex; align-items: center; gap: 8px;">
          <div style="background: rgba(255,255,255,0.2); padding: 6px; border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center;">
            👤
          </div>
          <div>
            <h3 style="margin: 0; font-size: 16px; font-weight: 600;">${driver.driverName || 'Unknown Driver'}</h3>
            <p style="margin: 0; font-size: 12px; opacity: 0.9;">Driver Information</p>
          </div>
        </div>
      </div>
      
      <!-- Status Section -->
      <div style="padding: 12px; background: #f8f9fa; border-left: 4px solid ${status.color === 'green' ? '#10b981' : '#ef4444'};">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
          <span style="width: 8px; height: 8px; background: ${status.color === 'green' ? '#10b981' : '#ef4444'}; border-radius: 50%; display: inline-block;"></span>
          <strong style="color: ${status.color === 'green' ? '#10b981' : '#ef4444'}; font-size: 14px;">${status.text}</strong>
        </div>
        <p style="margin: 0; font-size: 12px; color: #6b7280;">${status.details}</p>
      </div>
      
      <!-- Driver Details -->
      <div style="padding: 12px; background: white;">
        <!-- Mobile Number -->
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px; padding: 6px; background: #f0f9ff; border-radius: 6px;">
          <span style="color: #0ea5e9;">📱</span>
          <div>
            <strong style="font-size: 12px; color: #374151;">Mobile:</strong>
            <p style="margin: 0; font-size: 13px; color: #111827;">${driver.mobile || 'Not available'}</p>
          </div>
        </div>
        
        <!-- Assigned Vehicle -->
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px; padding: 6px; background: ${assignedVehicle ? '#f0fdf4' : '#fef2f2'}; border-radius: 6px;">
          <span style="color: ${assignedVehicle ? '#22c55e' : '#ef4444'};">🚗</span>
          <div>
            <strong style="font-size: 12px; color: #374151;">Assigned Vehicle:</strong>
            <p style="margin: 0; font-size: 13px; color: #111827;">${assignedVehicle || 'Not assigned'}</p>
          </div>
        </div>
        
        <!-- Location/Address -->
        <div id="address-section-${driver._id}" style="display: flex; align-items: flex-start; gap: 8px; margin-bottom: 8px; padding: 6px; background: #fef3c7; border-radius: 6px;">
          <span style="color: #f59e0b;">📍</span>
          <div style="flex: 1;">
            <strong style="font-size: 12px; color: #374151;">Address:</strong>
            <p id="address-text-${driver._id}" style="margin: 0; font-size: 13px; color: #111827; line-height: 1.4;">${address}</p>
          </div>
        </div>
        
        <!-- Coordinates -->
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px; padding: 6px; background: #f3e8ff; border-radius: 6px;">
          <span style="color: #a855f7;">🌍</span>
          <div>
            <strong style="font-size: 12px; color: #374151;">Coordinates:</strong>
            <p style="margin: 0; font-size: 13px; color: #111827;">${coordinates}</p>
          </div>
        </div>
        
        <!-- Last Updated -->
        <div style="display: flex; align-items: center; gap: 8px; padding: 6px; background: #f1f5f9; border-radius: 6px;">
          <span style="color: #64748b;">🕐</span>
          <div>
            <strong style="font-size: 12px; color: #374151;">Last Updated:</strong>
            <p style="margin: 0; font-size: 13px; color: #111827;">${lastUpdated}</p>
          </div>
        </div>
      </div>
      
      <!-- Footer -->
      <div style="background: #f8f9fa; padding: 8px 12px; border-radius: 0 0 8px 8px; margin: 0 -10px -10px -10px;">
        <p style="margin: 0; font-size: 11px; color: #6b7280; text-align: center;">
          Click to center map on driver location
        </p>
      </div>
    </div>
  `;
};

/**
 * Get enhanced driver card data for listing with async address resolution
 * @param {Object} driver - The driver object
 * @param {Array} vehicles - Array of vehicles for finding assignments
 * @returns {Promise<Object>} - Enhanced driver data for card display
 */
export const getEnhancedDriverCardDataAsync = async (driver, vehicles = [], t = null) => {
  const status = getDriverStatus(driver, t);
  const assignedVehicle = findAssignedVehicle(driver, vehicles);
  
  // Try to get address using enhanced reverse geocoding
  let address;
  try {
    address = await getDriverAddressAsync(driver.lastKnownLocation);
  } catch (error) {
    console.warn('Failed to get address for driver card:', error);
    address = getDriverAddress(driver.lastKnownLocation);
  }
  
  return {
    ...driver,
    status,
    assignedVehicle,
    address,
    formattedCoordinates: formatCoordinates(driver.lastKnownLocation)
  };
};

/**
 * Get enhanced driver card data for listing
 * @param {Object} driver - The driver object
 * @param {Array} vehicles - Array of vehicles for finding assignments
 * @returns {Object} - Enhanced driver data for card display
 */
export const getEnhancedDriverCardData = (driver, vehicles = [], t = null) => {
  const status = getDriverStatus(driver, t);
  const assignedVehicle = findAssignedVehicle(driver, vehicles);
  const address = getDriverAddress(driver.lastKnownLocation);
  
  return {
    ...driver,
    status,
    assignedVehicle,
    address,
    formattedCoordinates: formatCoordinates(driver.lastKnownLocation)
  };
};

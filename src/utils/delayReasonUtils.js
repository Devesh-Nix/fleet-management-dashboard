// Utility functions for delay reason management

export const DELAY_REASONS = [
  "Mechanical issue",
  "Electrical issue", 
  "Tyre Puncture",
  "Driver At Home",
  "Driver on Rest",
  "Accident",
  "Waiting for fuel",
  "Waiting for load",
  "Waiting for unload",
  "Waiting for loading Documents",
  "Waiting for POD",
  "RTO",
  "Police Station",
  "Driver Left",
  "Waiting for fuel theft",
  "Driver Waiting for Payment",
  "Other"
];

export const API_BASE_URL = "https://api.veyza.in/veyza-api/v0";

// Calculate duration between two dates
export const calculateDuration = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffMs = end - start;
  
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
};

// Format date for display
export const formatDate = (date) => {
  return new Date(date).toLocaleString();
};

// API call to create delay report
export const createDelayReport = async (vehicleNumber, delayReason, location = null) => {
  const token = localStorage.getItem("authToken");
  
  const response = await fetch(`${API_BASE_URL}/vehicle-delay-reports`, {
    method: "POST",
    headers: { 
      "Content-Type": "application/json",
      "Authorization": token ? `Bearer ${token}` : ""
    },
    body: JSON.stringify({ 
      vehicleNumber, 
      delayReason,
      location
    })
  });

  if (!response.ok) {
    throw new Error(`Server error: ${response.status}`);
  }

  const result = await response.json();
  if (!result.success) {
    throw new Error(result.message || "Failed to save delay report");
  }

  return result.data;
};

// API call to update delay report (resolve/unresolve)
export const updateDelayReport = async (reportId, updates) => {
  const token = localStorage.getItem("authToken");
  
  const response = await fetch(`${API_BASE_URL}/vehicle-delay-reports/${reportId}`, {
    method: "PUT",
    headers: { 
      "Content-Type": "application/json",
      "Authorization": token ? `Bearer ${token}` : ""
    },
    body: JSON.stringify(updates)
  });

  if (!response.ok) {
    throw new Error(`Server error: ${response.status}`);
  }

  const result = await response.json();
  if (!result.success) {
    throw new Error(result.message || "Failed to update delay report");
  }

  return result.data;
};

// API call to fetch delay reports
export const fetchDelayReports = async (filters = {}) => {
  const token = localStorage.getItem("authToken");
  const queryParams = new URLSearchParams(filters).toString();
  
  const response = await fetch(`${API_BASE_URL}/vehicle-delay-reports?${queryParams}`, {
    headers: {
      "Authorization": token ? `Bearer ${token}` : ""
    }
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch delay reports: ${response.status}`);
  }

  const result = await response.json();
  if (!result.success) {
    throw new Error(result.message || "Failed to fetch delay reports");
  }

  return result.data;
};

// Generate InfoWindow content for vehicle delay reasons
export const generateDelayReasonContent = (vehicleLocation, delayHistory = []) => {
  const lat = parseFloat(vehicleLocation.latitude);
  const lng = parseFloat(vehicleLocation.longitude);
  const lastPacketTime = formatDate(vehicleLocation.lastPacketReceivedAt);
  const vehicleDelayHistory = delayHistory || [];

  // Driver information section
  const driverSection = vehicleLocation.assignedDriver ? `
    <div style="background-color: #eff6ff; padding: 8px; border-radius: 4px; margin-bottom: 8px;">
      <strong style="color: #1e40af;">Driver:</strong> ${vehicleLocation.assignedDriver.driverName}<br>
      <strong style="color: #1e40af;">Contact:</strong> ${vehicleLocation.assignedDriver.driverContact}
    </div>
  ` : `
    <div style="background-color: #f9fafb; padding: 8px; border-radius: 4px; margin-bottom: 8px; border: 1px dashed #d1d5db;">
      <em style="color: #6b7280;">Driver Not Assigned</em>
    </div>
  `;

  return `
    <div style="min-width: 300px; max-width: 400px;">
      <div style="margin-bottom: 12px;">
        <strong>Vehicle:</strong> ${vehicleLocation.vehicleNumber}<br>
        <strong>Status:</strong> ${vehicleLocation.status || "Unknown"}<br>
        ${driverSection}
        <strong>Address:</strong> ${vehicleLocation.location || "Location not available"}<br>
        <strong>Latitude:</strong> ${lat}<br>
        <strong>Longitude:</strong> ${lng}<br>
        <strong>Last Updated:</strong> ${lastPacketTime}<br>
        <small style="color: #10b981; font-weight: bold;">🔄 Updated: ${new Date().toLocaleTimeString()}</small>
      </div>
      
      <div style="border-top: 1px solid #e5e7eb; padding-top: 12px;">
        <div style="font-weight: bold; margin-bottom: 8px; color: #1f2937;">
          🚨 Driver Delay Reason
        </div>
        <select 
          id="delay-reason-${vehicleLocation.vehicleNumber}" 
          style="width: 100%; padding: 8px; border: 1px solid #d1d5db; border-radius: 4px; font-family: inherit; font-size: 14px; background-color: white;"
        >
          <option value="">Select delay reason...</option>
          ${DELAY_REASONS.map(reason => `<option value="${reason}">${reason}</option>`).join('')}
        </select>
        <div style="margin-top: 8px; text-align: right;">
          <button 
            onclick="sendDelayReason('${vehicleLocation.vehicleNumber}')"
            style="background-color: #dc2626; color: white; padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 14px; font-weight: 500;"
            onmouseover="this.style.backgroundColor='#b91c1c'"
            onmouseout="this.style.backgroundColor='#dc2626'"
          >
            Report Delay
          </button>
        </div>
      </div>
      
      <!-- Collapsible Delay History Section -->
      <div style="border-top: 1px solid #e5e7eb; margin-top: 12px; padding-top: 12px;">
        <div 
          onclick="toggleDelayHistory('${vehicleLocation.vehicleNumber}')"
          style="cursor: pointer; font-weight: bold; color: #1f2937; display: flex; align-items: center; gap: 8px; margin-bottom: 8px;"
        >
          <span id="delay-history-icon-${vehicleLocation.vehicleNumber}">▶️</span>
          📋 See Delay Reasons ${vehicleDelayHistory.length > 0 ? `(${vehicleDelayHistory.length})` : ''}
        </div>
        <div 
          id="delay-history-content-${vehicleLocation.vehicleNumber}"
          style="display: none; max-height: 200px; overflow-y: auto; background-color: #f9fafb; border-radius: 4px; padding: 8px;"
        >
          ${vehicleDelayHistory.length > 0 ? 
            vehicleDelayHistory.map(report => {
              const duration = report.resolved && report.resolvedAt 
                ? calculateDuration(report.timestamp, report.resolvedAt)
                : null;
              
              return `
                <div style="margin-bottom: 8px; padding: 8px; background-color: white; border-radius: 4px; border-left: 3px solid ${report.resolved ? '#10b981' : '#f59e0b'};">                  <div style="display: flex; justify-content: between; align-items: center; margin-bottom: 4px;">
                    <div style="font-weight: 500; color: #1f2937; flex: 1;">
                      ${report.reason}
                    </div>
                    <div style="margin-left: 8px;">
                      ${!report.resolved ? `
                        <button 
                          onclick="toggleDelayStatus('${report.id}', ${!report.resolved}, '${vehicleLocation.vehicleNumber}')"
                          style="padding: 2px 8px; border: none; border-radius: 3px; cursor: pointer; font-size: 11px; font-weight: 500; background-color: #10b981; color: white;"
                        >
                          Mark Solved
                        </button>
                      ` : `
                        <span style="padding: 2px 8px; border-radius: 3px; font-size: 11px; font-weight: 500; background-color: #d1fae5; color: #065f46; border: 1px solid #10b981;">
                          ✓ Resolved
                        </span>
                      `}
                    </div>
                  </div>
                  <div style="font-size: 12px; color: #6b7280;">
                    <div>Reported: ${formatDate(report.timestamp)}</div>
                    ${report.resolved && report.resolvedAt ? `
                      <div style="color: #10b981;">Resolved: ${formatDate(report.resolvedAt)}</div>
                      ${duration ? `<div style="color: #6b7280;">Duration: ${duration}</div>` : ''}
                    ` : ''}
                  </div>
                  <div style="margin-top: 4px;">
                    <span style="font-size: 11px; padding: 2px 6px; border-radius: 2px; ${report.resolved ? 'background-color: #d1fae5; color: #065f46;' : 'background-color: #fef3c7; color: #92400e;'}">
                      ${report.resolved ? 'RESOLVED' : 'PENDING'}
                    </span>
                  </div>
                </div>
              `;
            }).join('') 
            : 
            '<div style="text-align: center; color: #6b7280; font-style: italic; padding: 16px;">No delay reasons reported yet</div>'
          }
        </div>
      </div>
    </div>
  `;
};

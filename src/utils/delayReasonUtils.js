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

// Translation key mapping for delay reasons
export const DELAY_REASON_TRANSLATIONS = {
  "Mechanical issue": "delayManagement.delayReasonManager.delayReasons.mechanicalIssue",
  "Electrical issue": "delayManagement.delayReasonManager.delayReasons.electricalIssue",
  "Tyre Puncture": "delayManagement.delayReasonManager.delayReasons.tyrePuncture",
  "Driver At Home": "delayManagement.delayReasonManager.delayReasons.driverAtHome",
  "Driver on Rest": "delayManagement.delayReasonManager.delayReasons.driverOnRest",
  "Accident": "delayManagement.delayReasonManager.delayReasons.accident",
  "Waiting for fuel": "delayManagement.delayReasonManager.delayReasons.waitingForFuel",
  "Waiting for load": "delayManagement.delayReasonManager.delayReasons.waitingForLoad",
  "Waiting for unload": "delayManagement.delayReasonManager.delayReasons.waitingForUnload",
  "Waiting for loading Documents": "delayManagement.delayReasonManager.delayReasons.waitingForLoadingDocuments",
  "Waiting for POD": "delayManagement.delayReasonManager.delayReasons.waitingForPOD",
  "RTO": "delayManagement.delayReasonManager.delayReasons.rto",
  "Police Station": "delayManagement.delayReasonManager.delayReasons.policeStation",
  "Driver Left": "delayManagement.delayReasonManager.delayReasons.driverLeft",
  "Waiting for fuel theft": "delayManagement.delayReasonManager.delayReasons.waitingForFuelTheft",
  "Driver Waiting for Payment": "delayManagement.delayReasonManager.delayReasons.driverWaitingForPayment",
  "Other": "delayManagement.delayReasonManager.delayReasons.other"
};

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
export const generateDelayReasonContent = (vehicleLocation, delayHistory = [], t = null) => {
  const lat = parseFloat(vehicleLocation.latitude);
  const lng = parseFloat(vehicleLocation.longitude);
  const lastPacketTime = formatDate(vehicleLocation.lastPacketReceivedAt);
  const vehicleDelayHistory = delayHistory || [];

  // Translation function - fallback to English if t is not provided
  const translate = (key, fallback, options = {}) => {
    if (t && typeof t === 'function') {
      return t(key, options);
    }
    return fallback;
  };

  // Status styling based on vehicle status
  const getStatusStyle = (status) => {
    const statusLower = (status || "unknown").toLowerCase();
    if (statusLower.includes("running") || statusLower.includes("moving")) {
      return { bg: "#dcfce7", color: "#166534", icon: "🟢" };
    } else if (statusLower.includes("stopped") || statusLower.includes("idle")) {
      return { bg: "#fef3c7", color: "#a16207", icon: "🟡" };
    } else if (statusLower.includes("no data") || statusLower.includes("offline")) {
      return { bg: "#fee2e2", color: "#dc2626", icon: "🔴" };
    }
    return { bg: "#f3f4f6", color: "#374151", icon: "⚪" };
  };

  const statusStyle = getStatusStyle(vehicleLocation.status);

  // Driver information section with improved styling
  const driverSection = vehicleLocation.assignedDriver ? `
    <div style="background: linear-gradient(135deg, #e0f2fe 0%, #b3e5fc 100%); padding: 12px; border-radius: 8px; margin-bottom: 12px; border: 1px solid #0284c7;">
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
        <div style="width: 32px; height: 32px; background: #0284c7; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
          <span style="color: white; font-size: 16px;">👤</span>
        </div>
        <div>
          <div style="font-weight: 600; color: #0c4a6e; font-size: 15px;">${vehicleLocation.assignedDriver.driverName}</div>
          <div style="color: #0369a1; font-size: 13px;">📱 ${vehicleLocation.assignedDriver.driverContact}</div>
        </div>
      </div>
    </div>
  ` : `
    <div style="background: linear-gradient(135deg, #fef7cd 0%, #fde68a 100%); padding: 12px; border-radius: 8px; margin-bottom: 12px; border: 1px dashed #d97706;">
      <div style="display: flex; align-items: center; gap: 8px;">
        <div style="width: 32px; height: 32px; background: #d97706; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
          <span style="color: white; font-size: 16px;">⚠️</span>
        </div>
        <div style="color: #92400e; font-weight: 500; font-style: italic;">${translate('common.noDriverAssigned', 'No Driver Assigned')}</div>
      </div>
    </div>
  `;

  return `
    <div style="min-width: 350px; max-width: 420px; font-family: Poppins, sans-serif;">
      <!-- Header Section -->
      <div style="background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); color: white; padding: 16px; border-radius: 12px 12px 0 0; margin: -10px -10px 0 -10px;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <div style="width: 48px; height: 48px; background: rgba(255,255,255,0.2); border-radius: 50%; display: flex; align-items: center; justify-content: center;">
            <span style="font-size: 24px;">🚛</span>
          </div>
          <div>
            <h3 style="margin: 0; font-size: 18px; font-weight: 700;">${vehicleLocation.vehicleNumber}</h3>
            <div style="display: flex; align-items: center; gap: 6px; margin-top: 4px;">
              <span>${statusStyle.icon}</span>
              <span style="font-size: 13px; opacity: 0.9;">${vehicleLocation.status || translate('common.unknown', 'Unknown Status')}</span>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Main Content -->
      <div style="background: white; padding: 16px; border-radius: 0 0 12px 12px; margin: 0 -10px -10px -10px;">
        
        <!-- Driver Section -->
        ${driverSection}
        
        <!-- Location Information -->
        <div style="background: #f8fafc; padding: 12px; border-radius: 8px; margin-bottom: 12px; border-left: 4px solid #64748b;">
          <div style="display: flex; align-items: flex-start; gap: 8px;">
            <span style="color: #475569; font-size: 16px;">📍</span>
            <div style="flex: 1;">
              <div style="font-weight: 600; color: #334155; font-size: 14px; margin-bottom: 4px;">${translate('common.currentLocation', 'Current Location')}</div>
              <div style="color: #64748b; font-size: 13px; line-height: 1.4; margin-bottom: 8px;">
                ${vehicleLocation.location || translate('common.locationNotAvailable', 'Location not available')}
              </div>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 12px;">
                <div>
                  <span style="color: #64748b;">Lat:</span> 
                  <span style="color: #334155; font-weight: 500;">${lat.toFixed(6)}</span>
                </div>
                <div>
                  <span style="color: #64748b;">Lng:</span> 
                  <span style="color: #334155; font-weight: 500;">${lng.toFixed(6)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Last Update Info -->
        <div style="background: #f0f9ff; padding: 10px; border-radius: 6px; margin-bottom: 16px; border: 1px solid #e0f2fe;">
          <div style="display: flex; justify-content: space-between; align-items: center; font-size: 12px;">
            <span style="color: #0369a1;">🕐 ${translate('common.lastUpdate', 'Last Update')}: ${lastPacketTime}</span>
            <span style="color: #10b981; font-weight: 600;">🔄 ${new Date().toLocaleTimeString()}</span>
          </div>
        </div>
        
        <!-- Delay Reason Section -->
        <div style="border: 2px solid #fbbf24; border-radius: 10px; padding: 14px; background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%);">
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px;">
            <div style="width: 32px; height: 32px; background: #f59e0b; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
              <span style="color: white; font-size: 16px;">🚨</span>
            </div>
            <div style="font-weight: 700; color: #92400e; font-size: 15px;">${translate('delayManagement.delayReasonManager.reportNewDelay', 'Report Delay Reason')}</div>
          </div>
          
          <select 
            id="delay-reason-${vehicleLocation.vehicleNumber}" 
            style="width: 100%; padding: 10px; border: 2px solid #fbbf24; border-radius: 8px; font-family: inherit; font-size: 14px; background-color: white; color: #92400e; font-weight: 500;"
          >
            <option value="">🔽 ${translate('delayManagement.delayReasonManager.selectDelayReason', 'Select delay reason...')}</option>
            ${DELAY_REASONS.map(reason => {
              const translatedReason = translate(DELAY_REASON_TRANSLATIONS[reason], reason);
              return `<option value="${reason}">${translatedReason}</option>`;
            }).join('')}
          </select>
          
          <div style="margin-top: 12px; text-align: right;">
            <button 
              onclick="sendDelayReason('${vehicleLocation.vehicleNumber}')"
              style="background: linear-gradient(135deg, #dc2626 0%, #ef4444 100%); color: white; padding: 10px 16px; border: none; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 600; box-shadow: 0 2px 4px rgba(220, 38, 38, 0.3); transition: all 0.2s;"
              onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 8px rgba(220, 38, 38, 0.4)'"
              onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 2px 4px rgba(220, 38, 38, 0.3)'"
            >
              📢 ${translate('delayManagement.delayReasonManager.reportDelay', 'Report Delay')}
            </button>
          </div>
        </div>
        
        <!-- Delay History Section -->
        <div style="margin-top: 16px; border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden; background: white;">
          <div 
            onclick="toggleDelayHistory('${vehicleLocation.vehicleNumber}')"
            style="cursor: pointer; background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%); padding: 12px; display: flex; align-items: center; gap: 10px; border-bottom: 1px solid #e5e7eb;"
          >
            <span id="delay-history-icon-${vehicleLocation.vehicleNumber}" style="font-size: 14px; transition: transform 0.2s;">▶️</span>
            <div style="flex: 1;">
              <span style="font-weight: 600; color: #334155; font-size: 14px;">📋 ${translate('delayManagement.delayReasonManager.delayHistory', 'Delay History')}</span>
              ${vehicleDelayHistory.length > 0 ? `
                <span style="background: #3b82f6; color: white; padding: 2px 8px; border-radius: 12px; font-size: 11px; font-weight: 600; margin-left: 8px;">
                  ${vehicleDelayHistory.length}
                </span>
              ` : ''}
            </div>
          </div>
          
          <div 
            id="delay-history-content-${vehicleLocation.vehicleNumber}"
            style="display: none; max-height: 220px; overflow-y: auto; padding: 12px; background: #fafafa;"
          >
            ${vehicleDelayHistory.length > 0 ? 
              vehicleDelayHistory.map(report => {
                const duration = report.resolved && report.resolvedAt 
                  ? calculateDuration(report.timestamp, report.resolvedAt)
                  : null;
                
                const translatedReason = translate(DELAY_REASON_TRANSLATIONS[report.reason], report.reason);
                
                return `
                  <div style="margin-bottom: 12px; padding: 12px; background: white; border-radius: 8px; border-left: 4px solid ${report.resolved ? '#10b981' : '#f59e0b'}; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px;">
                      <div style="flex: 1;">
                        <div style="font-weight: 600; color: #1f2937; font-size: 14px; margin-bottom: 2px;">
                          ⚠️ ${translatedReason}
                        </div>
                      </div>
                      <div style="margin-left: 12px;">
                        ${!report.resolved ? `
                          <button 
                            onclick="toggleDelayStatus('${report.id}', ${!report.resolved}, '${vehicleLocation.vehicleNumber}')"
                            style="padding: 4px 10px; border: none; border-radius: 6px; cursor: pointer; font-size: 11px; font-weight: 600; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; box-shadow: 0 1px 2px rgba(16, 185, 129, 0.3);"
                          >
                            ✅ ${translate('delayManagement.delayReasonManager.markSolved', 'Mark Solved')}
                          </button>
                        ` : `
                          <span style="padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 600; background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%); color: #065f46; border: 1px solid #10b981;">
                            ✓ ${translate('delayManagement.delayReasonManager.resolved', 'Resolved')}
                          </span>
                        `}
                      </div>
                    </div>
                    
                    <div style="font-size: 12px; color: #6b7280; margin-bottom: 6px;">
                      <div style="display: flex; align-items: center; gap: 4px; margin-bottom: 2px;">
                        <span>📅</span>
                        <span>${translate('delayManagement.delayReasonManager.reported', 'Reported')}: ${formatDate(report.timestamp)}</span>
                      </div>
                      ${report.resolved && report.resolvedAt ? `
                        <div style="display: flex; align-items: center; gap: 4px; color: #10b981; margin-bottom: 2px;">
                          <span>✅</span>
                          <span>${translate('delayManagement.delayReasonManager.resolved', 'Resolved')}: ${formatDate(report.resolvedAt)}</span>
                        </div>
                        ${duration ? `
                          <div style="display: flex; align-items: center; gap: 4px; color: #6b7280;">
                            <span>⏱️</span>
                            <span>${translate('delayManagement.delayReasonManager.duration', 'Duration')}: ${duration}</span>
                          </div>
                        ` : ''}
                      ` : ''}
                    </div>
                    
                    <div>
                      <span style="font-size: 11px; padding: 3px 8px; border-radius: 12px; font-weight: 600; ${report.resolved ? 'background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%); color: #065f46;' : 'background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); color: #92400e;'}">
                        ${report.resolved ? `✅ ${translate('delayManagement.delayReasonManager.resolved', 'RESOLVED')}` : `⏳ ${translate('delayManagement.delayReasonManager.pending', 'PENDING')}`}
                      </span>
                    </div>
                  </div>
                `;
              }).join('') 
              : 
              `<div style="text-align: center; color: #6b7280; font-style: italic; padding: 24px; background: white; border-radius: 8px; border: 2px dashed #e5e7eb;">
                <div style="font-size: 48px; margin-bottom: 8px;">📋</div>
                <div>${translate('delayManagement.delayReasonManager.noDelaysReported', 'No delay reasons reported yet')}</div>
              </div>`
            }
          </div>
        </div>
      </div>
    </div>
  `;
};

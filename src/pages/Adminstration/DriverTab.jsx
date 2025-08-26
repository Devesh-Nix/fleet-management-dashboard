import React, { useState, useEffect, useRef } from "react";
import { Typography } from "@material-tailwind/react";
import { Button } from "../../components/common";
import ReactDOM from "react-dom";
import AddDriverModal from "../../components/AddDriverModal";
import BulkUploadDriverModal from "../../components/BulkUploadDriverModal";
import BulkAssignVehicleDriverModal from "../../components/BulkAssignVehicleDriverModal";
import { useTranslation } from "react-i18next";

// --- SmartTrail API configuration (Now using fetch) ---
const SMARTTRAIL_BASE_URL = 'https://smarttrail.telenity.com/trail-rest';
const SMARTTRAIL_AUTH_HEADERS = { // Renamed for clarity to avoid conflict
  'Content-Type': 'application/json',
  'Host': 'smarttrail.telenity.com',
};
 
let cachedSmartTrailBearerToken = null;
let cachedSmartTrailBearerTokenTimestamp = null;

function isSmartTrailTokenExpired() {
  if (!cachedSmartTrailBearerToken || !cachedSmartTrailBearerTokenTimestamp) return true;
  const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
  return (Date.now() - cachedSmartTrailBearerTokenTimestamp) > SIX_HOURS_MS;
}

async function fetchAndCacheSmartTrailBearerToken() {
  const basicAuthKey = 'Basic dmV5emE6cXBPbjNeR14=';

  const response = await fetch(`${SMARTTRAIL_BASE_URL}/login`, {
    method: 'GET',
    headers: {
      ...SMARTTRAIL_AUTH_HEADERS,
      'Authorization': basicAuthKey,
    },
  });

  if (!response.ok) {
    let errorDetail = await response.text();
    try {
      const errorJson = JSON.parse(errorDetail);
      errorDetail = errorJson.message || errorJson.error || errorDetail;
    } catch {
      // ignore if not JSON
    }
    throw new Error(`Failed to fetch SmartTrail bearer token: ${response.status} ${response.statusText} - ${errorDetail}`);
  }

  const data = await response.json();

  if (!data || !data.token) {
    throw new Error('No bearer token received from SmartTrail auth API');
  }

  cachedSmartTrailBearerToken = `Bearer ${data.token}`;
  cachedSmartTrailBearerTokenTimestamp = Date.now();

  return cachedSmartTrailBearerToken;
}

export const getSmartTrailAuthToken = async () => {
  if (isSmartTrailTokenExpired()) {
    console.log('SmartTrail Token is expired or not present, fetching new one...');
    return await fetchAndCacheSmartTrailBearerToken();
  }
  console.log('Returning cached SmartTrail token.');
  return cachedSmartTrailBearerToken;
};
// --- End SmartTrail API configuration ---


// --- Consent API configuration (Now using fetch) ---
const CONSENT_BASE_URL = 'https://india-agw.telenity.com';

// These headers are specific to the /oauth/token endpoint for Consent API
const CONSENT_OAUTH_HEADERS = {
  'Content-Type': 'application/x-www-form-urlencoded',
  'Accept': '*/*',
  'Host': 'india-agw.telenity.com',
};

// These are the headers *you specified* to be sent to api.veyza.in/simtrack/consent
// Note: Some of these headers are highly specific to the Telenity gateway itself
// and are unusual for a GET request to your own backend.
// Ensure your Veyza backend is indeed configured to receive and proxy these.
const CONSENT_STATUS_REQUEST_HEADERS = {
  'Host': 'india-agw.telenity.com', // Unusual for api.veyza.in host
  'User-Agent': 'curl/7.50.3', // Highly specific user-agent
  'Cache-Control': 'nocache',
  'Accept': '*/*',
  'Content-Type': 'application/x-www-form-urlencoded', // Unusual for GET request without body
};


let cachedConsentBearerToken = null;
let cachedConsentBearerTokenTimestamp = null;

function isConsentTokenExpired() {
  // Assuming consent token is valid for 30 minutes as per refresh interval
  if (!cachedConsentBearerToken || !cachedConsentBearerTokenTimestamp) return true;
  const THIRTY_MINUTES_MS = 30 * 60 * 1000;
  return (Date.now() - cachedConsentBearerTokenTimestamp) > THIRTY_MINUTES_MS;
}

export const getConsentBearerToken = async () => {
  if (!isConsentTokenExpired() && cachedConsentBearerToken) {
    console.log('Returning cached consent bearer token.');
    return cachedConsentBearerToken;
  }

  try {
    console.log('Fetching new consent bearer token...');

    const consentToken = "Basic YzYzNTBlYmI3YzM2MjdlYTBmNjgxODFmZDYwY2FlNDU0YWE0YmRhYjo2YTIxMTMwZTg5N2RiYzZmNDVmYTYxNGY2M2NiYmI0ZDhiM2MxZTVk";

    if (!consentToken) {
      console.log('CONSENT_BASIC_TOKEN is not configured.');
      throw new Error('CONSENT_BASIC_TOKEN environment variable is not set');
    }

    const requestBody = new URLSearchParams({
      grant_type: 'client_credentials'
    }).toString();

    const response = await fetch(`${CONSENT_BASE_URL}/oauth/token`, {
      method: 'POST',
      headers: {
        ...CONSENT_OAUTH_HEADERS,
        'Authorization': consentToken,
      },
      body: requestBody,
    });

    if (!response.ok) {
      let errorDetail = await response.text();
      try {
        const errorJson = JSON.parse(errorDetail);
        errorDetail = errorJson.message || errorJson.error || errorDetail;
      } catch {
        // ignore if not JSON
      }
      throw new Error(`Failed to fetch consent bearer token: ${response.status} ${response.statusText} - ${errorDetail}`);
    }

    const data = await response.json();

    if (!data || !data.access_token) {
      throw new Error('No access token received from consent API');
    }

    cachedConsentBearerToken = `Bearer ${data.access_token}`;
    cachedConsentBearerTokenTimestamp = Date.now();
    console.log('Consent bearer token obtained and cached successfully.');
    return cachedConsentBearerToken;

  } catch (error) {
    console.error('Error getting consent bearer token:', error.message);
    if (error.response) {
      console.error('Consent API Response Error:', error.response.status, error.response.data);
    }
    throw error;
  }
};
// --- End Consent API configuration ---


const ToggleSwitch = ({ checked, onChange, disabled = false, className = "" }) => {
  const { t } = useTranslation();
  return (
    <div className={`flex items-center ${className}`}>
      <button
        type="button"
        onClick={onChange}
        disabled={disabled}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${checked ? 'bg-green-500' : 'bg-gray-300'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${checked ? 'translate-x-6' : 'translate-x-1'
            }`}
        />
      </button>
      <span className="ml-2 text-xs text-gray-600">
        {checked ? t("administration.drivers.active") : t("administration.drivers.inactive")}
      </span>
    </div>
  );
};

export default function DriverTab() {
  const { t } = useTranslation();
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showBulkAssignModal, setShowBulkAssignModal] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [showFlyout, setShowFlyout] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [currentDate, setCurrentDate] = useState(new Date()); // For forcing re-renders when date changes
  const userAuthToken = localStorage.getItem("authToken");

  // Extract userId from userAuthToken
  useEffect(() => {
    if (userAuthToken) {
      try {
        const base64Url = userAuthToken.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(function (c) {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        const decoded = JSON.parse(jsonPayload);
        setCurrentUserId(decoded.userId || decoded.accountId);
      } catch (error) {
        console.error("Error decoding userAuthToken:", error);
      }
    }
  }, [userAuthToken]);

  // --- Effect for periodic Consent Bearer Token refresh ---
  useEffect(() => {
    const fetchAndSetConsentToken = async () => {
      try {
        await getConsentBearerToken();
      } catch (err) {
        console.error("Failed to refresh consent bearer token:", err);
      }
    };

    fetchAndSetConsentToken();

    const intervalId = setInterval(fetchAndSetConsentToken, 30 * 60 * 1000);

    return () => {
      clearInterval(intervalId);
      console.log("Consent bearer token refresh interval cleared.");
    };
  }, []);


  // Helper to fetch both tracking and location status for a driver
  const fetchTrackingAndLocationStatus = async (mobile) => {
    let trackingStatus = "Unknown";
    let locationTracked = "Unknown";
    let consentStatus = "Unknown";
    let simTrackEntityId = null;

    try {
      // Get the fresh consent bearer token
      const consentBearerToken = await getConsentBearerToken();

      // Consent & tracking status
      const consentResp = await fetch(
        `https://api.veyza.in/veyza-api/v0/simtrack/consent/${mobile}`,
        {
          headers: {
            ...CONSENT_STATUS_REQUEST_HEADERS,
            Authorization: consentBearerToken, // Uses Consent Bearer Token
          }
        }
      );
      if (consentResp.ok) {
        const consentResult = await consentResp.json();
        consentStatus = consentResult?.consent === true ? "Consented" : "Not Consented";
        if (typeof consentResult.tracking === "boolean") {
          trackingStatus = consentResult.tracking ? "Enabled" : "Disabled";
        } else {
          trackingStatus = consentResult?.consent === true ? "Disabled" : "Not Available";
        }
        if (consentResult.entityId) {
          simTrackEntityId = consentResult.entityId;
        }
      }

      // Location tracked status
      const locResp = await fetch(
        `https://api.veyza.in/veyza-api/v0/simtrack/location/${mobile}`,
        {
          headers: {
            ...CONSENT_STATUS_REQUEST_HEADERS,
            Authorization: smartTrailToken, // Uses smarat trail Bearer Token
          }
        }
      );
      if (locResp.ok) {
        const locData = await locResp.json();
        if (typeof locData.tracked === "boolean") {
          locationTracked = locData.tracked ? "Tracked" : "Not Tracked";
        }
      }
    } catch (err) {
      console.error("Error in fetchTrackingAndLocationStatus:", err);
      // leave as Unknown
    }
    return { consentStatus, trackingStatus, simTrackEntityId, locationTracked };
  };

  // Helper to fetch tracking status for a driver (kept for completeness, though combined above)
  const fetchTrackingStatus = async (mobile) => {
    const { trackingStatus } = await fetchTrackingAndLocationStatus(mobile);
    return trackingStatus;
  };

  // Helper to fetch location tracked status for a driver (kept for completeness, though combined above)
  const fetchLocationTracked = async (mobile) => {
    const { locationTracked } = await fetchTrackingAndLocationStatus(mobile);
    return locationTracked;
  };

  // Function to get DL expiry status with proper color coding
  const getDLExpiryStatus = (dlExpiryDate) => {
    if (!dlExpiryDate) {
      return { 
        display: t("administration.drivers.noData"),
        className: 'text-gray-500',
        daysLeft: null,
        daysLeftDisplay: t("administration.drivers.noData")
      };
    }

    // Format the expiry date for display
    let displayDate = 'N/A';
    let daysLeft = null;
    let daysLeftDisplay = t("administration.drivers.noData");
    let className = 'text-gray-500';
    
    try {
      const expiryDateObj = new Date(dlExpiryDate);
      displayDate = expiryDateObj.toLocaleDateString();
      
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Reset time to start of day for accurate comparison
      expiryDateObj.setHours(0, 0, 0, 0);
      
      const diffTime = expiryDateObj.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      daysLeft = diffDays;
      
      if (diffDays < 0) {
        // Expired
        daysLeftDisplay = t("administration.drivers.dlExpiry.expiredAgo", { 
          days: Math.abs(diffDays), 
          unit: Math.abs(diffDays) === 1 ? t("administration.drivers.dlExpiry.day") : t("administration.drivers.dlExpiry.days") 
        });
        className = 'text-red-600 font-semibold';
      } else if (diffDays === 0) {
        // Expiring today
        daysLeftDisplay = t("administration.drivers.dlExpiry.expiresToday");
        className = 'text-red-600 font-semibold';
      } else if (diffDays <= 90) {
        // 90 days or less - show in red
        daysLeftDisplay = t("administration.drivers.dlExpiry.daysLeft", { 
          days: diffDays, 
          unit: diffDays === 1 ? t("administration.drivers.dlExpiry.day") : t("administration.drivers.dlExpiry.days") 
        });
        className = 'text-red-600 font-semibold';
      } else {
        // More than 90 days - show in green
        daysLeftDisplay = t("administration.drivers.dlExpiry.daysLeft", { 
          days: diffDays, 
          unit: diffDays === 1 ? t("administration.drivers.dlExpiry.day") : t("administration.drivers.dlExpiry.days") 
        });
        className = 'text-green-600 font-semibold';
      }
    } catch (error) {
      console.error('Error calculating DL expiry days:', error);
      daysLeftDisplay = t("administration.drivers.dlExpiry.invalidDate");
      className = 'text-gray-500';
    }
    
    return {
      display: displayDate,
      className: className,
      daysLeft: daysLeft,
      daysLeftDisplay: daysLeftDisplay
    };
  };


  // Function to fetch drivers data
  const fetchDrivers = async () => {
    try {
      setLoading(true);
      const response = await fetch("https://api.veyza.in/veyza-api/v0/drivers", {
        headers: {
          "Content-Type": "application/json",
          Authorization: userAuthToken ? `Bearer ${userAuthToken}` : "",
        },
      });
      if (!response.ok) throw new Error(t("administration.drivers.errors.fetchFailed"));
      const data = await response.json();
      const driversData = Array.isArray(data) ? data : data.data || [];
      // Fetch all statuses synchronously for each driver
      const driversWithStatuses = await Promise.all(
        driversData.map(async driver => {
          let { consentStatus, trackingStatus, simTrackEntityId, locationTracked } =
            driver.mobile
              ? await fetchTrackingAndLocationStatus(driver.mobile)
              : { consentStatus: "Unknown", trackingStatus: "Unknown", simTrackEntityId: driver.simTrackEntityId, locationTracked: "Unknown" };
          return {
            ...driver,
            eligible: driver.eligible !== undefined ? driver.eligible : false,
            status: driver.status !== undefined ? driver.status : false,
            consentStatus,
            trackingStatus,
            simTrackEntityId,
            locationTracked
          };
        })
      );
      setDrivers(driversWithStatuses);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching drivers:", err);
      setError(err.message);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrivers();
  }, [userAuthToken]);

  // useEffect to update the display daily at midnight for DL expiry calculations
  useEffect(() => {
    const updateDateDaily = () => {
      const now = new Date();
      const msUntilMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now;
      
      // Set timeout for midnight, then interval for every 24 hours
      const timeoutId = setTimeout(() => {
        setCurrentDate(new Date());
        
        // Set interval for daily updates
        const intervalId = setInterval(() => {
          setCurrentDate(new Date());
        }, 24 * 60 * 60 * 1000); // 24 hours
        
        // Cleanup function will clear this interval
        return () => clearInterval(intervalId);
      }, msUntilMidnight);
      
      return () => clearTimeout(timeoutId);
    };

    const cleanup = updateDateDaily();
    return cleanup;
  }, []);

  const handleDriverAdded = (newDriver) => {
    if (newDriver === "refresh") {
      // Refresh the entire drivers list for bulk uploads
      fetchDrivers();
    } else if (Array.isArray(newDriver)) {
      // Handle bulk driver addition
      const driversWithEligible = newDriver.map(driver => ({
        ...driver,
        eligible: driver.eligible !== undefined ? driver.eligible : false,
        status: driver.status !== undefined ? driver.status : false
      }));
      setDrivers((prev) => [...prev, ...driversWithEligible]);
    } else {
      // Handle single driver addition
      const driverWithEligible = {
        ...newDriver,
        eligible: newDriver.eligible !== undefined ? newDriver.eligible : false,
        status: newDriver.status !== undefined ? newDriver.status : false
      };
      setDrivers((prev) => [...prev, driverWithEligible]);
    }
  };

  const handleRowClick = async (driver, event) => {
    // Prevent row click when clicking on the switches
    if (event.target.closest('.eligible-switch')) {
      return;
    }
    // Always fetch latest statuses for the selected driver
    if (driver.mobile) {
      const { consentStatus, trackingStatus, simTrackEntityId, locationTracked } =
        await fetchTrackingAndLocationStatus(driver.mobile);
      setSelectedDriver({
        ...driver,
        consentStatus,
        trackingStatus,
        simTrackEntityId,
        locationTracked
      });
    } else {
      setSelectedDriver(driver);
    }
    setShowFlyout(true);
  };

  // Function to send SMS to driver
  const sendSMSToDriver = async (driverMobile, driverName) => {
    const smsMessage = `Hi Pilot,
Please reply Y to allow SIM tracking for route visibility.
Data will remain confidential.
– Team VEYZA`;

    try {
      const response = await fetch("https://api.veyza.in/veyza-api/v0/send-sms", {
        method: 'POST',
        headers: {
          "Content-Type": "application/json",
          Authorization: userAuthToken ? `Bearer ${userAuthToken}` : "",
        },
        body: JSON.stringify({
          mobile: driverMobile,
          message: smsMessage,
          driverName: driverName
        })
      });

      if (!response.ok) {
        throw new Error("Failed to send SMS");
      }

      const result = await response.json();
      console.log(`SMS sent successfully to ${driverName} (${driverMobile}):`, result);

      return true;
    } catch (err) {
      console.error(`Error sending SMS to ${driverName} (${driverMobile}):`, err);
      return false;
    }
  };

  const handleStatusToggle = async (driverId, currentStatus) => {
    // This function is kept for internal use only - status is now controlled by eligible toggle
    const newStatus = !currentStatus;
    const driver = drivers.find(d => d._id === driverId);

    // Optimistically update the UI
    setDrivers(prev => prev.map(driver =>
      driver._id === driverId ? { ...driver, status: newStatus } : driver
    ));

    // Update selectedDriver if it's the same driver being modified
    if (selectedDriver && selectedDriver._id === driverId) {
      setSelectedDriver(prev => ({ ...prev, status: newStatus }));
    }

    try {
      console.log(`Driver ${driverId} status updated to: ${newStatus}`);
    } catch (err) {
      console.error("Error updating driver status:", err);
      // Revert the optimistic update on error
      setDrivers(prev => prev.map(driver =>
        driver._id === driverId ? { ...driver, status: currentStatus } : driver
      ));
      // Revert selectedDriver if it's the same driver
      if (selectedDriver && selectedDriver._id === driverId) {
        setSelectedDriver(prev => ({ ...prev, status: currentStatus }));
      }
    }
  };

  const handleEligibleToggle = async (driverId, currentEligible) => {
    const newEligible = !currentEligible;
    const driver = drivers.find(d => d._id === driverId);
    const newStatus = newEligible;

    // Optimistically update UI
    setDrivers(prev => prev.map(driver =>
      driver._id === driverId ? {
        ...driver,
        eligible: newEligible,
        status: newStatus
      } : driver
    ));

    if (selectedDriver && selectedDriver._id === driverId) {
      setSelectedDriver(prev => ({
        ...prev,
        eligible: newEligible,
        status: newStatus
      }));
    }

    try {
      let consentStatus = "Unknown";
      let simTrackEntityId = null;
      if (newEligible && driver?.mobile) {
        // Get SmartTrail auth token
        const smartTrailToken = await getSmartTrailAuthToken();
        console.log("SmartTrail token obtained:", smartTrailToken);

        // 1. Import Number & Trigger Consent SMS - USES SMARTTRAIL AUTH TOKEN
        let rawMobile = String(driver.mobile).replace(/\D/g, "");

        if (rawMobile.length < 10) {
          throw new Error(t("administration.drivers.errors.invalidMobileTooShort"));
        }

        if (rawMobile.length === 10) {
          rawMobile = "91" + rawMobile;
        } else if (rawMobile.length === 11 && rawMobile.startsWith("0")) {
          rawMobile = "91" + rawMobile.substring(1);
        } else if (rawMobile.length === 12 && rawMobile.startsWith("91")) {
          // Already correct format
        } else if (rawMobile.length > 12) {
          rawMobile = "91" + rawMobile.slice(-10);
        } else {
          throw new Error(t("administration.drivers.errors.invalidMobileFormat"));
        }

        const importPayload = {
          entityImportList: [
            {
              firstName: driver.driverName || "Driver",
              lastName: currentUserId || "Admin",
              msisdn: rawMobile
            }
          ]
        };

        console.log("SIMTrack import payload:", importPayload);

        const importResp = await fetch("https://api.veyza.in/veyza-api/v0/simtrack/import", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: smartTrailToken, // Uses SmartTrail Bearer Token
          },
          body: JSON.stringify(importPayload)
        });

        if (!importResp.ok) {
          let errMsg = "SIMTrack import API failed";
          try {
            const errData = await importResp.json();
            if (errData && (errData.message || errData.error)) {
              errMsg += `: ${errData.message || errData.error}`;
            }
          } catch { }
          throw new Error(errMsg);
        }

        const importResult = await importResp.json();
        simTrackEntityId = importResult?.successList?.[0]?.entityId ||
          importResult?.entityId ||
          importResult?.data?.entityId;

        // 2. Check Consent Status (polling for demo, ideally should be event-driven)
        let consentGiven = false;
        let attempts = 0;
        while (!consentGiven && attempts < 10) {
          await new Promise(res => setTimeout(res, 5000)); // wait 5s

          const {
            consentStatus: updatedConsentStatus,
            trackingStatus: updatedTrackingStatus,
            simTrackEntityId: updatedSimTrackEntityId,
            locationTracked: updatedLocationTracked
          } = await fetchTrackingAndLocationStatus(driver.mobile);

          consentGiven = (updatedConsentStatus === "Consented");
          consentStatus = updatedConsentStatus;
          simTrackEntityId = updatedSimTrackEntityId; // Update entityId if it changes during consent check

          setDrivers(prev => prev.map(d =>
            d._id === driverId ? {
              ...d,
              consentStatus,
              trackingStatus: updatedTrackingStatus,
              simTrackEntityId,
              locationTracked: updatedLocationTracked
            } : d
          ));
          if (selectedDriver && selectedDriver._id === driverId) {
            setSelectedDriver(prev => ({
              ...prev,
              consentStatus,
              trackingStatus: updatedTrackingStatus,
              simTrackEntityId,
              locationTracked: updatedLocationTracked
            }));
          }
          attempts++;
        }

        if (!consentGiven) {
          throw new Error(t("administration.drivers.errors.consentTimeout"));
        }

        console.log(`Driver ${driverId} eligibility updated to: ${newEligible}`);
      }
    } catch (err) {
      console.error("Error updating driver eligibility:", err);

      alert(
        t("administration.drivers.errors.simTrackingFailed") + "\n\n" +
        (err.message || "")
      );

      setDrivers(prev => prev.map(driver =>
        driver._id === driverId ? {
          ...driver,
          eligible: currentEligible,
          status: driver.status
        } : driver
      ));

      if (selectedDriver && selectedDriver._id === driverId) {
        setSelectedDriver(prev => ({
          ...prev,
          eligible: currentEligible,
          status: driver.status
        }));
      }
    }
  };

  const enableTracking = async (driverId) => {
    const driver = drivers.find(d => d._id === driverId);
    const entityId = driver.simTrackEntityId;
    if (!entityId) {
      alert(t("administration.drivers.errors.noEntityId"));
      return;
    }
    try {
      // FIX: Use SmartTrail token instead of user auth token
      const smartTrailToken = await getSmartTrailAuthToken();

      const resp = await fetch(
        `https://api.veyza.in/veyza-api/v0/simtrack/track/${entityId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: smartTrailToken, // FIXED: Uses SmartTrail Bearer Token
          }
        }
      );
      if (!resp.ok) {
        let errMsg = "Failed to enable tracking.";
        try {
          const errData = await resp.json();
          if (errData && (errData.message || errData.error)) {
            errMsg += `: ${errData.message || errData.error}`;
          }
        } catch { }
        throw new Error(errMsg);
      }
      let { trackingStatus, locationTracked } = await fetchTrackingAndLocationStatus(driver.mobile);
      setDrivers(prev => prev.map(d =>
        d._id === driverId ? { ...d, trackingStatus, locationTracked } : d
      ));
      if (selectedDriver && selectedDriver._id === driverId) {
        setSelectedDriver(prev => ({ ...prev, trackingStatus, locationTracked }));
      }
    } catch (err) {
      console.error("Failed to enable tracking:", err);
      alert(t("administration.drivers.errors.trackingFailed", { message: err.message }));
    }
  };

  const closeFlyout = () => {
    setShowFlyout(false);
  };

  const renderTable = () => {
    if (drivers.length === 0) {
      return <p className="text-gray-500 p-4">{t("administration.drivers.noDriversAvailable")}</p>;
    }
    return (
      <div className="overflow-x-auto max-h-96 overflow-y-auto">
        <table className="w-full min-w-max table-auto text-left">
          <thead className="sticky top-0 bg-blue-gray-50 z-10">
            <tr>
              <th className="p-3">{t("administration.drivers.table.name")}</th>
              <th className="p-3">{t("administration.drivers.table.mobile")}</th>
              <th className="p-3">{t("administration.drivers.table.aadhaar")}</th>
              <th className="p-3">{t("administration.drivers.table.dlNumber")}</th>
              <th className="p-3">{t("administration.drivers.table.dlExpiry")}</th>
              <th className="p-3">{t("administration.drivers.table.simTracking")}</th>
              <th className="p-3">{t("administration.drivers.table.status")}</th>
              <th className="p-3">{t("administration.drivers.table.tracking")}</th>
              <th className="p-3">{t("administration.drivers.table.location")}</th>
            </tr>
          </thead>
          <tbody>
            {drivers.map((driver, idx) => (
              <tr
                key={driver._id}
                className={`cursor-pointer ${idx % 2 === 1 ? "bg-blue-gray-50/50" : "bg-white"} ${!driver.eligible || !driver.status ? "opacity-60" : ""
                  }`}
                onClick={(e) => handleRowClick(driver, e)}
              >
                <td className="p-3">{driver.driverName || "N/A"}</td>
                <td className="p-3">{driver.mobile || "N/A"}</td>
                <td className="p-3">{driver.aadhar || "N/A"}</td>
                <td className="p-3">{driver.dlNumber || "N/A"}</td>
                <td className="p-3">
                  <div className="space-y-1">
                    <div className={getDLExpiryStatus(driver.dlExpiryDate).className}>
                      {getDLExpiryStatus(driver.dlExpiryDate).daysLeftDisplay}
                    </div>
                    <div className="text-xs text-gray-500">
                      {getDLExpiryStatus(driver.dlExpiryDate).display}
                    </div>
                  </div>
                </td>
                <td className="p-3">
                  <ToggleSwitch
                    checked={driver.eligible}
                    onChange={() => handleEligibleToggle(driver._id, driver.eligible)}
                    className="eligible-switch"
                  />
                </td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-xs ${driver.consentStatus === "Consented"
                      ? "bg-green-100 text-green-800"
                      : driver.consentStatus === "Not Consented"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-gray-100 text-gray-800"
                    }`}>
                    {driver.consentStatus === "Consented" ? t("administration.drivers.status.consented") :
                     driver.consentStatus === "Not Consented" ? t("administration.drivers.status.notConsented") :
                     t("administration.drivers.status.unknown")}
                  </span>
                </td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-xs ${driver.trackingStatus === "Enabled"
                      ? "bg-green-100 text-green-800"
                      : driver.trackingStatus === "Disabled"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-gray-100 text-gray-800"
                    }`}>
                    {driver.trackingStatus === "Enabled" ? t("administration.drivers.status.enabled") :
                     driver.trackingStatus === "Disabled" ? t("administration.drivers.status.disabled") :
                     t("administration.drivers.status.unknown")}
                  </span>
                </td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-xs ${driver.locationTracked === "Tracked"
                      ? "bg-green-100 text-green-800"
                      : driver.locationTracked === "Not Tracked"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-gray-100 text-gray-800"
                    }`}>
                    {driver.locationTracked === "Tracked" ? t("administration.drivers.status.tracked") :
                     driver.locationTracked === "Not Tracked" ? t("administration.drivers.status.notTracked") :
                     t("administration.drivers.status.unknown")}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <Typography variant="h5" className="font-bold">
          {t("administration.drivers.title")}
        </Typography>
        <div className="flex gap-2">
          <Button
            size="md"
            onClick={() => setShowBulkModal(true)}
            className="min-w-[120px]"
          >
            {t("administration.drivers.bulkUpload")}
          </Button>
          <Button
            size="md"
            onClick={() => setShowBulkAssignModal(true)}
            className="min-w-[120px]"
          >
            {t("administration.drivers.bulkAssign")}
          </Button>
          <Button
            size="md"
            onClick={() => setShowModal(true)}
            className="min-w-[120px]"
          >
            {t("administration.drivers.addDriver")}
          </Button>
        </div>
      </div>

      {loading && <p className="text-gray-600">{t("administration.drivers.loading")}</p>}
      {error && <p className="text-red-500">{error}</p>}
      {!loading && !error && renderTable()}

      {showModal && (
        <AddDriverModal
          open={showModal}
          handleClose={() => setShowModal(false)}
          onDriverAdded={handleDriverAdded}
          currentUserId={currentUserId}
        />
      )}

      {showBulkModal && (
        <BulkUploadDriverModal
          open={showBulkModal}
          handleClose={() => setShowBulkModal(false)}
          onDriversAdded={handleDriverAdded}
        />
      )}

      {showBulkAssignModal && (
        <BulkAssignVehicleDriverModal
          open={showBulkAssignModal}
          handleClose={() => setShowBulkAssignModal(false)}
          onAssignmentsCompleted={async (action) => {
            if (action === "refresh") {
              await fetchDrivers();
            }
          }}
        />
      )}

      {/* Right-side flyout for selected driver */}
      {showFlyout && selectedDriver && (
        <div className="fixed top-0 right-0 h-full w-96 bg-white shadow-lg border-l z-50 overflow-y-auto">
          <div className="p-4 border-b flex justify-between items-center">
            <Typography variant="h6" className="font-semibold">
              {t("administration.drivers.flyout.title")}
            </Typography>
            <Button 
              size="md" 
              variant="ghost" 
              onClick={closeFlyout}
              className="min-w-[120px]"
            >
              {t("administration.drivers.flyout.close")}
            </Button>
          </div>
          <div className="p-4 space-y-2">
            <p><strong>{t("administration.drivers.flyout.name")}:</strong> {selectedDriver.driverName || "N/A"}</p>
            <p><strong>{t("administration.drivers.flyout.mobile")}:</strong> {selectedDriver.mobile || "N/A"}</p>
            <p><strong>{t("administration.drivers.flyout.aadhaar")}:</strong> {selectedDriver.aadhar || "N/A"}</p>
            <p><strong>{t("administration.drivers.flyout.dlNumber")}:</strong> {selectedDriver.dlNumber || "N/A"}</p>
            <div>
              <strong>{t("administration.drivers.flyout.dlExpiry")}:</strong>
              <div className="ml-4 mt-1">
                <div className={getDLExpiryStatus(selectedDriver.dlExpiryDate).className}>
                  {getDLExpiryStatus(selectedDriver.dlExpiryDate).daysLeftDisplay}
                </div>
                <div className="text-sm text-gray-600">
                  {getDLExpiryStatus(selectedDriver.dlExpiryDate).display}
                </div>
              </div>
            </div>
            <p><strong>{t("administration.drivers.flyout.consent")}:</strong> {
              selectedDriver.consentStatus === "Consented" ? t("administration.drivers.status.consented") :
              selectedDriver.consentStatus === "Not Consented" ? t("administration.drivers.status.notConsented") :
              t("administration.drivers.status.unknown")
            }</p>
            <p><strong>{t("administration.drivers.flyout.tracking")}:</strong> {
              selectedDriver.trackingStatus === "Enabled" ? t("administration.drivers.status.enabled") :
              selectedDriver.trackingStatus === "Disabled" ? t("administration.drivers.status.disabled") :
              t("administration.drivers.status.unknown")
            }</p>
            <p><strong>{t("administration.drivers.flyout.location")}:</strong> {
              selectedDriver.locationTracked === "Tracked" ? t("administration.drivers.status.tracked") :
              selectedDriver.locationTracked === "Not Tracked" ? t("administration.drivers.status.notTracked") :
              t("administration.drivers.status.unknown")
            }</p>
            <p><strong>{t("administration.drivers.flyout.entityId")}:</strong> {selectedDriver.simTrackEntityId || "N/A"}</p>

            <Button
              size="md"
              onClick={() => enableTracking(selectedDriver._id)}
              className="mt-4 min-w-[140px]"
              disabled={selectedDriver.trackingStatus === "Enabled"}
            >
              {t("administration.drivers.flyout.enableTracking")}
            </Button>

            <Button
              size="md"
              onClick={() => sendSMSToDriver(selectedDriver.mobile, selectedDriver.driverName)}
              className="mt-2 min-w-[160px]"
            >
              {t("administration.drivers.flyout.sendConsentSMS")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

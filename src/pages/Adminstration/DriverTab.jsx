import React, { useState, useEffect } from "react";
import { Button, Typography } from "@material-tailwind/react";
import ReactDOM from "react-dom";
import AddDriverModal from "../../components/AddDriverModal";

const ToggleSwitch = ({ checked, onChange, disabled = false, className = "" }) => (
  <div className={`flex items-center ${className}`}>
    <button
      type="button"
      onClick={onChange}
      disabled={disabled}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
        checked ? 'bg-green-500' : 'bg-gray-300'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
    <span className="ml-2 text-xs text-gray-600">
      {checked ? "Active" : "Inactive"}
    </span>
  </div>
);

export default function DriverTab() {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [showFlyout, setShowFlyout] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const token = localStorage.getItem("authToken");

  // Extract userId from token
  useEffect(() => {
    if (token) {
      try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        const decoded = JSON.parse(jsonPayload);
        setCurrentUserId(decoded.userId || decoded.accountId);
      } catch (error) {
        console.error("Error decoding token:", error);
      }
    }
  }, [token]);

  // Helper to fetch both tracking and location status for a driver
  const fetchTrackingAndLocationStatus = async (mobile, token) => {
    let trackingStatus = "Unknown";
    let locationTracked = "Unknown";
    let consentStatus = "Unknown";
    let simTrackEntityId = null;
    try {
      // Consent & tracking status
      const consentResp = await fetch(
        `https://api.veyza.in/veyza-api/v0/simtrack/consent/${mobile}`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: token ? `Bearer ${token}` : "",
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
            "Content-Type": "application/json",
            Authorization: token ? `Bearer ${token}` : "",
          }
        }
      );
      if (locResp.ok) {
        const locData = await locResp.json();
        if (typeof locData.tracked === "boolean") {
          locationTracked = locData.tracked ? "Tracked" : "Not Tracked";
        }
      }
    } catch {
      // leave as Unknown
    }
    return { consentStatus, trackingStatus, simTrackEntityId, locationTracked };
  };

  // Helper to fetch tracking status for a driver
  const fetchTrackingStatus = async (mobile, token) => {
    try {
      // You may need a real endpoint for tracking status; for now, use consent API as placeholder
      // If you have a dedicated endpoint, replace this logic accordingly
      const resp = await fetch(
        `https://api.veyza.in/veyza-api/v0/simtrack/consent/${mobile}`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: token ? `Bearer ${token}` : "",
          }
        }
      );
      if (!resp.ok) return "Unknown";
      const data = await resp.json();
      // If tracking status is available in response, use it. Otherwise, fallback:
      if (typeof data.tracking === "boolean") {
        return data.tracking ? "Enabled" : "Disabled";
      }
      return data?.consent === true ? "Disabled" : "Not Available";
    } catch {
      return "Unknown";
    }
  };

  // Helper to fetch location tracked status for a driver
  const fetchLocationTracked = async (mobile, token) => {
    try {
      const resp = await fetch(
        `https://api.veyza.in/veyza-api/v0/simtrack/location/${mobile}`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: token ? `Bearer ${token}` : "",
          }
        }
      );
      if (!resp.ok) return "Unknown";
      const data = await resp.json();
      if (typeof data.tracked === "boolean") {
        return data.tracked ? "Tracked" : "Not Tracked";
      }
      return "Unknown";
    } catch {
      return "Unknown";
    }
  };

  useEffect(() => {
    async function fetchDrivers() {
      try {
        const response = await fetch("https://api.veyza.in/veyza-api/v0/drivers", {
          headers: {
            "Content-Type": "application/json",
            Authorization: token ? `Bearer ${token}` : "",
          },
        });
        if (!response.ok) throw new Error("Failed to fetch drivers");
        const data = await response.json();
        const driversData = Array.isArray(data) ? data : data.data || [];
        // Fetch all statuses synchronously for each driver
        const driversWithStatuses = await Promise.all(
          driversData.map(async driver => {
            let { consentStatus, trackingStatus, simTrackEntityId, locationTracked } =
              driver.mobile
                ? await fetchTrackingAndLocationStatus(driver.mobile, token)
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
    }
    fetchDrivers();
  }, [token]);

  const handleDriverAdded = (newDriver) => {
    const driverWithEligible = {
      ...newDriver,
      eligible: newDriver.eligible !== undefined ? newDriver.eligible : false,
      status: newDriver.status !== undefined ? newDriver.status : false
    };
    setDrivers((prev) => [...prev, driverWithEligible]);
  };

  const handleRowClick = async (driver, event) => {
    // Prevent row click when clicking on the switches
    if (event.target.closest('.eligible-switch')) {
      return;
    }
    // Always fetch latest statuses for the selected driver
    if (driver.mobile) {
      const { consentStatus, trackingStatus, simTrackEntityId, locationTracked } =
        await fetchTrackingAndLocationStatus(driver.mobile, token);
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
      // Replace with your actual SMS API endpoint
      const response = await fetch("https://api.veyza.in/veyza-api/v0/send-sms", {
        method: 'POST',
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "",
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
      
      // Optional: Show success notification
      // You can add a toast notification here if you have a notification system
      
      return true;
    } catch (err) {
      console.error(`Error sending SMS to ${driverName} (${driverMobile}):`, err);
      
      // Optional: Show error notification
      // You can add a toast notification here for errors
      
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
        // 1. Import Number & Trigger Consent SMS - FIXED PAYLOAD

        // Format msisdn: remove non-digits, ensure it starts with '91' and is 12 digits
        let rawMobile = String(driver.mobile).replace(/\D/g, "");
        
        // Validate mobile number length
        if (rawMobile.length < 10) {
          throw new Error("Invalid mobile number: too short");
        }
        
        // Format to 12 digits with country code
        if (rawMobile.length === 10) {
          rawMobile = "91" + rawMobile;
        } else if (rawMobile.length === 11 && rawMobile.startsWith("0")) {
          // Remove leading 0 and add country code
          rawMobile = "91" + rawMobile.substring(1);
        } else if (rawMobile.length === 12 && rawMobile.startsWith("91")) {
          // Already correct format
        } else if (rawMobile.length > 12) {
          // Try to extract last 10 digits and add country code
          rawMobile = "91" + rawMobile.slice(-10);
        } else {
          throw new Error("Invalid mobile number format");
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

        // Log payload for debugging
        console.log("SIMTrack import payload:", importPayload);

        const importResp = await fetch("https://api.veyza.in/veyza-api/v0/simtrack/import", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: token ? `Bearer ${token}` : "",
          },
          body: JSON.stringify(importPayload)
        });

        if (!importResp.ok) {
          // Try to get error details from response
          let errMsg = "SIMTrack import API failed";
          try {
            const errData = await importResp.json();
            if (errData && (errData.message || errData.error)) {
              errMsg += `: ${errData.message || errData.error}`;
            }
          } catch {}
          throw new Error(errMsg);
        }

        const importResult = await importResp.json();
        // The API returns successList array with entityId
        simTrackEntityId = importResult?.successList?.[0]?.entityId || 
                          importResult?.entityId || 
                          importResult?.data?.entityId;

        // 2. Check Consent Status (polling for demo, ideally should be event-driven)
        let consentGiven = false;
        let attempts = 0;
        while (!consentGiven && attempts < 10) {
          await new Promise(res => setTimeout(res, 2000)); // wait 2s
          const consentResp = await fetch(
            `https://api.veyza.in/veyza-api/v0/simtrack/consent/${driver.mobile}`,
            {
              headers: {
                "Content-Type": "application/json",
                Authorization: token ? `Bearer ${token}` : "",
              }
            }
          );
          if (!consentResp.ok) break;
          const consentResult = await consentResp.json();
          consentGiven = consentResult?.consent === true;
          consentStatus = consentGiven ? "Consented" : "Not Consented";
          if (consentResult.entityId) {
            simTrackEntityId = consentResult.entityId;
          }
          // Update trackingStatus if available
          let trackingStatus = "Unknown";
          if (typeof consentResult.tracking === "boolean") {
            trackingStatus = consentResult.tracking ? "Enabled" : "Disabled";
          } else {
            trackingStatus = consentGiven ? "Disabled" : "Not Available";
          }
          // Fetch locationTracked synchronously
          let locationTracked = await fetchTrackingAndLocationStatus(driver.mobile, token).then(res => res.locationTracked);
          setDrivers(prev => prev.map(d =>
            d._id === driverId ? { ...d, consentStatus, trackingStatus, simTrackEntityId, locationTracked } : d
          ));
          if (selectedDriver && selectedDriver._id === driverId) {
            setSelectedDriver(prev => ({ ...prev, consentStatus, trackingStatus, simTrackEntityId, locationTracked }));
          }
          attempts++;
        }

        // Update consentStatus in drivers state
        setDrivers(prev => prev.map(d =>
          d._id === driverId ? { ...d, consentStatus, simTrackEntityId } : d
        ));
        if (selectedDriver && selectedDriver._id === driverId) {
          setSelectedDriver(prev => ({ ...prev, consentStatus, simTrackEntityId }));
        }

        if (!consentGiven) {
          throw new Error("Consent not received from driver");
        }

        console.log(`Driver ${driverId} eligibility updated to: ${newEligible}`);
      }
    } catch (err) {
      console.error("Error updating driver eligibility:", err);

      // Show user-friendly error message
      alert(
        "Failed to enable SIM tracking for this driver. " +
        "This may be due to an invalid mobile number, duplicate import, or a server issue. " +
        "Please try again later or contact support.\n\n" +
        (err.message || "")
      );

      // Revert on error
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

  // Function to enable tracking for a driver
  const enableTracking = async (driverId) => {
    const driver = drivers.find(d => d._id === driverId);
    const entityId = driver.simTrackEntityId;
    if (!entityId) {
      return;
    }
    try {
      const resp = await fetch(
        `https://api.veyza.in/veyza-api/v0/simtrack/track/${entityId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: token ? `Bearer ${token}` : "",
          }
        }
      );
      if (!resp.ok) throw new Error("Failed to enable tracking");
      // Fetch both tracking and location status synchronously after enabling tracking
      let { trackingStatus, locationTracked } = await fetchTrackingAndLocationStatus(driver.mobile, token);
      setDrivers(prev => prev.map(d =>
        d._id === driverId ? { ...d, trackingStatus, locationTracked } : d
      ));
      if (selectedDriver && selectedDriver._id === driverId) {
        setSelectedDriver(prev => ({ ...prev, trackingStatus, locationTracked }));
      }
    } catch (err) {
      console.error("Failed to enable tracking:", err);
    }
  };

  const closeFlyout = () => {
    setShowFlyout(false);
    // Optionally clear selected driver:
    // setSelectedDriver(null);
  };

  const renderTable = () => {
    if (drivers.length === 0) {
      return <p className="text-gray-500 p-4">No drivers available</p>;
    }
    return (
      <div className="overflow-x-auto max-h-96 overflow-y-auto">
        <table className="w-full min-w-max table-auto text-left">
          <thead className="sticky top-0 bg-blue-gray-50 z-10">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Mobile</th>
              <th className="p-3">Aadhaar</th>
              <th className="p-3">DL Number</th>
              <th className="p-3">DL Expiry</th>
              <th className="p-3">Sim Tracking</th>
              <th className="p-3">Status</th>
              <th className="p-3">Tracking</th> {/* New column */}
              <th className="p-3">Location</th> {/* New column */}
            </tr>
          </thead>
          <tbody>
            {drivers.map((driver, idx) => (
              <tr
                key={driver._id}
                className={`cursor-pointer ${idx % 2 === 1 ? "bg-blue-gray-50/50" : "bg-white"} ${
                  !driver.eligible || !driver.status ? "opacity-60" : ""
                }`}
                onClick={(e) => handleRowClick(driver, e)}
              >
                <td className="p-3">{driver.driverName || "N/A"}</td>
                <td className="p-3">{driver.mobile || "N/A"}</td>
                <td className="p-3">{driver.aadhar || "N/A"}</td>
                <td className="p-3">{driver.dlNumber || "N/A"}</td>
                <td className="p-3">
                  {driver.dlExpiryDate ? new Date(driver.dlExpiryDate).toLocaleDateString() : "N/A"}
                </td>
                <td className="p-3">
                  <ToggleSwitch
                    checked={driver.eligible}
                    onChange={() => handleEligibleToggle(driver._id, driver.eligible)}
                    className="eligible-switch"
                  />
                </td>
                <td className="p-3">
                  {/* Show consent status */}
                  <span className={`px-2 py-1 rounded text-xs ${
                    driver.consentStatus === "Consented"
                      ? "bg-green-100 text-green-800"
                      : driver.consentStatus === "Not Consented"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-gray-100 text-gray-800"
                  }`}>
                    {driver.consentStatus || "Unknown"}
                  </span>
                </td>
                <td className="p-3">
                  {/* Tracking status and enable button */}
                  <span className={`px-2 py-1 rounded text-xs ${
                    driver.trackingStatus === "Enabled"
                      ? "bg-green-100 text-green-800"
                      : driver.trackingStatus === "Disabled"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-gray-100 text-gray-800"
                  }`}>
                    {driver.trackingStatus || "Unknown"}
                  </span>
                  {/* Show Enable Tracking button only if consented, not enabled, and entityId exists */}
                  {driver.consentStatus === "Consented" &&
                    driver.trackingStatus !== "Enabled" &&
                    driver.simTrackEntityId && (
                      <Button
                        size="sm"
                        color="green"
                        className="ml-2"
                        onClick={e => {
                          e.stopPropagation();
                          enableTracking(driver._id);
                        }}
                      >
                        Enable Tracking
                      </Button>
                    )}
                </td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-xs ${
                    driver.locationTracked === "Tracked"
                      ? "bg-green-100 text-green-800"
                      : driver.locationTracked === "Not Tracked"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-gray-100 text-gray-800"
                  }`}>
                    {driver.locationTracked || "Unknown"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  if (loading) {
    return <div className="p-4">Loading drivers...</div>;
  }

  if (error) {
    return <div className="p-4 text-red-500">Error: {error}</div>;
  }

  return (
    <div className="p-4 relative">
      <div className="flex justify-between items-center mb-4">
        <Typography variant="h4" className="mb-4">
          Drivers
        </Typography>
        <Button onClick={() => setShowModal(true)} color="blue" className="mb-4">
          Add Driver
        </Button>
      </div>

      {renderTable()}

      <AddDriverModal
        open={showModal}
        handleClose={() => setShowModal(false)}
        onDriverAdded={handleDriverAdded}
        currentUserId={currentUserId}
      />

      {selectedDriver &&
        ReactDOM.createPortal(
          <div
            className={`fixed top-0 right-0 h-screen w-full md:w-2/5 bg-white shadow-2xl p-4 overflow-y-auto z-[9999] transform transition-transform duration-300 ${
              showFlyout ? "translate-x-0" : "translate-x-full"
            }`}
          >
            <div className="flex justify-between items-center mb-4">
              <Typography variant="h5" className="font-bold">
                {selectedDriver.driverName || "Driver Details"}
              </Typography>
              <Button color="red" onClick={closeFlyout} className="h-10">
                Close
              </Button>
            </div>
            <div className="space-y-3 text-sm text-blue-gray-800">
              <div className="flex items-center">
                <span className="font-medium">Sim Tracking: </span>
                <div className="ml-2">
                  <ToggleSwitch
                    checked={selectedDriver.eligible}
                    onChange={() => handleEligibleToggle(selectedDriver._id, selectedDriver.eligible)}
                    className="eligible-switch"
                  />
                </div>
              </div>
              <div className="flex items-center">
                <span className="font-medium">Status: </span>
                <span className={`ml-2 px-2 py-1 rounded text-xs ${
                  selectedDriver.status ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }`}>
                  {selectedDriver.status ? "Active" : "Inactive"}
                </span>
                {/* Consent status in flyout */}
                <span className={`ml-2 px-2 py-1 rounded text-xs ${
                  selectedDriver.consentStatus === "Consented"
                    ? "bg-green-100 text-green-800"
                    : selectedDriver.consentStatus === "Not Consented"
                      ? "bg-yellow-100 text-yellow-800"
                      : "bg-gray-100 text-gray-800"
                }`}>
                  {selectedDriver.consentStatus || "Unknown"}
                </span>
              </div>
              <div className="flex items-center">
                <span className="font-medium">Tracking: </span>
                <span className={`ml-2 px-2 py-1 rounded text-xs ${
                  selectedDriver.trackingStatus === "Enabled"
                    ? "bg-green-100 text-green-800"
                    : selectedDriver.trackingStatus === "Disabled"
                      ? "bg-yellow-100 text-yellow-800"
                      : "bg-gray-100 text-gray-800"
                }`}>
                  {selectedDriver.trackingStatus || "Unknown"}
                </span>
                {/* Show Enable Tracking button only if consented, not enabled, and entityId exists */}
                {selectedDriver.consentStatus === "Consented" &&
                  selectedDriver.trackingStatus !== "Enabled" &&
                  selectedDriver.simTrackEntityId && (
                    <Button
                      size="sm"
                      color="green"
                      className="ml-2"
                      onClick={() => enableTracking(selectedDriver._id)}
                    >
                      Enable Tracking
                    </Button>
                  )}
              </div>
              <div className="flex items-center">
                <span className="font-medium">Location: </span>
                <span className={`ml-2 px-2 py-1 rounded text-xs ${
                  selectedDriver.locationTracked === "Tracked"
                    ? "bg-green-100 text-green-800"
                    : selectedDriver.locationTracked === "Not Tracked"
                      ? "bg-yellow-100 text-yellow-800"
                      : "bg-gray-100 text-gray-800"
                }`}>
                  {selectedDriver.locationTracked || "Unknown"}
                </span>
              </div>
              <div>
                <span className="font-medium">Mobile: </span>
                <span>{selectedDriver.mobile || "N/A"}</span>
              </div>
              <div>
                <span className="font-medium">Aadhaar: </span>
                <span>{selectedDriver.aadhar || "N/A"}</span>
              </div>
              <div>
                <span className="font-medium">DL Number: </span>
                <span>{selectedDriver.dlNumber || "N/A"}</span>
              </div>
              <div>
                <span className="font-medium">DL Expiry Date: </span>
                <span>
                  {selectedDriver.dlExpiryDate
                    ? new Date(selectedDriver.dlExpiryDate).toLocaleDateString()
                    : "N/A"}
                </span>
              </div>
              <div>
                <span className="font-medium">Base Salary: </span>
                <span>{selectedDriver.base_salary || "N/A"}</span>
              </div>
              <div>
                <span className="font-medium">Variable Pay: </span>
                <span>{selectedDriver.variablePay || "N/A"}</span>
              </div>
              <div>
                <span className="font-medium">Bank Details: </span>
                {selectedDriver.bank_details ? (
                  <div className="pl-4">
                    <p>
                      <span className="font-medium">Account No:</span>{" "}
                      {selectedDriver.bank_details.account_no || "N/A"}
                    </p>
                    <p>
                      <span className="font-medium">IFSC:</span>{" "}
                      {selectedDriver.bank_details.ifsc_code || "N/A"}
                    </p>
                    <p>
                      <span className="font-medium">Bank Name:</span>{" "}
                      {selectedDriver.bank_details.bank_name || "N/A"}
                    </p>
                  </div>
                ) : (
                  <span>N/A</span>
                )}
              </div>
              <div>
                <span className="font-medium">Documents: </span>
                {selectedDriver.documents && selectedDriver.documents.length > 0 ? (
                  <ul className="list-disc list-inside pl-4 mt-1">
                    {selectedDriver.documents.map((doc) => (
                      <li key={doc._id}>
                        {doc.docType} –{" "}
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-500 underline"
                        >
                          View
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span>No Documents</span>
                )}
              </div>
            </div>
          </div>,
          document.getElementById("modal-root")
        )}
    </div>
  );
}


import React, { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardBody, Typography, Button, Input, Chip, IconButton, Tooltip } from "@material-tailwind/react";
import CreateTripModal from "./CreateTrip";

// Define API Base URL for consistency
const API_BASE_URL = "https://api.veyza.in/veyza-api/v0";

export default function Trips() {
  // === STATE MANAGEMENT ===
  const [trips, setTrips] = useState({
    scheduled: [],
    ongoing: [],
    completed: []
  });
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(60000); // 60 seconds (increased from 30)
  const [isPageVisible, setIsPageVisible] = useState(true);
  
  // Modal and UI states
  const [openModal, setOpenModal] = useState(false);
  const [selectedTab, setSelectedTab] = useState("scheduled");
  const [searchTerm, setSearchTerm] = useState("");
  
  // Auto-refresh timer ref
  const intervalRef = useRef(null);
  
  // Get auth token
  const token = localStorage.getItem("authToken");

  // === CATEGORIZED COLUMNS ===
  const columns = [
    // --- Category: Trip & Party Details ---
    "Vehicle No",         // 0
    "Vendor",             // 1
    "Driver Name",        // 2
    "Driver Contact",     // 3
    "Source",             // 4
    "Destination",        // 5
    "KM",                 // 6

    // --- Category: Scheduling & Status ---
    "Schedule Departure",           // 7
    "Actual Departure",             // 8
    "Departure Status (Early/Delay)", // 9
    "ETA",                          // 10
    "Actual Arrival",               // 11
    "Arrival Status (Early/Delay)", // 12
    "Duration",                     // 13 (Scheduled)
    "Actual Duration",              // 14
    "Delay Reason",                 // 15

    // --- Category: Load Details ---
    "Load Type",          // 16
    "Load in Tons",       // 17
    "Quantity",           // 18

    // --- Category: Financials ---
    "Freight Amount",     // 19
    "Advance Amount",     // 20
    "Penalty",            // 21
    "Invoice Value",      // 22

    // --- Category: Documents & Verification ---
    "Trip Start Doc",           // 23
    "Invoice/E-way Bill",       // 24
    "POD",                      // 25 (Proof of Delivery Status)
    "POD Document"              // 26
  ];

  // === API FUNCTIONS ===

  // Helper function to get actual driver contact from trip data
  const getDriverContact = (trip) => {
    // Handle different possible driver data structures
    let mobile = null;
    
    // Primary: Check for populated driver data with mobile (most common case)
    if (trip.driver?.id?.mobile) {
      mobile = trip.driver.id.mobile;
    }
    // Fallback 1: Check for direct mobile field in populated driver
    else if (trip.driver?.mobile) {
      mobile = trip.driver.mobile;
    }
    // Fallback 2: Check if driver.id is populated and has mobile
    else if (trip.driver?.id && typeof trip.driver.id === 'object' && trip.driver.id.mobile) {
      mobile = trip.driver.id.mobile;
    }
    // Fallback 3: Check if driver is directly populated
    else if (trip.driver && typeof trip.driver === 'object' && trip.driver.mobile) {
      mobile = trip.driver.mobile;
    }
    
    console.log(`Driver contact debug for trip ${trip._id}:`, {
      driverStructure: trip.driver,
      extractedMobile: mobile,
      driverIdType: typeof trip.driver?.id,
      hasDriverId: !!trip.driver?.id,
      hasDriverIdMobile: !!trip.driver?.id?.mobile
    });
    
    // Format mobile number consistently
    if (mobile) {
      // Remove any existing country code or formatting
      const cleanMobile = mobile.toString().replace(/^\+91|^91/, '').replace(/\D/g, '');
      // Ensure it's a valid 10-digit mobile number
      if (cleanMobile.length === 10) {
        return `+91 ${cleanMobile}`;
      }
      // If mobile exists but doesn't match expected format, return as-is with +91
      return `+91 ${mobile}`;
    }
    
    return "Contact not available";
  };

  // Format trip data for display in table
  const formatTripForDisplay = (trip) => {
    const formatDateTime = (dateString) => {
      if (!dateString) return "-";
      
      try {
        // Handle different date formats and ensure proper parsing
        let date;
        
        // If it's already a Date object
        if (dateString instanceof Date) {
          date = dateString;
        } 
        // If it's an ISO string or timestamp
        else {
          date = new Date(dateString);
        }
        
        // Check if date is valid
        if (isNaN(date.getTime())) return "Invalid Date";
        
        return date.toLocaleString('en-IN', { 
          timeZone: 'Asia/Kolkata', // Explicitly set timezone for India
          day: '2-digit', 
          month: 'short', 
          year: 'numeric',
          hour: '2-digit', 
          minute: '2-digit',
          hour12: true 
        });
      } catch (error) {
        console.error('Date formatting error:', error, 'for date:', dateString);
        return "Invalid Date";
      }
    };

    const formatDuration = (minutes) => {
      if (!minutes) return "-";
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return `${hours}h ${mins}m`;
    };

    const calculateStatus = (scheduled, actual) => {
      if (!actual || !scheduled) return "-";
      const scheduledTime = new Date(scheduled);
      const actualTime = new Date(actual);
      const diffMinutes = (actualTime - scheduledTime) / (1000 * 60);
      
      if (diffMinutes > 15) {
        return `${Math.floor(diffMinutes / 60)}h ${Math.floor(diffMinutes % 60)}m Delay`;
      } else if (diffMinutes < -15) {
        return `${Math.floor(Math.abs(diffMinutes) / 60)}h ${Math.floor(Math.abs(diffMinutes) % 60)}m Early`;
      } else {
        return "On Time";
      }
    };

    // Extract route information - Use direct references with fallback to route
    const source = trip.source?.name || trip.route?.source?.name || "Unknown";
    const destination = trip.destination?.name || trip.route?.destination?.name || "Unknown";
    
    // Calculate invoice value
    const freight = trip.freight_amount || 0;
    const advance = trip.advance_amount || 0;
    const penalty = 0; // This would come from penalty calculations
    const invoiceValue = freight - advance - penalty;

    // Debug departure datetime
    console.log(`Departure datetime debug for trip ${trip._id}:`, {
      departure_datetime: trip.departure_datetime,
      departure_datetime_type: typeof trip.departure_datetime,
      formatted: formatDateTime(trip.departure_datetime)
    });

    return [
      // Trip & Party Details
      trip.vehicle?.number || "N/A",
      trip.vendor?.name || "N/A", 
      trip.driver?.name || "N/A",
      getDriverContact(trip), // Use actual driver contact instead of mock data
      source,
      destination,
      `${trip.expected_distance || 0} km`,

      // Scheduling & Status  
      formatDateTime(trip.departure_datetime),
      formatDateTime(trip.actualStartTime),
      calculateStatus(trip.departure_datetime, trip.actualStartTime),
      formatDateTime(new Date(new Date(trip.departure_datetime).getTime() + (trip.estimatedTripDuration * 60000))),
      formatDateTime(trip.actualEndTime),
      calculateStatus(
        new Date(new Date(trip.departure_datetime).getTime() + (trip.estimatedTripDuration * 60000)), 
        trip.actualEndTime
      ),
      formatDuration(trip.estimatedTripDuration),
      formatDuration(trip.tripDuration),
      trip.delayReason || "-",

      // Load Details
      trip.load_type || "N/A",
      trip.load_in_tons?.toString() || "0",
      trip.quantity?.toString() || "0",

      // Financials
      freight.toFixed(2),
      advance.toFixed(2),
      penalty.toFixed(2),
      invoiceValue.toFixed(2),

      // Documents & Verification
      "Pending", // Trip Start Doc - would come from documents array
      "-", // Invoice/E-way Bill
      trip.status === "Completed" ? "Received" : "Pending", // POD Status
      "-"  // POD Document
    ];
  };

  // Fetch trips from backend with enhanced error handling and retry logic
  const fetchTrips = useCallback(async (showLoader = true, retryCount = 0) => {
    if (!token) {
      setError("No authentication token found. Please log in.");
      setLoading(false);
      return;
    }

    if (showLoader) setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE_URL}/trips?limit=200&sort=departure`, {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch trips");
      }

      const data = await response.json();
      console.log("📊 Fetched trips data:", data);

      // Organize trips by status with enhanced categorization
      const organizedTrips = {
        scheduled: [],
        ongoing: [],
        completed: []
      };

      if (data.trips && Array.isArray(data.trips)) {
        data.trips.forEach(trip => {
          // Log driver data structure for debugging
          console.log("Driver data for trip:", trip._id, {
            driver: trip.driver,
            driverStructure: {
              hasDriver: !!trip.driver,
              hasDriverId: !!trip.driver?.id,
              hasDriverMobile: !!trip.driver?.mobile,
              hasDriverIdMobile: !!trip.driver?.id?.mobile,
              driverIdType: typeof trip.driver?.id,
              mobile: trip.driver?.id?.mobile || trip.driver?.mobile
            }
          });
          
          const formattedTrip = formatTripForDisplay(trip);
          
          switch (trip.status) {
            case "scheduled":
              organizedTrips.scheduled.push(formattedTrip);
              break;
            case "Not Started":
            case "In Progress":
              organizedTrips.ongoing.push(formattedTrip);
              break;
            case "Completed":
              organizedTrips.completed.push(formattedTrip);
              break;
            default:
              // Handle any unknown statuses
              organizedTrips.scheduled.push(formattedTrip);
          }
        });
      }

      // Update state
      setTrips(organizedTrips);
      setLastUpdated(new Date());
      
      // Log status counts for monitoring
      console.log(`📈 Trip Status: Scheduled(${organizedTrips.scheduled.length}), Ongoing(${organizedTrips.ongoing.length}), Completed(${organizedTrips.completed.length})`);
      
    } catch (err) {
      console.error("❌ Error fetching trips:", err);
      
      // Retry logic for network errors
      if (retryCount < 2 && err.message.includes('Failed to fetch')) {
        console.log(`🔄 Retrying fetch... (${retryCount + 1}/3)`);
        setTimeout(() => fetchTrips(showLoader, retryCount + 1), 2000);
        return;
      }
      
      setError(`Failed to fetch trips: ${err.message}`);
    } finally {
      if (showLoader) setLoading(false);
    }
  }, [token]);

  // === ENHANCED STATUS UPDATE SYSTEM ===
  
  // Status update state
  const [statusUpdateInProgress, setStatusUpdateInProgress] = useState(false);
  const [statusUpdateStats, setStatusUpdateStats] = useState({
    lastUpdate: null,
    updatedCount: 0,
    totalSyncs: 0
  });

  // Trigger manual status update with enhanced feedback
  const triggerStatusUpdate = useCallback(async (showNotification = false) => {
    if (!token) return;

    setStatusUpdateInProgress(true);
    
    try {
      console.log("🔄 Triggering status update...");
      const response = await fetch(`${API_BASE_URL}/trips/update-status`, {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        credentials: "include",
      });

      if (response.ok) {
        const result = await response.json();
        console.log(`✅ Status update completed. Updated ${result.updated} trips.`);
        
        // Update status stats
        setStatusUpdateStats(prev => ({
          lastUpdate: new Date(),
          updatedCount: result.updated,
          totalSyncs: prev.totalSyncs + 1
        }));
        
        // Refresh trips data after status update
        await fetchTrips(false);
        
        // Show notification if requested
        if (showNotification && result.updated > 0) {
          // You can add toast notification here
          console.log(`📱 ${result.updated} trip(s) status updated automatically`);
        }
      } else {
        console.error("❌ Status update failed:", response.statusText);
      }
    } catch (err) {
      console.error("❌ Error triggering status update:", err);
    } finally {
      setStatusUpdateInProgress(false);
    }
  }, [token, fetchTrips]);

  // Page visibility detection to pause auto-refresh when page is not visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsPageVisible(!document.hidden);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Enhanced auto-refresh with intelligent intervals
  useEffect(() => {
    if (!autoRefresh || !isPageVisible) return;

    // Initial fetch
    fetchTrips();
    
    // Set up main refresh interval (30 seconds)
    const mainInterval = setInterval(() => {
      fetchTrips(false); // Silent refresh
    }, refreshInterval);

    // Set up status sync interval (every 5 minutes - reduced from 2)
    const statusSyncInterval = setInterval(() => {
      triggerStatusUpdate(true); // With notification
    }, 300000);

    // Set up smart refresh for active trips (every 30 seconds for ongoing trips - reduced from 15)
    const smartInterval = setInterval(async () => {
      if (selectedTab === "ongoing") {
        // More frequent updates for ongoing trips
        await fetchTrips(false);
      }
    }, 30000);

    return () => {
      clearInterval(mainInterval);
      clearInterval(statusSyncInterval);
      clearInterval(smartInterval);
    };
  }, [autoRefresh, refreshInterval, selectedTab, fetchTrips, triggerStatusUpdate, isPageVisible]);

  // Real-time status monitoring for critical trip statuses
  const monitorCriticalTrips = useCallback(async () => {
    if (!token) return;

    try {
      // Check for trips that might need immediate status updates
      const response = await fetch(`${API_BASE_URL}/trips/by-status/In Progress`, {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        const inProgressTrips = data.trips || [];
        
        // If there are active trips, trigger more frequent status checks
        if (inProgressTrips.length > 0) {
          console.log(`🚛 Monitoring ${inProgressTrips.length} active trip(s)`);
          // Trigger status update for active trips
          setTimeout(() => triggerStatusUpdate(false), 5000);
        }
      }
    } catch (err) {
      console.error("Error monitoring critical trips:", err);
    }
  }, [token, triggerStatusUpdate]);

  // Monitor critical trips every 60 seconds
  useEffect(() => {
    if (!autoRefresh) return;

    const criticalMonitorInterval = setInterval(monitorCriticalTrips, 60000);
    return () => clearInterval(criticalMonitorInterval);
  }, [autoRefresh, monitorCriticalTrips]);

  // Enhanced trip status change detection
  useEffect(() => {
    // Check for status changes in trips
    const previousTrips = JSON.stringify(trips);
    
    return () => {
      const currentTrips = JSON.stringify(trips);
      if (previousTrips !== currentTrips) {
        console.log("🔄 Trip data changed, updating displays...");
        setLastUpdated(new Date());
      }
    };
  }, [trips]);

  // Status monitoring state
  const [lastUpdate, setLastUpdate] = useState(null);
  const [statusInterval, setStatusInterval] = useState(30);
  const [statusCheckCount, setStatusCheckCount] = useState(0);

  const [activeTab, setActiveTab] = useState("scheduled");
  const [invoiceAttachments, setInvoiceAttachments] = useState({});
  const [podAttachments, setPodAttachments] = useState({});
  const [editableValues, setEditableValues] = useState({});

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tripsData, setTripsData] = useState({
    scheduled: [],
    ongoing: [],
    delay: [],
    successful: [],
    cancelled: []
  });

  // Update trips data when new trip data is fetched
  useEffect(() => {
    if (Object.keys(trips).length > 0) {
      const formattedTrips = {
        scheduled: trips.scheduled || [],
        ongoing: trips.ongoing || [],
        delay: [],
        successful: trips.completed || [],
        cancelled: []
      };

      setTripsData(formattedTrips);
    }
  }, [trips]);

  // useEffect to initialize editable values from initial data
  // This is important to ensure existing data is reflected in the input fields
  useEffect(() => {
    const initialEditableValues = {};
    Object.keys(tripsData).forEach(tab => {
      tripsData[tab].forEach((row, rowIdx) => {
        const freightIdx = columns.findIndex(col => col === "Freight Amount");
        const advanceIdx = columns.findIndex(col => col === "Advance Amount");
        const penaltyIdx = columns.findIndex(col => col === "Penalty");

        const freightAmount = parseFloat(row[freightIdx]) || 0;
        const advanceAmount = parseFloat(row[advanceIdx]) || 0;
        const penalty = parseFloat(row[penaltyIdx]) || 0;

        initialEditableValues[tab] = initialEditableValues[tab] || {};
        initialEditableValues[tab][rowIdx] = {
          freightAmount: freightAmount.toFixed(2),
          advanceAmount: advanceAmount.toFixed(2),
          penalty: penalty.toFixed(2),
          invoiceValue: calculateInvoiceValue(freightAmount, advanceAmount, penalty).toFixed(2)
        };
      });
    });
    setEditableValues(initialEditableValues);
  }, [tripsData]); // Re-run if tripsData changes (e.g., new trip added)

  const getDataForTab = (tab) => {
    return tripsData[tab] || [];
  };

  const handleOpenModal = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  // --- NEW FUNCTION: Calculate Invoice Value ---
  const calculateInvoiceValue = (freight, advance, penalty) => {
    const freightNum = parseFloat(freight) || 0;
    const advanceNum = parseFloat(advance) || 0;
    const penaltyNum = parseFloat(penalty) || 0;
    return freightNum - advanceNum - penaltyNum; // Assuming penalty reduces invoice value
  };

  // Handle trip creation - Updated to integrate with real API
  const handleTripCreated = async (newTrip) => {
    console.log("New trip created:", newTrip);
    
    // Refresh trips data to include the new trip
    await fetchTrips();
    
    // Trigger status update to ensure proper categorization
    setTimeout(() => {
      triggerStatusUpdate();
    }, 1000);
    
    // Close modal
    setIsModalOpen(false);
    
    // Show success message (you can add a toast notification here)
    console.log("Trip created successfully and data refreshed");
  };

  // Custom Tab Component for better styling
  const CustomTab = ({ value, children, color, isActive }) => (
    <button
      onClick={() => setActiveTab(value)}
      className={`px-6 py-3 font-medium text-sm rounded-lg transition-all duration-200 ${
        isActive
          ? `text-white shadow-lg transform scale-105`
          : `text-gray-600 hover:text-white hover:shadow-md`
      }`}
      style={{
        backgroundColor: isActive ? color : 'transparent',
        borderColor: color,
        borderWidth: '2px',
        borderStyle: 'solid',
      }}
      onMouseEnter={e => { if (!isActive) { e.target.style.backgroundColor = color; e.target.style.opacity = '0.8'; } }}
      onMouseLeave={e => { if (!isActive) { e.target.style.backgroundColor = 'transparent'; e.target.style.opacity = '1'; } }}
    >
      {children}
    </button>
  );

  // Document upload states
  const [uploading, setUploading] = useState({});
  const [uploadProgress, setUploadProgress] = useState({});
  const [documentsLoaded, setDocumentsLoaded] = useState(false);

  // Load existing documents for trips
  const loadTripDocuments = useCallback(async () => {
    if (!token || documentsLoaded) return;

    try {
      const allTrips = Object.values(trips).flat();
      const documentPromises = allTrips.map(async (trip) => {
        try {
          const response = await fetch(`${API_BASE_URL}/trip-documents/${trip._id}/documents`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          if (response.ok) {
            const { data } = await response.json();
            return { tripId: trip._id, documents: data.documents };
          }
        } catch (error) {
          console.error(`Failed to load documents for trip ${trip._id}:`, error);
        }
        return null;
      });

      const results = await Promise.all(documentPromises);
      
      // Process results and update state
      const newInvoiceAttachments = {};
      const newPodAttachments = {};

      results.forEach((result) => {
        if (!result) return;
        
        const { tripId, documents } = result;
        
        // Find the trip index in current display data
        Object.keys(tripsData).forEach(tabKey => {
          const tabTrips = tripsData[tabKey];
          tabTrips.forEach((displayTrip, idx) => {
            const originalTrip = Object.values(trips).flat().find(t => 
              t._id === tripId && 
              t.vehicle?.number === displayTrip[0]
            );
            
            if (originalTrip) {
              // Process documents
              const invoiceFiles = [];
              documents.forEach(doc => {
                if (doc.docType === 'Invoice') {
                  invoiceFiles[0] = { 
                    name: doc.originalName, 
                    uploaded: true, 
                    url: doc.fileUrl 
                  };
                } else if (doc.docType === 'E-wayBill') {
                  invoiceFiles[1] = { 
                    name: doc.originalName, 
                    uploaded: true, 
                    url: doc.fileUrl 
                  };
                } else if (doc.docType === 'POD') {
                  newPodAttachments[idx] = { 
                    name: doc.originalName, 
                    uploaded: true, 
                    url: doc.fileUrl 
                  };
                }
              });
              
              if (invoiceFiles.length > 0) {
                newInvoiceAttachments[idx] = invoiceFiles;
              }
            }
          });
        });
      });

      setInvoiceAttachments(prev => ({ ...prev, ...newInvoiceAttachments }));
      setPodAttachments(prev => ({ ...prev, ...newPodAttachments }));
      setDocumentsLoaded(true);
      
    } catch (error) {
      console.error('Failed to load trip documents:', error);
    }
  }, [token, trips, tripsData, documentsLoaded]);

  // Load documents when trips data changes
  useEffect(() => {
    if (Object.keys(trips).length > 0 && Object.keys(tripsData).length > 0) {
      loadTripDocuments();
    }
  }, [trips, tripsData, loadTripDocuments]);

  // Handle invoice/e-way bill attachment upload
  const handleAttachmentChange = async (rowIdx, fileIdx, file) => {
    if (!file) return;

    // Get trip data to check status and get tripId
    const currentTrips = getDataForTab(activeTab);
    const tripData = currentTrips[rowIdx];
    const originalTrip = Object.values(trips).flat().find(t => 
      t.vehicle?.number === tripData[0] && 
      t.departure_datetime && 
      formatDateTime(t.departure_datetime) === tripData[7]
    );

    if (!originalTrip) {
      alert('Trip data not found');
      return;
    }

    // Check if trip status allows document upload
    if (!['In Progress', 'Completed'].includes(originalTrip.status)) {
      alert('Documents can only be uploaded for trips that are Completed');
      return;
    }

    const uploadKey = `${rowIdx}-${fileIdx}`;
    setUploading(prev => ({ ...prev, [uploadKey]: true }));
    setUploadProgress(prev => ({ ...prev, [uploadKey]: 0 }));

    try {
      // First, generate pre-signed URL
      const urlResponse = await fetch(`${API_BASE_URL}/trip-documents/generate-upload-url`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type,
          tripId: originalTrip._id
        })
      });

      if (!urlResponse.ok) {
        const errorData = await urlResponse.json();
        throw new Error(errorData.message || 'Failed to generate upload URL');
      }

      const { data: urlData } = await urlResponse.json();
      
      // Upload file to S3
      const uploadResponse = await fetch(urlData.uploadUrl, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': file.type
        }
      });

      if (!uploadResponse.ok) {
        throw new Error('Failed to upload file to S3');
      }

      // Record document in database
      const docType = fileIdx === 0 ? 'Invoice' : 'E-wayBill';
      const recordResponse = await fetch(`${API_BASE_URL}/trip-documents/${originalTrip._id}/documents`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          docType,
          fileKey: urlData.key,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type,
          uploadedBy: 'User' // This should come from user context
        })
      });

      if (!recordResponse.ok) {
        const errorData = await recordResponse.json();
        throw new Error(errorData.message || 'Failed to record document');
      }

      // Update local state to show uploaded file
      setInvoiceAttachments(prev => {
        const prevFiles = prev[rowIdx] || [];
        const newFiles = [...prevFiles];
        newFiles[fileIdx] = { ...file, uploaded: true, url: urlData.fileUrl };
        return { ...prev, [rowIdx]: newFiles };
      });

      // Show success message
      alert(`${docType} uploaded successfully!`);
      
    } catch (error) {
      console.error('Upload error:', error);
      alert(`Failed to upload document: ${error.message}`);
    } finally {
      setUploading(prev => ({ ...prev, [uploadKey]: false }));
      setUploadProgress(prev => ({ ...prev, [uploadKey]: 0 }));
    }
  };

  // Handle POD attachment upload
  const handlePodAttachmentChange = async (rowIdx, file) => {
    if (!file) return;

    // Get trip data to check status and get tripId
    const currentTrips = getDataForTab(activeTab);
    const tripData = currentTrips[rowIdx];
    const originalTrip = Object.values(trips).flat().find(t => 
      t.vehicle?.number === tripData[0] && 
      t.departure_datetime && 
      formatDateTime(t.departure_datetime) === tripData[7]
    );

    if (!originalTrip) {
      alert('Trip data not found');
      return;
    }

    // Check if trip status allows document upload
    if (!['In Progress', 'Completed'].includes(originalTrip.status)) {
      alert('Documents can only be uploaded for trips that are In Progress or Completed');
      return;
    }

    const uploadKey = `pod-${rowIdx}`;
    setUploading(prev => ({ ...prev, [uploadKey]: true }));
    setUploadProgress(prev => ({ ...prev, [uploadKey]: 0 }));

    try {
      // First, generate pre-signed URL
      const urlResponse = await fetch(`${API_BASE_URL}/trip-documents/generate-upload-url`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type,
          tripId: originalTrip._id
        })
      });

      if (!urlResponse.ok) {
        const errorData = await urlResponse.json();
        throw new Error(errorData.message || 'Failed to generate upload URL');
      }

      const { data: urlData } = await urlResponse.json();
      
      // Upload file to S3
      const uploadResponse = await fetch(urlData.uploadUrl, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': file.type
        }
      });

      if (!uploadResponse.ok) {
        throw new Error('Failed to upload file to S3');
      }

      // Record document in database
      const recordResponse = await fetch(`${API_BASE_URL}/trip-documents/${originalTrip._id}/documents`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          docType: 'POD',
          fileKey: urlData.key,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type,
          uploadedBy: 'User' // This should come from user context
        })
      });

      if (!recordResponse.ok) {
        const errorData = await recordResponse.json();
        throw new Error(errorData.message || 'Failed to record document');
      }

      // Update local state to show uploaded file
      setPodAttachments(prev => ({ 
        ...prev, 
        [rowIdx]: { ...file, uploaded: true, url: urlData.fileUrl } 
      }));

      // Show success message
      alert('POD uploaded successfully!');
      
    } catch (error) {
      console.error('Upload error:', error);
      alert(`Failed to upload POD: ${error.message}`);
    } finally {
      setUploading(prev => ({ ...prev, [uploadKey]: false }));
      setUploadProgress(prev => ({ ...prev, [uploadKey]: 0 }));
    }
  };

  // --- MODIFIED handleIntegerChange ---
  const handleIntegerChange = (rowIdx, field, value) => {
    const numericValue = value.replace(/[^0-9.]/g, "");
    const parts = numericValue.split('.');
    const formattedValue = parts.length > 2 ? parts[0] + '.' + parts.slice(1).join('') : numericValue;

    setEditableValues(prev => {
      const newEditableValues = {
        ...prev,
        [activeTab]: {
          ...prev[activeTab],
          [rowIdx]: {
            ...prev[activeTab]?.[rowIdx],
            [field]: formattedValue
          }
        }
      };

      // Recalculate Invoice Value if Freight, Advance, or Penalty changes
      if (field === "freightAmount" || field === "advanceAmount" || field === "penalty") {
        const currentFreight = parseFloat(newEditableValues[activeTab]?.[rowIdx]?.freightAmount || "0");
        const currentAdvance = parseFloat(newEditableValues[activeTab]?.[rowIdx]?.advanceAmount || "0");
        const currentPenalty = parseFloat(newEditableValues[activeTab]?.[rowIdx]?.penalty || "0");
        const newInvoiceValue = calculateInvoiceValue(currentFreight, currentAdvance, currentPenalty);
        newEditableValues[activeTab][rowIdx].invoiceValue = newInvoiceValue.toFixed(2);
      }

      return newEditableValues;
    });
  };

  const getFieldConfig = (field) => {
    const configs = {
      freightAmount: { label: "Freight Amount", placeholder: "Enter freight amount" },
      advanceAmount: { label: "Advance Amount", placeholder: "Enter advance amount" },
      penalty: { label: "Penalty", placeholder: "Enter penalty amount" },
      invoiceValue: { label: "Invoice Value", placeholder: "Calculated" } // Changed placeholder for Invoice Value
    };
    return configs[field];
  };

  const renderTable = (data) => {
    // These indices are found by name, so they automatically adapt to the new column order.
    const invoiceColIdx = columns.findIndex(col => col === "Invoice/E-way Bill");
    const podColIdx = columns.findIndex(col => col === "POD Document");
    const freightIdx = columns.findIndex(col => col === "Freight Amount");
    const advanceIdx = columns.findIndex(col => col === "Advance Amount");
    const penaltyIdx = columns.findIndex(col => col === "Penalty");
    const invoiceValueIdx = columns.findIndex(col => col === "Invoice Value");
    const invoiceLabels = ["Invoice Bill", "E-way Bill"];

    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-max table-auto text-left">
          <thead>
            <tr className="bg-blue-gray-50">
              {columns.map((col, index) => (
                <th key={`${col}-${index}`} className="p-3 text-sm font-semibold whitespace-nowrap">{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.length > 0 ? data.map((row, idx) => {
              // Get original trip data to check status for document upload restrictions
              const originalTrip = Object.values(trips).flat().find(t => 
                t.vehicle?.number === row[0] && 
                t.departure_datetime && 
                formatDateTime(t.departure_datetime) === row[7]
              );
              const canUploadDocuments = originalTrip && ['In Progress', 'Completed'].includes(originalTrip.status);
              
              return (
              <tr key={idx} className={idx % 2 === 1 ? "bg-blue-gray-50/50" : ""}>
                {columns.map((col, cidx) => {
                  if (cidx === invoiceColIdx) {
                    const files = invoiceAttachments[idx] || [];
                    return (
                      <td key={cidx} className="p-3 text-sm">
                        <div className="flex flex-row gap-2">
                          {[0, 1].map(fileIdx => {
                            const uploadKey = `${idx}-${fileIdx}`;
                            const isUploading = uploading[uploadKey];
                            const progress = uploadProgress[uploadKey] || 0;
                            
                            return (
                            <label 
                              key={fileIdx} 
                              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-gray-700 border border-gray-200 transition-all text-xs font-medium shadow-sm ${
                                canUploadDocuments && !isUploading 
                                  ? 'bg-gray-100 hover:bg-gray-200 cursor-pointer' 
                                  : 'bg-gray-50 text-gray-400 cursor-not-allowed'
                              }`} 
                              style={{ width: "fit-content" }}
                            >
                              {isUploading ? (
                                <div className="flex items-center gap-2">
                                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600"></div>
                                  <span>Uploading...</span>
                                </div>
                              ) : (
                                <span>
                                  {files[fileIdx]?.name 
                                    ? `${invoiceLabels[fileIdx]}: ${files[fileIdx].name}` 
                                    : invoiceLabels[fileIdx]
                                  }
                                  {files[fileIdx]?.uploaded && " ✓"}
                                </span>
                              )}
                              <input 
                                type="file" 
                                accept="application/pdf,image/*" 
                                className="hidden" 
                                onChange={e => handleAttachmentChange(idx, fileIdx, e.target.files[0])}
                                disabled={!canUploadDocuments || isUploading}
                              />
                            </label>
                          )})}
                        </div>
                        {!canUploadDocuments && (
                          <div className="text-xs text-gray-400 mt-1">
                            Documents can only be uploaded for trips that are In Progress or Completed
                          </div>
                        )}
                      </td>
                    );
                  }
                  if (cidx === podColIdx) {
                    const file = podAttachments[idx];
                    const uploadKey = `pod-${idx}`;
                    const isUploading = uploading[uploadKey];
                    const progress = uploadProgress[uploadKey] || 0;
                    
                    return (
                      <td key={cidx} className="p-3 text-sm">
                        <div className="flex flex-row gap-2">
                          <label 
                            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-gray-700 border border-gray-200 transition-all text-xs font-medium shadow-sm ${
                              canUploadDocuments && !isUploading 
                                ? 'bg-gray-100 hover:bg-gray-200 cursor-pointer' 
                                : 'bg-gray-50 text-gray-400 cursor-not-allowed'
                            }`} 
                            style={{ width: "fit-content" }}
                          >
                            {isUploading ? (
                              <div className="flex items-center gap-2">
                                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600"></div>
                                <span>Uploading...</span>
                              </div>
                            ) : (
                              <span>
                                {file?.name ? `POD: ${file.name}` : "POD"}
                                {file?.uploaded && " ✓"}
                              </span>
                            )}
                            <input 
                              type="file" 
                              accept="application/pdf,image/*" 
                              className="hidden" 
                              onChange={e => handlePodAttachmentChange(idx, e.target.files[0])}
                              disabled={!canUploadDocuments || isUploading}
                            />
                          </label>
                        </div>
                        {!canUploadDocuments && (
                          <div className="text-xs text-gray-400 mt-1">
                            Documents can only be uploaded for trips that are In Progress or Completed
                          </div>
                        )}
                      </td>
                    );
                  }
                  if (cidx === freightIdx || cidx === advanceIdx || cidx === penaltyIdx || cidx === invoiceValueIdx) {
                    const field = cidx === freightIdx ? "freightAmount" : cidx === advanceIdx ? "advanceAmount" : cidx === penaltyIdx ? "penalty" : "invoiceValue";
                    const fieldConfig = getFieldConfig(field);
                    // Use editableValues for display, falling back to row data if not in editableValues
                    const currentValue = editableValues[activeTab]?.[idx]?.[field] ?? (row[cidx] || "");
                    const isInvoiceValueField = (field === "invoiceValue");

                    return (
                      <td key={cidx} className="p-3 text-sm align-middle">
                        <div className="flex flex-col items-center gap-1">
                          <div className="relative w-full max-w-[140px]">
                            <input
                              type="text"
                              value={currentValue}
                              onChange={e => handleIntegerChange(idx, field, e.target.value)}
                              placeholder={fieldConfig.placeholder}
                              className={`w-full py-2 px-3 text-sm font-medium rounded-lg bg-gray-50 text-gray-800 border border-gray-200 transition-all duration-200 hover:shadow-md focus:border-gray-400 focus:bg-white ${isInvoiceValueField ? 'bg-blue-50 text-blue-800 font-bold cursor-not-allowed' : ''}`} // Styling for Invoice Value
                              style={{ minWidth: 120, maxWidth: 140, textAlign: 'right', outline: 'none', boxShadow: 'none' }}
                              onFocus={e => { e.target.select(); }}
                              onBlur={e => {
                                const value = e.target.value;
                                if (value && !isNaN(parseFloat(value))) {
                                  const formatted = parseFloat(value).toFixed(2);
                                  handleIntegerChange(idx, field, formatted);
                                }
                              }}
                              readOnly={isInvoiceValueField} // Make Invoice Value read-only
                            />
                            <label className="absolute -top-2 left-2 text-xs text-gray-600 font-medium bg-white px-1">{fieldConfig.label}</label>
                          </div>
                        </div>
                      </td>
                    );
                  }
                  return (
                    <td key={cidx} className="p-3 text-sm whitespace-nowrap">
                      {row[cidx] !== undefined ? row[cidx] : ""}
                    </td>
                  );
                })}
              </tr>
              )
            }) : (
              <tr><td colSpan={columns.length} className="p-3 text-center">No trips available</td></tr>
            )}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-4">
          <Typography variant="h4">Trips</Typography>
          {loading && (
            <div className="flex items-center gap-2 text-blue-600">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              <span className="text-sm">Loading...</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                autoRefresh 
                  ? 'bg-green-100 text-green-700 border border-green-300' 
                  : 'bg-gray-100 text-gray-600 border border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${autoRefresh ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                Auto-refresh {autoRefresh ? 'ON' : 'OFF'}
              </div>
            </button>
            <button
              onClick={() => {
                fetchTrips();
                triggerStatusUpdate();
              }}
              className="px-3 py-2 rounded-lg text-sm font-medium bg-blue-100 text-blue-700 border border-blue-300 hover:bg-blue-200 transition-colors"
            >
              Refresh Now
            </button>
          </div>
          <Button 
            size="md"
            onClick={handleOpenModal}
            className="px-6 py-3 bg-gradient-to-r from-purple-400 to-purple-500"
            style={{ 
              color: 'white',
              minWidth: '140px'
            }}
          >
            Create Trip
          </Button>
        </div>
      </div>
      
      {/* Status Monitoring Component */}
      <div className="mb-4 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${autoRefresh ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></div>
              <span className="text-sm font-medium text-gray-700">
                Status Monitor: {autoRefresh ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="text-sm text-gray-600">
              Last updated: {lastUpdate ? lastUpdate.toLocaleTimeString() : 'Never'}
            </div>
            <div className="text-sm text-gray-600">
              Next check: {statusInterval ? `${statusInterval}s` : 'Manual'}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-xs text-gray-500">
              Status checks: {statusCheckCount}
            </div>
            <button
              onClick={() => {
                triggerStatusUpdate();
                fetchTrips();
              }}
              className="px-3 py-1 text-xs bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors"
            >
              Force Update
            </button>
          </div>
        </div>
      </div>
      
      <Card className="rounded-xl shadow-sm">
        <CardBody className="pt-4 pr-4">
          <div className="flex gap-2 mb-6 p-2 bg-gray-50 rounded-lg">
            <CustomTab value="scheduled" color="#3B82F6" isActive={activeTab === "scheduled"}>Scheduled ({getDataForTab("scheduled").length})</CustomTab>
            <CustomTab value="ongoing" color="#10B981" isActive={activeTab === "ongoing"}>Ongoing ({getDataForTab("ongoing").length})</CustomTab>
            <CustomTab value="delay" color="#EF4444" isActive={activeTab === "delay"}>Delay ({getDataForTab("delay").length})</CustomTab>
            <CustomTab value="successful" color="#06B6D4" isActive={activeTab === "successful"}>Successful ({getDataForTab("successful").length})</CustomTab>
            <CustomTab value="cancelled" color="#F97316" isActive={activeTab === "cancelled"}>Cancelled ({getDataForTab("cancelled").length})</CustomTab>
          </div>
          <div className="mt-4">
            {renderTable(getDataForTab(activeTab))}
          </div>
        </CardBody>
      </Card>
      <CreateTripModal open={isModalOpen} handleClose={handleCloseModal} onTripCreated={handleTripCreated} />
    </div>
  );
}
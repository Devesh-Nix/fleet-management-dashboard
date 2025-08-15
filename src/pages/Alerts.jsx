import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  CardBody,
  Typography,
  Button,
  Alert,
  Chip,
  IconButton,
  Tabs,
  TabsHeader,
  Tab,
  Input,
  Select,
  Option,
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
} from "@material-tailwind/react";
import {
  ExclamationTriangleIcon,
  ClockIcon,
  MapPinIcon,
  SignalSlashIcon,
  StopIcon,
  XMarkIcon,
  BellIcon,
  InformationCircleIcon,
  FunnelIcon,
  ArrowPathIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/outline";
import { vehicleAPI, enhancedGeofenceAPI, API_BASE_URL } from '../services/api';

const Alerts = () => {
  // State management
  const [activeTab, setActiveTab] = useState("all");
  const [alerts, setAlerts] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Alert types
  const ALERT_TYPES = {
    GEOFENCE: 'geofence',
    STOPPAGE: 'stoppage',
    IDLING: 'idling',
    GPS: 'gps'
  };

  // Alert categories
  const alertCategories = {
    all: "All Alerts",
    [ALERT_TYPES.GEOFENCE]: "Geofence Alerts",
    [ALERT_TYPES.STOPPAGE]: "Unscheduled Stoppages", 
    [ALERT_TYPES.IDLING]: "Excessive Idling",
    [ALERT_TYPES.GPS]: "GPS Disconnections"
  };

  // Severity levels
  const SEVERITY_LEVELS = {
    critical: { color: "red", label: "Critical", threshold: 240 }, // 4+ hours
    high: { color: "orange", label: "High", threshold: 120 }, // 2+ hours
    medium: { color: "amber", label: "Medium", threshold: 60 }, // 1+ hours
    low: { color: "green", label: "Low", threshold: 0 }
  };

  // Calculate alert severity based on duration
  const calculateSeverity = (durationMinutes) => {
    if (durationMinutes >= SEVERITY_LEVELS.critical.threshold) return 'critical';
    if (durationMinutes >= SEVERITY_LEVELS.high.threshold) return 'high';
    if (durationMinutes >= SEVERITY_LEVELS.medium.threshold) return 'medium';
    return 'low';
  };

  // Format duration to human readable
  const formatDuration = (minutes) => {
    if (minutes < 60) return `${Math.round(minutes)}m`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = Math.round(minutes % 60);
    if (hours < 24) return `${hours}h ${remainingMinutes}m`;
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    return `${days}d ${remainingHours}h`;
  };

  // Calculate time difference in minutes
  const getTimeDifferenceInMinutes = (startTime, endTime = new Date()) => {
    const start = new Date(startTime);
    const end = new Date(endTime);
    return Math.abs((end - start) / (1000 * 60));
  };

  // Get account ID from localStorage
  const getAccountId = () => {
    return localStorage.getItem('accountId');
  };

  // Get auth token from localStorage
  const getAuthToken = () => {
    return localStorage.getItem('authToken');
  };

  // Fetch vehicles data from real API
  const fetchVehicles = useCallback(async () => {
    try {
      console.log('🚗 Fetching real vehicle data...');
      
      const accountId = getAccountId();
      const token = getAuthToken();
      
      if (!accountId || !token) {
        throw new Error('Missing authentication credentials');
      }

      // First, trigger live location update
      console.log('🔄 Triggering live location update...');
      await fetch(`${API_BASE_URL}/accounts/${accountId}/fetch-live-locations`, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
      });

      // Then fetch the updated live locations
      console.log('📍 Fetching live locations...');
      const response = await fetch(`${API_BASE_URL}/accounts/${accountId}/live-locations`, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch vehicles: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ Live locations response:', data);

      if (data.success && data.locations && Array.isArray(data.locations)) {
        const vehiclesData = data.locations.map(vehicle => ({
          vehicleNumber: vehicle.vehicleNumber,
          status: vehicle.status || 'unknown',
          lastKnownLocation: vehicle.location || vehicle.address || 'Unknown',
          lastUpdate: vehicle.lastPacketReceivedAt || vehicle.timestamp || new Date().toISOString(),
          latitude: vehicle.latitude,
          longitude: vehicle.longitude,
          provider: vehicle.provider,
          // Additional fields that might be available
          speed: vehicle.speed,
          ignition: vehicle.ignition,
          odometer: vehicle.odometer,
          fuel: vehicle.fuel
        }));

        setVehicles(vehiclesData);
        console.log(`✅ Loaded ${vehiclesData.length} real vehicles`);
      } else {
        console.warn('⚠️ Invalid response format:', data);
        throw new Error('Invalid response format from API');
      }
    } catch (err) {
      console.error('❌ Error fetching real vehicles:', err);
      setError(`Failed to fetch vehicle data: ${err.message}`);
      
      // Add some mock vehicles for testing idling detection in development mode
      if (process.env.NODE_ENV === 'development') {
        console.log('🧪 Adding mock vehicles for testing idling detection...');
        const mockVehicles = [
          {
            vehicleNumber: 'TEST-IDLE-001',
            status: 'idle at depot',
            lastKnownLocation: 'Main Depot',
            lastUpdate: new Date(Date.now() - 25 * 60 * 1000).toISOString(), // 25 minutes ago
            latitude: 12.9716,
            longitude: 77.5946,
            provider: 'test',
            speed: 0,
            ignition: 'on',
            odometer: '12500',
            fuel: '75%'
          },
          {
            vehicleNumber: 'TEST-IDLE-002',
            status: 'stopped with engine on',
            lastKnownLocation: 'Parking Area B',
            lastUpdate: new Date(Date.now() - 45 * 60 * 1000).toISOString(), // 45 minutes ago
            latitude: 12.9716,
            longitude: 77.5946,
            provider: 'test',
            speed: '0 km/h',
            ignition: 'On',
            odometer: '8900',
            fuel: '60%'
          },
          {
            vehicleNumber: 'TEST-NORMAL-001',
            status: 'moving',
            lastKnownLocation: 'Highway NH-4',
            lastUpdate: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 minutes ago
            latitude: 12.9716,
            longitude: 77.5946,
            provider: 'test',
            speed: 65,
            ignition: 'on',
            odometer: '15600',
            fuel: '80%'
          }
        ];
        
        setVehicles(mockVehicles);
        console.log(`✅ Added ${mockVehicles.length} mock vehicles for testing`);
      } else {
        setVehicles([]);
      }
    }
  }, []);

  // Generate alerts based on real vehicle status
  const generateAlertsFromVehicles = useCallback((vehiclesData) => {
    if (!vehiclesData || vehiclesData.length === 0) {
      console.log('⚠️ No vehicles to generate alerts from');
      return [];
    }

    const generatedAlerts = [];
    const now = new Date();

    console.log(`🔍 Analyzing ${vehiclesData.length} vehicles for alert conditions...`);

    vehiclesData.forEach((vehicle) => {
      if (!vehicle.vehicleNumber) return;

      const status = (vehicle.status || '').toLowerCase();
      const lastUpdate = vehicle.lastUpdate ? new Date(vehicle.lastUpdate) : new Date(now - Math.random() * 4 * 60 * 60 * 1000);
      const durationMinutes = getTimeDifferenceInMinutes(lastUpdate, now);

      console.log(`🚛 ${vehicle.vehicleNumber}: status="${status}", speed="${vehicle.speed}", ignition="${vehicle.ignition}", last_update=${lastUpdate.toLocaleString()}, duration=${durationMinutes.toFixed(1)}min`);

      // GPS Disconnect/Communication Loss alerts
      // Check for various patterns that indicate GPS issues
      const gpsIssuePatterns = [
        'no data since',
        'communication lost',
        'gps not found',
        'device offline',
        'signal lost'
      ];
      
      const hasGpsIssue = gpsIssuePatterns.some(pattern => status.includes(pattern)) || 
                         durationMinutes > 30 || // No update for more than 30 minutes
                         !vehicle.latitude || !vehicle.longitude; // Missing location data

      if (hasGpsIssue) {
        generatedAlerts.push({
          id: `gps_${vehicle.vehicleNumber}_${Date.now()}`,
          type: ALERT_TYPES.GPS,
          vehicleNumber: vehicle.vehicleNumber,
          title: 'GPS Connection Lost',
          description: `Vehicle ${vehicle.vehicleNumber} has lost GPS connection${durationMinutes > 30 ? ` for ${formatDuration(durationMinutes)}` : ''}`,
          severity: calculateSeverity(durationMinutes),
          startTime: lastUpdate,
          duration: durationMinutes,
          location: vehicle.lastKnownLocation || 'Unknown Location',
          status: durationMinutes > 240 ? 'critical' : 'active',
          metadata: {
            lastLocation: vehicle.lastKnownLocation,
            signal: 'Lost',
            provider: vehicle.provider || 'Unknown',
            speed: vehicle.speed || 'Unknown',
            ignition: vehicle.ignition || 'Unknown'
          }
        });
      }

      // Idling alerts - check for various idle patterns and conditions
      const idlePatterns = [
        'idle',
        'idling',
        'engine on',
        'stationary',
        'stopped with engine on',
        'parking',
        'park',
        'halt',
        'waiting'
      ];
      
      // Check multiple conditions for idling detection
      const statusContainsIdlePattern = idlePatterns.some(pattern => status.includes(pattern));
      const isVehicleStationary = vehicle.speed === 0 || vehicle.speed === '0' || vehicle.speed === '0 km/h';
      const hasIgnitionOn = vehicle.ignition === 'on' || vehicle.ignition === 'On' || vehicle.ignition === true || vehicle.ignition === 1;
      const isLowSpeed = vehicle.speed && parseFloat(vehicle.speed.toString().replace(/[^\d.]/g, '')) <= 2; // Less than 2 km/h
      
      // More comprehensive idling detection
      const isIdling = statusContainsIdlePattern || 
                      (isVehicleStationary && hasIgnitionOn && durationMinutes > 10) ||
                      (isLowSpeed && hasIgnitionOn && durationMinutes > 15) ||
                      (status.includes('stopped') && hasIgnitionOn && durationMinutes > 10);
      
      console.log(`🔍 Idling check for ${vehicle.vehicleNumber}: status="${status}", speed="${vehicle.speed}", ignition="${vehicle.ignition}", duration=${durationMinutes}min, isIdling=${isIdling}`);
      
      if (isIdling && durationMinutes > 10) { // Reduced threshold from 15 to 10 minutes
        // Calculate environmental impact
        const fuelWastedLiters = Math.round(durationMinutes * 0.5); // ~0.5L per minute
        const co2EmissionsKg = Math.round(durationMinutes * 2.3); // ~2.3kg CO2 per minute
        const estimatedCost = fuelWastedLiters * 100; // ₹100 per liter
        
        console.log(`🚨 Creating idling alert for ${vehicle.vehicleNumber} - Duration: ${durationMinutes}min`);
        
        generatedAlerts.push({
          id: `idle_${vehicle.vehicleNumber}_${Date.now()}`,
          type: ALERT_TYPES.IDLING,
          vehicleNumber: vehicle.vehicleNumber,
          title: 'Excessive Idling Detected',
          description: `Vehicle ${vehicle.vehicleNumber} has been idling for ${formatDuration(durationMinutes)}`,
          severity: calculateSeverity(durationMinutes),
          startTime: lastUpdate,
          duration: durationMinutes,
          location: vehicle.lastKnownLocation || 'Unknown Location',
          status: 'active',
          metadata: {
            fuelWasted: `${fuelWastedLiters}L`,
            co2Emissions: `${co2EmissionsKg}kg`,
            estimatedCost: `₹${estimatedCost}`,
            engineStatus: hasIgnitionOn ? 'Running' : 'Unknown',
            ignition: vehicle.ignition || 'Unknown',
            speed: vehicle.speed || '0 km/h',
            detectionReason: statusContainsIdlePattern ? 'Status pattern match' : 
                           (isVehicleStationary && hasIgnitionOn) ? 'Stationary with ignition on' :
                           (isLowSpeed && hasIgnitionOn) ? 'Low speed with ignition on' : 'Extended stop with ignition on',
            rawStatus: status,
            rawSpeed: vehicle.speed,
            rawIgnition: vehicle.ignition
          }
        });
      }

      // Unscheduled Stoppage alerts
      const stoppagePatterns = [
        'stopped',
        'parked',
        'halted',
        'stationary'
      ];
      
      const isStopped = stoppagePatterns.some(pattern => status.includes(pattern));
      
      if (isStopped && durationMinutes > 30) {
        // Check if this might be a scheduled stop (you could enhance this with geofence data)
        const isLikelyScheduled = status.includes('scheduled') || 
                                status.includes('depot') || 
                                status.includes('terminal') ||
                                status.includes('hub');
        
        if (!isLikelyScheduled) {
          generatedAlerts.push({
            id: `stoppage_${vehicle.vehicleNumber}_${Date.now()}`,
            type: ALERT_TYPES.STOPPAGE,
            vehicleNumber: vehicle.vehicleNumber,
            title: 'Unscheduled Stoppage',
            description: `Vehicle ${vehicle.vehicleNumber} has stopped unexpectedly for ${formatDuration(durationMinutes)}`,
            severity: calculateSeverity(durationMinutes),
            startTime: lastUpdate,
            duration: durationMinutes,
            location: vehicle.lastKnownLocation || 'Unknown Location',
            status: 'active',
            metadata: {
              stopReason: 'Unknown',
              ignition: vehicle.ignition || 'Unknown',
              speed: vehicle.speed || '0 km/h',
              odometer: vehicle.odometer || 'Unknown'
            }
          });
        }
      }
    });

    console.log(`✅ Generated ${generatedAlerts.length} alerts from real vehicle data`);
    return generatedAlerts;
  }, []);

  // Fetch real geofence alerts from API
  const fetchGeofenceAlerts = useCallback(async () => {
    try {
      console.log('📍 Fetching geofence alerts from multiple sources...');
      
      const accountId = getAccountId();
      const token = getAuthToken();
      
      if (!accountId || !token) {
        console.warn('⚠️ Missing authentication for geofence alerts');
        return [];
      }

      console.log(`🔑 Using account: ${accountId}`);
      
      const geofenceAlerts = [];
      let totalEventsFound = 0;

      // Try 1: Get active geofence events
      try {
        console.log('🔄 Trying active geofence events API...');
        const activeEventsResponse = await enhancedGeofenceAPI.getActiveEvents();
        console.log('📡 Active geofence events response:', activeEventsResponse);

        if (activeEventsResponse && activeEventsResponse.success && activeEventsResponse.data && Array.isArray(activeEventsResponse.data)) {
          console.log(`✅ Found ${activeEventsResponse.data.length} active geofence events`);
          totalEventsFound += activeEventsResponse.data.length;
          
          activeEventsResponse.data.forEach(event => {
            const entryTime = new Date(event.entryTimestamp);
            const now = new Date();
            const durationMinutes = getTimeDifferenceInMinutes(entryTime, now);

            geofenceAlerts.push({
              id: `geofence_active_${event._id}`,
              type: ALERT_TYPES.GEOFENCE,
              vehicleNumber: event.vehicleNumber || event.entityIdentifier || 'Unknown Vehicle',
              title: 'Active Geofence Alert',
              description: `${event.entityType === 'vehicle' ? 'Vehicle' : 'Driver'} ${event.entityName || event.entityIdentifier} is currently at: ${event.geofenceName}`,
              severity: calculateSeverity(durationMinutes),
              startTime: entryTime,
              duration: durationMinutes,
              location: event.geofenceName || 'Unknown Geofence',
              status: 'active',
              metadata: {
                geofenceName: event.geofenceName,
                entityType: event.entityType,
                entityId: event.entityIdentifier,
                geofenceId: event.geofenceId,
                entryLatitude: event.entryLatitude,
                entryLongitude: event.entryLongitude,
                exitLatitude: event.exitLatitude,
                exitLongitude: event.exitLongitude,
                stopDuration: event.stopDuration,
                entryDate: event.entryDate,
                entryTime: event.entryTime,
                source: 'active_events'
              }
            });
          });
        } else {
          console.log('ℹ️ No active geofence events found or unexpected response format');
        }
      } catch (activeErr) {
        console.error('❌ Error fetching active geofence events:', activeErr);
      }

      // Try 2: Get all recent geofence events
      try {
        console.log('🔄 Trying all geofence events API...');
        const allEventsResponse = await enhancedGeofenceAPI.getEvents({ 
          limit: 50, 
          sortBy: 'entryTimestamp', 
          sortOrder: 'desc' 
        });
        console.log('📡 All geofence events response:', allEventsResponse);

        if (allEventsResponse && allEventsResponse.success && allEventsResponse.data && Array.isArray(allEventsResponse.data)) {
          console.log(`✅ Found ${allEventsResponse.data.length} total geofence events`);
          
          // Filter for events with meaningful duration and not already added
          const existingIds = new Set(geofenceAlerts.map(alert => alert.id.replace('geofence_active_', '')));
          
          allEventsResponse.data.forEach(event => {
            if (existingIds.has(event._id)) {
              return; // Skip duplicates
            }

            const hasExitTime = event.exitTimestamp && event.exitTimestamp !== null;
            const entryTime = new Date(event.entryTimestamp);
            let durationMinutes = 0;
            let isCompleted = false;
            let alertTitle = '';
            let alertDescription = '';

            if (hasExitTime) {
              // Completed event
              const exitTime = new Date(event.exitTimestamp);
              durationMinutes = event.totalDurationMs ? event.totalDurationMs / (1000 * 60) : getTimeDifferenceInMinutes(entryTime, exitTime);
              isCompleted = true;
              alertTitle = 'Completed Geofence Alert';
              alertDescription = `${event.entityType === 'vehicle' ? 'Vehicle' : 'Driver'} ${event.entityName || event.entityIdentifier} spent ${formatDuration(durationMinutes)} at: ${event.geofenceName}`;
            } else {
              // Ongoing event
              const now = new Date();
              durationMinutes = getTimeDifferenceInMinutes(entryTime, now);
              isCompleted = false;
              alertTitle = 'Active Geofence Alert';
              alertDescription = `${event.entityType === 'vehicle' ? 'Vehicle' : 'Driver'} ${event.entityName || event.entityIdentifier} is at: ${event.geofenceName} for ${formatDuration(durationMinutes)}`;
            }

            // Only add events with meaningful duration (at least 1 minute)
            if (durationMinutes >= 1) {
              geofenceAlerts.push({
                id: `geofence_${isCompleted ? 'completed' : 'ongoing'}_${event._id}`,
                type: ALERT_TYPES.GEOFENCE,
                vehicleNumber: event.vehicleNumber || event.entityIdentifier || 'Unknown Vehicle',
                title: alertTitle,
                description: alertDescription,
                severity: isCompleted ? null : calculateSeverity(durationMinutes), // No severity for completed alerts
                startTime: entryTime,
                endTime: hasExitTime ? new Date(event.exitTimestamp) : null,
                duration: durationMinutes,
                location: event.geofenceName || 'Unknown Geofence',
                status: isCompleted ? 'resolved' : 'active',
                isCompleted: isCompleted, // Flag to identify completed geofence alerts
                metadata: {
                  geofenceName: event.geofenceName,
                  entityType: event.entityType,
                  entityId: event.entityIdentifier || event.vehicleNumber,
                  geofenceId: event.geofenceId,
                  entryLatitude: event.entryLatitude,
                  entryLongitude: event.entryLongitude,
                  exitLatitude: event.exitLatitude,
                  exitLongitude: event.exitLongitude,
                  totalDuration: formatDuration(durationMinutes),
                  entryDateTime: entryTime.toLocaleString(),
                  exitDateTime: hasExitTime ? new Date(event.exitTimestamp).toLocaleString() : 'Still inside',
                  completionStatus: isCompleted ? 'Completed' : 'Active',
                  source: 'all_events'
                }
              });
              totalEventsFound++;
            }
          });
        } else {
          console.log('ℹ️ No geofence events found in all events API or unexpected response format');
        }
      } catch (allErr) {
        console.error('❌ Error fetching all geofence events:', allErr);
      }

      console.log(`✅ Generated ${geofenceAlerts.length} geofence alerts from ${totalEventsFound} total events`);

      // If no real data found, create some sample data for testing (remove this in production)
      if (geofenceAlerts.length === 0 && process.env.NODE_ENV === 'development') {
        console.log('🧪 No real geofence data found, creating sample data for testing...');
        
        // Sample geofence alert for testing
        const sampleAlert = {
          id: 'geofence_sample_123',
          type: ALERT_TYPES.GEOFENCE,
          vehicleNumber: 'SAMPLE-001',
          title: 'Sample Geofence Alert',
          description: 'Vehicle SAMPLE-001 spent 45 minutes at: Test Geofence Area',
          severity: null, // No severity for completed geofence alerts
          startTime: new Date(Date.now() - 45 * 60 * 1000), // 45 minutes ago
          endTime: new Date(),
          duration: 45,
          location: 'Test Geofence Area',
          status: 'resolved',
          isCompleted: true, // Flag to identify completed geofence alerts
          status: 'resolved',
          metadata: {
            geofenceName: 'Test Geofence Area',
            entityType: 'vehicle',
            entityId: 'SAMPLE-001',
            geofenceId: 'test_geofence_001',
            totalDuration: '45m',
            entryDateTime: new Date(Date.now() - 45 * 60 * 1000).toLocaleString(),
            exitDateTime: new Date().toLocaleString(),
            completionStatus: 'Completed',
            source: 'sample_data',
            note: 'This is sample data for testing - remove in production'
          }
        };

        geofenceAlerts.push(sampleAlert);
        console.log('✅ Added sample geofence alert for testing');
      }

      return geofenceAlerts;
    } catch (err) {
      console.error('❌ Error fetching geofence alerts:', err);
      console.error('Error details:', err.message);
      
      // Return empty array instead of mock data
      return [];
    }
  }, []);

  // Combine all alerts
  const fetchAllAlerts = useCallback(async () => {
    setLoading(true);
    setError("");
    
    try {
      console.log('🔄 Fetching all alerts...');
      
      // Fetch geofence alerts
      const geofenceAlerts = await fetchGeofenceAlerts();
      
      // Generate alerts from vehicle status
      const vehicleAlerts = generateAlertsFromVehicles(vehicles);
      
      // Combine and sort by priority
      const allAlerts = [...geofenceAlerts, ...vehicleAlerts]
        .sort((a, b) => {
          // Put completed geofence alerts at the bottom
          if (a.isCompleted && !b.isCompleted) return 1;
          if (!a.isCompleted && b.isCompleted) return -1;
          
          // Sort by severity first (handle null severity)
          const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
          const aSeverity = a.severity ? severityOrder[a.severity] || 0 : 0;
          const bSeverity = b.severity ? severityOrder[b.severity] || 0 : 0;
          const severityDiff = bSeverity - aSeverity;
          if (severityDiff !== 0) return severityDiff;
          
          // Then by start time (newest first)
          return new Date(b.startTime) - new Date(a.startTime);
        });
      
      setAlerts(allAlerts);
      setLastUpdate(new Date());
      
      console.log(`✅ Total alerts loaded: ${allAlerts.length}`);
      
    } catch (err) {
      setError(err.message || 'Failed to fetch alerts');
      console.error('Error fetching alerts:', err);
    } finally {
      setLoading(false);
    }
  }, [vehicles, fetchGeofenceAlerts, generateAlertsFromVehicles]);

  // Initial data fetch
  useEffect(() => {
    console.log('🚀 Component mounted, checking authentication...');
    
    // Check for authentication
    const accountId = getAccountId();
    const token = getAuthToken();
    
    if (!accountId || !token) {
      setError('Authentication required. Please login to view alerts.');
      setLoading(false);
      return;
    }
    
    console.log(`🔑 Authenticated for account: ${accountId}`);
    fetchVehicles();
  }, [fetchVehicles]);

  // Fetch alerts when vehicles are loaded
  useEffect(() => {
    if (vehicles.length > 0) {
      console.log('🔄 Vehicles loaded, fetching alerts...');
      fetchAllAlerts();
    }
  }, [vehicles, fetchAllAlerts]);

  // Auto-refresh alerts
  useEffect(() => {
    if (!autoRefresh || vehicles.length === 0) return;
    
    const interval = setInterval(() => {
      console.log('🔄 Auto-refreshing alerts...');
      fetchAllAlerts();
    }, 30000); // 30 seconds
    
    return () => clearInterval(interval);
  }, [autoRefresh, vehicles.length, fetchAllAlerts]);

  // Handle tab change
  const handleTabChange = (value) => {
    console.log('🏷️ Tab changed to:', value);
    setActiveTab(value);
    
    // Clear search and filters when switching tabs for better UX
    setSearchTerm("");
    setSeverityFilter("all");
    setStatusFilter("all");
  };

  // Filter alerts based on tab, search, and filters
  const filteredAlerts = alerts.filter(alert => {
    // Tab filtering - most important filter
    const matchesTab = activeTab === 'all' || alert.type === activeTab;
    
    // Search filtering
    const matchesSearch = searchTerm === '' || 
      alert.vehicleNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alert.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alert.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alert.location.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Severity filtering (handle null severity for completed geofence alerts)
    const matchesSeverity = severityFilter === 'all' || 
                           (alert.severity && alert.severity === severityFilter) ||
                           (alert.isCompleted && severityFilter === 'resolved');
    
    // Status filtering
    const matchesStatus = statusFilter === 'all' || alert.status === statusFilter;
    
    const result = matchesTab && matchesSearch && matchesSeverity && matchesStatus;
    
    // Debug logging for tab filtering
    if (!matchesTab) {
      console.log(`🔍 Alert ${alert.id} filtered out: tab mismatch (activeTab: ${activeTab}, alert.type: ${alert.type})`);
    }
    
    return result;
  });

  // Debug log the filtering results
  console.log(`🔍 Filtering results: activeTab="${activeTab}", total alerts=${alerts.length}, filtered=${filteredAlerts.length}`);
  console.log(`🔍 Alert types in current filter:`, filteredAlerts.map(a => a.type));

  // Get alert counts by category
  const getAlertCounts = () => {
    const counts = {
      all: alerts.length,
      [ALERT_TYPES.GEOFENCE]: alerts.filter(a => a.type === ALERT_TYPES.GEOFENCE).length,
      [ALERT_TYPES.STOPPAGE]: alerts.filter(a => a.type === ALERT_TYPES.STOPPAGE).length,
      [ALERT_TYPES.IDLING]: alerts.filter(a => a.type === ALERT_TYPES.IDLING).length,
      [ALERT_TYPES.GPS]: alerts.filter(a => a.type === ALERT_TYPES.GPS).length,
    };
    
    return counts;
  };

  const alertCounts = getAlertCounts();

  // Get alert statistics
  const alertStats = {
    total: alerts.length,
    critical: alerts.filter(a => a.severity === 'critical').length,
    bySeverity: {
      high: alerts.filter(a => a.severity === 'high').length
    }
  };

  // Get alert icon
  const getAlertIcon = (type) => {
    switch (type) {
      case ALERT_TYPES.GEOFENCE: return MapPinIcon;
      case ALERT_TYPES.STOPPAGE: return StopIcon;
      case ALERT_TYPES.IDLING: return ClockIcon;
      case ALERT_TYPES.GPS: return SignalSlashIcon;
      default: return ExclamationTriangleIcon;
    }
  };

  // Handle alert click
  const handleAlertClick = (alert) => {
    setSelectedAlert(alert);
    setShowDetailDialog(true);
  };

  // Dismiss alert
  const dismissAlert = (alertId) => {
    setAlerts(prev => prev.filter(alert => alert.id !== alertId));
  };

  if (loading && alerts.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <ArrowPathIcon className="w-8 h-8 animate-spin mx-auto mb-2 text-gray-500" />
          <Typography>Loading fleet alerts...</Typography>
          <Typography variant="small" color="gray" className="mt-1">
            Fetching real-time vehicle data and analyzing alert conditions
          </Typography>
          {error && (
            <Typography variant="small" color="red" className="mt-2">
              {error}
            </Typography>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Typography variant="h4" className="font-bold">
            Fleet Alerts
          </Typography>
          <Typography variant="small" color="gray">
            Real-time monitoring of geofence violations, stoppages, idling, and GPS issues
          </Typography>
          {lastUpdate && (
            <Typography variant="small" color="gray" className="mt-1">
              Last updated: {lastUpdate.toLocaleTimeString()}
            </Typography>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            size="md"
            variant={autoRefresh ? "filled" : "outlined"}
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`flex items-center gap-2 ${autoRefresh ? 'bg-green-500' : ''}`}
          >
            <ArrowPathIcon className={`w-4 h-4 ${autoRefresh ? 'animate-spin' : ''}`} />
            Auto Refresh
          </Button>
          
          <Button
            size="md"
            onClick={fetchAllAlerts}
            disabled={loading}
            className="flex items-center gap-2 bg-purple-500"
          >
            <ArrowPathIcon className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Alert Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <Card>
          <CardBody className="text-center">
            <Typography variant="h4" className="font-bold text-blue-600">
              {alertStats.total}
            </Typography>
            <Typography variant="small" color="gray">
              Total Alerts
            </Typography>
          </CardBody>
        </Card>
        
        <Card>
          <CardBody className="text-center">
            <Typography variant="h4" className="font-bold text-red-600">
              {alertStats.critical}
            </Typography>
            <Typography variant="small" color="gray">
              Critical Alerts
            </Typography>
          </CardBody>
        </Card>
        
        <Card>
          <CardBody className="text-center">
            <Typography variant="h4" className="font-bold text-orange-600">
              {alertStats.bySeverity.high || 0}
            </Typography>
            <Typography variant="small" color="gray">
              High Priority
            </Typography>
          </CardBody>
        </Card>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert color="red" className="mb-4">
          <div className="flex items-center justify-between">
            <span>{error}</span>
            <Button size="sm" onClick={() => setError("")}>
              <XMarkIcon className="w-4 h-4" />
            </Button>
          </div>
        </Alert>
      )}

      {/* Alert Tabs */}
      <Card>
        <CardBody>
          <Tabs value={activeTab} className="w-full">
            <TabsHeader
              className="rounded-none border-b border-blue-gray-50 bg-transparent p-0"
              indicatorProps={{
                className: "bg-transparent border-b-2 border-blue-500 shadow-none rounded-none",
              }}
            >
              {Object.entries(alertCategories).map(([key, label]) => (
                <Tab 
                  key={key} 
                  value={key}
                  onClick={() => handleTabChange(key)}
                  className={`${
                    activeTab === key 
                      ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50' 
                      : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
                  } py-3 px-4 font-medium transition-all duration-200 cursor-pointer relative`}
                >
                  <div className="flex items-center gap-2">
                    <span>{label}</span>
                    {alertCounts[key] > 0 && (
                      <Chip
                        size="sm"
                        value={alertCounts[key]}
                        className={`${
                          activeTab === key 
                            ? 'bg-blue-500 text-white' 
                            : 'bg-red-500 text-white'
                        } min-w-[20px] h-5 text-xs`}
                      />
                    )}
                  </div>
                </Tab>
              ))}
            </TabsHeader>
          </Tabs>
          
          {/* Tab Content Info */}
          <div className="mt-4 p-3 bg-gray-50 rounded-lg">
            <Typography variant="small" color="gray">
              {activeTab === 'all' 
                ? `Showing all ${filteredAlerts.length} alerts across all categories`
                : `Showing ${filteredAlerts.length} ${alertCategories[activeTab].toLowerCase()}`
              }
            </Typography>
          </div>
        </CardBody>
      </Card>

      {/* Filters */}
      <Card>
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Input
              label="Search alerts"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              icon={<FunnelIcon className="w-4 h-4" />}
            />
            
            <Select
              label="Severity"
              value={severityFilter}
              onChange={(value) => setSeverityFilter(value)}
            >
              <Option value="all">All Severities</Option>
              {Object.entries(SEVERITY_LEVELS).map(([key, level]) => (
                <Option key={key} value={key}>{level.label}</Option>
              ))}
            </Select>
            
            <Select
              label="Status"
              value={statusFilter}
              onChange={(value) => setStatusFilter(value)}
            >
              <Option value="all">All Status</Option>
              <Option value="active">Active</Option>
              <Option value="critical">Critical</Option>
              <Option value="resolved">Resolved</Option>
            </Select>
            
            <Button
              variant="outlined"
              onClick={() => {
                setSearchTerm("");
                setSeverityFilter("all");
                setStatusFilter("all");
              }}
              className="flex items-center gap-2"
            >
              <XMarkIcon className="w-4 h-4" />
              Clear Filters
            </Button>
          </div>
        </CardBody>
      </Card>

      {/* Alerts List */}
      <div className="space-y-4">
        {filteredAlerts.length === 0 ? (
          <Card>
            <CardBody className="text-center py-12">
              <BellIcon className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <Typography variant="h6" color="gray">
                {error ? 'Unable to load alerts' : 
                  activeTab === 'all' ? 'No alerts found' : `No ${alertCategories[activeTab].toLowerCase()} found`
                }
              </Typography>
              <Typography variant="small" color="gray">
                {error ? error : 
                  activeTab === 'all' 
                    ? searchTerm || severityFilter !== 'all' || statusFilter !== 'all'
                      ? "Try adjusting your search filters"
                      : "All your vehicles are operating normally"
                    : searchTerm || severityFilter !== 'all' || statusFilter !== 'all'
                      ? `No ${alertCategories[activeTab].toLowerCase()} match your current filters`
                      : `No ${alertCategories[activeTab].toLowerCase()} at this time`
                }
              </Typography>
              {(searchTerm || severityFilter !== 'all' || statusFilter !== 'all') && (
                <Button
                  size="sm"
                  variant="outlined"
                  onClick={() => {
                    setSearchTerm("");
                    setSeverityFilter("all");
                    setStatusFilter("all");
                  }}
                  className="mt-4"
                >
                  Clear Filters
                </Button>
              )}
              {error && (
                <Button
                  size="sm"
                  onClick={() => {
                    setError("");
                    fetchVehicles();
                  }}
                  className="mt-4 bg-blue-500"
                >
                  <ArrowPathIcon className="w-4 h-4 mr-2" />
                  Retry
                </Button>
              )}
            </CardBody>
          </Card>
        ) : (
          filteredAlerts.map((alert) => {
            const AlertIcon = getAlertIcon(alert.type);
            const severityInfo = alert.severity ? SEVERITY_LEVELS[alert.severity] : null;
            
            return (
              <Card key={alert.id} className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardBody onClick={() => handleAlertClick(alert)}>
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4 flex-1">
                      <div className={`p-2 rounded-lg ${severityInfo ? `bg-${severityInfo.color}-100` : 'bg-gray-100'}`}>
                        <AlertIcon className={`w-6 h-6 ${severityInfo ? `text-${severityInfo.color}-600` : 'text-gray-600'}`} />
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Typography variant="h6" className="font-semibold">
                            {alert.title}
                          </Typography>
                          {/* Only show severity chip for alerts that have severity */}
                          {severityInfo && (
                            <Chip
                              size="sm"
                              value={severityInfo.label}
                              color={severityInfo.color}
                            />
                          )}
                          {/* Show completion status for completed geofence alerts */}
                          {alert.isCompleted && (
                            <Chip
                              size="sm"
                              value="Completed"
                              color="green"
                              variant="outlined"
                            />
                          )}
                          <Chip
                            size="sm"
                            variant="outlined"
                            value={alert.vehicleNumber}
                            className="bg-blue-50 text-blue-700"
                          />
                          <Chip
                            size="sm"
                            variant="outlined"
                            value={alertCategories[alert.type]}
                            className="bg-purple-50 text-purple-700 border-purple-200"
                          />
                        </div>
                        
                        <Typography variant="small" color="gray" className="mb-2">
                          {alert.description}
                        </Typography>
                        
                        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                          <div className="flex items-center gap-1">
                            <ClockIcon className="w-4 h-4" />
                            <span>Duration: {formatDuration(alert.duration)}</span>
                          </div>
                          
                          <div className="flex items-center gap-1">
                            <MapPinIcon className="w-4 h-4" />
                            <span>{alert.location}</span>
                          </div>
                          
                          <span className="text-xs">
                            Started: {alert.startTime.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <IconButton
                        size="sm"
                        variant="outlined"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAlertClick(alert);
                        }}
                      >
                        <InformationCircleIcon className="w-4 h-4" />
                      </IconButton>
                      
                      <IconButton
                        size="sm"
                        variant="outlined"
                        color="red"
                        onClick={(e) => {
                          e.stopPropagation();
                          dismissAlert(alert.id);
                        }}
                      >
                        <XMarkIcon className="w-4 h-4" />
                      </IconButton>
                    </div>
                  </div>
                </CardBody>
              </Card>
            );
          })
        )}
      </div>

      {/* Alert Details Dialog */}
      <Dialog
        open={showDetailDialog}
        handler={() => setShowDetailDialog(false)}
        size="lg"
      >
        <DialogHeader className="flex items-center gap-2">
          {selectedAlert && (
            <>
              {React.createElement(getAlertIcon(selectedAlert.type), {
                className: `w-6 h-6 ${selectedAlert.severity ? `text-${SEVERITY_LEVELS[selectedAlert.severity].color}-600` : 'text-gray-600'}`
              })}
              Alert Details - {selectedAlert.title}
            </>
          )}
        </DialogHeader>
        
        <DialogBody divider>
          {selectedAlert && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Typography variant="small" color="gray" className="mb-1">
                    Vehicle Number
                  </Typography>
                  <Typography className="font-semibold">
                    {selectedAlert.vehicleNumber}
                  </Typography>
                </div>
                
                <div>
                  <Typography variant="small" color="gray" className="mb-1">
                    Alert Type
                  </Typography>
                  <Typography className="font-semibold capitalize">
                    {selectedAlert.type}
                  </Typography>
                </div>
                
                <div>
                  <Typography variant="small" color="gray" className="mb-1">
                    Severity
                  </Typography>
                  {selectedAlert.severity ? (
                    <Chip
                      value={SEVERITY_LEVELS[selectedAlert.severity].label}
                      color={SEVERITY_LEVELS[selectedAlert.severity].color}
                    />
                  ) : (
                    <Typography className="font-semibold text-gray-600">
                      {selectedAlert.isCompleted ? 'Completed Event' : 'No Severity'}
                    </Typography>
                  )}
                </div>
                
                <div>
                  <Typography variant="small" color="gray" className="mb-1">
                    Duration
                  </Typography>
                  <Typography className="font-semibold">
                    {formatDuration(selectedAlert.duration)}
                  </Typography>
                </div>
                
                <div>
                  <Typography variant="small" color="gray" className="mb-1">
                    Start Time
                  </Typography>
                  <Typography className="font-semibold">
                    {selectedAlert.startTime.toLocaleString()}
                  </Typography>
                </div>
                
                {selectedAlert.endTime && (
                  <div>
                    <Typography variant="small" color="gray" className="mb-1">
                      End Time
                    </Typography>
                    <Typography className="font-semibold">
                      {selectedAlert.endTime.toLocaleString()}
                    </Typography>
                  </div>
                )}
                
                <div>
                  <Typography variant="small" color="gray" className="mb-1">
                    Location
                  </Typography>
                  <Typography className="font-semibold">
                    {selectedAlert.location}
                  </Typography>
                </div>
              </div>
              
              <div>
                <Typography variant="small" color="gray" className="mb-1">
                  Description
                </Typography>
                <Typography>
                  {selectedAlert.description}
                </Typography>
              </div>
              
              {/* Additional metadata based on alert type */}
              {selectedAlert.metadata && (
                <div>
                  <Typography variant="small" color="gray" className="mb-2">
                    Additional Information
                  </Typography>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    {Object.entries(selectedAlert.metadata).map(([key, value]) => (
                      <div key={key} className="flex justify-between py-1">
                        <Typography variant="small" className="capitalize">
                          {key.replace(/([A-Z])/g, ' $1').toLowerCase()}:
                        </Typography>
                        <Typography variant="small" className="font-semibold">
                          {typeof value === 'object' ? JSON.stringify(value) : value}
                        </Typography>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogBody>
        
        <DialogFooter>
          <Button
            variant="outlined"
            onClick={() => setShowDetailDialog(false)}
            className="mr-2"
          >
            Close
          </Button>
          <Button
            color="red"
            onClick={() => {
              if (selectedAlert) {
                dismissAlert(selectedAlert.id);
                setShowDetailDialog(false);
              }
            }}
          >
            Dismiss Alert
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
};

export default Alerts;

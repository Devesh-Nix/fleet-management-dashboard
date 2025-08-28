import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Card,
  CardBody,
  Typography,
  Alert,
  Chip,
  IconButton,
  Input,
  Select,
  Option,
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
} from "@material-tailwind/react";
import Button from '../components/common/Button';
import CreateAlert from './Alerts/CreateAlert';
import ViewAlerts from './Alerts/ViewAlerts';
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
  TruckIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/outline";
import { vehicleAPI, enhancedGeofenceAPI, API_BASE_URL } from '../services/api';

import { API_BASE_URL } from '../../services/api';

const Alerts = () => {
  const { t } = useTranslation();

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
  const [showCreateAlertDialog, setShowCreateAlertDialog] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [currentView, setCurrentView] = useState('alerts'); // 'alerts' or 'viewAlerts'
  const [viewAlertsKey, setViewAlertsKey] = useState(0); // Force remount of ViewAlerts

  // Alert types
  const ALERT_TYPES = {
    GEOFENCE: 'geofence_entry_exit',
    STOPPAGE: 'unscheduled_stoppage',
    IDLING: 'idling',
    GPS: 'gps_disconnect',
    TRIP_ALERT: 'trip_alert',
    TRIP_DELAY: 'trip_delay'
  };

  // Alert categories
  const alertCategories = {
    all: t('alerts.categories.all'),
    [ALERT_TYPES.GEOFENCE]: t('alerts.categories.geofence'),
    [ALERT_TYPES.STOPPAGE]: t('alerts.categories.stoppage'), 
    [ALERT_TYPES.IDLING]: t('alerts.categories.idling'),
    [ALERT_TYPES.GPS]: t('alerts.categories.gps'),
    [ALERT_TYPES.TRIP_ALERT]: t('alerts.categories.tripAlert'),
    [ALERT_TYPES.TRIP_DELAY]: t('alerts.categories.tripDelay')
  };

  // Severity levels
  const SEVERITY_LEVELS = {
    critical: { color: "red", label: t('alerts.severity.critical'), threshold: 240 }, // 4+ hours
    high: { color: "orange", label: t('alerts.severity.high'), threshold: 120 }, // 2+ hours
    medium: { color: "amber", label: t('alerts.severity.medium'), threshold: 60 }, // 1+ hours
    low: { color: "green", label: t('alerts.severity.low'), threshold: 0 }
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

  // Get user-defined alert rules from localStorage
  const getUserAlertRules = () => {
    try {
      return JSON.parse(localStorage.getItem('alertRules') || '[]')
    } catch (error) {
      console.error('Error loading alert rules:', error)
      return []
    }
  }

  // Fetch trips data for trip-related alerts
  const fetchTripsData = useCallback(async () => {
    try {
      const accountId = getAccountId();
      const token = getAuthToken();
      
      if (!accountId || !token) {
        console.warn('⚠️ Missing authentication for trips data');
        return [];
      }

      console.log('🚚 Fetching trips data for alert analysis...');
      
      const response = await fetch(`${API_BASE_URL}/accounts/${accountId}/trips`, {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('📊 Trips data fetched:', data);
      
      return Array.isArray(data.trips) ? data.trips : data.data || [];
    } catch (error) {
      console.error('❌ Error fetching trips data:', error);
      return [];
    }
  }, []);

  // Calculate trip status and delays
  const calculateTripStatus = (trip) => {
    const now = new Date();
    const scheduledDeparture = new Date(trip.departure_datetime);
    const scheduledArrival = new Date(scheduledDeparture.getTime() + (trip.estimatedTripDuration * 60000));
    
    let status = {
      isDelayed: false,
      delayMinutes: 0,
      delayType: null,
      phase: 'scheduled'
    };

    if (trip.status === 'Scheduled') {
      // Check if departure is delayed
      if (now > scheduledDeparture && !trip.actualStartTime) {
        status.isDelayed = true;
        status.delayMinutes = Math.floor((now - scheduledDeparture) / (1000 * 60));
        status.delayType = 'departure';
        status.phase = 'departure_delayed';
      }
    } else if (trip.status === 'In Progress') {
      status.phase = 'in_progress';
      
      // Check if trip started late
      if (trip.actualStartTime) {
        const actualStart = new Date(trip.actualStartTime);
        const departureDelay = Math.floor((actualStart - scheduledDeparture) / (1000 * 60));
        
        if (departureDelay > 0) {
          status.isDelayed = true;
          status.delayMinutes = departureDelay;
          status.delayType = 'departure';
        }
      }
      
      // Check if trip is taking longer than expected (arrival delay)
      const expectedArrivalWithDepartureDelay = new Date(scheduledArrival.getTime() + (status.delayMinutes * 60000));
      if (now > expectedArrivalWithDepartureDelay) {
        const totalDelay = Math.floor((now - scheduledArrival) / (1000 * 60));
        if (totalDelay > status.delayMinutes) {
          status.isDelayed = true;
          status.delayMinutes = totalDelay;
          status.delayType = 'arrival';
          status.phase = 'arrival_delayed';
        }
      }
    } else if (trip.status === 'Completed') {
      status.phase = 'completed';
      
      if (trip.actualEndTime) {
        const actualEnd = new Date(trip.actualEndTime);
        const arrivalDelay = Math.floor((actualEnd - scheduledArrival) / (1000 * 60));
        
        if (arrivalDelay > 0) {
          status.isDelayed = true;
          status.delayMinutes = arrivalDelay;
          status.delayType = 'arrival';
        }
      }
    }

    return status;
  };

  // Generate alerts based on user-defined rules
  const generateAlertsFromVehicles = useCallback(async (vehiclesData) => {
    if (!vehiclesData || vehiclesData.length === 0) {
      console.log('⚠️ No vehicles to generate alerts from');
      return [];
    }

    const generatedAlerts = [];
    const now = new Date();
    const userAlertRules = getUserAlertRules();

    // Only proceed if there are user-defined rules
    if (userAlertRules.length === 0) {
      console.log('ℹ️ No user-defined alert rules found. No alerts will be generated.');
      return [];
    }

    // Fetch trips data for trip-related alerts
    const tripsData = await fetchTripsData();
    console.log(`🚚 Fetched ${tripsData.length} trips for analysis`);

    console.log(`🔍 Analyzing ${vehiclesData.length} vehicles for alert conditions...`);
    console.log(`📋 Found ${userAlertRules.length} user-defined alert rules`);

    vehiclesData.forEach((vehicle) => {
      if (!vehicle.vehicleNumber) return;

      const status = (vehicle.status || '').toLowerCase();
      const lastUpdate = vehicle.lastUpdate ? new Date(vehicle.lastUpdate) : new Date(now - Math.random() * 4 * 60 * 60 * 1000);
      const durationMinutes = getTimeDifferenceInMinutes(lastUpdate, now);

      console.log(`🚛 ${vehicle.vehicleNumber}: status="${status}", speed="${vehicle.speed}", ignition="${vehicle.ignition}", last_update=${lastUpdate.toLocaleString()}, duration=${durationMinutes.toFixed(1)}min`);

      // Check user-defined alert rules only
      userAlertRules.forEach(rule => {
        if (!rule.isActive) return;

        // Check if this rule applies to this vehicle
        const appliesToVehicle = rule.isAllVehicles || rule.vehicleNumber === vehicle.vehicleNumber;
        if (!appliesToVehicle) return;

        let shouldTriggerAlert = false;
        let alertTitle = '';
        let alertDescription = '';

        switch (rule.alertType) {
          case 'idling':
            // Check for various idle patterns and conditions
            const idlePatterns = [
              'idle', 'idling', 'engine on', 'stationary', 'stopped with engine on', 'parking', 'park', 'halt', 'waiting'
            ];
            const statusContainsIdlePattern = idlePatterns.some(pattern => status.includes(pattern));
            const isVehicleStationary = vehicle.speed === 0 || vehicle.speed === '0' || vehicle.speed === '0 km/h';
            const hasIgnitionOn = vehicle.ignition === 'on' || vehicle.ignition === 'On' || vehicle.ignition === true || vehicle.ignition === 1;
            const isLowSpeed = vehicle.speed && parseFloat(vehicle.speed.toString().replace(/[^\d.]/g, '')) <= 2;
            
            const isIdling = statusContainsIdlePattern || 
                            (isVehicleStationary && hasIgnitionOn && durationMinutes > rule.thresholdTime) ||
                            (isLowSpeed && hasIgnitionOn && durationMinutes > rule.thresholdTime) ||
                            (status.includes('stopped') && hasIgnitionOn && durationMinutes > rule.thresholdTime);

            if (isIdling && durationMinutes >= rule.thresholdTime) {
              shouldTriggerAlert = true;
              alertTitle = `Excessive Idling Alert (${rule.thresholdTime}min rule)`;
              alertDescription = `Vehicle ${vehicle.vehicleNumber} has been idling for ${formatDuration(durationMinutes)} (exceeds ${rule.thresholdTime}min threshold)`;
            }
            break;

          case 'unscheduled_stoppage':
            const stoppagePatterns = ['stopped', 'parked', 'halted', 'stationary'];
            const isStopped = stoppagePatterns.some(pattern => status.includes(pattern));
            const isLikelyScheduled = status.includes('scheduled') || status.includes('depot') || status.includes('terminal') || status.includes('hub');
            
            if (isStopped && !isLikelyScheduled && durationMinutes >= rule.thresholdTime) {
              shouldTriggerAlert = true;
              alertTitle = `Unscheduled Stoppage Alert (${rule.thresholdTime}min rule)`;
              alertDescription = `Vehicle ${vehicle.vehicleNumber} has stopped unexpectedly for ${formatDuration(durationMinutes)} (exceeds ${rule.thresholdTime}min threshold)`;
            }
            break;

          case 'gps_disconnect':
            const gpsIssuePatterns = ['no data since', 'communication lost', 'gps not found', 'device offline', 'signal lost'];
            const hasGpsIssue = gpsIssuePatterns.some(pattern => status.includes(pattern)) || 
                               durationMinutes >= rule.thresholdTime || 
                               !vehicle.latitude || !vehicle.longitude;

            if (hasGpsIssue && durationMinutes >= rule.thresholdTime) {
              shouldTriggerAlert = true;
              alertTitle = `GPS Disconnection Alert (${rule.thresholdTime}min rule)`;
              alertDescription = `Vehicle ${vehicle.vehicleNumber} has lost GPS connection for ${formatDuration(durationMinutes)} (exceeds ${rule.thresholdTime}min threshold)`;
            }
            break;

          case 'geofence_entry_exit':
            // This would require geofence data - for now, we'll create a placeholder
            // You would need to implement actual geofence checking logic here
            console.log(`📍 Geofence rule for ${vehicle.vehicleNumber} - would need geofence data to implement`);
            break;

          case 'trip_alert':
          case 'trip_delay':
            // Find trips for this vehicle
            const vehicleTrips = tripsData.filter(trip => 
              trip.vehicle?.number === vehicle.vehicleNumber || 
              trip.vehicle?.vehicleNumber === vehicle.vehicleNumber
            );
            
            console.log(`🚚 Found ${vehicleTrips.length} trips for vehicle ${vehicle.vehicleNumber}`);
            
            vehicleTrips.forEach(trip => {
              const tripStatus = calculateTripStatus(trip);
              console.log(`🔍 Trip ${trip._id} status:`, tripStatus);
              
              // Check if trip alert should be triggered based on rule type
              let shouldTriggerTripAlert = false;
              let tripAlertTitle = '';
              let tripAlertDescription = '';
              
              if (rule.alertType === 'trip_delay') {
                // Trip delay alert - trigger when trip is delayed beyond threshold
                if (tripStatus.isDelayed && tripStatus.delayMinutes >= rule.thresholdTime) {
                  shouldTriggerTripAlert = true;
                  tripAlertTitle = `Trip Delay Alert (${rule.thresholdTime}min rule)`;
                  tripAlertDescription = `Trip for vehicle ${vehicle.vehicleNumber} is delayed by ${tripStatus.delayMinutes} minutes (${tripStatus.delayType} delay) - exceeds ${rule.thresholdTime}min threshold`;
                }
              } else if (rule.alertType === 'trip_alert') {
                // General trip alert - can be for various trip issues
                const isOverdue = tripStatus.phase === 'departure_delayed' || tripStatus.phase === 'arrival_delayed';
                const isLongOverdue = tripStatus.delayMinutes >= rule.thresholdTime;
                
                if (isOverdue && isLongOverdue) {
                  shouldTriggerTripAlert = true;
                  tripAlertTitle = `Trip Alert (${rule.thresholdTime}min rule)`;
                  
                  if (tripStatus.phase === 'departure_delayed') {
                    tripAlertDescription = `Vehicle ${vehicle.vehicleNumber} has not departed as scheduled - ${tripStatus.delayMinutes} minutes overdue (exceeds ${rule.thresholdTime}min threshold)`;
                  } else if (tripStatus.phase === 'arrival_delayed') {
                    tripAlertDescription = `Trip for vehicle ${vehicle.vehicleNumber} is running behind schedule - ${tripStatus.delayMinutes} minutes delayed (exceeds ${rule.thresholdTime}min threshold)`;
                  }
                }
              }
              
              if (shouldTriggerTripAlert) {
                // Create unique ID for trip alert to avoid duplicates
                const tripAlertId = `${rule.alertType}_${vehicle.vehicleNumber}_${trip._id}_${rule.id}`;
                const hasExistingTripAlert = generatedAlerts.some(alert => alert.id === tripAlertId);
                
                if (!hasExistingTripAlert) {
                  console.log(`� Creating trip alert for ${vehicle.vehicleNumber} - Trip: ${trip._id}`);
                  
                  // Calculate potential cost impact of delays
                  const estimatedCostImpact = tripStatus.delayMinutes * 50; // ₹50 per minute delay
                  
                  const tripMetadata = {
                    ruleId: rule.id,
                    thresholdTime: `${rule.thresholdTime} minutes`,
                    actualDelay: `${tripStatus.delayMinutes} minutes`,
                    delayType: tripStatus.delayType,
                    tripPhase: tripStatus.phase,
                    tripId: trip._id,
                    source: trip.source?.name || 'Unknown',
                    destination: trip.destination?.name || 'Unknown',
                    scheduledDeparture: trip.departure_datetime,
                    actualDeparture: trip.actualStartTime || 'Not started',
                    tripStatus: trip.status,
                    estimatedCostImpact: `₹${estimatedCostImpact}`,
                    delayReason: trip.delayReason || 'Unknown',
                    driverName: trip.driver?.name || 'Unknown',
                    ruleCreatedAt: rule.createdAt,
                    alertSource: 'user_defined_rule'
                  };
                  
                  generatedAlerts.push({
                    id: tripAlertId,
                    type: rule.alertType,
                    vehicleNumber: vehicle.vehicleNumber,
                    title: tripAlertTitle,
                    description: tripAlertDescription,
                    severity: calculateSeverity(tripStatus.delayMinutes),
                    startTime: new Date(trip.departure_datetime),
                    duration: tripStatus.delayMinutes,
                    location: `${trip.source?.name || 'Unknown'} → ${trip.destination?.name || 'Unknown'}`,
                    status: 'active',
                    metadata: tripMetadata,
                    isUserDefinedRule: true,
                    isTripAlert: true
                  });
                }
              }
            });
            break;
        }

        if (shouldTriggerAlert) {
          // Check if we already have an alert for this vehicle and rule to avoid duplicates
          const existingAlertId = `${rule.alertType}_${vehicle.vehicleNumber}_${rule.id}`;
          const hasExistingAlert = generatedAlerts.some(alert => alert.id === existingAlertId);
          
          if (!hasExistingAlert) {
            console.log(`🚨 Creating user-defined alert for ${vehicle.vehicleNumber} - ${rule.alertType}`);
            
            // Calculate environmental impact for idling
            let metadata = {
              ruleId: rule.id,
              thresholdTime: `${rule.thresholdTime} minutes`,
              actualDuration: `${durationMinutes.toFixed(1)} minutes`,
              ruleCreatedAt: rule.createdAt,
              source: 'user_defined_rule'
            };

            if (rule.alertType === 'idling') {
              const fuelWastedLiters = Math.round(durationMinutes * 0.5);
              const co2EmissionsKg = Math.round(durationMinutes * 2.3);
              const estimatedCost = fuelWastedLiters * 100;
              
              metadata = {
                ...metadata,
                fuelWasted: `${fuelWastedLiters}L`,
                co2Emissions: `${co2EmissionsKg}kg`,
                estimatedCost: `₹${estimatedCost}`,
                engineStatus: vehicle.ignition || 'Unknown'
              };
            }

            generatedAlerts.push({
              id: existingAlertId,
              type: rule.alertType,
              vehicleNumber: vehicle.vehicleNumber,
              title: alertTitle,
              description: alertDescription,
              severity: calculateSeverity(durationMinutes),
              startTime: lastUpdate,
              duration: durationMinutes,
              location: vehicle.lastKnownLocation || 'Unknown Location',
              status: 'active',
              metadata: metadata,
              isUserDefinedRule: true
            });
          }
        }
      });
    });

    console.log(`✅ Generated ${generatedAlerts.length} alerts from user-defined rules only`);
    return generatedAlerts;
  }, []);

  // Generate geofence alerts based only on user-defined rules
  const fetchGeofenceAlerts = useCallback(async () => {
    console.log('� Geofence alerts now handled by user-defined rules only');
    
    // Geofence alerts are now generated only through user-defined rules in generateAlertsFromVehicles
    // This function returns empty array as geofence logic is integrated into the main alert generation
    return [];
  }, []);

  // Combine all alerts (now only user-defined rules)
  const fetchAllAlerts = useCallback(async () => {
    setLoading(true);
    setError("");
    
    try {
      console.log('🔄 Fetching all alerts from user-defined rules only...');
      
      // Generate alerts from vehicle status and trip data based on user-defined rules only
      const vehicleAlerts = await generateAlertsFromVehicles(vehicles);
      
      // Sort by priority
      const allAlerts = vehicleAlerts
        .sort((a, b) => {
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
      
      console.log(`✅ Total alerts loaded: ${allAlerts.length} (from user-defined rules only)`);
      console.log(`🚚 Trip alerts: ${allAlerts.filter(a => a.isTripAlert).length}`);
      
    } catch (err) {
      setError(err.message || 'Failed to fetch alerts');
      console.error('Error fetching alerts:', err);
    } finally {
      setLoading(false);
    }
  }, [vehicles, generateAlertsFromVehicles]);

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
      [ALERT_TYPES.TRIP_ALERT]: alerts.filter(a => a.type === ALERT_TYPES.TRIP_ALERT).length,
      [ALERT_TYPES.TRIP_DELAY]: alerts.filter(a => a.type === ALERT_TYPES.TRIP_DELAY).length,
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
      case ALERT_TYPES.TRIP_ALERT: return TruckIcon;
      case ALERT_TYPES.TRIP_DELAY: return ExclamationCircleIcon;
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
          <Typography>{t('alerts.loading')}</Typography>
          <Typography variant="small" color="gray" className="mt-1">
            {t('alerts.loadingSubtitle')}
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
      {/* Show ViewAlerts component if currentView is 'viewAlerts' */}
      {currentView === 'viewAlerts' && (
        <div>
          <div className="mb-6">
            <Button
              variant="outline"
              onClick={() => setCurrentView('alerts')}
              className="flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              {t('alerts.backToAlerts')}
            </Button>
          </div>
          <ViewAlerts key={viewAlertsKey} />
        </div>
      )}
      
      {/* Show main alerts view if currentView is 'alerts' */}
      {currentView === 'alerts' && (
        <>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <Typography variant="h4" className="font-bold">
                {t('alerts.title')}
              </Typography>
              {lastUpdate && (
                <Typography variant="small" color="gray" className="mt-1">
                  {t('alerts.lastUpdated', { time: lastUpdate.toLocaleTimeString() })}
                </Typography>
              )}
            </div>
        
        <div className="flex items-center gap-2">
          <Button
            size="md"
            variant="primary"
            onClick={() => setShowCreateAlertDialog(true)}
            className="flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            {t('alerts.createAlertButton')} 
          </Button>
          
          <Button
            size="md"
            variant="outline"
            onClick={() => {
              setCurrentView('viewAlerts');
              setViewAlertsKey(prev => prev + 1); // Force ViewAlerts to remount with fresh data
            }}
            className="flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            {t('alerts.viewAlertRules', { count: getUserAlertRules().filter(r => r.isActive).length })}
          </Button>
        </div>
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
          <div className="flex flex-wrap justify-center gap-2 p-2 bg-gray-50 rounded-lg overflow-x-auto">
            {Object.entries(alertCategories).map(([key, label]) => (
              <Button
                key={key}
                variant={activeTab === key ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => handleTabChange(key)}
                className="whitespace-nowrap flex-shrink-0"
              >
                <div className="flex items-center gap-2">
                  <span>{label}</span>
                  {alertCounts[key] > 0 && (
                    <span className={`
                      inline-flex items-center justify-center min-w-[20px] h-5 px-2 
                      text-xs font-medium rounded-full
                      ${activeTab === key 
                        ? 'bg-white/20 text-white' 
                        : 'bg-red-500 text-white'
                      }
                    `}>
                      {alertCounts[key]}
                    </span>
                  )}
                </div>
              </Button>
            ))}
          </div>
          
          {/* Tab Content Info */}
          <div className="mt-4 p-3 bg-gray-50 rounded-lg">
            <Typography variant="small" color="gray">
              {activeTab === 'all' 
                ? t('alerts.tabInfo.showingAll', { count: filteredAlerts.length })
                : t('alerts.tabInfo.showingCategory', { count: filteredAlerts.length, category: alertCategories[activeTab].toLowerCase() })
              }
            </Typography>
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
                {error ? t('alerts.emptyState.unableToLoad') : 
                  activeTab === 'all' ? t('alerts.emptyState.noAlerts') : t('alerts.emptyState.noAlertsForCategory', { category: alertCategories[activeTab].toLowerCase() })
                }
              </Typography>
              <Typography variant="small" color="gray">
                {error ? error : 
                  activeTab === 'all' 
                    ? searchTerm || severityFilter !== 'all' || statusFilter !== 'all'
                      ? t('alerts.emptyState.adjustFilters')
                      : t('alerts.emptyState.allNormal')
                    : searchTerm || severityFilter !== 'all' || statusFilter !== 'all'
                      ? t('alerts.emptyState.noMatchingFilters', { category: alertCategories[activeTab].toLowerCase() })
                      : t('alerts.emptyState.noAlertsForTime', { category: alertCategories[activeTab].toLowerCase() })
                }
              </Typography>
              {(searchTerm || severityFilter !== 'all' || statusFilter !== 'all') && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSearchTerm("");
                    setSeverityFilter("all");
                    setStatusFilter("all");
                  }}
                  className="mt-4"
                >
                  {t('alerts.filters.clearFilters')}
                </Button>
              )}
              {error && (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    setError("");
                    fetchVehicles();
                  }}
                  className="mt-4"
                >
                  <ArrowPathIcon className="w-4 h-4 mr-2" />
                  {t('alerts.emptyState.retry')}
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
                              value={t('alerts.status.completed')}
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
                            <span>{t('alerts.alertCard.duration', { duration: formatDuration(alert.duration) })}</span>
                          </div>
                          
                          <div className="flex items-center gap-1">
                            <MapPinIcon className="w-4 h-4" />
                            <span>{alert.location}</span>
                          </div>
                          
                          <span className="text-xs">
                            {t('alerts.alertCard.started', { time: alert.startTime.toLocaleString() })}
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
              {t('alerts.alertDialog.title', { title: selectedAlert.title })}
            </>
          )}
        </DialogHeader>
        
        <DialogBody divider>
          {selectedAlert && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Typography variant="small" color="gray" className="mb-1">
                    {t('alerts.alertDialog.vehicleNumber')}
                  </Typography>
                  <Typography className="font-semibold">
                    {selectedAlert.vehicleNumber}
                  </Typography>
                </div>
                
                <div>
                  <Typography variant="small" color="gray" className="mb-1">
                    {t('alerts.alertDialog.alertType')}
                  </Typography>
                  <Typography className="font-semibold capitalize">
                    {selectedAlert.type}
                  </Typography>
                </div>
                
                <div>
                  <Typography variant="small" color="gray" className="mb-1">
                    {t('alerts.alertDialog.severity')}
                  </Typography>
                  {selectedAlert.severity ? (
                    <Chip
                      value={SEVERITY_LEVELS[selectedAlert.severity].label}
                      color={SEVERITY_LEVELS[selectedAlert.severity].color}
                    />
                  ) : (
                    <Typography className="font-semibold text-gray-600">
                      {selectedAlert.isCompleted ? t('alerts.alertDialog.completedEvent') : t('alerts.alertDialog.noSeverity')}
                    </Typography>
                  )}
                </div>
                
                <div>
                  <Typography variant="small" color="gray" className="mb-1">
                    {t('alerts.alertDialog.duration')}
                  </Typography>
                  <Typography className="font-semibold">
                    {formatDuration(selectedAlert.duration)}
                  </Typography>
                </div>
                
                <div>
                  <Typography variant="small" color="gray" className="mb-1">
                    {t('alerts.alertDialog.startTime')}
                  </Typography>
                  <Typography className="font-semibold">
                    {selectedAlert.startTime.toLocaleString()}
                  </Typography>
                </div>
                
                {selectedAlert.endTime && (
                  <div>
                    <Typography variant="small" color="gray" className="mb-1">
                      {t('alerts.alertDialog.endTime')}
                    </Typography>
                    <Typography className="font-semibold">
                      {selectedAlert.endTime.toLocaleString()}
                    </Typography>
                  </div>
                )}
                
                <div>
                  <Typography variant="small" color="gray" className="mb-1">
                    {t('alerts.alertDialog.location')}
                  </Typography>
                  <Typography className="font-semibold">
                    {selectedAlert.location}
                  </Typography>
                </div>
              </div>
              
              <div>
                <Typography variant="small" color="gray" className="mb-1">
                  {t('alerts.alertDialog.description')}
                </Typography>
                <Typography>
                  {selectedAlert.description}
                </Typography>
              </div>
              
              {/* Additional metadata based on alert type */}
              {selectedAlert.metadata && (
                <div>
                  <Typography variant="small" color="gray" className="mb-2">
                    {t('alerts.alertDialog.additionalInfo')}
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
            variant="outline"
            onClick={() => setShowDetailDialog(false)}
            className="mr-2"
          >
            {t('alerts.alertDialog.close')}
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (selectedAlert) {
                dismissAlert(selectedAlert.id);
                setShowDetailDialog(false);
              }
            }}
          >
            {t('alerts.alertDialog.dismissAlert')}
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Create Alert Dialog */}
      <Dialog
        open={showCreateAlertDialog}
        handler={() => setShowCreateAlertDialog(false)}
        size="lg"
      >
        <DialogHeader className="flex items-center justify-between">
          <span>Create New Alert Rule</span>
          <IconButton
            variant="text"
            onClick={() => setShowCreateAlertDialog(false)}
          >
            <XMarkIcon className="w-5 h-5" />
          </IconButton>
        </DialogHeader>
        
        <DialogBody divider className="p-0">
          <CreateAlert onClose={() => setShowCreateAlertDialog(false)} />
        </DialogBody>
      </Dialog>
      </>
      )}
    </div>
  );
};

export default Alerts;

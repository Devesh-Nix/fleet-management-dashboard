import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import Button from '../../components/common/Button'
import { API_BASE_URL } from '../../services/api'

const CreateAlert = ({ onClose }) => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    alertType: '',
    vehicleNumber: '',
    isAllVehicles: false, // Track if "All Vehicles" is selected
    thresholdTime: '30', // Default threshold time in minutes
    // Add other form fields as needed
  })
  
  const [vehicles, setVehicles] = useState([])
  const [loadingVehicles, setLoadingVehicles] = useState(true)
  const [vehicleSearchTerm, setVehicleSearchTerm] = useState('')
  const [isVehicleDropdownOpen, setIsVehicleDropdownOpen] = useState(false)
  const [filteredVehicles, setFilteredVehicles] = useState([])

  const alertTypes = [
    { value: '', label: t('alerts.createAlert.selectAlertType') },
    { value: 'unscheduled_stoppage', label: t('alerts.createAlert.alertTypes.unscheduledStoppage') },
    { value: 'idling', label: t('alerts.createAlert.alertTypes.idling') },
    { value: 'geofence_entry_exit', label: t('alerts.createAlert.alertTypes.geofenceEntryExit') },
    { value: 'gps_disconnect', label: t('alerts.createAlert.alertTypes.gpsDisconnect') },
    { value: 'trip_alert', label: t('alerts.createAlert.alertTypes.tripAlert') },
    { value: 'trip_delay', label: t('alerts.createAlert.alertTypes.tripDelay') },
  ]

  const alertTypeLabels = {
    'unscheduled_stoppage': t('alerts.createAlert.alertTypes.unscheduledStoppage'),
    'idling': t('alerts.createAlert.alertTypes.idling'),
    'geofence_entry_exit': t('alerts.createAlert.alertTypes.geofenceEntryExit'),
    'gps_disconnect': t('alerts.createAlert.alertTypes.gpsDisconnect'),
    'trip_alert': t('alerts.createAlert.alertTypes.tripAlert'),
    'trip_delay': t('alerts.createAlert.alertTypes.tripDelay'),
  }

  const thresholdTimeOptions = [
    { value: '15', label: t('alerts.createAlert.thresholdOptions.15min') },
    { value: '30', label: t('alerts.createAlert.thresholdOptions.30min') },
    { value: '45', label: t('alerts.createAlert.thresholdOptions.45min') },
    { value: '60', label: t('alerts.createAlert.thresholdOptions.1hour') },
    { value: '90', label: t('alerts.createAlert.thresholdOptions.1.5hours') },
    { value: '120', label: t('alerts.createAlert.thresholdOptions.2hours') },
  ]

  // Alert types that require threshold time selection
  const alertTypesRequiringThreshold = [
    'unscheduled_stoppage',
    'idling', 
    'geofence_entry_exit',
    'gps_disconnect'
  ]

  // Check if current alert type requires threshold
  const requiresThreshold = alertTypesRequiringThreshold.includes(formData.alertType)

  // Fetch vehicles using the same logic as DashboardMain
  useEffect(() => {
    async function fetchVehicles() {
      try {
        const token = localStorage.getItem("authToken")
        const accountID = localStorage.getItem("accountId")
        
        if (!token || !accountID) {
          console.warn("Missing authentication credentials")
          setLoadingVehicles(false)
          return
        }

        // 1. First, trigger the fetch-live-locations endpoint to update live locations in the DB
        await fetch(`${API_BASE_URL}/accounts/${accountID}/fetch-live-locations`, {
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
          },
          credentials: "include",
        })

        // 2. Now, get the updated live location data
        const liveLocationResponse = await fetch(`${API_BASE_URL}/accounts/${accountID}/live-locations`, {
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
          },
          credentials: "include",
        })
        
        if (!liveLocationResponse.ok) throw new Error("Failed to fetch vehicle data")
        const liveLocationData = await liveLocationResponse.json()
        
        // Extract vehicles array
        const vehiclesArray = Array.isArray(liveLocationData.locations) ? liveLocationData.locations : []
        setVehicles(vehiclesArray)
        setFilteredVehicles(vehiclesArray)
        
      } catch (err) {
        console.error("Error fetching vehicles:", err)
      } finally {
        setLoadingVehicles(false)
      }
    }
    
    fetchVehicles()
  }, [])

  // Filter vehicles based on search term
  useEffect(() => {
    if (!vehicleSearchTerm) {
      setFilteredVehicles(vehicles)
    } else {
      const filtered = vehicles.filter(vehicle =>
        vehicle.vehicleNumber.toLowerCase().includes(vehicleSearchTerm.toLowerCase())
      )
      setFilteredVehicles(filtered)
    }
  }, [vehicleSearchTerm, vehicles])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    console.log(`Form field changed: ${name} = ${value}`)
    setFormData(prev => {
      const updated = {
        ...prev,
        [name]: value
      }
      console.log('Updated form data:', updated)
      return updated
    })
  }

  const handleVehicleSearchChange = (e) => {
    const searchValue = e.target.value
    setVehicleSearchTerm(searchValue)
    setIsVehicleDropdownOpen(true)
    
    // Reset isAllVehicles if user starts typing and it's not "All Vehicles"
    if (formData.isAllVehicles && searchValue !== 'All Vehicles') {
      setFormData(prev => ({
        ...prev,
        isAllVehicles: false,
        vehicleNumber: ''
      }))
    }
  }

  const handleVehicleSelect = (vehicleNumber) => {
    console.log('Vehicle selected:', vehicleNumber)
    if (vehicleNumber === 'ALL_VEHICLES') {
      // Select all vehicles
      setFormData(prev => {
        const updated = {
          ...prev,
          vehicleNumber: 'ALL_VEHICLES',
          isAllVehicles: true
        }
        console.log('All vehicles selected, form data:', updated)
        return updated
      })
      setVehicleSearchTerm('All Vehicles')
    } else {
      // Select specific vehicle
      setFormData(prev => {
        const updated = {
          ...prev,
          vehicleNumber: vehicleNumber,
          isAllVehicles: false
        }
        console.log('Specific vehicle selected, form data:', updated)
        return updated
      })
      setVehicleSearchTerm(vehicleNumber)
    }
    setIsVehicleDropdownOpen(false)
  }

  const handleVehicleInputFocus = () => {
    setIsVehicleDropdownOpen(true)
  }

  const handleVehicleInputBlur = () => {
    // Delay hiding to allow click on dropdown items
    setTimeout(() => {
      setIsVehicleDropdownOpen(false)
    }, 200)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    console.log('Form submitted:', formData)
    
    // Validate required fields
    if (!formData.alertType) {
      alert(t('alerts.createAlert.validation.selectAlertType'))
      return
    }
    
    if (!formData.isAllVehicles && !formData.vehicleNumber) {
      alert('Please select a vehicle or choose "All Vehicles"')
      return
    }
    
    if (!formData.thresholdTime || parseInt(formData.thresholdTime) <= 0) {
      alert('Please enter a valid threshold time')
      return
    }
    
    try {
      // Create the alert rule
      const alertRule = {
        id: `alert_rule_${Date.now()}`,
        alertType: formData.alertType,
        vehicleNumber: formData.vehicleNumber,
        isAllVehicles: formData.isAllVehicles,
        thresholdTime: parseInt(formData.thresholdTime),
        createdAt: new Date().toISOString(),
        isActive: true,
        createdBy: localStorage.getItem('accountId')
      }

      // Store the alert rule in localStorage (you can replace this with API call)
      const existingRules = JSON.parse(localStorage.getItem('alertRules') || '[]')
      const updatedRules = [...existingRules, alertRule]
      localStorage.setItem('alertRules', JSON.stringify(updatedRules))
      
      console.log('Alert rule created successfully:', alertRule)
      console.log('Total alert rules now:', updatedRules.length)
      
      // Show success message (you can add a toast notification here)
      alert(`Alert rule created successfully! 
Type: ${alertTypeLabels[formData.alertType] || formData.alertType}
Vehicle: ${formData.isAllVehicles ? 'All Vehicles' : formData.vehicleNumber}
Threshold: ${formData.thresholdTime} minutes`)
      
    } catch (error) {
      console.error('Error creating alert rule:', error)
      alert('Failed to create alert rule. Please try again.')
      return
    }
    
    // Close the dialog after successful submission
    if (onClose) {
      onClose()
    }
  }

  const handleCancel = () => {
    // Reset form and close dialog
    setFormData({
      alertType: '',
      vehicleNumber: '',
      isAllVehicles: false,
      thresholdTime: '30',
    })
    setVehicleSearchTerm('')
    setIsVehicleDropdownOpen(false)
    if (onClose) {
      onClose()
    }
  }

  return (
    <div className="p-4 sm:p-6">      
      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
        {/* Alert Type */}
        <div>
          <label htmlFor="alertType" className="block text-sm font-medium text-gray-700 mb-2">
            {t('alerts.createAlert.alertType')} *
          </label>
          <select
            id="alertType"
            name="alertType"
            value={formData.alertType}
            onChange={handleInputChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
            required
          >
            {alertTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>

        {/* Vehicle Number - Searchable */}

        <div className="relative">
          <label htmlFor="vehicleNumber" className="block text-sm font-medium text-gray-700 mb-2">
            {t('alerts.createAlert.vehicleNumber')} *
          </label>
          <div className="relative">
            <input
              type="text"
              id="vehicleNumber"
              name="vehicleNumber"
              value={vehicleSearchTerm}
              onChange={handleVehicleSearchChange}
              onFocus={handleVehicleInputFocus}
              onBlur={handleVehicleInputBlur}
              placeholder={loadingVehicles ? t('alerts.createAlert.loadingVehicles') : t('alerts.createAlert.searchVehiclePlaceholder')}
              className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              required
              disabled={loadingVehicles}
            />
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
          
          {/* Dropdown List */}
          {isVehicleDropdownOpen && !loadingVehicles && (
            <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
              {vehicles.length > 0 && (
                <>
                  {/* All Vehicles Option */}
                  <div
                    className="px-3 py-2 hover:bg-green-50 cursor-pointer border-b border-gray-200 bg-green-25 transition-colors duration-150"
                    onMouseDown={() => handleVehicleSelect('ALL_VEHICLES')}
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-green-700">🚛 All Vehicles</span>
                      <span className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded">
                        {vehicles.length} vehicles
                      </span>
                    </div>
                    <div className="text-xs text-green-600 mt-1">
                      Apply alert to all vehicles in your fleet
                    </div>
                  </div>
                  
                  {/* Individual Vehicles */}
                  {filteredVehicles.length > 0 ? (
                    filteredVehicles.map((vehicle) => (
                      <div
                        key={vehicle._id || vehicle.vehicleNumber}
                        className="px-3 py-2 hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-b-0 transition-colors duration-150"
                        onMouseDown={() => handleVehicleSelect(vehicle.vehicleNumber)}
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-gray-900">{vehicle.vehicleNumber}</span>
                          <span className="text-xs text-gray-500 truncate ml-2">
                            {vehicle.status || 'Unknown Status'}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : vehicleSearchTerm && vehicleSearchTerm !== 'All Vehicles' ? (
                    <div className="px-3 py-2 text-gray-500 text-center">
                      No vehicles match your search
                    </div>
                  ) : null}
                </>
              )}
              
              {vehicles.length === 0 && (
                <div className="px-3 py-2 text-gray-500 text-center">
                  No vehicles available
                </div>
              )}
            </div>
          )}
          
          {/* Helper text */}
          {!loadingVehicles && vehicles.length === 0 && (
            <p className="text-sm text-gray-500 mt-1">No vehicles available</p>
          )}
          {!loadingVehicles && vehicles.length > 0 && (
            <p className="text-sm text-gray-400 mt-1">
              {formData.isAllVehicles 
                ? `All ${vehicles.length} vehicles selected` 
                : `${filteredVehicles.length} of ${vehicles.length} vehicles`
              }
            </p>
          )}
        </div>

        {/* Threshold Time - Only show for specific alert types */}
        {requiresThreshold && (
          <div>
            <label htmlFor="thresholdTime" className="block text-sm font-medium text-gray-700 mb-2">
              {t('alerts.createAlert.thresholdTime')} *
            </label>
            <select
              id="thresholdTime"
              name="thresholdTime"
              value={formData.thresholdTime}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
              required
            >
              {thresholdTimeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <p className="text-sm text-gray-500 mt-1">
              {t('alerts.createAlert.thresholdDescription')}
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4">
          <Button
            variant="secondary"
            onClick={handleCancel}
            className="w-full sm:w-auto"
          >
            {t('alerts.createAlert.cancel')}
          </Button>
          <Button
            variant="primary"
            type="submit"
            disabled={
              loadingVehicles || 
              !formData.alertType || 
              !formData.vehicleNumber ||
              (requiresThreshold && !formData.thresholdTime)
            }
            className="w-full sm:w-auto"
          >
            {t('alerts.createAlert.createAlert')}
          </Button>
        </div>
      </form>
    </div>
  )
}

export default CreateAlert

//check
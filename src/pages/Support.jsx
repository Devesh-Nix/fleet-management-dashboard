// src/pages/Support.jsx
import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  Typography,
  Input,
  Select,
  Option,
  Textarea,
  Chip,
} from "@material-tailwind/react";
import { useTranslation } from 'react-i18next';
import Button from "../components/common/Button";
import LoadingSpinner from "../components/common/LoadingSpinner";
import VehicleSearchDropdown from "../components/common/VehicleSearchDropdown";
import api, { vehicleAPI } from "../services/api";
//import LanguageDemo from "../components/LanguageDemo";

export default function Support() {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    vehicleNumber: '',
    contactName: '',
    email: '',
    contactNumber: '',
    complaintType: '',
    subject: '',
    description: ''
  });

  // States for dynamic functionality
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [ticketStats, setTicketStats] = useState(null);

  // States for vehicle dropdown
  const [vehicles, setVehicles] = useState([]);
  const [vehicleSearchTerm, setVehicleSearchTerm] = useState('');
  const [isVehicleDropdownOpen, setIsVehicleDropdownOpen] = useState(false);
  const [isLoadingVehicles, setIsLoadingVehicles] = useState(false);

  // User context state
  const [userDetails, setUserDetails] = useState({
    name: '',
    email: '',
    phone: ''
  });

  // Fetch user details, vehicles and tickets when component mounts
  useEffect(() => {
    fetchUserDetails();
    fetchVehicles();
    fetchTickets();
    fetchTicketStats();
  }, []);

  // Fetch user details from localStorage and API
  const fetchUserDetails = async () => {
    try {
      // Get account data from localStorage
      const accountData = localStorage.getItem('accountData');
      const authToken = localStorage.getItem('authToken');
      
      if (accountData) {
        const account = JSON.parse(accountData);
        setUserDetails({
          name: account.primary_contact_name || '',
          email: account.primary_contact_email || '',
          phone: account.primary_contact_phone || ''
        });
        
        // Auto-fill the form with user details
        setFormData(prev => ({
          ...prev,
          contactName: account.primary_contact_name || '',
          email: account.primary_contact_email || '',
          contactNumber: account.primary_contact_phone || ''
        }));
      } else if (authToken) {
        // If no account data in localStorage, try to fetch user profile
        try {
          const response = await api.get('/profile');
          if (response.success && response.user) {
            const user = response.user;
            setUserDetails({
              name: user.name || '',
              email: user.email || '',
              phone: user.phone || ''
            });
            
            // Auto-fill the form with user details
            setFormData(prev => ({
              ...prev,
              contactName: user.name || '',
              email: user.email || '',
              contactNumber: user.phone || ''
            }));
          }
        } catch (error) {
          console.log('Could not fetch user profile:', error);
        }
      }
    } catch (error) {
      console.error('Error fetching user details:', error);
    }
  };

  // Fetch vehicles for dropdown
  const fetchVehicles = async () => {
    try {
      setIsLoadingVehicles(true);
      const response = await vehicleAPI.getAllVehicles();
      
      if (response?.data) {
        // Handle both array and object responses
        const vehicleList = Array.isArray(response.data) ? response.data : response.data.vehicles || [];
        setVehicles(vehicleList);
      } else if (Array.isArray(response)) {
        setVehicles(response);
      }
    } catch (error) {
      console.error('Error fetching vehicles:', error);
      setVehicles([]);
    } finally {
      setIsLoadingVehicles(false);
    }
  };

  // Filter vehicles based on search term
  const filteredVehicles = vehicles.filter(vehicle => {
    const vehicleNumber = vehicle.vehicleNumber || vehicle.number || '';
    return vehicleNumber.toLowerCase().includes(vehicleSearchTerm.toLowerCase());
  });

  // Handle vehicle selection
  const handleVehicleSelect = (vehicleNumber) => {
    setFormData(prev => ({
      ...prev,
      vehicleNumber: vehicleNumber
    }));
    setVehicleSearchTerm(vehicleNumber);
    setIsVehicleDropdownOpen(false);
  };

  // Handle vehicle search input
  const handleVehicleSearchChange = (value) => {
    setVehicleSearchTerm(value);
    setFormData(prev => ({
      ...prev,
      vehicleNumber: value
    }));
    if (!isVehicleDropdownOpen) {
      setIsVehicleDropdownOpen(true);
    }
  };

  // Fetch all tickets
  const fetchTickets = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/support-tickets');
      
      console.log('🎫 Full API Response:', response);
      console.log('🎫 Response.data:', response.data);
      console.log('🎫 Response.data.data:', response.data?.data);
      console.log('🎫 Tickets array:', response.data?.data?.tickets);
      
      if (response.success) {
        console.log('🎫 Setting tickets:', response.data.tickets);
        setTickets(response.data.tickets || []);
      } else if (response.data?.success) {
        console.log('🎫 Setting tickets from nested data:', response.data.data.tickets);
        setTickets(response.data.data.tickets || []);
      } else {
        console.log('🎫 No success flag found, checking for tickets directly');
        setTickets([]);
      }
    } catch (error) {
      console.error('Error fetching tickets:', error);
      setError('Failed to fetch support tickets');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch ticket statistics
  const fetchTicketStats = async () => {
    try {
      const response = await api.get('/support-tickets/stats');
      
      if (response.data.success) {
        setTicketStats(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching ticket stats:', error);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleReset = () => {
    setFormData({
      vehicleNumber: '',
      contactName: userDetails.name || '',
      email: userDetails.email || '',
      contactNumber: userDetails.phone || '',
      complaintType: '',
      subject: '',
      description: ''
    });
    setVehicleSearchTerm('');
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Basic validation
    if (!formData.contactName || !formData.email || !formData.contactNumber || 
        !formData.complaintType || !formData.subject || !formData.description) {
      setError('Please fill in all required fields');
      return;
    }

    // Length validation to match backend requirements
    if (formData.contactName.trim().length < 2 || formData.contactName.trim().length > 100) {
      setError('Contact name must be between 2 and 100 characters');
      return;
    }

    if (formData.subject.trim().length < 5 || formData.subject.trim().length > 200) {
      setError('Subject must be between 5 and 200 characters');
      return;
    }

    if (formData.description.trim().length < 10 || formData.description.trim().length > 2000) {
      setError('Description must be between 10 and 2000 characters');
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Please provide a valid email address');
      return;
    }

    // Phone number validation
    const phoneRegex = /^[+]?[\d\s\-\(\)]{10,15}$/;
    if (!phoneRegex.test(formData.contactNumber.trim())) {
      setError('Please provide a valid contact number (10-15 digits)');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      setSuccess('');

      const response = await api.post('/support-tickets', formData);
      
      if (response.data.success) {
        setSuccess(`Ticket created successfully! Ticket Number: ${response.data.data.ticketNumber}`);
        handleReset();
        // Refresh the tickets list
        await fetchTickets();
        await fetchTicketStats();
      }
    } catch (error) {
      console.error('Error creating support ticket:', error);
      
      // Handle validation errors from backend
      if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        const validationErrors = error.response.data.errors.map(err => err.msg).join(', ');
        setError(`Validation errors: ${validationErrors}`);
      } else {
        const errorMessage = error.response?.data?.message || 'Failed to create support ticket';
        setError(errorMessage);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format date for display
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-GB');
  };

  // Get status color for chips
  const getStatusColor = (status) => {
    switch (status) {
      case 'Open':
        return 'orange';
      case 'In Progress':
        return 'blue';
      case 'Resolved':
        return 'green';
      default:
        return 'gray';
    }
  };

  // Get complaint type display name
  const getComplaintTypeDisplay = (type) => {
    const typeMap = {
      'app-issue': t('support.complaintTypes.appIssue'),
      'device-issue': t('support.complaintTypes.deviceIssue'),
      'payment': t('support.complaintTypes.payment'),
      'billing': t('support.complaintTypes.billing'),
      'technical': t('support.complaintTypes.technical'),
      'other': t('support.complaintTypes.other')
    };
    return typeMap[type] || type;
  };

  return (
    <div className="space-y-6">
      {/* Support Form Card */}
      <Card className="shadow-sm rounded-xl">
        <CardBody className="p-6">
          <div className="mb-6">
            <Typography variant="h5" className="text-gray-900 font-semibold mb-2">
              {t('support.title')}
            </Typography>
            <Typography variant="body2" className="text-gray-600">
              {t('support.description')}
            </Typography>
          </div>

          {/* Success/Error Messages */}
          {success && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
              <Typography variant="small" className="text-green-800">
                {success}
              </Typography>
            </div>
          )}

          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <Typography variant="small" className="text-red-800">
                {error}
              </Typography>
            </div>
          )}

          {/* Ticket Statistics */}
          {ticketStats && (
            <div className="mb-6 grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-blue-50 rounded-lg">
                <Typography variant="h6" className="text-blue-900">
                  {ticketStats.total}
                </Typography>
                <Typography variant="small" className="text-blue-700">
                  Total Tickets
                </Typography>
              </div>
              <div className="p-4 bg-orange-50 rounded-lg">
                <Typography variant="h6" className="text-orange-900">
                  {ticketStats.byStatus?.Open || 0}
                </Typography>
                <Typography variant="small" className="text-orange-700">
                  Open
                </Typography>
              </div>
              <div className="p-4 bg-blue-50 rounded-lg">
                <Typography variant="h6" className="text-blue-900">
                  {ticketStats.byStatus?.['In Progress'] || 0}
                </Typography>
                <Typography variant="small" className="text-blue-700">
                  In Progress
                </Typography>
              </div>
              <div className="p-4 bg-green-50 rounded-lg">
                <Typography variant="h6" className="text-green-900">
                  {ticketStats.byStatus?.Resolved || 0}
                </Typography>
                <Typography variant="small" className="text-green-700">
                  Resolved
                </Typography>
              </div>
            </div>
          )}
          
          <form onSubmit={handleSubmit}>
            {/* Responsive Form Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              {/* Vehicle Number with Search Dropdown */}
              <div className="col-span-1">
                <VehicleSearchDropdown
                  vehicles={vehicles}
                  searchTerm={vehicleSearchTerm}
                  onSearchChange={handleVehicleSearchChange}
                  onVehicleSelect={handleVehicleSelect}
                  isOpen={isVehicleDropdownOpen}
                  onClose={() => setIsVehicleDropdownOpen(false)}
                  onOpen={() => setIsVehicleDropdownOpen(true)}
                  isLoading={isLoadingVehicles}
                  placeholder="Type to search or select a vehicle..."
                />
              </div>
              
              {/* Contact Name - Pre-filled */}
              <div className="col-span-1">
                <Input 
                  label={`${t('support.form.contactName')} *`}
                  value={formData.contactName}
                  onChange={(e) => handleInputChange('contactName', e.target.value)}
                  className="w-full"
                  containerProps={{ className: "min-w-0" }}
                  placeholder="Auto-filled from your account"
                />
              </div>

              {/* Email - Pre-filled */}
              <div className="col-span-1">
                <Input 
                  label={`${t('support.form.email')} *`}
                  type="email" 
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="w-full"
                  containerProps={{ className: "min-w-0" }}
                  placeholder="Auto-filled from your account"
                />
              </div>
              
              {/* Contact Number - Pre-filled */}
              <div className="col-span-1">
                <Input 
                  label={`${t('support.form.contactNumber')} *`}
                  type="tel" 
                  value={formData.contactNumber}
                  onChange={(e) => handleInputChange('contactNumber', e.target.value)}
                  className="w-full"
                  containerProps={{ className: "min-w-0" }}
                  placeholder="Auto-filled from your account"
                />
              </div>

              {/* Complaint Type */}
              <div className="col-span-1">
                <Select 
                  label={`${t('support.form.complaintType')} *`}
                  value={formData.complaintType}
                  onChange={(value) => handleInputChange('complaintType', value)}
                  className="w-full"
                  containerProps={{ className: "min-w-0" }}
                >
                  <Option value="app-issue">{t('support.complaintTypes.appIssue')}</Option>
                  <Option value="device-issue">{t('support.complaintTypes.deviceIssue')}</Option>
                  <Option value="payment">{t('support.complaintTypes.payment')}</Option>
                  <Option value="billing">{t('support.complaintTypes.billing')}</Option>
                  <Option value="technical">{t('support.complaintTypes.technical')}</Option>
                  <Option value="other">{t('support.complaintTypes.other')}</Option>
                </Select>
              </div>
              
              {/* Subject */}
              <div className="col-span-1">
                <Input 
                  label={`${t('support.form.subject')} *`}
                  value={formData.subject}
                  onChange={(e) => handleInputChange('subject', e.target.value)}
                  className="w-full"
                  containerProps={{ className: "min-w-0" }}
                  placeholder="Brief description of the issue"
                />
                <Typography variant="small" className={`text-xs mt-1 ${
                  formData.subject.length < 5 ? 'text-red-500' : 
                  formData.subject.length > 200 ? 'text-red-500' : 'text-gray-500'
                }`}>
                  {formData.subject.length}/200 characters (minimum 5 required)
                </Typography>
              </div>

              {/* Description spans both columns */}
              <div className="col-span-1 md:col-span-2">
                <Textarea 
                  label={`${t('support.form.description')} *`}
                  rows={4}
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  className="w-full"
                  containerProps={{ className: "min-w-0" }}
                  placeholder="Please provide detailed information about the issue you're experiencing..."
                />
                <Typography variant="small" className={`text-xs mt-1 ${
                  formData.description.length < 10 ? 'text-red-500' : 
                  formData.description.length > 2000 ? 'text-red-500' : 'text-gray-500'
                }`}>
                  {formData.description.length}/2000 characters (minimum 10 required)
                </Typography>
              </div>

              {/* Help text */}
              <div className="col-span-1 md:col-span-2">
                <Typography variant="small" className="text-gray-600 text-sm">
                  <span className="text-red-500">*</span> Required fields. Your contact details are automatically filled from your account information.
                </Typography>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row justify-end gap-3">
              <Button 
                type="button"
                variant="outline" 
                size="md"
                onClick={handleReset}
                className="w-full sm:w-auto min-w-[120px]"
                disabled={isSubmitting}
              >
                {t('support.form.resetForm')}
              </Button>
              <Button 
                type="submit"
                variant="primary"
                size="md"
                className="w-full sm:w-auto min-w-[120px]"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Creating...' : t('support.form.submitTicket')}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      {/* Enhanced Existing Tickets Card */}
      <Card className="shadow-sm rounded-xl">
        <CardBody className="p-6">
          <div className="mb-6">
            <Typography variant="h5" className="text-gray-900 font-semibold mb-2">
              {t('support.tickets.title')}
            </Typography>
            <Typography variant="body2" className="text-gray-600">
              {t('support.tickets.description')}
            </Typography>
          </div>
          
          {/* Responsive Table Container */}
          <div className="w-full overflow-x-auto rounded-lg border border-gray-200 bg-white">
            <table className="min-w-full w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {t('support.tickets.table.ticketId')}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {t('support.tickets.table.vehicleNo')}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {t('support.tickets.table.subject')}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {t('support.tickets.table.type')}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {t('support.tickets.table.status')}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {t('support.tickets.table.dateCreated')}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {t('support.tickets.table.actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {isLoading ? (
                  <tr>
                    <td colSpan="7" className="px-4 py-8 text-center">
                      <LoadingSpinner />
                    </td>
                  </tr>
                ) : tickets.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-4 py-8 text-center">
                      <Typography color="gray" className="text-lg">
                        {t('support.tickets.noTickets')}
                      </Typography>
                      <Typography variant="small" color="gray" className="mt-2">
                        {t('support.tickets.noTicketsDescription')}
                      </Typography>
                    </td>
                  </tr>
                ) : (
                  tickets.map((ticket, index) => (
                    <tr key={ticket._id || index} className="hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                        #{ticket.ticketNumber}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-800">
                        {ticket.vehicleNumber || 'N/A'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-800">
                        {ticket.subject}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                        {getComplaintTypeDisplay(ticket.complaintType)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Chip
                          value={ticket.status}
                          color={getStatusColor(ticket.status)}
                          size="sm"
                          className="w-fit"
                        />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                        {formatDate(ticket.createdAt)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-xs"
                          onClick={() => {
                            // TODO: Implement view details functionality
                            console.log('View ticket details:', ticket);
                          }}
                        >
                          {t('support.tickets.table.viewDetails')}
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
      
      {/* Language Demo Component */}
    </div>
  );
}

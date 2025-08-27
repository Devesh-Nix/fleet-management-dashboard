// src/pages/Support.jsx
import React, { useState } from "react";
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

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleReset = () => {
    setFormData({
      vehicleNumber: '',
      contactName: '',
      email: '',
      contactNumber: '',
      complaintType: '',
      subject: '',
      description: ''
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Support form submitted:', formData);
    // Add your submit logic here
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
          
          <form onSubmit={handleSubmit}>
            {/* Responsive Form Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              {/* Vehicle Number */}
              <div className="col-span-1">
                <Input 
                  label={t('support.form.vehicleNumber')} 
                  value={formData.vehicleNumber}
                  onChange={(e) => handleInputChange('vehicleNumber', e.target.value)}
                  className="w-full"
                  containerProps={{ className: "min-w-0" }}
                />
              </div>
              
              {/* Contact Name */}
              <div className="col-span-1">
                <Input 
                  label={t('support.form.contactName')} 
                  value={formData.contactName}
                  onChange={(e) => handleInputChange('contactName', e.target.value)}
                  className="w-full"
                  containerProps={{ className: "min-w-0" }}
                />
              </div>

              {/* Email */}
              <div className="col-span-1">
                <Input 
                  label={t('support.form.email')} 
                  type="email" 
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="w-full"
                  containerProps={{ className: "min-w-0" }}
                />
              </div>
              
              {/* Contact Number */}
              <div className="col-span-1">
                <Input 
                  label={t('support.form.contactNumber')} 
                  type="tel" 
                  value={formData.contactNumber}
                  onChange={(e) => handleInputChange('contactNumber', e.target.value)}
                  className="w-full"
                  containerProps={{ className: "min-w-0" }}
                />
              </div>

              {/* Complaint Type */}
              <div className="col-span-1">
                <Select 
                  label={t('support.form.complaintType')} 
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
                  label={t('support.form.subject')} 
                  value={formData.subject}
                  onChange={(e) => handleInputChange('subject', e.target.value)}
                  className="w-full"
                  containerProps={{ className: "min-w-0" }}
                />
              </div>

              {/* Description spans both columns */}
              <div className="col-span-1 md:col-span-2">
                <Textarea 
                  label={t('support.form.description')} 
                  rows={4}
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  className="w-full"
                  containerProps={{ className: "min-w-0" }}
                />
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
              >
                {t('support.form.resetForm')}
              </Button>
              <Button 
                type="submit"
                variant="primary"
                size="md"
                className="w-full sm:w-auto min-w-[120px]"
              >
                {t('support.form.submitTicket')}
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
                {/* Example rows - Replace with dynamic data */}
                <tr className="hover:bg-gray-50">
                  <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                    #TK001
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-800">
                    V123
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-800">
                    Engine Issue
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                    Technical
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Chip
                      value={t('support.tickets.statusLabels.open')}
                      color="orange"
                      size="sm"
                      className="w-fit"
                    />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                    22/08/2025
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs"
                    >
                      {t('support.tickets.table.viewDetails')}
                    </Button>
                  </td>
                </tr>
                <tr className="hover:bg-gray-50">
                  <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                    #TK002
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-800">
                    V250
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-800">
                    Payment Issue
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                    Billing
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Chip
                      value={t('support.tickets.statusLabels.resolved')}
                      color="green"
                      size="sm"
                      className="w-fit"
                    />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                    20/08/2025
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs"
                    >
                      {t('support.tickets.table.viewDetails')}
                    </Button>
                  </td>
                </tr>
                <tr className="hover:bg-gray-50">
                  <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                    #TK003
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-800">
                    V188
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-800">
                    App Login Problem
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                    App Issue
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Chip
                      value={t('support.tickets.statusLabels.inProgress')}
                      color="blue"
                      size="sm"
                      className="w-fit"
                    />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                    18/08/2025
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs"
                    >
                      {t('support.tickets.table.viewDetails')}
                    </Button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          
          {/* No tickets message - Show when no data */}
          <div className="hidden text-center py-12">
            <Typography color="gray" className="text-lg">
              {t('support.tickets.noTickets')}
            </Typography>
            <Typography variant="small" color="gray" className="mt-2">
              {t('support.tickets.noTicketsDescription')}
            </Typography>
          </div>
        </CardBody>
      </Card>
      
      {/* Language Demo Component */}
    </div>
  );
}

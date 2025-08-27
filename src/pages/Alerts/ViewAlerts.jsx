import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Card,
  CardBody,
  Typography,
  Chip,
  IconButton,
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
  Alert,
} from "@material-tailwind/react";
import Button from '../../components/common/Button';
import {
  TrashIcon,
  EyeIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  MapPinIcon,
} from "@heroicons/react/24/outline";

const ViewAlerts = ({ onRefresh }) => {
  const { t } = useTranslation();

  // State management
  const [alertRules, setAlertRules] = useState([]);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [alertToDelete, setAlertToDelete] = useState(null);
  const [loading, setLoading] = useState(true);

  // Alert types for display
  const alertTypeLabels = {
    'unscheduled_stoppage': t('alerts.createAlert.alertTypes.unscheduledStoppage'),
    'idling': t('alerts.createAlert.alertTypes.idling'),
    'geofence_entry_exit': t('alerts.createAlert.alertTypes.geofenceEntryExit'),
    'gps_disconnect': t('alerts.createAlert.alertTypes.gpsDisconnect'),
    'trip_alert': t('alerts.createAlert.alertTypes.tripAlert'),
    'trip_delay': t('alerts.createAlert.alertTypes.tripDelay'),
  };

  // Get user alert rules from localStorage
  const getUserAlertRules = () => {
    try {
      const rules = localStorage.getItem('alertRules');
      return rules ? JSON.parse(rules) : [];
    } catch (error) {
      console.error('Error parsing user alert rules:', error);
      return [];
    }
  };

  // Save alert rules to localStorage
  const saveAlertRules = (rules) => {
    try {
      localStorage.setItem('alertRules', JSON.stringify(rules));
      setAlertRules(rules);
    } catch (error) {
      console.error('Error saving alert rules:', error);
    }
  };

  // Manual refresh function
  const refreshAlertRules = () => {
    console.log('ViewAlerts: Manual refresh triggered');
    const rules = getUserAlertRules();
    console.log('ViewAlerts: Refreshed alert rules:', rules);
    setAlertRules(rules);
  };

  // Load alert rules on component mount
  useEffect(() => {
    const loadRules = () => {
      const rules = getUserAlertRules();
      console.log('ViewAlerts: Loading alert rules from localStorage:', rules);
      console.log('ViewAlerts: Found', rules.length, 'alert rules');
      setAlertRules(rules);
      setLoading(false);
    };

    loadRules();

    // Also listen for storage changes in case rules are updated in another tab
    const handleStorageChange = (e) => {
      if (e.key === 'alertRules') {
        console.log('ViewAlerts: Alert rules updated in localStorage, reloading...');
        loadRules();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Handle view alert details
  const handleViewAlert = (alertRule) => {
    setSelectedAlert(alertRule);
    setShowDetailDialog(true);
  };

  // Handle delete alert
  const handleDeleteAlert = (alertRule) => {
    setAlertToDelete(alertRule);
    setShowDeleteDialog(true);
  };

  // Confirm delete alert
  const confirmDeleteAlert = () => {
    if (alertToDelete) {
      const updatedRules = alertRules.filter(rule => rule.id !== alertToDelete.id);
      saveAlertRules(updatedRules);
      setShowDeleteDialog(false);
      setAlertToDelete(null);
    }
  };

  // Toggle alert active status
  const toggleAlertStatus = (alertId) => {
    const updatedRules = alertRules.map(rule => 
      rule.id === alertId 
        ? { ...rule, isActive: !rule.isActive }
        : rule
    );
    saveAlertRules(updatedRules);
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <ClockIcon className="w-8 h-8 animate-spin mx-auto mb-2 text-gray-500" />
          <Typography>{t('alerts.viewAlerts.loading')}</Typography>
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
            {t('alerts.viewAlerts.title')}
          </Typography>
          <Typography variant="small" color="gray">
            {t('alerts.viewAlerts.subtitle')}
          </Typography>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardBody className="text-center">
            <Typography variant="h4" className="font-bold text-blue-600">
              {alertRules.length}
            </Typography>
            <Typography variant="small" color="gray">
              {t('alerts.viewAlerts.statistics.totalRules')}
            </Typography>
          </CardBody>
        </Card>
        
        <Card>
          <CardBody className="text-center">
            <Typography variant="h4" className="font-bold text-green-600">
              {alertRules.filter(rule => rule.isActive).length}
            </Typography>
            <Typography variant="small" color="gray">
              {t('alerts.viewAlerts.statistics.activeRules')}
            </Typography>
          </CardBody>
        </Card>
        
        <Card>
          <CardBody className="text-center">
            <Typography variant="h4" className="font-bold text-red-600">
              {alertRules.filter(rule => !rule.isActive).length}
            </Typography>
            <Typography variant="small" color="gray">
              {t('alerts.viewAlerts.statistics.inactiveRules')}
            </Typography>
          </CardBody>
        </Card>
        
        <Card>
          <CardBody className="text-center">
            <Typography variant="h4" className="font-bold text-purple-600">
              {alertRules.filter(rule => rule.isAllVehicles).length}
            </Typography>
            <Typography variant="small" color="gray">
              {t('alerts.viewAlerts.statistics.allVehicleRules')}
            </Typography>
          </CardBody>
        </Card>
      </div>

      {/* Alert Rules List */}
      <div className="space-y-4">
        {alertRules.length === 0 ? (
          <Card>
            <CardBody className="text-center py-12">
              <ExclamationTriangleIcon className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <Typography variant="h6" color="gray">
                {t('alerts.viewAlerts.emptyState.title')}
              </Typography>
              <Typography variant="small" color="gray">
                {t('alerts.viewAlerts.emptyState.subtitle')}
              </Typography>
            </CardBody>
          </Card>
        ) : (
          alertRules.map((alertRule) => (
            <Card key={alertRule.id} className="hover:shadow-lg transition-shadow">
              <CardBody>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <Typography variant="h6" className="font-semibold">
                        {alertTypeLabels[alertRule.alertType] || alertRule.alertType}
                      </Typography>
                      
                      <Chip
                        size="sm"
                        value={alertRule.isActive ? t('alerts.status.active') : t('alerts.status.inactive')}
                        color={alertRule.isActive ? "green" : "red"}
                        variant={alertRule.isActive ? "filled" : "outlined"}
                      />
                      
                      {alertRule.isAllVehicles ? (
                        <Chip
                          size="sm"
                          value={t('alerts.createAlert.allVehicles')}
                          color="blue"
                          variant="outlined"
                        />
                      ) : (
                        <Chip
                          size="sm"
                          value={alertRule.vehicleNumber}
                          color="purple"
                          variant="outlined"
                        />
                      )}
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600 mb-3">
                      <div className="flex items-center gap-2">
                        <ClockIcon className="w-4 h-4" />
                        <span>{t('alerts.viewAlerts.alertCard.threshold', { time: alertRule.thresholdTime })}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <MapPinIcon className="w-4 h-4" />
                        <span>
                          {t('alerts.viewAlerts.alertCard.target', { 
                            target: alertRule.isAllVehicles 
                              ? t('alerts.createAlert.allVehicles') 
                              : alertRule.vehicleNumber 
                          })}
                        </span>
                      </div>
                      
                      <div>
                        <span>{t('alerts.viewAlerts.alertCard.created', { date: formatDate(alertRule.createdAt) })}</span>
                      </div>
                    </div>
                    
                    <Typography variant="small" color="gray">
                      {t('alerts.viewAlerts.alertCard.ruleId', { id: alertRule.id })}
                    </Typography>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant={alertRule.isActive ? "danger" : "primary"}
                      onClick={() => toggleAlertStatus(alertRule.id)}
                      className="flex items-center gap-1"
                    >
                      {alertRule.isActive ? (
                        <>
                          <XCircleIcon className="w-4 h-4" />
                          {t('alerts.viewAlerts.alertCard.disable')}
                        </>
                      ) : (
                        <>
                          <CheckCircleIcon className="w-4 h-4" />
                          {t('alerts.viewAlerts.alertCard.enable')}
                        </>
                      )}
                    </Button>
                    
                    <IconButton
                      size="sm"
                      variant="outlined"
                      color="blue"
                      onClick={() => handleViewAlert(alertRule)}
                    >
                      <EyeIcon className="w-4 h-4" />
                    </IconButton>
                    
                    <IconButton
                      size="sm"
                      variant="outlined"
                      color="red"
                      onClick={() => handleDeleteAlert(alertRule)}
                    >
                      <TrashIcon className="w-4 h-4" />
                    </IconButton>
                  </div>
                </div>
              </CardBody>
            </Card>
          ))
        )}
      </div>

      {/* View Alert Details Dialog */}
      <Dialog
        open={showDetailDialog}
        handler={() => setShowDetailDialog(false)}
        size="lg"
      >
        <DialogHeader>
          {t('alerts.viewAlerts.detailDialog.title')}
        </DialogHeader>
        
        <DialogBody divider>
          {selectedAlert && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Typography variant="small" color="gray" className="mb-1">
                    {t('alerts.viewAlerts.detailDialog.alertType')}
                  </Typography>
                  <Typography className="font-semibold">
                    {alertTypeLabels[selectedAlert.alertType] || selectedAlert.alertType}
                  </Typography>
                </div>
                
                <div>
                  <Typography variant="small" color="gray" className="mb-1">
                    {t('alerts.viewAlerts.detailDialog.status')}
                  </Typography>
                  <Chip
                    value={selectedAlert.isActive ? t('alerts.status.active') : t('alerts.status.inactive')}
                    color={selectedAlert.isActive ? "green" : "red"}
                  />
                </div>
                
                <div>
                  <Typography variant="small" color="gray" className="mb-1">
                    {t('alerts.viewAlerts.detailDialog.targetVehicles')}
                  </Typography>
                  <Typography className="font-semibold">
                    {selectedAlert.isAllVehicles ? t('alerts.createAlert.allVehicles') : selectedAlert.vehicleNumber}
                  </Typography>
                </div>
                
                <div>
                  <Typography variant="small" color="gray" className="mb-1">
                    {t('alerts.viewAlerts.detailDialog.thresholdTime')}
                  </Typography>
                  <Typography className="font-semibold">
                    {selectedAlert.thresholdTime} {t('alerts.createAlert.thresholdOptions.15min').split(' ')[1]}
                  </Typography>
                </div>
                
                <div>
                  <Typography variant="small" color="gray" className="mb-1">
                    {t('alerts.viewAlerts.detailDialog.createdAt')}
                  </Typography>
                  <Typography className="font-semibold">
                    {formatDate(selectedAlert.createdAt)}
                  </Typography>
                </div>
                
                <div>
                  <Typography variant="small" color="gray" className="mb-1">
                    {t('alerts.viewAlerts.detailDialog.ruleId')}
                  </Typography>
                  <Typography className="font-semibold font-mono text-sm">
                    {selectedAlert.id}
                  </Typography>
                </div>
              </div>
              
              <div>
                <Typography variant="small" color="gray" className="mb-2">
                  {t('alerts.viewAlerts.detailDialog.ruleConfig')}
                </Typography>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <pre className="text-sm">
                    {JSON.stringify(selectedAlert, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </DialogBody>
        
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setShowDetailDialog(false)}
          >
            {t('alerts.viewAlerts.detailDialog.close')}
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={showDeleteDialog}
        handler={() => setShowDeleteDialog(false)}
        size="sm"
      >
        <DialogHeader className="text-red-600">
          {t('alerts.viewAlerts.deleteDialog.title')}
        </DialogHeader>
        
        <DialogBody>
          {alertToDelete && (
            <div>
              <Typography className="mb-4">
                {t('alerts.viewAlerts.deleteDialog.message')}
              </Typography>
              
              <div className="bg-red-50 p-4 rounded-lg">
                <Typography variant="small" className="font-semibold mb-2">
                  {t('alerts.viewAlerts.deleteDialog.ruleDetails')}
                </Typography>
                <Typography variant="small">
                  {t('alerts.viewAlerts.deleteDialog.type', { type: alertTypeLabels[alertToDelete.alertType] })}
                </Typography>
                <Typography variant="small">
                  {t('alerts.viewAlerts.deleteDialog.target', { 
                    target: alertToDelete.isAllVehicles 
                      ? t('alerts.createAlert.allVehicles') 
                      : alertToDelete.vehicleNumber 
                  })}
                </Typography>
                <Typography variant="small">
                  {t('alerts.viewAlerts.deleteDialog.threshold', { threshold: alertToDelete.thresholdTime })}
                </Typography>
              </div>
              
              <Alert color="red" className="mt-4">
                <Typography variant="small">
                  {t('alerts.viewAlerts.deleteDialog.warning')}
                </Typography>
              </Alert>
            </div>
          )}
        </DialogBody>
        
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setShowDeleteDialog(false)}
            className="mr-2"
          >
            {t('alerts.viewAlerts.deleteDialog.cancel')}
          </Button>
          <Button
            variant="danger"
            onClick={confirmDeleteAlert}
          >
            {t('alerts.viewAlerts.deleteDialog.delete')}
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
};

export default ViewAlerts;
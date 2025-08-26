import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  Typography,
} from "@material-tailwind/react";
import { MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/outline";
import { useTranslation } from 'react-i18next';
import Button from "../components/common/Button";
import RouteOptimization from "./FleetOperations/RouteOptimization";
import GeofenceScreenGoogleMaps from "./FleetOperations/GeoFence";
import Trips from "./FleetOperations/Trips";
import RandomPieChart from "../components/RandomPieChart";

// Reusable table component
function PlaceholderTable({ title }) {
  const { t } = useTranslation();
  
  return (
    <div className="mt-4">
      <Typography variant="h6" className="mb-2">
        {title}
      </Typography>
      <div className="overflow-x-auto max-h-96 overflow-y-auto">
        <table className="w-full min-w-max table-auto text-left">
          <thead className="sticky top-0 bg-blue-gray-50 z-10">
            <tr>
              <th className="p-3">{t('fleet.columns.vehicleNo')}</th>
              <th className="p-3">{t('fleet.columns.driver')}</th>
              <th className="p-3">{t('fleetOps.columns.detail')}</th>
              <th className="p-3">{t('fleetOps.columns.dateSince')}</th>
              <th className="p-3">{t('fleetOps.columns.serviceType')}</th>
              <th className="p-3">{t('fleetOps.columns.location')}</th>
              <th className="p-3">{t('fleetOps.columns.vehicleStatus')}</th>
            </tr>
          </thead>
          <tbody>
            <tr className="even:bg-blue-gray-50/50">
              <td className="p-3">MH12AB3456</td>
              <td className="p-3">John Doe</td>
              <td className="p-3">Sample Info</td>
              <td className="p-3">2025-03-15</td>
              <td className="p-3">Type Position</td>
              <td className="p-3">Mumbai</td>
              <td className="p-3">Active</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function FleetOperationsMain() {
  const { t } = useTranslation();
  
  // Use localStorage to persist tab
  const getInitialTab = () => {
    const tab = localStorage.getItem("fleetOpsActiveTab") || "geofences";
    console.log("Initial FleetOps tab:", tab);
    return tab;
  };
  const [activeTab, setActiveTab] = useState(getInitialTab);

  // Save tab to localStorage on change
  useEffect(() => {
    console.log("Setting FleetOps tab:", activeTab);
    localStorage.setItem("fleetOpsActiveTab", activeTab);
  }, [activeTab]);

  return (
    <div className="p-4">
      <Card className="rounded-xl shadow-sm">
        <CardBody>
          {/* Custom Tab Navigation - Responsive Scrollable */}
          <div className="mb-8">
            <div className="bg-gray-50 rounded-xl p-2">
              <div className="flex items-center justify-center gap-1 overflow-x-auto scrollbar-hide">
                <Button
                  variant={activeTab === "geofences" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setActiveTab("geofences")}
                  className={`flex-shrink-0 min-w-[120px] focus:ring-0 focus:ring-offset-0 ${
                    activeTab === "geofences" 
                      ? "shadow-lg" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t('fleetOps.tabs.geofences')}
                </Button>
                <Button
                  variant={activeTab === "trips" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setActiveTab("trips")}
                  className={`flex-shrink-0 min-w-[120px] focus:ring-0 focus:ring-offset-0 ${
                    activeTab === "trips" 
                      ? "shadow-lg" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t('fleetOps.tabs.trips')}
                </Button>
                <Button
                  variant={activeTab === "route-optimization" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setActiveTab("route-optimization")}
                  className={`flex-shrink-0 min-w-[140px] focus:ring-0 focus:ring-offset-0 ${
                    activeTab === "route-optimization" 
                      ? "shadow-lg" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t('fleetOps.tabs.routeOptimization')}
                </Button>
                <Button
                  variant={activeTab === "fuel" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setActiveTab("fuel")}
                  className={`flex-shrink-0 min-w-[120px] focus:ring-0 focus:ring-offset-0 ${
                    activeTab === "fuel" 
                      ? "shadow-lg" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t('fleetOps.tabs.fuel')}
                </Button>
                <Button
                  variant={activeTab === "tyre-maintenance" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setActiveTab("tyre-maintenance")}
                  className={`flex-shrink-0 min-w-[140px] focus:ring-0 focus:ring-offset-0 ${
                    activeTab === "tyre-maintenance" 
                      ? "shadow-lg" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t('fleetOps.tabs.tyreManagement')}
                </Button>
                <Button
                  variant={activeTab === "workshop" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setActiveTab("workshop")}
                  className={`flex-shrink-0 min-w-[120px] focus:ring-0 focus:ring-offset-0 ${
                    activeTab === "workshop" 
                      ? "shadow-lg" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t('fleetOps.tabs.workshop')}
                </Button>
                <Button
                  variant={activeTab === "vehicle-service" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setActiveTab("vehicle-service")}
                  className={`flex-shrink-0 min-w-[140px] focus:ring-0 focus:ring-offset-0 ${
                    activeTab === "vehicle-service" 
                      ? "shadow-lg" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t('fleetOps.tabs.vehicleService')}
                </Button>
                <Button
                  variant={activeTab === "toll" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setActiveTab("toll")}
                  className={`flex-shrink-0 min-w-[120px] focus:ring-0 focus:ring-offset-0 ${
                    activeTab === "toll" 
                      ? "shadow-lg" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t('fleetOps.tabs.tollTax')}
                </Button>
              </div>
            </div>
          </div>

          {/* Tab Content */}
          {activeTab === "geofences" && (
            <div className="p-0 pt-4">
              <GeofenceScreenGoogleMaps />
            </div>
          )}

          {activeTab === "route-optimization" && (
            <div className="p-0 pt-4">
              <RouteOptimization />
            </div>
          )}

          {activeTab === "trips" && (
            <div className="p-0 pt-4">
              <Trips />
            </div>
          )}

          {activeTab === "fuel" && (
            <div className="p-0 pt-4">
              <Typography variant="h5" className="mb-4">
                {t('fleetOps.sections.fuelManagement')}
              </Typography>
              <div className="flex h-60 w-full flex-col items-center justify-center">
                <Typography variant="h5" className="mb-4">
                  {t('common.comingSoon')}
                </Typography>
              </div>
            </div>
          )}

          {activeTab === "toll" && (
            <div className="p-0 pt-4">
              <Typography variant="h5" className="mb-4">
                {t('fleetOps.sections.tollTaxManagement')}
              </Typography>
              <div className="flex h-60 w-full flex-col items-center justify-center">
                <Typography variant="h5" className="mb-4">
                  {t('common.comingSoon')}
                </Typography>
              </div>
            </div>
          )}

          {activeTab === "tyre-maintenance" && (
            <div className="p-0 pt-4">
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="w-full lg:w-1/2">
                  <RandomPieChart />
                </div>
                <div className="w-full lg:w-1/2">
                  <RandomPieChart />
                </div>
              </div>
              <PlaceholderTable title={t('fleetOps.sections.listView')} />
            </div>
          )}

          {activeTab === "vehicle-service" && (
            <div className="p-0 pt-4">
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="w-full lg:w-1/2">
                  <RandomPieChart />
                </div>
                <div className="w-full lg:w-1/2">
                  <RandomPieChart />
                </div>
              </div>
              <PlaceholderTable title={t('fleetOps.sections.serviceDaysSinceLastService')} />
            </div>
          )}

          {activeTab === "workshop" && (
            <div className="p-0 pt-4">
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="w-full lg:w-1/2">
                  <RandomPieChart />
                </div>
                <div className="w-full lg:w-1/2">
                  <RandomPieChart />
                </div>
              </div>
              <PlaceholderTable title={t('fleetOps.sections.workshopRecord')} />
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}


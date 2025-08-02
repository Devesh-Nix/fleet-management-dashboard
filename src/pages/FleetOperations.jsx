import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  Tabs,
  TabsHeader,
  TabsBody,
  Tab,
  TabPanel,
  Typography,
} from "@material-tailwind/react";
import { MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/outline";
import RouteOptimization from "./FleetOperations/RouteOptimization";
import GeofenceScreenGoogleMaps from "./FleetOperations/GeoFence";
import Trips from "./FleetOperations/Trips";
import RandomPieChart from "../components/RandomPieChart";

// Reusable table component
function PlaceholderTable({ title }) {
  return (
    <div className="mt-4">
      <Typography variant="h6" className="mb-2">
        {title}
      </Typography>
      <div className="overflow-x-auto max-h-96 overflow-y-auto">
        <table className="w-full min-w-max table-auto text-left">
          <thead className="sticky top-0 bg-blue-gray-50 z-10">
            <tr>
              <th className="p-3">VEHICLE NO.</th>
              <th className="p-3">DRIVER NAME</th>
              <th className="p-3">DETAIL</th>
              <th className="p-3">DATE/SINCE</th>
              <th className="p-3">SERVICE TYPE</th>
              <th className="p-3">LOCATION</th>
              <th className="p-3">VEHICLE STATUS</th>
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
      <Typography variant="h4" className="mb-4">
        Fleet Operations
      </Typography>
      <Card className="rounded-xl shadow-sm">
        <CardBody>
          <Tabs
            value={activeTab}
          >
            <TabsHeader
              className="flex-nowrap overflow-x-auto whitespace-nowrap scrollbar-hide bg-blue-gray-50 p-4"
              indicatorProps={{
                className: "bg-gradient-to-r from-[#b39ddb] to-[#7e57c2]",
              }}
            >
              <Tab value="geofences" onClick={() => setActiveTab("geofences")}>
                Geofences
              </Tab>
              <Tab value="trips" onClick={() => setActiveTab("trips")}>
                Trips
              </Tab>
              <Tab
                value="route-optimization"
                onClick={() => setActiveTab("route-optimization")}
              >
                Route Optimization
              </Tab>
              <Tab value="fuel" onClick={() => setActiveTab("fuel")}>
                Fuel
              </Tab>
              <Tab
                value="tyre-maintenance"
                onClick={() => setActiveTab("tyre-maintenance")}
              >
                Tyre Management
              </Tab>
              <Tab value="workshop" onClick={() => setActiveTab("workshop")}>
                Workshop
              </Tab>
              <Tab
                value="vehicle-service"
                onClick={() => setActiveTab("vehicle-service")}
              >
                Vehicle Service
              </Tab>
              <Tab value="toll" onClick={() => setActiveTab("toll")}>
                Toll Tax
              </Tab>
            </TabsHeader>
            <TabsBody>
              {/* Fleet Ops Tabs */}
              <TabPanel value="geofences">
                <GeofenceScreenGoogleMaps />
              </TabPanel>
              {/* <TabPanel value="geofence-monitoring">
                <GeofenceMonitoringDashboard />
              </TabPanel> */}
              {/* <TabPanel value="driver-history">
                <DriverGeofenceHistory />
              </TabPanel> */}
              <TabPanel value="route-optimization">
                <RouteOptimization />
              </TabPanel>
              <TabPanel value="trips">
                <Trips />
              </TabPanel>
              <TabPanel value="fuel">
                <Typography variant="h5" className="mb-4">
                  Fuel Management
                </Typography>
                <div className="flex h-60 w-full flex-col items-center justify-center">
                  <Typography variant="h5" className="mb-4">
                    Coming soon
                  </Typography>
                </div>
              </TabPanel>
              <TabPanel value="toll">
                <Typography variant="h5" className="mb-4">
                  Toll Tax Management
                </Typography>
                <div className="flex h-60 w-full flex-col items-center justify-center">
                  <Typography variant="h5" className="mb-4">
                    Coming soon
                  </Typography>
                </div>
              </TabPanel>

              {/* Fleet Maintenance Tabs */}
              <TabPanel value="tyre-maintenance">
                <div className="flex flex-col lg:flex-row gap-4">
                  <div className="w-full lg:w-1/2">
                    <RandomPieChart />
                  </div>
                  <div className="w-full lg:w-1/2">
                    <RandomPieChart />
                  </div>
                </div>
                <PlaceholderTable title="List View" />
              </TabPanel>
              <TabPanel value="vehicle-service">
                <div className="flex flex-col lg:flex-row gap-4">
                  <div className="w-full lg:w-1/2">
                    <RandomPieChart />
                  </div>
                  <div className="w-full lg:w-1/2">
                    <RandomPieChart />
                  </div>
                </div>
                <PlaceholderTable title="Service - Days Since Last Service" />
              </TabPanel>
              <TabPanel value="workshop">
                <div className="flex flex-col lg:flex-row gap-4">
                  <div className="w-full lg:w-1/2">
                    <RandomPieChart />
                  </div>
                  <div className="w-full lg:w-1/2">
                    <RandomPieChart />
                  </div>
                </div>
                <PlaceholderTable title="Workshop Record" />
              </TabPanel>
            </TabsBody>
          </Tabs>
        </CardBody>
      </Card>
    </div>
  );
}


// src/pages/Administration.jsx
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
  Button,
  Input,
} from "@material-tailwind/react";
import RandomPieChart from "../components/RandomPieChart";
import DocumentSummaryTable from "../components/DocumentSummaryTable";
import VehicleTab from "./Adminstration/VehicleTab";
import SimpleTable from "../components/SimpleTable";
import DriverTab from "./Adminstration/DriverTab";
import DocumentTab from "./Adminstration/Documents";
import ExpenseTab from "./Adminstration/ExpenseTabOptimized";
import DriverAttendanceTab from "./Adminstration/DriverAttendanceTab";
import UsersTab from "./Adminstration/UsersTab";

export default function Administration() {
  const [activeTab, setActiveTab] = useState("vehicle");
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const serverUrl = import.meta.env.VITE_SERVER_URL;
  const localBaseUrl = import.meta.env.VITE_LOCAL_BASE_URL;
  const token = localStorage.getItem("authToken");
  const accountID = localStorage.getItem("accountId");

  // Fetch vehicle data from the live-location API
  useEffect(() => {
    async function fetchVehicles() {
      try {
        const response = await fetch(`${serverUrl}accounts/${accountID}/fetch-live-locations`, {
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
          },
          credentials: "include",
        });
        if (!response.ok) {
          throw new Error("Failed to fetch vehicle data");
        }
        const data = await response.json();
        setVehicles(Array.isArray(data) ? data : []);
        setLoading(false);
      } catch (err) {
        setError(err.message);
        setVehicles([]);
        setLoading(false);
      }
    }
    fetchVehicles();
  }, []);

  // Filter vehicles by searchTerm
  const filteredVehicles = Array.isArray(vehicles)
    ? vehicles.filter((veh) =>
        veh.vehicleNumber && veh.vehicleNumber.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : [];

  // Example data for vehicle documen

  return (
    <div className="">
      <Typography variant="h4" className="mb-4">
        Management
      </Typography>
      <Card className="rounded-xl shadow-sm">
        <CardBody>
          <Tabs value={activeTab} onChange={(val) => setActiveTab(val)}>
            <TabsHeader
              indicatorProps={{
                // Changed to gradient
                className: "bg-gradient-to-r from-[#b39ddb] to-[#7e57c2]",
              }}
            >
              <Tab value="vehicle">Vehicle</Tab>
              {/* <Tab value="user">User</Tab> */}
              <Tab value="vehicle-document">Vehicle Document</Tab>
              <Tab value="driver-sim-tracking">Drivers</Tab>
              <Tab value="driver-attendance">Driver Attendance</Tab>
              <Tab value="driver-document">Driver Document</Tab>
              <Tab value="expense">Expense</Tab>
              <Tab value="users">Users</Tab>

            </TabsHeader>
            <TabsBody>
              {/* Vehicle Tab */}
              <TabPanel value="vehicle">
                <VehicleTab />
              </TabPanel>

              {/* User Tab */}
              {/* <TabPanel value="user">
                <SimpleTable
                  title="Users"
                  columns={userColumns}
                  data={userData}
                  onAdd={() => alert("Add User clicked")}
                />
              </TabPanel> */}

              {/* Driver Tab */}
              <TabPanel value="vehicle-document">
                <DocumentTab />
              </TabPanel>

              <TabPanel value="driver-sim-tracking">
                <DriverTab />
              </TabPanel>

              <TabPanel value="driver-attendance">
                <DriverAttendanceTab />
              </TabPanel>

              <TabPanel value="driver-document">
              </TabPanel>

              <TabPanel value="expense">
              <ExpenseTab/>
              </TabPanel>

              <TabPanel value="users">
                <UsersTab />
              </TabPanel>

              {/* Vehicle Document Tab */}

            </TabsBody>
          </Tabs>
        </CardBody>
      </Card>
    </div>
  );
}

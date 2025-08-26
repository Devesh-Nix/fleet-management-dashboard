// src/pages/Administration.jsx
import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  Typography,
  Input,
} from "@material-tailwind/react";
import { useTranslation } from "react-i18next";
import Button from "../components/common/Button";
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
  const { t } = useTranslation();
  
  // Use localStorage to persist tab
  const getInitialTab = () => localStorage.getItem("adminActiveTab") || "vehicle";
  const [activeTab, setActiveTab] = useState(getInitialTab());

  // Save tab to localStorage on change
  useEffect(() => {
    localStorage.setItem("adminActiveTab", activeTab);
  }, [activeTab]);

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
      <Card className="rounded-xl shadow-sm">
        <CardBody>
          {/* Custom Tab Navigation */}
          <div className="mb-8">
            <div className="flex items-center justify-center bg-gray-50 rounded-xl border p-1">
              <div className="flex items-center w-full max-w-4xl">
                <Button
                  variant={activeTab === "vehicle" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setActiveTab("vehicle")}
                  className={`flex-1 min-w-0 ${
                    activeTab === "vehicle" 
                      ? "shadow-lg" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t('administration.vehicles.title')}
                </Button>
                <Button
                  variant={activeTab === "driver-sim-tracking" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setActiveTab("driver-sim-tracking")}
                  className={`flex-1 min-w-0 ${
                    activeTab === "driver-sim-tracking" 
                      ? "shadow-lg" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t('administration.drivers.title')}
                </Button>
                <Button
                  variant={activeTab === "driver-attendance" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setActiveTab("driver-attendance")}
                  className={`flex-1 min-w-0 ${
                    activeTab === "driver-attendance" 
                      ? "shadow-lg" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t('administration.attendance.title')}
                </Button>
                <Button
                  variant={activeTab === "expense" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setActiveTab("expense")}
                  className={`flex-1 min-w-0 ${
                    activeTab === "expense" 
                      ? "shadow-lg" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t('administration.expenses.tabs.allExpenses')}
                </Button>
                <Button
                  variant={activeTab === "users" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setActiveTab("users")}
                  className={`flex-1 min-w-0 ${
                    activeTab === "users" 
                      ? "shadow-lg" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t('administration.users.title')}
                </Button>
              </div>
            </div>
          </div>

          {/* Tab Content */}
          {activeTab === "vehicle" && (
            <div className="p-0 pt-4">
              <VehicleTab />
            </div>
          )}

          {activeTab === "driver-sim-tracking" && (
            <div className="p-0 pt-4">
              <DriverTab />
            </div>
          )}

          {activeTab === "driver-attendance" && (
            <div className="p-0 pt-4">
              <DriverAttendanceTab />
            </div>
          )}

          {activeTab === "expense" && (
            <div className="p-0 pt-4">
              <ExpenseTab/>
            </div>
          )}

          {activeTab === "users" && (
            <div className="p-0 pt-4">
              <UsersTab />
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

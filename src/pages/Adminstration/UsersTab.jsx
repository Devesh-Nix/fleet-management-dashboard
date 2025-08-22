// src/pages/Administration/UsersTab.jsx
import React, { useState } from "react";
import {
  Typography,
} from "@material-tailwind/react";
import Button from "../../components/common/Button";
import VendorTab from "../../components/User/VendorTab";
import SubUserTab from "../../components/User/SubUserTab";
import SupervisorTab from "../../components/User/SupervisorTab";

export default function UsersTab() {
  const [activeTab, setActiveTab] = useState("vendors");

  return (
    <div className="p-4">
      <Typography variant="h5" className="mb-6">
        User Management
      </Typography>
      
      {/* Custom Tab Navigation */}
      <div className="mb-8">
        <div className="flex items-center gap-2 p-1 bg-gray-50 rounded-xl border">
          <Button
            variant={activeTab === "vendors" ? "primary" : "ghost"}
            size="md"
            onClick={() => setActiveTab("vendors")}
            className={`flex-1 ${
              activeTab === "vendors" 
                ? "shadow-lg" 
                : "hover:bg-gray-100"
            }`}
          >
            Vendors
          </Button>
          <Button
            variant={activeTab === "sub-users" ? "primary" : "ghost"}
            size="md"
            onClick={() => setActiveTab("sub-users")}
            className={`flex-1 ${
              activeTab === "sub-users" 
                ? "shadow-lg" 
                : "hover:bg-gray-100"
            }`}
          >
            Sub Users
          </Button>
          <Button
            variant={activeTab === "supervisors" ? "primary" : "ghost"}
            size="md"
            onClick={() => setActiveTab("supervisors")}
            className={`flex-1 ${
              activeTab === "supervisors" 
                ? "shadow-lg" 
                : "hover:bg-gray-100"
            }`}
          >
            Supervisors
          </Button>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "vendors" && <VendorTab />}
      {activeTab === "sub-users" && <SubUserTab />}
      {activeTab === "supervisors" && <SupervisorTab />}
    </div>
  );
}

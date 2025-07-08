// src/pages/Administration/UsersTab.jsx
import React, { useState } from "react";
import {
  Tabs,
  TabsHeader,
  TabsBody,
  Tab,
  TabPanel,
  Typography,
} from "@material-tailwind/react";
import VendorTab from "../../components/User/VendorTab";
import SubUserTab from "../../components/User/SubUserTab";
import SupervisorTab from "../../components/User/SupervisorTab";

export default function UsersTab() {
  const [activeTab, setActiveTab] = useState("vendors");

  return (
    <div className="p-4">
      <Typography variant="h5" className="mb-4">
        User Management
      </Typography>
      <Tabs value={activeTab} onChange={(val) => setActiveTab(val)}>
        <TabsHeader
          indicatorProps={{
            className: "bg-gradient-to-r from-[#b39ddb] to-[#7e57c2]",
          }}
        >
          <Tab value="vendors">Vendors</Tab>
          <Tab value="sub-users">Sub Users</Tab>
          <Tab value="supervisors">Supervisors</Tab>
        </TabsHeader>
        <TabsBody>
          <TabPanel value="vendors">
            <VendorTab />
          </TabPanel>
          <TabPanel value="sub-users">
            <SubUserTab />
          </TabPanel>
          <TabPanel value="supervisors">
            <SupervisorTab />
          </TabPanel>
        </TabsBody>
      </Tabs>
    </div>
  );
}

import React, { useState } from "react";
import {
  Card,
  Typography,
  List,
  ListItem,
  ListItemPrefix,
  Button,
} from "@material-tailwind/react";

export default function SuperadminSidebar({ onLogout, activeSection, setActiveSection }) {
  const [userMgmtOpen, setUserMgmtOpen] = useState(false);
  const [financeOpen, setFinanceOpen] = useState(false);

  return (
    <Card className="h-full w-64 bg-white border-r border-gray-200 rounded-none shadow-lg">
      <div className="p-4 border-b border-gray-200">
        <Typography variant="h5" className="font-bold">
          Superadmin
        </Typography>
      </div>
      {/* Sidebar menu */}
      <List className="p-0">
        {/* Dashboard link */}
        <ListItem
          onClick={() => setActiveSection('Dashboard')}
          className={`px-4 py-3 ${activeSection === 'Dashboard' ? 'bg-blue-50 text-blue-700 border-r-4 border-blue-700' : 'text-gray-700 hover:bg-gray-100'}`}
        >
          <ListItemPrefix>
            <span className="text-xl mr-3">🏠</span>
          </ListItemPrefix>
          <Typography className="font-medium">Dashboard</Typography>
        </ListItem>
        {/* User Management dropdown */}
        <ListItem
          onClick={() => setUserMgmtOpen(!userMgmtOpen)}
          className={`px-4 py-3 cursor-pointer ${userMgmtOpen ? 'bg-blue-50 text-blue-700 border-r-4 border-blue-700' : 'text-gray-700 hover:bg-gray-100'}`}
        >
          <ListItemPrefix>
            <span className="text-xl mr-3">👥</span>
          </ListItemPrefix>
          <Typography className="font-medium">User Management</Typography>
        </ListItem>
        {userMgmtOpen && (
          <>
            <ListItem
              onClick={() => setActiveSection('Accounts')}
              className={`pl-12 py-2 ${activeSection === 'Accounts' ? 'bg-blue-50 text-blue-700 border-r-4 border-blue-700' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              <Typography className="font-medium">Accounts</Typography>
            </ListItem>
            <ListItem
              onClick={() => setActiveSection('SubUsers')}
              className={`pl-12 py-2 ${activeSection === 'SubUsers' ? 'bg-blue-50 text-blue-700 border-r-4 border-blue-700' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              <Typography className="font-medium">SubUsers</Typography>
            </ListItem>
            <ListItem
              onClick={() => setActiveSection('Vendors')}
              className={`pl-12 py-2 ${activeSection === 'Vendors' ? 'bg-blue-50 text-blue-700 border-r-4 border-blue-700' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              <Typography className="font-medium">Vendors</Typography>
            </ListItem>
            <ListItem
              onClick={() => setActiveSection('Vehicles')}
              className={`pl-12 py-2 ${activeSection === 'Vehicles' ? 'bg-blue-50 text-blue-700 border-r-4 border-blue-700' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              <Typography className="font-medium">Vehicles</Typography>
            </ListItem>
          </>
        )}
        {/* Other top-level menu items */}
        <ListItem
          onClick={() => setActiveSection('Support Management')}
          className={`px-4 py-3 ${activeSection === 'Support Management' ? 'bg-blue-50 text-blue-700 border-r-4 border-blue-700' : 'text-gray-700 hover:bg-gray-100'}`}
        >
          <ListItemPrefix>
            <span className="text-xl mr-3">🎫</span>
          </ListItemPrefix>
          <Typography className="font-medium">Support Management</Typography>
        </ListItem>
        {/* Finance dropdown */}
        <ListItem
          onClick={() => setFinanceOpen(!financeOpen)}
          className={`px-4 py-3 cursor-pointer ${financeOpen ? 'bg-blue-50 text-blue-700 border-r-4 border-blue-700' : 'text-gray-700 hover:bg-gray-100'}`}
        >
          <ListItemPrefix>
            <span className="text-xl mr-3">💰</span>
          </ListItemPrefix>
          <Typography className="font-medium">Finance</Typography>
        </ListItem>
        {financeOpen && (
          <>
            <ListItem
              onClick={() => setActiveSection('Order Subscription')}
              className={`pl-12 py-2 ${activeSection === 'Order Subscription' ? 'bg-blue-50 text-blue-700 border-r-4 border-blue-700' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              <Typography className="font-medium">Order Subscription</Typography>
            </ListItem>
            <ListItem
              onClick={() => setActiveSection('Transactions')}
              className={`pl-12 py-2 ${activeSection === 'Transactions' ? 'bg-blue-50 text-blue-700 border-r-4 border-blue-700' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              <Typography className="font-medium">Transactions</Typography>
            </ListItem>
            <ListItem
              onClick={() => setActiveSection('Invoicing')}
              className={`pl-12 py-2 ${activeSection === 'Invoicing' ? 'bg-blue-50 text-blue-700 border-r-4 border-blue-700' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              <Typography className="font-medium">Invoicing</Typography>
            </ListItem>
          </>
        )}
      </List>
      <div className="mt-auto p-4 border-t border-gray-200">
        <Button color="red" variant="outlined" onClick={onLogout} fullWidth>
          Logout
        </Button>
      </div>
    </Card>
  );
}

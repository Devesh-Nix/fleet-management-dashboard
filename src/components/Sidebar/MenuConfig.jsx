// src/components/MenuConfig.js
import {
  MdMap,
  MdOutlineDashboard,
  MdAddAlert,
  MdBuild,
  MdAdminPanelSettings,
  MdAttachMoney,
  MdReport,
  MdContactSupport,
} from "react-icons/md";
import { FaGears } from "react-icons/fa6";


const menuConfig = [
  {
    nameKey: "navigation.dashboard",
    icon: <MdMap className="w-5 h-5" />,
    route: "/dashboard", // <--- route for direct link
  },
  {
    nameKey: "navigation.fleet_utilization",
    icon: <MdOutlineDashboard className="w-5 h-5" />,
    route: "/fleet-utilization", // <--- route for direct link
  },
  {
    nameKey: "navigation.fleet_operations",
    icon: <FaGears className="w-5 h-5" />,
    route: "/fleet-operations", // Single route for the consolidated page
  },

  {
    nameKey: "navigation.administration",
    icon: <MdAdminPanelSettings className="w-5 h-5" />,
    route: "/administration"
  },
  {
    nameKey: "navigation.subscription",
    icon: <MdAttachMoney className="w-6 h-6" />,
    route: "/subscription"
  },
  {
    nameKey: "navigation.reports",
    icon: <MdReport className="w-5 h-5" />,
    route: "/reports",
  },
  {
    nameKey: "navigation.alerts",
    icon: <MdAddAlert className="w-5 h-5" />,
    route: "/alerts",
  },
  {
    nameKey: "navigation.support",
    icon: <MdContactSupport className="w-5 h-5" />,
    route: "/support",
  }
];

export default menuConfig;

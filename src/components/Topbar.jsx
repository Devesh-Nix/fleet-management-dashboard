import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { BellIcon, UserIcon } from "@heroicons/react/24/outline";
import { MdKeyboardArrowDown, MdDownload } from "react-icons/md";
import { downloadDriverApp } from "../utils/downloadUtils";
import logo from "../assets/logo.png"; // Adjust the path if needed
import menuConfig from "./Sidebar/MenuConfig";
import ResetPasswordModal from "./ResetPasswordModal";

const Topbar = () => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [countryDropdownOpen, setCountryDropdownOpen] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState("in");
  const [showResetModal, setShowResetModal] = useState(false);
  // Notification dropdown state and sample data
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([
    {
      title: "Trip Delay",
      message: "Vehicle KA01AB1234 reported a delay due to traffic.",
      time: "2 min ago",
      read: false,
    },
    {
      title: "Driver Checked In",
      message: "Driver Ramesh checked in for trip #TRP1023.",
      time: "10 min ago",
      read: true,
    },
    {
      title: "Document Uploaded",
      message: "POD uploaded for trip #TRP1022.",
      time: "30 min ago",
      read: true,
    },
  ]);
  const notificationButtonRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation(); // <-- Add this

  // Refs for click-outside detection
  const accountDropdownRef = useRef(null);
  const countryDropdownRef = useRef(null);

  // Click outside to close notifications
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        notificationButtonRef.current &&
        !notificationButtonRef.current.contains(event.target)
      ) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Countries configuration
  const countries = [
    { code: "in", name: "India", flag: "https://flagcdn.com/w40/in.png" },
    { code: "ae", name: "UAE", flag: "https://flagcdn.com/w40/ae.png" },
    { code: "gb", name: "UK", flag: "https://flagcdn.com/w40/gb.png" },
    { code: "us", name: "USA", flag: "https://flagcdn.com/w40/us.png" },
  ];

  const currentCountry = countries.find(
    (country) => country.code === selectedCountry
  );

  // Handle logout: clear token and redirect to login page
  const handleLogout = () => {
    localStorage.removeItem("authToken");
    navigate("/login");
  };

  const handleCountrySelect = (countryCode) => {
    setSelectedCountry(countryCode);
    setCountryDropdownOpen(false);
  };

  // Handle click outside dropdowns
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        accountDropdownRef.current &&
        !accountDropdownRef.current.contains(event.target)
      ) {
        setDropdownOpen(false);
      }
      if (
        countryDropdownRef.current &&
        !countryDropdownRef.current.contains(event.target)
      ) {
        setCountryDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div className="w-full bg-white border-b border-gray-200 shadow-sm">
      {/* Row 1: Logo and Right-side Controls */}
      <div className="flex items-center justify-between px-16 py-4">
        {/* Logo */}
        <img src={logo} alt="Taabi Logo" className="h-16 object-contain"  />

        {/* Right-side Controls */}
        <div className="flex items-center space-x-6">
          {/* Country Selector */}
          <div className="relative" ref={countryDropdownRef}>
            <button
              onClick={() => setCountryDropdownOpen(!countryDropdownOpen)}
              className="flex items-center space-x-2 border rounded px-2 py-1 cursor-pointer hover:bg-gray-50"
            >
              <img
                src={currentCountry.flag}
                alt={currentCountry.name}
                className="w-6 h-4"
              />
              <span>{currentCountry.name}</span>
              <MdKeyboardArrowDown className="w-4 h-4" />
            </button>
            {countryDropdownOpen && (
              <div className="absolute right-0 mt-2 w-32 bg-white border border-gray-200 rounded shadow-lg z-10">
                {countries.map((country) => (
                  <button
                    key={country.code}
                    onClick={() => handleCountrySelect(country.code)}
                    className="flex items-center space-x-2 w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    <img
                      src={country.flag}
                      alt={country.name}
                      className="w-5 h-3"
                    />
                    <span>{country.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Notifications */}
          <div className="relative">
            <button
              className="relative hover:text-black"
              onClick={() => setShowNotifications((prev) => !prev)}
              ref={notificationButtonRef}
            >
              <BellIcon className="w-6 h-6 text-blue-500" />
              {notifications.some((n) => !n.read) && (
                <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full"></span>
              )}
            </button>
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded shadow-lg z-20">
                <div className="p-4 border-b font-semibold text-gray-700">Notifications</div>
                <div className="max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-gray-500 text-center">No notifications</div>
                  ) : (
                    notifications.map((note, idx) => (
                      <div
                        key={idx}
                        className={`px-4 py-3 border-b last:border-b-0 flex items-start gap-2 ${note.read ? "bg-gray-50" : "bg-blue-50"}`}
                      >
                        <span className="mt-1 text-blue-400">🔔</span>
                        <div className="flex-1">
                          <div className="text-sm font-medium text-gray-800">{note.title}</div>
                          <div className="text-xs text-gray-500">{note.message}</div>
                          <div className="text-xs text-gray-400 mt-1">{note.time}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
  )}
</div>

{/* Account Button with Dropdown */}
          <div className="relative" ref={accountDropdownRef}>
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center space-x-1 hover:text-black"
            >
              <UserIcon className="w-5 h-5 text-gray-700" />
              <span>Account</span>
              <MdKeyboardArrowDown className="w-4 h-4" />
            </button>
            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-40 bg-white border border-gray-200 rounded shadow-lg z-10">
                <button
                  onClick={() => {
                    downloadDriverApp();
                    setDropdownOpen(false);
                  }}
                  className="flex items-center space-x-2 w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  <MdDownload className="w-4 h-4" />
                  <span>Driver App</span>
                </button>
                <button
                  onClick={() => {
                    setShowResetModal(true);
                    setDropdownOpen(false);
                  }}
                  className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  Reset Password
                </button>
                <button
                  onClick={handleLogout}
                  className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Main Navigation */}
      <nav className="flex items-center justify-center gap-x-10 py-4 border-t">
        {menuConfig.map((item) => {
          const isActive = location.pathname === item.route;
          return (
            <Link
              key={item.route}
              to={item.route}
              className={`flex items-center px-1 py-1 rounded-lg transition-colors duration-150 ${
                isActive
                  ? "bg-white"
                  : "text-gray-700 hover:text-blue-600 hover:bg-blue-gray-50"
              }`}
              style={isActive ? {} : {}}
            >
              <span className="flex items-center">
                {isActive ? (
                  <span
                    className="bg-gradient-to-r from-[#7b1fa2] to-[#512da8] bg-clip-text text-transparent flex items-center"
                  >
                    {React.cloneElement(
                      item.icon,
                      {
                        className:
                          (item.icon.props.className || "") +
                          " bg-gradient-to-r from-[#7b1fa2] to-[#512da8] bg-clip-text text-transparent"
                      }
                    )}
                    <span className="ml-1 bg-gradient-to-r from-[#7b1fa2] to-[#512da8] bg-clip-text text-transparent">
                      {item.name}
                    </span>
                  </span>
                ) : (
                  <>
                    {item.icon}
                    <span className="ml-1">{item.name}</span>
                  </>
                )}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Reset Password Modal */}
      <ResetPasswordModal
        open={showResetModal}
        handleClose={() => setShowResetModal(false)}
      />
    </div>
  );
};

export default Topbar;


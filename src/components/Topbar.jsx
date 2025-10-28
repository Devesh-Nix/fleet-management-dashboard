import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { BellIcon, UserIcon } from "@heroicons/react/24/outline";
import { MdKeyboardArrowDown, MdDownload } from "react-icons/md";
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';
import { downloadDriverApp } from "../utils/downloadUtils";
import Button from "./common/Button";
import logo from "../assets/logo.png"; // Adjust the path if needed
import logoDark from "../assets/logo-dark.svg"; // Dark mode logo
import menuConfig from "./Sidebar/MenuConfig";
import ResetPasswordModal from "./ResetPasswordModal";

const Topbar = () => {
  const { t } = useTranslation();
  const { currentCountry, countries, changeCountry, getCurrentCountry } = useLanguage();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [countryDropdownOpen, setCountryDropdownOpen] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  // Notification dropdown state and sample data
  const [showNotifications, setShowNotifications] = useState(false);
  
  // Generate notifications with translations
  const notifications = [
    {
      title: t("notifications.trip_delay"),
      message: t("notifications.trip_delay_message", { vehicle: "KA01AB1234" }),
      time: "2 min ago",
      read: false,
    },
    {
      title: t("notifications.driver_checked_in"),
      message: t("notifications.driver_checked_in_message", { driver: "Ramesh", trip: "TRP1023" }),
      time: "10 min ago",
      read: true,
    },
    {
      title: t("notifications.document_uploaded"),
      message: t("notifications.document_uploaded_message", { trip: "TRP1022" }),
      time: "30 min ago",
      read: true,
    },
  ];
  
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

  const currentCountryData = getCurrentCountry();

  // Safety check to prevent undefined errors
  if (!currentCountryData) {
    console.error('Current country data is undefined');
    return null; // or return a loading state
  }

  // Handle logout: clear token and redirect to login page
  const handleLogout = () => {
    localStorage.removeItem("authToken");
    navigate("/login");
  };

  const handleCountrySelect = (countryCode) => {
    changeCountry(countryCode);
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
        <div className="flex items-center space-x-3">
          <img src={logoDark} alt="Taabi Logo" className="h-11 object-contain" />
          <div className="text-gray-700 font-semibold text-3xl leading-tight" style={{ marginLeft: -129 }}>VEYZA</div>
        </div>

        {/* Right-side Controls */}
        <div className="flex items-center space-x-1">
          {/* Country Selector */}
          <div className="relative" ref={countryDropdownRef}>
            <Button
              variant="ghost"
              onClick={() => setCountryDropdownOpen(!countryDropdownOpen)}
              className="flex items-center space-x-1 px-2 py-1 border-none shadow-none"
            >
              <img
                src={currentCountryData.flag}
                alt={currentCountryData.name}
                className="w-6 h-4"
              />
              <span>{currentCountryData.nativeName}</span>
              <MdKeyboardArrowDown className="w-4 h-4" />
            </Button>
            {countryDropdownOpen && (
              <div className="absolute right-0 mt-2 w-32 bg-white border border-gray-200 rounded shadow-lg z-10">
                {countries.map((country) => (
                  <Button
                    key={country.code}
                    variant="ghost"
                    onClick={() => handleCountrySelect(country.code)}
                    className="flex items-center space-x-2 w-full text-left justify-start px-3 py-2 text-sm"
                  >
                    <img
                      src={country.flag}
                      alt={country.name}
                      className="w-5 h-3"
                    />
                    <span>{country.nativeName}</span>
                  </Button>
                ))}
              </div>
            )}
          </div>

          {/* Notifications */}
          <div className="relative">
            <Button
              variant="ghost"
              onClick={() => setShowNotifications((prev) => !prev)}
              ref={notificationButtonRef}
              className="relative p-1"
            >
              <BellIcon className="w-7 h-7 text-blue-500" />
              {notifications.some((n) => !n.read) && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-red-500 rounded-full"></span>
              )}
            </Button>
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded shadow-lg z-20">
                <div className="p-4 border-b font-semibold text-gray-700">{t("topbar.notifications")}</div>
                <div className="max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-gray-500 text-center">{t("topbar.no_notifications")}</div>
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
            <Button
              variant="ghost"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center space-x-1"
            >
              <UserIcon className="w-5 h-5 text-gray-700" />
              <span>{t("topbar.account")}</span>
              <MdKeyboardArrowDown className="w-4 h-4" />
            </Button>
            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-40 bg-white border border-gray-200 rounded shadow-lg z-10">
                <Button
                  variant="ghost"
                  onClick={() => {
                    downloadDriverApp();
                    setDropdownOpen(false);
                  }}
                  className="flex items-center space-x-2 w-full text-left justify-start px-4 py-2 text-sm"
                >
                  <MdDownload className="w-4 h-4" />
                  <span>{t("topbar.driver_app")}</span>
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setShowResetModal(true);
                    setDropdownOpen(false);
                  }}
                  className="w-full text-left justify-start px-4 py-2 text-sm"
                >
                  {t("topbar.reset_password")}
                </Button>
                <Button
                  variant="ghost"
                  onClick={handleLogout}
                  className="w-full text-left justify-start px-4 py-2 text-sm"
                >
                  {t("topbar.logout")}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Main Navigation */}
      <nav className="flex items-center justify-center gap-x-6 py-4 border-t">
        {menuConfig.map((item) => {
          const isActive = location.pathname === item.route;
          return (
            <Link key={item.route} to={item.route}>
              <Button
                variant="ghost"
                className={`flex items-center px-2 py-2 transition-colors duration-150 border-none shadow-none ${
                  isActive
                    ? "text-green-700 hover:bg-transparent"
                    : "hover:bg-gray-100"
                }`}
              >
                <span className="flex items-center">
                  {isActive ? (
                    <span className="flex items-center text-green-700">
                      {React.cloneElement(item.icon, {
                        className: (item.icon.props.className || "") + " text-green-700"
                      })}
                      <span className="ml-1 text-green-700 font-semibold">
                        {t(item.nameKey)}
                      </span>
                    </span>
                  ) : (
                    <>
                      {item.icon}
                      <span className="ml-1">{t(item.nameKey)}</span>
                    </>
                  )}
                </span>
              </Button>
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


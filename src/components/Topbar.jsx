  import React, { useState, useEffect, useRef } from "react";
  import { Link, useNavigate } from "react-router-dom";
  import { BellIcon, UserIcon } from "@heroicons/react/24/outline";
  import { MdKeyboardArrowDown, MdDownload } from "react-icons/md";
  import logo from "../assets/logo.svg"; // Adjust the path if needed
  import menuConfig from "./Sidebar/MenuConfig";
  import ResetPasswordModal from "./ResetPasswordModal";

  const Topbar = () => {
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [countryDropdownOpen, setCountryDropdownOpen] = useState(false);
    const [selectedCountry, setSelectedCountry] = useState("in");
    const [showResetModal, setShowResetModal] = useState(false);
    const navigate = useNavigate();

    // Refs for click-outside detection
    const accountDropdownRef = useRef(null);
    const countryDropdownRef = useRef(null);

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
          <img src={logo} alt="Taabi Logo" className="h-8" />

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
            <button className="relative hover:text-black">
              <BellIcon className="w-6 h-6 text-blue-500" />
            </button>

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
                  <a
                    href="http://localhost:4000/veyza-api/v0/download/app"
                    target="_blank"
                    rel="noopener noreferrer"
                    download="veyza.apk"
                    className="flex items-center space-x-2 w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    <MdDownload className="w-4 h-4" />
                    <span>Driver App</span>
                  </a>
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
        <nav className="flex items-center space-x-9 px-15 py-4 border-t ml-6">
          {menuConfig.map((item) => (
            <Link
              key={item.route}
              to={item.route}
              className="flex items-center space-x-1 text-gray-700 hover:text-blue-600"
            >
              {item.icon}
              <span>{item.name}</span>
            </Link>
          ))}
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

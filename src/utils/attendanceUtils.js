// Custom hook for location services
import { useState } from 'react';

export const useLocation = () => {
  const [location, setLocation] = useState({
    latitude: null,
    longitude: null,
    error: null,
    loading: false
  });

  const getCurrentLocation = () => {
    setLocation(prev => ({ ...prev, loading: true, error: null }));

    if (!navigator.geolocation) {
      setLocation(prev => ({
        ...prev,
        loading: false,
        error: 'Geolocation is not supported by this browser.'
      }));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          error: null,
          loading: false
        });
      },
      (error) => {
        let errorMessage = 'An unknown error occurred.';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'User denied the request for Geolocation.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information is unavailable.';
            break;
          case error.TIMEOUT:
            errorMessage = 'The request to get user location timed out.';
            break;
        }
        setLocation(prev => ({
          ...prev,
          loading: false,
          error: errorMessage
        }));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000
      }
    );
  };

  return {
    ...location,
    getCurrentLocation
  };
};

// Format date/time utilities
export const formatDateTime = {
  time: (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  },

  date: (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  },

  dateTime: (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
};

// Attendance status utilities
export const attendanceUtils = {
  getStatus: (attendance) => {
    if (!attendance || attendance.length === 0) return "absent";
    const today = new Date().toDateString();
    const todayAttendance = attendance.find(
      (record) => new Date(record.date).toDateString() === today
    );
    
    if (!todayAttendance) return "absent";
    if (todayAttendance.checkInTime && !todayAttendance.checkOutTime) return "checked-in";
    if (todayAttendance.checkInTime && todayAttendance.checkOutTime) return "checked-out";
    return "absent";
  },

  getTodayRecord: (attendance) => {
    if (!attendance || attendance.length === 0) return null;
    const today = new Date().toDateString();
    return attendance.find(
      (record) => new Date(record.date).toDateString() === today
    );
  },

  calculateWorkingHours: (checkInTime, checkOutTime) => {
    if (!checkInTime || !checkOutTime) return 0;
    const checkIn = new Date(checkInTime);
    const checkOut = new Date(checkOutTime);
    return (checkOut - checkIn) / (1000 * 60 * 60); // Convert to hours
  }
};

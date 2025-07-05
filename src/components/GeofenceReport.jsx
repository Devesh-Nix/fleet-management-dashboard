// GeofenceEventsReport.jsx
import React, { useEffect, useState } from 'react';
import {
  Card,
  CardBody,
  Input,
  Button,
  Typography,
  Chip,
} from "@material-tailwind/react";

// Accept tab prop to control filtering and columns
const GeofenceEventsReport = ({ tab = "vehicle-no" }) => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Map tab columns to API response headers
  const tabColumns = {
    "vehicle-no": [
      "vehicleNumber", "geofenceName", "entryDate", "entryTime", "exitDate", "exitTime", "stopDuration"
    ],
    "geofence-name": [
      "geofenceName", "vehicleNumber", "entryDate", "entryTime", "exitDate", "exitTime", "stopDuration"
    ],
    "entry-date": [
      "entryDate", "vehicleNumber", "geofenceName", "entryTime", "exitDate", "exitTime", "stopDuration"
    ],
    "entry-time": [
      "entryTime", "vehicleNumber", "geofenceName", "entryDate", "exitDate", "exitTime", "stopDuration"
    ],
    "exit-date": [
      "exitDate", "vehicleNumber", "geofenceName", "entryDate", "entryTime", "exitTime", "stopDuration"
    ],
    "exit-time": [
      "exitTime", "vehicleNumber", "geofenceName", "entryDate", "entryTime", "exitDate", "stopDuration"
    ],
    "stop-duration": [
      "stopDuration", "vehicleNumber", "geofenceName", "entryDate", "entryTime", "exitDate", "exitTime"
    ],
  };

  // Helper to format time to IST in HH:MM:SS (24-hour)
  const formatISTTime = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString; // fallback if not a valid date
    // Convert to IST (UTC+5:30)
    const utc = date.getTime() + (date.getTimezoneOffset() * 60000);
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(utc + istOffset);
    // Format as HH:MM:SS (24-hour)
    const hours = istDate.getHours().toString().padStart(2, '0');
    const minutes = istDate.getMinutes().toString().padStart(2, '0');
    const seconds = istDate.getSeconds().toString().padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  };

  // Helper to get row data as per tab, using API response keys
  const getRowData = (event) => {
    return tabColumns[tab].map((key) => {
      // Fallback for missing/undefined/null values
      if (event[key] === undefined || event[key] === null || event[key] === "") {
        // For exitDate, exitTime, stopDuration, show '-' if missing
        if (
          key === "exitDate" ||
          key === "exitTime" ||
          key === "stopDuration"
        ) {
          return "-";
        }
        return "";
      }
      // Format exitTime and entryTime as IST HH:MM:SS AM/PM
      if (key === "exitTime" || key === "entryTime") {
        return formatISTTime(event[key]);
      }
      return event[key];
    });
  };

  // Fetch events as soon as possible on mount and when tab or page changes
  useEffect(() => {
    setPage(1);
    setLoading(true);
    setError('');
    const fetchEvents = async () => {
      try {
        const token = localStorage.getItem("authToken");
        const apiUrl = "https://api.veyza.in/veyza-api/v0/geofence-events";
        const res = await fetch(`${apiUrl}?page=1&limit=20`, {
          headers: {
            "Content-Type": "application/json",
            "Authorization": token ? `Bearer ${token}` : ""
          }
        });
        const contentType = res.headers.get("content-type");
        if (!res.ok) {
          const text = await res.text();
          throw new Error(`API error: ${res.status} ${res.statusText} - ${text}`);
        }
        if (!contentType || !contentType.includes("application/json")) {
          const text = await res.text();
          throw new Error("API did not return JSON. Response: " + text.slice(0, 200));
        }
        const data = await res.json();
        setEvents(data.data || []);
        setTotalPages(data.pagination?.pages || 1);
      } catch (err) {
        setError('Failed to fetch events: ' + (err.message || err));
        console.error('Fetch error:', err);
      }
      setLoading(false);
    };
    fetchEvents();
  }, [tab]);

  // Fetch events when page changes (but not on tab change, since above handles that)
  useEffect(() => {
    if (page === 1) return; // Already fetched in tab effect
    setLoading(true);
    setError('');
    const fetchEvents = async () => {
      try {
        const token = localStorage.getItem("authToken");
        const apiUrl = "https://api.veyza.in/veyza-api/v0/geofence-events";
        const res = await fetch(`${apiUrl}?page=${page}&limit=20`, {
          headers: {
            "Content-Type": "application/json",
            "Authorization": token ? `Bearer ${token}` : ""
          }
        });
        const contentType = res.headers.get("content-type");
        if (!res.ok) {
          const text = await res.text();
          throw new Error(`API error: ${res.status} ${res.statusText} - ${text}`);
        }
        if (!contentType || !contentType.includes("application/json")) {
          const text = await res.text();
          throw new Error("API did not return JSON. Response: " + text.slice(0, 200));
        }
        const data = await res.json();
        setEvents(data.data || []);
        setTotalPages(data.pagination?.pages || 1);
      } catch (err) {
        setError('Failed to fetch events: ' + (err.message || err));
        console.error('Fetch error:', err);
      }
      setLoading(false);
    };
    fetchEvents();
  }, [page]);

  return (
    <Card className="w-full shadow-sm">
      <CardBody>
        <Typography variant="h6" className="mb-4">
          Geofence Events Report
        </Typography>
        {/* Optional: Add a search input for filtering */}
        {/* <div className="mb-4">
          <Input label="Search..." />
        </div> */}
        <div className="overflow-x-auto">
          <table className="min-w-full border border-gray-200 rounded-lg bg-white">
            <thead>
              <tr>
                {tabColumns[tab].map((col, idx) => (
                  <th
                    key={idx}
                    className="px-4 py-2 border-b border-gray-100 bg-gray-50 text-left text-xs font-bold text-gray-700 uppercase"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {events.length === 0 ? (
                <tr>
                  <td
                    colSpan={tabColumns[tab].length}
                    className="px-4 py-4 text-center text-gray-500"
                  >
                    No events found.
                  </td>
                </tr>
              ) : (
                events.map(event => (
                  <tr key={event._id} className="hover:bg-gray-50">
                    {getRowData(event).map((cell, idx) => (
                      <td
                        key={idx}
                        className="px-4 py-2 border-b border-gray-100 text-sm text-gray-800 whitespace-nowrap"
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-center gap-4 mt-4">
          <Button
            size="sm"
            variant="outlined"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            Prev
          </Button>
          <Typography variant="small" className="text-gray-700">
            Page {page} of {totalPages}
          </Typography>
          <Button
            size="sm"
            variant="outlined"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            Next
          </Button>
        </div>
      </CardBody>
    </Card>
  );
};

export default GeofenceEventsReport;
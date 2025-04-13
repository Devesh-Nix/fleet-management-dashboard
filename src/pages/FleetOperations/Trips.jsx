// src/pages/Administration/Trips.jsx
import React, { useEffect, useState, useCallback } from "react";
import { Button, Card, CardBody, Typography } from "@material-tailwind/react";
import CreateTripModal from "./CreateTrip";

export default function Trips() {
  // State for trips list and modal
  const [tripData, setTripData] = useState([]);
  const [showModal, setShowModal] = useState(false);

  // Function to fetch trips from API
  const fetchTrips = useCallback(async () => {
    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch(`https://api.veyza.in/veyza-api/v0/trips`, {
        headers: {
          "Content-Type": "application/json",
          "Authorization": token ? `Bearer ${token}` : "",
        },
      });
      const data = await response.json();
      // Map API data to match our new Trip model columns:
      const mappedData = data.map((trip) => ({
        vehicle: trip.vehicle && trip.vehicle.number ? trip.vehicle.number : "N/A",
        driver: trip.driver && trip.driver.name ? trip.driver.name : "N/A",
        route: trip.route && trip.route.name ? trip.route.name : "N/A",
        expected_distance: trip.expected_distance !== undefined ? `${trip.expected_distance} km` : "N/A",
        documents:
          Array.isArray(trip.documents) && trip.documents.length > 0
            ? `${trip.documents.length} document(s)`
            : "No Documents",
        status: trip.status || "N/A",
        _id: trip._id,
      }));
      setTripData(mappedData);
    } catch (error) {
      console.error("Error fetching trip data:", error);
    }
  }, []);

  // Fetch trips on mount and when modal closes (to refresh data)
  useEffect(() => {
    fetchTrips();
  }, [fetchTrips, showModal]);

  // Helper function for formatting date/time if needed (not used in these columns)
  const formatDatetime = (datetime) => {
    if (!datetime) return "N/A";
    const date = new Date(datetime);
    if (isNaN(date.getTime())) return "Invalid Date";
    const options = {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    };
    return date.toLocaleString("en-US", options);
  };

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <Typography variant="h4" className="mb-4">
          Trips
        </Typography>
        {/* Create Trip Button that opens the popup modal */}
        <Button color="blue" onClick={() => setShowModal(true)}>
          Create Trip
        </Button>
      </div>

      {/* Create Trip Modal Popup */}
      <CreateTripModal
        open={showModal}
        handleClose={() => setShowModal(false)}
        onTripCreated={fetchTrips}
      />

      {/* Table of Trips */}
      <Card className="mt-4">
        <CardBody>
          <div className="overflow-x-auto">
            <table className="w-full min-w-max table-auto text-left">
              <thead>
                <tr className="bg-blue-gray-50">
                  <th className="p-3">Vehicle</th>
                  <th className="p-3">Driver</th>
                  <th className="p-3">Route</th>
                  <th className="p-3">Expected Distance</th>
                  <th className="p-3">Documents</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {tripData.length > 0 ? (
                  tripData.map((trip) => (
                    <tr key={trip._id} className="bg-white even:bg-blue-gray-50/50">
                      <td className="p-3">{trip.vehicle}</td>
                      <td className="p-3">{trip.driver}</td>
                      <td className="p-3">{trip.route}</td>
                      <td className="p-3">{trip.expected_distance}</td>
                      <td className="p-3">{trip.documents}</td>
                      <td className="p-3">{trip.status}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="p-3" colSpan="6">
                      No trips available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

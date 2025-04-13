import React, { useEffect, useState } from "react";
import {
  Card,
  CardBody,
  Typography,
  Tabs,
  TabsHeader,
  TabsBody,
  Tab,
  TabPanel,
} from "@material-tailwind/react";

// ---------------- Helper Functions ----------------

// Group stops into three buckets based on totalTime (assumed in seconds converted to minutes)
function groupStopsByDuration(stops = []) {
  const bucket1 = stops.filter((s) => (s.totalTime || 0) / 60 < 20).length;
  const bucket2 = stops.filter(
    (s) => (s.totalTime || 0) / 60 >= 20 && (s.totalTime || 0) / 60 <= 30
  ).length;
  const bucket3 = stops.filter((s) => (s.totalTime || 0) / 60 > 30).length;
  return [
    { duration: "<20 min", vehicles: bucket1 },
    { duration: "20-30 min", vehicles: bucket2 },
    { duration: ">30 min", vehicles: bucket3 },
  ];
}

// Build main table data for one vehicle
function buildMainDataForVehicle(vehicle) {
  const unschedStops = vehicle.unscheduledStops || [];
  const geoStops = vehicle.geoFenceStops || [];
  const idlingStops = vehicle.idlingStops || [];
  const dailyRunning = vehicle.dailyRunning || [];
  return {
    vehicleNumber: vehicle.vehicleNumber,
    unschedStoppage: vehicle.unsheduledStoppageCount || unschedStops.length,
    unschedTime: unschedStops.reduce((acc, s) => acc + (s.totalTime || 0), 0),
    gfStops: geoStops.length,
    gfTime: geoStops.reduce((acc, s) => acc + (s.totalTime || 0), 0),
    idling: vehicle.idlingCount || idlingStops.length,
    idlingTime: idlingStops.reduce((acc, s) => acc + (s.totalTime || 0), 0),
    dailyRunning: dailyRunning.length,
    km: dailyRunning.reduce((acc, d) => acc + (Number(d.distance) || 0), 0),
  };
}

// ---------------- Table Components ----------------

// Renders a two-column summary table
function SummaryTable({ summaryData = [] }) {
  return (
    <div className="overflow-x-auto mb-4">
      <table className="w-full table-auto text-left border-collapse">
        <thead>
          <tr className="bg-blue-gray-50">
            <th className="p-3 text-sm font-bold uppercase text-blue-gray-600 rounded-tl-xl">
              TIME DURATION
            </th>
            <th className="p-3 text-sm font-bold uppercase text-blue-gray-600 rounded-tr-xl">
              VEHICLES
            </th>
          </tr>
        </thead>
        <tbody>
          {summaryData.map((row, i) => (
            <tr key={`summary-row-${i}`} className="even:bg-blue-gray-50/50">
              <td className="p-3">{row.duration}</td>
              <td className="p-3">{row.vehicles}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Renders a main performance table (one row per vehicle)
function MainTable({ mainData = [] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full table-auto text-left border-collapse">
        <thead>
          <tr className="bg-blue-gray-50">
            <th className="p-3 text-sm font-bold uppercase">Vehicle No</th>
            <th className="p-3 text-sm font-bold uppercase">Unscheduled Stops</th>
            <th className="p-3 text-sm font-bold uppercase">Time Duration</th>
            <th className="p-3 text-sm font-bold uppercase">Geofence Stops</th>
            <th className="p-3 text-sm font-bold uppercase">Time Duration</th>
            <th className="p-3 text-sm font-bold uppercase">Idling</th>
            <th className="p-3 text-sm font-bold uppercase">Time Duration</th>
            <th className="p-3 text-sm font-bold uppercase">Daily Running (Count)</th>
            <th className="p-3 text-sm font-bold uppercase">KM</th>
          </tr>
        </thead>
        <tbody>
          {mainData.map((vehicle, i) => {
            const unschedMin = vehicle.unschedTime ? Math.floor(vehicle.unschedTime / 60) : 0;
            const gfMin = vehicle.gfTime ? Math.floor(vehicle.gfTime / 60) : 0;
            const idleMin = vehicle.idlingTime ? Math.floor(vehicle.idlingTime / 60) : 0;
            return (
              <tr key={`main-row-${i}`} className="even:bg-blue-gray-50/50">
                <td className="p-3">{vehicle.vehicleNumber}</td>
                <td className="p-3">{vehicle.unschedStoppage}</td>
                <td className="p-3">{unschedMin} min</td>
                <td className="p-3">{vehicle.gfStops}</td>
                <td className="p-3">{gfMin} min</td>
                <td className="p-3">{vehicle.idling}</td>
                <td className="p-3">{idleMin} min</td>
                <td className="p-3">{vehicle.dailyRunning}</td>
                <td className="p-3">{vehicle.km} km</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ---------------- Main Component ----------------

export default function FleetPerformanceTabs() {
  const [vehicles, setVehicles] = useState([]);
  const [tabsData, setTabsData] = useState([]);
  const [mainData, setMainData] = useState([]);
  const [activeTab, setActiveTab] = useState("unscheduled-stoppage");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch raw API data (assumed to return an array of vehicles)
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const response = await fetch("https://api.veyza.in/veyza-api/v0/dailyStatus", {
          headers: { "Content-Type": "application/json" },
        });
        if (!response.ok) throw new Error("Failed to fetch data");
        const data = await response.json();
        console.log("Fetched vehicles array:", data);
        setVehicles(data);
        setLoading(false);
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Once vehicles data is fetched, aggregate data across vehicles
  useEffect(() => {
    if (!vehicles || vehicles.length === 0) return;

    // Build main table: one row per vehicle
    const main = vehicles.map((vehicle) => buildMainDataForVehicle(vehicle));
    setMainData(main);

    // For distribution, combine stops from all vehicles
    const unschedStops = vehicles.flatMap((v) => v.unscheduledStops || []);
    const geoStops = vehicles.flatMap((v) => v.geoFenceStops || []);
    const idlingStops = vehicles.flatMap((v) => v.idlingStops || []);
    const dailyRunning = vehicles.flatMap((v) => v.dailyRunning || []);

    const unschedDist = groupStopsByDuration(unschedStops);
    const geofenceDist = groupStopsByDuration(geoStops);
    const idlingDist = groupStopsByDuration(idlingStops);
    const dailyRunningDist = [
      {
        duration: "0-100 km",
        vehicles: dailyRunning.filter((d) => Number(d.distance) < 100).length,
      },
      {
        duration: "100-200 km",
        vehicles: dailyRunning.filter(
          (d) => Number(d.distance) >= 100 && Number(d.distance) <= 200
        ).length,
      },
      {
        duration: ">200 km",
        vehicles: dailyRunning.filter((d) => Number(d.distance) > 200).length,
      },
    ];

    // Build tabs data (always include all four tabs)
    const tabs = [
      {
        label: "Unscheduled Stoppage",
        value: "unscheduled-stoppage",
        summaryHeaders: ["Time Duration", "Vehicles"],
        summaryData: unschedDist,
        detailHeaders: ["Start Time", "End Time", "Total Time (min)"],
        detailData: unschedStops.map((s) => ({
          "Start Time": new Date(s.startingTime).toLocaleString(),
          "End Time": s.endingTime ? new Date(s.endingTime).toLocaleString() : "Ongoing",
          "Total Time (min)": s.totalTime,
        })),
      },
      {
        label: "Geofence Stoppage",
        value: "geofence-stoppage",
        summaryHeaders: ["Time Duration", "Vehicles"],
        summaryData: geofenceDist,
        detailHeaders: ["Start Time", "End Time", "Total Time (min)"],
        detailData: geoStops.map((s) => ({
          "Start Time": new Date(s.startingTime).toLocaleString(),
          "End Time": s.endingTime ? new Date(s.endingTime).toLocaleString() : "Ongoing",
          "Total Time (min)": s.totalTime,
        })),
      },
      {
        label: "Idling",
        value: "idling",
        summaryHeaders: ["Time Duration", "Vehicles"],
        summaryData: idlingDist,
        detailHeaders: ["Start Time", "End Time", "Total Time (min)"],
        detailData: idlingStops.map((s) => ({
          "Start Time": new Date(s.startingTime).toLocaleString(),
          "End Time": s.endingTime ? new Date(s.endingTime).toLocaleString() : "Ongoing",
          "Total Time (min)": s.totalTime,
        })),
      },
      {
        label: "Daily Running Km",
        value: "daily-running-km",
        summaryHeaders: ["Distance Range", "Vehicles"],
        summaryData: dailyRunningDist,
        detailHeaders: ["Date", "Distance (km)"],
        detailData: dailyRunning.map((d) => ({
          Date: new Date(d.date).toLocaleDateString(),
          "Distance (km)": d.distance,
        })),
      },
    ];

    setTabsData(tabs);
    setActiveTab(tabs[0].value);
  }, [vehicles]);

  if (loading) return <Typography variant="h6">Loading...</Typography>;
  if (error) return <Typography variant="h6" color="red">{error}</Typography>;
  if (!vehicles || vehicles.length === 0)
    return <Typography variant="h6">No data available</Typography>;
  if (tabsData.length === 0)
    return <Typography variant="h6">No data available</Typography>;

  return (
    <div className="">
      <Typography variant="h4" className="mb-4">
        Fleet Performance
      </Typography>
      <Card className="rounded-xl shadow-sm mb-6">
        <CardBody>
          <Tabs value={activeTab} onChange={(value) => setActiveTab(value)}>
            <TabsHeader>
              {tabsData.map((tab) => (
                <Tab key={tab.value} value={tab.value}>
                  {tab.label}
                </Tab>
              ))}
            </TabsHeader>
            <TabsBody>
              {tabsData.map((tab) => (
                <TabPanel key={tab.value} value={tab.value}>
                  <SummaryTable summaryData={tab.summaryData} />
                  <MainTable mainData={mainData} />
                </TabPanel>
              ))}
            </TabsBody>
          </Tabs>
        </CardBody>
      </Card>
    </div>
  );
}

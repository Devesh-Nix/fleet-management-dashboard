// src/pages/Administration/TripReport.jsx
import React, { useState, useEffect } from "react";
import { Card, CardBody, Typography, Button, IconButton, Tabs, TabsHeader, TabsBody, Tab, TabPanel } from "@material-tailwind/react";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import SimpleTable from "../components/SimpleTable";
import DelayReportTable from "../components/DelayReportTable";
import GeofenceEventsReport from "../components/GeofenceReport";

// Only these columns will be shown (case-insensitive match)
const REQUIRED_COLUMNS = [
  "trip#", "vehicle#", "vendor", "driver name", "driver#", "lane", "trip type",
  "sch departure date","sch departure time", "actual departure date","actual departure time", "dep gap hrs", "otd", "expected arrival date","expected arrival time"
];

export default function TripReport() {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [columns, setColumns] = useState([]);  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("report-trip");
  const [activeGeofenceTab, setActiveGeofenceTab] = useState("vehicle-no");

  // Pagination state
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 40;

  useEffect(() => {
    async function fetchAndParseXlsx() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/VT.xlsx");
        if (!response.ok) throw new Error("Failed to fetch reports.xlsx");
        const arrayBuffer = await response.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: "array" });
        if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
          throw new Error("No worksheets found in the Excel file");
        }
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        if (!jsonData || jsonData.length === 0) {
          throw new Error("No data found in the Excel file");
        }
        const headers = jsonData[0] || [];
        const headerMap = headers.map(h => (h || "").toString().trim().toLowerCase());
        const requiredIndices = REQUIRED_COLUMNS.map(col =>
          headerMap.findIndex(h => h === col)
        );
        const filteredColumns = REQUIRED_COLUMNS.filter((col, idx) => requiredIndices[idx] !== -1);
        const filteredIndices = requiredIndices.filter(idx => idx !== -1);

        // Format rows
        const filteredRows = jsonData.slice(1).map(row =>
          filteredIndices.map((idx, colIndex) => {
            const header = filteredColumns[colIndex].toLowerCase();
            const cell = row[idx];

            const isDateTimeField =
              header === "sch departure date & time" ||
              header === "actual departure date & time" ||
              header === "expected arrival date & time";

            if (isDateTimeField && cell && !isNaN(cell)) {
              const excelDate = new Date(Math.round((cell - 25569) * 86400 * 1000));
              const day = String(excelDate.getDate()).padStart(2, "0");
              const month = String(excelDate.getMonth() + 1).padStart(2, "0");
              const year = excelDate.getFullYear();
              const hours = String(excelDate.getHours()).padStart(2, "0");
              const minutes = String(excelDate.getMinutes()).padStart(2, "0");
              return `${day}/${month}/${year} ${hours}:${minutes}`;
            }

            return cell !== null && cell !== undefined ? String(cell) : "";
          })
        );

        setColumns(filteredColumns);
        setData(filteredRows);
        setPage(1);
      } catch (err) {
        setError(err.message);
        setColumns([]);
        setData([]);
      } finally {
        setLoading(false);
      }
    }

    fetchAndParseXlsx();
  }, []);

  const totalPages = Math.ceil(data.length / PAGE_SIZE);
  const paginatedData = data.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const tabsData = [
    {
      label: "Trip Report",
      value: "report-trip",
    },
    {
      label: "Summary Report",
      value: "summary-report",
    },
    {
      label: "Geofence Report",
      value: "geofence-report",
    },
    {
      label: "Delay Report",
      value: "delay-report",
    },
    {
      label: "Custom",
      value: "custom",
    },
  ];

  if (loading) {
    return (
      <div className="p-4">
        <Card className="rounded-xl shadow-sm">
          <CardBody>
            <div className="flex justify-center items-center h-32">
              <Typography>Loading trip data...</Typography>
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4">
      {error && (
        <Card className="rounded-xl shadow-sm mb-4 bg-red-50">
          <CardBody>
            <Typography color="red" className="mb-2">
              Error: {error}
            </Typography>
            <Typography variant="small" color="gray">
              Please check the reports.xlsx file in the public folder.
            </Typography>
          </CardBody>
        </Card>
      )}

      <Card className="rounded-xl shadow-sm">
        <CardBody>
          <Tabs value={activeTab} onChange={setActiveTab}>
            <TabsHeader
              indicatorProps={{
                // Changed to gradient
                className: "bg-gradient-to-r from-[#b39ddb] to-[#7e57c2]",
              }}
            >
              {tabsData.map(({ label, value }) => (
                <Tab key={value} value={value}>
                  {label}
                </Tab>
              ))}
            </TabsHeader>
            <TabsBody>
              <TabPanel value="overview" className="p-0 pt-4">
                <div className="text-center py-8">
                  <Typography variant="h6" color="blue-gray" className="mb-2">
                    Trip Report Dashboard
                  </Typography>
                  <Typography color="gray" className="mb-4">
                    Welcome to the Trip Detail Report system. Click on the "Report Trip" tab to view the detailed trip data.
                  </Typography>
                  <Typography variant="small" color="gray">
                    Total Records Available: {data.length}
                  </Typography>
                </div>
              </TabPanel>
              
              <TabPanel value="report-trip" className="p-0 pt-4">
                {columns.length > 0 && data.length >= 0 ? (
                  <>
                    <SimpleTable
                      title="Trip Detail Report"
                      columns={columns}
                      data={paginatedData}
                    />
                    {/* Pagination controls */}
                    <div className="flex items-center justify-between mt-4">
                      <Typography variant="small" color="gray">
                        Showing {paginatedData.length} of {data.length} trip record(s)
                      </Typography>
                      <div className="flex items-center gap-2">
                        <IconButton
                          variant="outlined"
                          size="sm"
                          onClick={() => setPage(p => Math.max(1, p - 1))}
                          disabled={page === 1}
                        >
                          <ChevronLeftIcon className="w-4 h-4" />
                        </IconButton>
                        <Typography variant="small" className="mx-2">
                          Page {page} of {totalPages}
                        </Typography>
                        <IconButton
                          variant="outlined"
                          size="sm"
                          onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                          disabled={page === totalPages}
                        >
                          <ChevronRightIcon className="w-4 h-4" />
                        </IconButton>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8">
                    <Typography color="gray">
                      No trip data available.
                    </Typography>
                  </div>
                )}
              </TabPanel>

              <TabPanel value="summary-report" className="p-0 pt-4">
                <div className="text-center py-12">
                  <Typography variant="h6" color="blue-gray" className="mb-2">
                    Summary Report
                  </Typography>
                  <Typography color="gray" className="mb-4">
                    This section will display summary statistics and analytics for trip data.
                  </Typography>
                  <Typography variant="small" color="gray">
                    Content coming soon...
                  </Typography>
                </div>
              </TabPanel>

              <TabPanel value="geofence-report" className="p-0 pt-4">
                <div className="mb-4">
                  {/* Enhanced Geofence Tab Selector */}
                  <div className="flex flex-wrap gap-2 mb-4 p-2 bg-gray-50 rounded-lg">
                    <Typography variant="small" className="text-gray-600 font-medium mr-4 py-2">
                      View By:
                    </Typography>
                    {[
                      { key: "vehicle-no", label: "Vehicle Number" },
                      { key: "driver-info", label: "Driver Information" },
                      { key: "geofence-name", label: "Geofence Name" },
                      { key: "entry-time", label: "Entry Time" },
                      { key: "exit-time", label: "Exit Time" },
                      { key: "duration", label: "Duration" },
                      { key: "status", label: "Status" }
                    ].map((tab) => (
                      <Button
                        key={tab.key}
                        size="sm"
                        variant={activeGeofenceTab === tab.key ? "filled" : "outlined"}
                        color={activeGeofenceTab === tab.key ? "blue" : "gray"}
                        onClick={() => setActiveGeofenceTab(tab.key)}
                        className="text-xs"
                      >
                        {tab.label}
                      </Button>
                    ))}
                  </div>
                  <GeofenceEventsReport tab={activeGeofenceTab} />
                </div>
              </TabPanel>

              <TabPanel value="delay-report" className="p-0 pt-4">
                <Typography variant="h6" color="blue-gray" className="mb-2">
                  Vehicle Delay Management Report
                </Typography>
                <DelayReportTable
                  title="Vehicle Delay Report"
                  showFilters={true}
                  showPagination={true}
                  pageSize={25}
                />
              </TabPanel>

              <TabPanel value="custom" className="p-0 pt-4">
                <div className="text-center py-12">
                  <Typography variant="h6" color="blue-gray" className="mb-2">
                    Custom Reports
                  </Typography>
                  <Typography color="gray" className="mb-4">
                    This section will allow you to create and view custom reports based on your specific requirements.
                  </Typography>
                  <Typography variant="small" color="gray">
                    Content coming soon...
                  </Typography>
                </div>
              </TabPanel>
            </TabsBody>
          </Tabs>
        </CardBody>
      </Card>
    </div>
  );
}
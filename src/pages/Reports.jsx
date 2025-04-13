// src/pages/Administration/TripReport.jsx
import React, { useState, useEffect } from "react";
import { Card, CardBody, Typography, Button } from "@material-tailwind/react";
import SimpleTable from "../components/SimpleTable";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";

export default function TripReport() {
  const [tripReportData, setTripReportData] = useState([]);
  // Define static headers (order must correspond to the excel data order)
  const staticTripReportColumns = [
    "Trip ID",
    "Vehicle ID",
    "Vendor",
    "Driver Name",
    "Driver ID",
    "Lane",
    "Trip Type",
    "Scheduled Departure",
    "Actual Departure",
    "Departure Gap (hrs)",
    "OTD",
    "Expected Arrival",
    "Actual Arrival",
  ];
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function loadExcelData() {
      try {
        // Fetch the Excel file from the public folder.
        const res = await fetch("/reports.xlsx");
        if (!res.ok) throw new Error("Could not load Excel file");
        const arrayBuffer = await res.arrayBuffer();
        // Parse the Excel file with SheetJS.
        const workbook = XLSX.read(arrayBuffer, { type: "array" });
        // Let's assume that the Trip Report is on the first sheet.
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        // Convert the worksheet to an array of arrays.
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        // We ignore the first row (headers from the Excel file) and use our static headers.
        const rows = jsonData.slice(1);
        setTripReportData(rows);
        setLoading(false);
      } catch (error) {
        console.error("Error loading Excel data:", error);
        setLoading(false);
      }
    }
    loadExcelData();
  }, []);

  if (loading) {
    return (
      <div className="p-4">
        <Typography variant="h6">Loading Trip Report...</Typography>
      </div>
    );
  }

  return (
    <div className="p-4">
      <Typography variant="h4" className="mb-4">
        Trip Report
      </Typography>
      <Card className="rounded-xl shadow-sm">
        <CardBody>
          <SimpleTable
            title="Trip Report"
            columns={staticTripReportColumns}
            data={tripReportData}
          />
          <div className="mt-4">
            <Button color="blue" onClick={() => navigate("/reports")}>
              Back to Reports Dashboard
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

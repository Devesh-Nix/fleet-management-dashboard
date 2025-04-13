// src/pages/Administration/TripReport.jsx
import React, { useState, useEffect } from "react";
import { Card, CardBody, Typography, Button } from "@material-tailwind/react";
import SimpleTable from "../components/SimpleTable";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";

// Mapping: keys are expected Excel header names (in lowercase, trimmed),
// and values are the static display names you want to show.
const tripMapping = {
  "trip#": "Trip ID",
  "vehicle#": "Vehicle ID",
  "vendor": "Vendor",
  "driver name": "Driver Name",
  "driver#": "Driver ID",
  "lane": "Lane",
  "trip type": "Trip Type",
  "sch departure date & time": "Scheduled Departure",
  "actual departure date & time": "Actual Departure",
  "dep gap hrs": "Departure Gap (hrs)",
  "otd": "OTD",
  "expected arrival date & time": "Expected Arrival",
  "actual arr date & time": "Actual Arrival",
};

// Define indices for columns that are date/time fields (in the final order).
// Based on our mapping order, we assume the following indices (0-based):
// Scheduled Departure -> index 7, Actual Departure -> index 8,
// Expected Arrival -> index 10, Actual Arrival -> index 11.
const tripDateIndices = [7, 8, 10, 11];

// Helper function: Converts a value to a date string if possible.
const formatDateTime = (value) => {
  const d = new Date(value);
  return isNaN(d.getTime()) ? value : d.toLocaleString();
};

// Helper function to load report data from a specified sheet.
// It uses the mapping to pick only the desired columns and formats date columns.
const loadReportData = (workbook, sheetName, mapping, dateIndices) => {
  const worksheet = workbook.Sheets[sheetName];
  if (!worksheet) return { columns: [], rows: [] };

  // Convert the worksheet to an array of arrays.
  const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
  if (jsonData.length === 0) return { columns: [], rows: [] };

  // Get the header row from Excel and normalize it (trim and lowercase).
  const excelHeaders = jsonData[0].map((h) => h.toString().trim().toLowerCase());
  console.log("Excel Headers for sheet", sheetName, ":", excelHeaders);

  // For each expected header key (from the mapping), find its index in the Excel header row.
  const desiredKeys = Object.keys(mapping);
  const indices = desiredKeys.map((key) => {
    const idx = excelHeaders.findIndex((h) => h === key);
    if (idx === -1) {
      console.warn(`Expected header "${key}" not found in sheet "${sheetName}". Available headers:`, excelHeaders);
    }
    return idx;
  });
  console.log("Mapping indices:", indices);

  // Static display headers defined in the mapping.
  const staticHeaders = Object.values(mapping);

  // Process each row (skip the header row)
  const rows = jsonData.slice(1).map((row) => {
    // For each desired header, get the corresponding cell value.
    let newRow = indices.map((idx) => (idx >= 0 ? row[idx] || "" : ""));
    // Format the date/time fields based on our dateIndices.
    if (dateIndices && dateIndices.length > 0) {
      dateIndices.forEach((di) => {
        if (newRow[di]) {
          newRow[di] = formatDateTime(newRow[di]);
        }
      });
    }
    // Ensure no Date objects remain (convert any lingering Date object to string)
    newRow = newRow.map((cell) => (cell instanceof Date ? cell.toLocaleString() : cell));
    return newRow;
  });

  return { columns: staticHeaders, rows };
};

export default function TripReport() {
  const [tripReport, setTripReport] = useState({ columns: [], rows: [] });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function loadExcelData() {
      try {
        // Fetch the Excel file from the public folder.
        const res = await fetch("/reports.xlsx");
        if (!res.ok) throw new Error("Could not load Excel file");
        const arrayBuffer = await res.arrayBuffer();

        // Parse the workbook with cellDates enabled.
        const workbook = XLSX.read(arrayBuffer, { type: "array", cellDates: true });
        // Assume the Trip Detail Report is in the first sheet.
        const sheetName = workbook.SheetNames[0];
        const tripData = loadReportData(workbook, sheetName, tripMapping, tripDateIndices);
        console.log("Trip Report Data:", tripData);
        setTripReport(tripData);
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
        Trip Detail Report
      </Typography>
      <Card className="rounded-xl shadow-sm">
        <CardBody>
          <SimpleTable title="Trip Detail Report" columns={tripReport.columns} data={tripReport.rows} />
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

// src/pages/Administration/TripReport.jsx
import React, { useState, useEffect } from "react";
import { Card, CardBody, Typography, IconButton, Menu, MenuHandler, MenuList, MenuItem, Input } from "@material-tailwind/react";
import Button from "../components/common/Button";
import { ChevronLeftIcon, ChevronRightIcon, ArrowDownTrayIcon, CalendarDaysIcon } from "@heroicons/react/24/outline";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from 'jspdf-autotable';
import { fetchFilteredGoogleSheetsData, formatDateTimeCell } from "../services/googleSheetsService";
import SimpleTable from "../components/SimpleTable";
import DelayReportTable from "../components/DelayReportTable";
import GeofenceEventsReport from "../components/GeofenceReport";

// Google Sheets URL - Vehicle data sheet (updated link)
const GOOGLE_SHEETS_URL = "https://docs.google.com/spreadsheets/d/19XrvovLDJsG7sip2Xx8K8ldBuu038scHyCBkyO91ebE/edit?gid=0#gid=0";

// Only these columns will be shown (case-insensitive match)
const REQUIRED_COLUMNS = [
  "start date","end date","vehicle number", "start location", "end location","start location latitude","start location longitude",  
  "end location latitude","end location longitude", "status", "duration", "distance", "avg speed"
];

export default function TripReport() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [data, setData] = useState([]);
  const [columns, setColumns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Persist tab selection in localStorage
  const getInitialTab = () => localStorage.getItem("reportsActiveTab") || "report-trip";
  const [activeTab, setActiveTab] = useState(getInitialTab());

  useEffect(() => {
    localStorage.setItem("reportsActiveTab", activeTab);
  }, [activeTab]);

  // Pagination state
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 40;

  // Date filter state
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filteredData, setFilteredData] = useState([]);

  // Helper function to filter data by date range
  const getFilteredDataForDownload = () => {
    if (!startDate || !endDate) {
      return data; // Return all data if no date filter is applied
    }

    const startDateObj = new Date(startDate);
    const endDateObj = new Date(endDate);
    
    // Set start date to beginning of day and end date to end of day
    startDateObj.setHours(0, 0, 0, 0); // Start of the start date
    endDateObj.setHours(23, 59, 59, 999); // End of the end date

    console.log('Filter Debug - Start Date:', startDate, 'End Date:', endDate);
    console.log('Filter Debug - Start Date Obj:', startDateObj, 'End Date Obj:', endDateObj);

    // Find the start date column index (case-insensitive)
    const startDateColumnIndex = columns.findIndex(col => 
      col.toLowerCase().includes('start date')
    );

    console.log('Filter Debug - Start Date Column Index:', startDateColumnIndex);
    console.log('Filter Debug - Columns:', columns);

    if (startDateColumnIndex === -1) {
      console.log('Filter Debug - Start date column not found');
      return data; // Return all data if start date column is not found
    }

    const filteredResults = data.filter(row => {
      const rowStartDate = row[startDateColumnIndex];
      if (!rowStartDate) {
        console.log('Filter Debug - Row has no start date:', row);
        return false;
      }

      // Parse the date from the row (handle various date formats)
      let rowDate;
      try {
        // Handle DD/MM/YYYY,HH:MMAM/PM or DD/MM/YYYY HH:MM:SS format
        if (typeof rowStartDate === 'string' && rowStartDate.includes('/')) {
          // Split by both comma and space to handle different separators
          let datePart;
          if (rowStartDate.includes(',')) {
            datePart = rowStartDate.split(',')[0]; // Get date part before comma
          } else {
            datePart = rowStartDate.split(' ')[0]; // Get date part before space
          }
          
          const [day, month, yearPart] = datePart.split('/');
          
          // Clean the year part (remove any trailing characters)
          const year = yearPart ? yearPart.replace(/[^0-9]/g, '') : '';
          
          console.log('Filter Debug - Parsing date parts:', { day, month, year, datePart, original: rowStartDate });
          
          // Validate date parts
          if (!day || !month || !year || isNaN(day) || isNaN(month) || isNaN(year)) {
            console.log('Filter Debug - Invalid date parts after cleaning:', { day, month, year, original: rowStartDate });
            return false;
          }
          
          rowDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day)); // month is 0-indexed
        } else if (typeof rowStartDate === 'string' && rowStartDate.includes('-')) {
          // Handle YYYY-MM-DD format
          rowDate = new Date(rowStartDate);
        } else {
          // Try direct parsing
          rowDate = new Date(rowStartDate);
        }

        if (isNaN(rowDate.getTime())) {
          console.log('Filter Debug - Invalid date created:', rowStartDate, rowDate);
          return false;
        }
        
        const isInRange = rowDate >= startDateObj && rowDate <= endDateObj;
        console.log('Filter Debug - Date comparison:', {
          original: rowStartDate,
          parsed: rowDate,
          startDateObj,
          endDateObj,
          isInRange
        });
        
        return isInRange;
      } catch (error) {
        console.error('Filter Debug - Error parsing date:', rowStartDate, error);
        return false;
      }
    });

    console.log('Filter Debug - Total data rows:', data.length, 'Filtered rows:', filteredResults.length);
    return filteredResults;
  };

  // Download functions
  const downloadExcel = () => {
    const dataToDownload = getFilteredDataForDownload();
    
    if (!dataToDownload.length || !columns.length) {
      alert(t('reports.download.noData'));
      return;
    }

    // Calculate Grand Totals
    const distanceIndex = columns.findIndex(col => col.toLowerCase().includes('distance'));
    const durationIndex = columns.findIndex(col => col.toLowerCase().includes('duration'));
    
    let totalDistance = 0;
    let totalDuration = 0;
    
    dataToDownload.forEach(row => {
      // Calculate total distance
      if (distanceIndex !== -1) {
        const distanceStr = String(row[distanceIndex] || '').trim();
        const distanceValue = parseFloat(distanceStr.replace(/[^0-9.]/g, ''));
        if (!isNaN(distanceValue) && distanceValue > 0) {
          totalDistance += distanceValue;
        }
      }
      
      // Calculate total duration
      if (durationIndex !== -1) {
        const durationStr = String(row[durationIndex] || '').trim();
        let durationValue = 0;
        
        if (durationStr) {
          let cleanDuration = durationStr.replace(/[^0-9:.]/g, '');
          
          if (cleanDuration.includes(':')) {
            const parts = cleanDuration.split(':');
            if (parts.length >= 2) {
              const hours = parseFloat(parts[0]) || 0;
              const minutes = parseFloat(parts[1]) || 0;
              durationValue = hours + (minutes / 60);
            }
          } else if (cleanDuration) {
            const numValue = parseFloat(cleanDuration);
            if (!isNaN(numValue)) {
              durationValue = numValue > 24 ? numValue / 60 : numValue;
            }
          }
          
          if (!isNaN(durationValue) && durationValue > 0) {
            totalDuration += durationValue;
          }
        }
      }
    });

    // Format total duration
    const totalHours = Math.floor(totalDuration);
    const totalMinutes = Math.round((totalDuration - totalHours) * 60);
    const formattedDuration = `${totalHours}h ${totalMinutes}m`;

    // Create workbook and worksheet
    const wb = XLSX.utils.book_new();
    
    // Prepare data with Grand Total
    const wsData = [
      columns, 
      ...dataToDownload,
      [], // Empty row
      ['GRAND TOTAL', '', '', '', '', '', '', '', '', '', '', ''], // Empty cells for spacing
      ['Total Distance:', `${totalDistance.toFixed(2)} km`, '', '', '', '', '', '', '', '', '', ''],
      ['Total Duration:', formattedDuration, '', '', '', '', '', '', '', '', '', ''],
      ['Total Records:', dataToDownload.length, '', '', '', '', '', '', '', '', '', '']
    ];
    
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    
    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(wb, ws, "Trip Report");
    
    // Generate filename with date range
    const dateRange = startDate && endDate ? `_${startDate}_to_${endDate}` : '';
    const currentDate = new Date().toISOString().split('T')[0];
    const filename = `trip-report${dateRange}_${currentDate}.xlsx`;
    
    // Save file
    XLSX.writeFile(wb, filename);
  };

  const downloadCSV = () => {
    const dataToDownload = getFilteredDataForDownload();
    
    if (!dataToDownload.length || !columns.length) {
      alert(t('reports.download.noData'));
      return;
    }

    // Calculate Grand Totals
    const distanceIndex = columns.findIndex(col => col.toLowerCase().includes('distance'));
    const durationIndex = columns.findIndex(col => col.toLowerCase().includes('duration'));
    
    let totalDistance = 0;
    let totalDuration = 0;
    
    dataToDownload.forEach(row => {
      // Calculate total distance
      if (distanceIndex !== -1) {
        const distanceStr = String(row[distanceIndex] || '').trim();
        const distanceValue = parseFloat(distanceStr.replace(/[^0-9.]/g, ''));
        if (!isNaN(distanceValue) && distanceValue > 0) {
          totalDistance += distanceValue;
        }
      }
      
      // Calculate total duration
      if (durationIndex !== -1) {
        const durationStr = String(row[durationIndex] || '').trim();
        let durationValue = 0;
        
        if (durationStr) {
          let cleanDuration = durationStr.replace(/[^0-9:.]/g, '');
          
          if (cleanDuration.includes(':')) {
            const parts = cleanDuration.split(':');
            if (parts.length >= 2) {
              const hours = parseFloat(parts[0]) || 0;
              const minutes = parseFloat(parts[1]) || 0;
              durationValue = hours + (minutes / 60);
            }
          } else if (cleanDuration) {
            const numValue = parseFloat(cleanDuration);
            if (!isNaN(numValue)) {
              durationValue = numValue > 24 ? numValue / 60 : numValue;
            }
          }
          
          if (!isNaN(durationValue) && durationValue > 0) {
            totalDuration += durationValue;
          }
        }
      }
    });

    // Format total duration
    const totalHours = Math.floor(totalDuration);
    const totalMinutes = Math.round((totalDuration - totalHours) * 60);
    const formattedDuration = `${totalHours}h ${totalMinutes}m`;

    // Create CSV content with Grand Total
    const csvContent = [
      columns.join(','), // Headers
      ...dataToDownload.map(row => 
        row.map(cell => {
          // Escape cells containing commas, quotes, or newlines
          if (typeof cell === 'string' && (cell.includes(',') || cell.includes('"') || cell.includes('\n'))) {
            return `"${cell.replace(/"/g, '""')}"`;
          }
          return cell;
        }).join(',')
      ),
      '', // Empty row
      'GRAND TOTAL', // Section header
      `Total Distance,${totalDistance.toFixed(2)} km`, 
      `Total Duration,${formattedDuration}`,
      `Total Records,${dataToDownload.length}`
    ].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    // Generate filename with date range
    const dateRange = startDate && endDate ? `_${startDate}_to_${endDate}` : '';
    const currentDate = new Date().toISOString().split('T')[0];
    const filename = `trip-report${dateRange}_${currentDate}.csv`;
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadPDF = () => {
    const dataToDownload = getFilteredDataForDownload();
    
    if (!dataToDownload.length || !columns.length) {
      alert(t('reports.download.noData'));
      return;
    }

    try {
      // Create new PDF document
      const doc = new jsPDF('l', 'mm', 'a4'); // landscape orientation for better table fitting
      
      // Manually attach autoTable if it's not attached
      if (typeof doc.autoTable !== 'function') {
        console.log('Manually attaching autoTable to jsPDF instance');
        doc.autoTable = (options) => autoTable(doc, options);
      }
      
      // Add title
      doc.setFontSize(16);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(6, 71, 55); // Dark green color to match theme
      doc.text('VEYZA', 14, 15);
      doc.text('Trip Detail Report', 14, 22);
      
      // Add date
      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      const currentDate = new Date().toLocaleDateString();
      doc.text(`Generated on: ${currentDate}`, 14, 28);
      
      // Add date range filter info if applied
      if (startDate && endDate) {
        doc.setFontSize(9);
        doc.setTextColor(50, 50, 50);
        doc.text(`Date Range: ${startDate} to ${endDate}`, 14, 34);
      }
      
      // Calculate Grand Totals
      const distanceIndex = columns.findIndex(col => col.toLowerCase().includes('distance'));
      const durationIndex = columns.findIndex(col => col.toLowerCase().includes('duration'));
      
      let totalDistance = 0;
      let totalDuration = 0; // in hours
      
      dataToDownload.forEach(row => {
        // Calculate total distance
        if (distanceIndex !== -1) {
          const distanceStr = String(row[distanceIndex] || '').trim();
          const distanceValue = parseFloat(distanceStr.replace(/[^0-9.]/g, ''));
          if (!isNaN(distanceValue) && distanceValue > 0) {
            totalDistance += distanceValue;
          }
        }
        
        // Calculate total duration
        if (durationIndex !== -1) {
          const durationStr = String(row[durationIndex] || '').trim();
          let durationValue = 0;
          
          // Handle different duration formats
          if (durationStr) {
            let cleanDuration = durationStr.replace(/[^0-9:.]/g, '');
            
            if (cleanDuration.includes(':')) {
              // Handle "HH:MM" format
              const parts = cleanDuration.split(':');
              if (parts.length >= 2) {
                const hours = parseFloat(parts[0]) || 0;
                const minutes = parseFloat(parts[1]) || 0;
                durationValue = hours + (minutes / 60);
              }
            } else if (cleanDuration) {
              // Handle decimal hours or minutes
              const numValue = parseFloat(cleanDuration);
              if (!isNaN(numValue)) {
                durationValue = numValue > 24 ? numValue / 60 : numValue;
              }
            }
            
            if (!isNaN(durationValue) && durationValue > 0) {
              totalDuration += durationValue;
            }
          }
        }
      });
      
      // Format total duration
      const totalHours = Math.floor(totalDuration);
      const totalMinutes = Math.round((totalDuration - totalHours) * 60);
      const formattedDuration = `${totalHours}h ${totalMinutes}m`;
      
      // Find column indices for merging lat/long columns
      const startLatIndex = columns.findIndex(col => col.toLowerCase().includes('start location latitude'));
      const startLngIndex = columns.findIndex(col => col.toLowerCase().includes('start location longitude'));
      const endLatIndex = columns.findIndex(col => col.toLowerCase().includes('end location latitude'));
      const endLngIndex = columns.findIndex(col => col.toLowerCase().includes('end location longitude'));
      
      // Create modified columns array for PDF
      const pdfColumns = [...columns];
      const columnsToRemove = [];
      
      // Replace start lat/lng columns with merged column
      if (startLatIndex !== -1 && startLngIndex !== -1) {
        pdfColumns[startLatIndex] = 'start lat/long';
        columnsToRemove.push(startLngIndex);
      }
      
      // Replace end lat/lng columns with merged column
      if (endLatIndex !== -1 && endLngIndex !== -1) {
        pdfColumns[endLatIndex] = 'end lat/long';
        columnsToRemove.push(endLngIndex);
      }
      
      // Remove the duplicate longitude columns
      const finalColumns = pdfColumns.filter((_, index) => !columnsToRemove.includes(index));
      
      // Prepare table data with merged lat/long columns
      const tableData = dataToDownload.map(row => {
        const newRow = [...row];
        
        // Merge start lat/lng if both columns exist
        if (startLatIndex !== -1 && startLngIndex !== -1) {
          const startLat = String(row[startLatIndex] || '');
          const startLng = String(row[startLngIndex] || '');
          newRow[startLatIndex] = `${startLat}, ${startLng}`;
        }
        
        // Merge end lat/lng if both columns exist
        if (endLatIndex !== -1 && endLngIndex !== -1) {
          const endLat = String(row[endLatIndex] || '');
          const endLng = String(row[endLngIndex] || '');
          newRow[endLatIndex] = `${endLat}, ${endLng}`;
        }
        
        // Remove the duplicate longitude columns and limit cell length
        return newRow
          .filter((_, index) => !columnsToRemove.includes(index))
          .map(cell => {
            const cellStr = String(cell || '');
            return cellStr.length > 50 ? cellStr.substring(0, 47) + '...' : cellStr;
          });
      });
      
      // Create table using autoTable method on doc
      const tableResult = doc.autoTable({
        head: [finalColumns],
        body: tableData,
        startY: startDate && endDate ? 45 : 40, // Adjust based on whether date range is shown
        styles: {
          fontSize: 8,
          cellPadding: 2,
        },
        headStyles: {
          fillColor: [6, 71, 55], // Dark green color to match theme
          textColor: 255,
          fontSize: 9,
          fontStyle: 'bold',
        },
        alternateRowStyles: {
          fillColor: [245, 247, 250], // Light gray for alternate rows
        },
        margin: { top: 45, right: 14, bottom: 35, left: 14 }, // Increase bottom margin for Grand Total
        theme: 'grid',
        tableWidth: 'auto',
        columnStyles: {
          // Auto-adjust column widths based on content
          0: { cellWidth: 'auto' }, // start date
          1: { cellWidth: 'auto' }, // end date
          2: { cellWidth: 'auto' }, // vehicle number
          3: { cellWidth: 'auto' }, // start location
          4: { cellWidth: 'auto' }, // end location
        },
      });
      
      // Add Grand Total section
      const finalY = doc.lastAutoTable.finalY || 100;
      const grandTotalY = finalY + 15;
      
      // Add Grand Total header
      doc.setFontSize(14);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(6, 71, 55);
      doc.text('GRAND TOTAL', 14, grandTotalY);
      
      // Add Grand Total box
      doc.setDrawColor(6, 71, 55);
      doc.setFillColor(245, 247, 250);
      doc.rect(14, grandTotalY + 5, 120, 25, 'FD'); // Filled rectangle
      
      // Add Grand Total content
      doc.setFontSize(11);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(6, 71, 55);
      
      // Total Distance
      doc.text('Total Distance:', 20, grandTotalY + 15);
      doc.setTextColor(0, 0, 0);
      doc.text(`${totalDistance.toFixed(2)} km`, 70, grandTotalY + 15);
      
      // Total Duration
      doc.setTextColor(6, 71, 55);
      doc.text('Total Duration:', 20, grandTotalY + 22);
      doc.setTextColor(0, 0, 0);
      doc.text(formattedDuration, 70, grandTotalY + 22);
      
      // Add record count
      doc.setFontSize(9);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text(`Total Records: ${dataToDownload.length}`, 20, grandTotalY + 35);
      
      // Reset text color for footer
      doc.setTextColor(0, 0, 0);
      
      // Add footer with page numbers
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.text(
          `Page ${i} of ${pageCount}`,
          doc.internal.pageSize.getWidth() - 30,
          doc.internal.pageSize.getHeight() - 10
        );
      }
      
      // Generate filename with date range
      const dateRange = startDate && endDate ? `_${startDate}_to_${endDate}` : '';
      const date = new Date().toISOString().split('T')[0];
      const filename = `trip-report${dateRange}_${date}.pdf`;
      
      // Save the PDF
      doc.save(filename);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    }
  };

  useEffect(() => {
    async function fetchAndParseGoogleSheets() {
      setLoading(true);
      setError(null);
      try {
        const { columns: filteredColumns, data: rawData } = await fetchFilteredGoogleSheetsData(
          GOOGLE_SHEETS_URL,
          REQUIRED_COLUMNS
        );

        // Format date/time fields in the data
        const formattedData = rawData.map(row =>
          row.map((cell, colIndex) => {
            const columnName = filteredColumns[colIndex];
            return formatDateTimeCell(cell, columnName);
          })
        );

        setColumns(filteredColumns);
        setData(formattedData);
        setFilteredData(formattedData);
        setPage(1);
      } catch (err) {
        console.error('Google Sheets fetch error:', err);
        setError(err.message);
        setColumns([]);
        setData([]);
        setFilteredData([]);
      } finally {
        setLoading(false);
      }
    }

    fetchAndParseGoogleSheets();
  }, []);

  // Filter data when date range changes
  useEffect(() => {
    if (!startDate || !endDate) {
      setFilteredData(data);
      setPage(1);
      return;
    }

    const filtered = getFilteredDataForDownload();
    setFilteredData(filtered);
    setPage(1);
  }, [startDate, endDate, data]);

  const totalPages = Math.ceil(filteredData.length / PAGE_SIZE);
  const paginatedData = filteredData.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const tabsData = [
    { label: "Trip Report", value: "report-trip" },
    { label: "Summary Report", value: "summary-report" },
    { label: "Geofence Report", value: "geofence-report" },
    { label: "Delay Report", value: "delay-report" },
    { label: "Custom", value: "custom" },
  ];

  if (loading) {
    return (
      <div className="p-4">
        <Card className="rounded-xl shadow-sm">
          <CardBody>
            <div className="flex justify-center items-center h-32">
              <Typography>{t('reports.loading.tripData')}</Typography>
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
              {t('reports.error.title')}: {error}
            </Typography>
            <Typography variant="small" color="gray">
              {t('reports.error.checkFile')}
            </Typography>
          </CardBody>
        </Card>
      )}

      <Card className="rounded-xl shadow-sm">
        <CardBody>
          {/* Custom Tab Navigation */}
          <div className="mb-8">
            <div className="flex items-center justify-center bg-gray-50 rounded-xl border p-1">
              <div className="flex items-center w-full max-w-4xl">
                <Button
                  variant={activeTab === "report-trip" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setActiveTab("report-trip")}
                  className={`flex-1 min-w-0 ${
                    activeTab === "report-trip" 
                      ? "shadow-lg" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t('reports.tabs.tripReport')}
                </Button>
                <Button
                  variant={activeTab === "summary-report" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setActiveTab("summary-report")}
                  className={`flex-1 min-w-0 ${
                    activeTab === "summary-report" 
                      ? "shadow-lg" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t('reports.tabs.summaryReport')}
                </Button>
                <Button
                  variant={activeTab === "geofence-report" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setActiveTab("geofence-report")}
                  className={`flex-1 min-w-0 ${
                    activeTab === "geofence-report" 
                      ? "shadow-lg" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t('reports.tabs.geofenceReport')}
                </Button>
                <Button
                  variant={activeTab === "delay-report" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setActiveTab("delay-report")}
                  className={`flex-1 min-w-0 ${
                    activeTab === "delay-report" 
                      ? "shadow-lg" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t('reports.tabs.delayReport')}
                </Button>
                <Button
                  variant={activeTab === "custom" ? "primary" : "ghost"}
                  size="md"
                  onClick={() => setActiveTab("custom")}
                  className={`flex-1 min-w-0 ${
                    activeTab === "custom" 
                      ? "shadow-lg" 
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t('reports.tabs.custom')}
                </Button>
              </div>
            </div>
          </div>

          {/* Tab Content */}
          {activeTab === "overview" && (
            <div className="p-0 pt-4">
              <div className="text-center py-8">
                <Typography variant="h6" color="blue-gray" className="mb-2">
                  {t('reports.overview.title')}
                </Typography>
                <Typography color="gray" className="mb-4">
                  {t('reports.overview.description')}
                </Typography>
                <Typography variant="small" color="gray">
                  {t('reports.overview.totalRecords', { count: data.length })}
                </Typography>
              </div>
            </div>
          )}
          
          {activeTab === "report-trip" && (
            <div className="p-0 pt-4">
              {columns.length > 0 && data.length >= 0 ? (
                <>
                  {/* Header with title and download button */}
                  <div className="flex items-center justify-between mb-6">
                    <Typography variant="h5" color="blue-gray" className="font-semibold">
                      {t('reports.tripReport.title')}
                    </Typography>
                    <Menu placement="bottom-end">
                      <MenuHandler>
                        <Button
                          variant="outline"
                          size="md"
                          className="flex items-center gap-2"
                          disabled={!data.length}
                        >
                          <ArrowDownTrayIcon className="w-4 h-4" />
                          {t('reports.download.button')}
                        </Button>
                      </MenuHandler>
                      <MenuList className="min-w-[180px]">
                        <MenuItem
                          onClick={downloadExcel}
                          className="flex items-center gap-2 py-2"
                        >
                          <span className="text-green-600">📊</span>
                          {t('reports.download.excel')}
                        </MenuItem>
                        <MenuItem
                          onClick={downloadCSV}
                          className="flex items-center gap-2 py-2"
                        >
                          <span className="text-blue-600">📄</span>
                          {t('reports.download.csv')}
                        </MenuItem>
                        <MenuItem
                          onClick={downloadPDF}
                          className="flex items-center gap-2 py-2"
                        >
                          <span className="text-red-600">📋</span>
                          {t('reports.download.pdf')}
                        </MenuItem>
                      </MenuList>
                    </Menu>
                  </div>

                  {/* Date Filter Section */}
                  <div className="mb-6 p-4 bg-gray-50 rounded-lg border">
                    <div className="flex items-center gap-4 flex-wrap">
                      <div className="flex items-center gap-2">
                        <CalendarDaysIcon className="w-5 h-5 text-gray-600" />
                        <Typography variant="small" color="blue-gray" className="font-medium">
                          Filter by Date Range:
                        </Typography>
                      </div>
                      <div className="flex items-center gap-4 flex-wrap">
                        <div className="w-100">
                          <Input
                            type="date"
                            label="Start Date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="!border-gray-300"
                            containerProps={{ className: "min-w-0" }}
                          />
                        </div>
                        <div className="w-44">
                          <Input
                            type="date"
                            label="End Date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="!border-gray-300"
                            containerProps={{ className: "min-w-0" }}
                          />
                        </div>
                        {(startDate || endDate) && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setStartDate('');
                              setEndDate('');
                            }}
                            className="flex items-center ml-10"
                          >
                            Clear Filter
                          </Button>
                        )}
                      </div>
                    </div>
                    {startDate && endDate && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <Typography variant="small" color="gray" className="flex items-center gap-2">
                          <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                          Showing {filteredData.length} records from {startDate} to {endDate}
                          {filteredData.length !== data.length && (
                            <span className="text-blue-600">
                              (filtered from {data.length} total records)
                            </span>
                          )}
                        </Typography>
                      </div>
                    )}
                  </div>
                  
                  <SimpleTable
                    title="" // Remove title since we show it above
                    columns={columns}
                    data={paginatedData}
                  />
                  {/* Perfect Pagination controls */}
                  <div className="mt-8 flex items-center justify-between border-t pt-6">
                    <Typography variant="small" color="gray" className="font-medium">
                      {t('reports.pagination.showing')
                        .replace('{{current}}', paginatedData.length)
                        .replace('{{total}}', filteredData.length)
                        .split(/(\d+)/)
                        .map((part, index) => 
                          /^\d+$/.test(part) ? (
                            <span key={index} className="font-bold text-[#064737]">
                              {part}
                            </span>
                          ) : part
                        )}
                    </Typography>
                    <div className="flex items-center gap-4">
                      <Button
                        variant="outline"
                        size="md"
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="flex items-center gap-2 min-w-[100px]"
                      >
                        <ChevronLeftIcon className="w-4 h-4" />
                        {t('reports.pagination.previous')}
                      </Button>
                      
                      <div className="text-sm text-gray-600 font-medium bg-gray-50 px-4 py-2 rounded-lg">
                        {t('reports.pagination.pageInfo')
                          .replace('{{current}}', page)
                          .replace('{{total}}', totalPages)
                          .split(/(\d+)/)
                          .map((part, index) => 
                            /^\d+$/.test(part) ? (
                              <span key={index} className="font-bold text-[#064737]">
                                {part}
                              </span>
                            ) : part
                          )}
                      </div>
                      
                      <Button
                        variant="outline"
                        size="md"
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        className="flex items-center gap-2 min-w-[100px]"
                      >
                        {t('reports.pagination.next')}
                        <ChevronRightIcon className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <Typography color="gray">
                    {t('reports.tripReport.noData')}
                  </Typography>
                </div>
              )}
            </div>
          )}

          {activeTab === "summary-report" && (
            <div className="p-0 pt-4">
              <div className="text-center py-12">
                <Typography variant="h6" color="blue-gray" className="mb-2">
                  {t('reports.summaryReport.title')}
                </Typography>
                <Typography color="gray" className="mb-4">
                  {t('reports.summaryReport.description')}
                </Typography>
                <Typography variant="small" color="gray">
                  {t('reports.summaryReport.comingSoon')}
                </Typography>
              </div>
            </div>
          )}

          {activeTab === "geofence-report" && (
            <div className="p-0 pt-4">
              <GeofenceEventsReport />
            </div>
          )}

          {activeTab === "delay-report" && (
            <div className="p-0 pt-4">
              <Typography variant="h6" color="blue-gray" className="mb-2">
                {t('reports.delayReport.title')}
              </Typography>
              <DelayReportTable
                title={t('reports.delayReport.tableTitle')}
                showFilters={true}
                showPagination={true}
                pageSize={25}
              />
            </div>
          )}

          {activeTab === "custom" && (
            <div className="p-0 pt-4">
              <div className="text-center py-12">
                <Typography variant="h6" color="blue-gray" className="mb-2">
                  {t('reports.customReports.title')}
                </Typography>
                <Typography color="gray" className="mb-4">
                  {t('reports.customReports.description')}
                </Typography>
                <Typography variant="small" color="gray">
                  {t('reports.customReports.comingSoon')}
                </Typography>
              </div>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
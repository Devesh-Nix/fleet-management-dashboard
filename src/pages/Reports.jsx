// src/pages/Administration/TripReport.jsx
import React, { useState, useEffect } from "react";
import { Card, CardBody, Typography, IconButton, Menu, MenuHandler, MenuList, MenuItem } from "@material-tailwind/react";
import Button from "../components/common/Button";
import { ChevronLeftIcon, ChevronRightIcon, ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from 'jspdf-autotable';
import { fetchFilteredGoogleSheetsData, formatDateTimeCell } from "../services/googleSheetsService";
import SimpleTable from "../components/SimpleTable";
import DelayReportTable from "../components/DelayReportTable";
import GeofenceEventsReport from "../components/GeofenceReport";

// Google Sheets URL - Vehicle data sheet
const GOOGLE_SHEETS_URL = "https://docs.google.com/spreadsheets/d/17IVr9Wf4l1krsZwaa3FtwwoKNybGg5wz3CGzl-CtgjE/edit?gid=1692311628#gid=1692311628";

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

  // Download functions
  const downloadExcel = () => {
    if (!data.length || !columns.length) {
      alert(t('reports.download.noData'));
      return;
    }

    // Create workbook and worksheet
    const wb = XLSX.utils.book_new();
    
    // Convert data to worksheet format with headers
    const wsData = [columns, ...data];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    
    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(wb, ws, "Trip Report");
    
    // Generate filename with current date
    const date = new Date().toISOString().split('T')[0];
    const filename = `trip-report-${date}.xlsx`;
    
    // Save file
    XLSX.writeFile(wb, filename);
  };

  const downloadCSV = () => {
    if (!data.length || !columns.length) {
      alert(t('reports.download.noData'));
      return;
    }

    // Create CSV content
    const csvContent = [
      columns.join(','), // Headers
      ...data.map(row => 
        row.map(cell => {
          // Escape cells containing commas, quotes, or newlines
          if (typeof cell === 'string' && (cell.includes(',') || cell.includes('"') || cell.includes('\n'))) {
            return `"${cell.replace(/"/g, '""')}"`;
          }
          return cell;
        }).join(',')
      )
    ].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    // Generate filename with current date
    const date = new Date().toISOString().split('T')[0];
    const filename = `trip-report-${date}.csv`;
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadPDF = () => {
    if (!data.length || !columns.length) {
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
      
      // Prepare table data
      const tableData = data.map(row => 
        row.map(cell => {
          // Convert cell to string and limit length if too long
          const cellStr = String(cell || '');
          return cellStr.length > 50 ? cellStr.substring(0, 47) + '...' : cellStr;
        })
      );
      
      // Create table using autoTable method on doc
      doc.autoTable({
        head: [columns],
        body: tableData,
        startY: 35,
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
        margin: { top: 35, right: 14, bottom: 20, left: 14 },
        theme: 'grid',
        tableWidth: 'auto',
        columnStyles: {
          // Auto-adjust column widths based on content
          0: { cellWidth: 'auto' }, // end date
          1: { cellWidth: 'auto' }, // vehicle number
          2: { cellWidth: 'auto' }, // start location
          3: { cellWidth: 'auto' }, // end location
        },
      });
      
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
      
      // Generate filename with current date
      const date = new Date().toISOString().split('T')[0];
      const filename = `trip-report-${date}.pdf`;
      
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
        setPage(1);
      } catch (err) {
        console.error('Google Sheets fetch error:', err);
        setError(err.message);
        setColumns([]);
        setData([]);
      } finally {
        setLoading(false);
      }
    }

    fetchAndParseGoogleSheets();
  }, []);

  const totalPages = Math.ceil(data.length / PAGE_SIZE);
  const paginatedData = data.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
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
                        .replace('{{total}}', data.length)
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
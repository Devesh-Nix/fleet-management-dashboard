// src/pages/Administration/TripReport.jsx
import React, { useState, useEffect } from "react";
import { Card, CardBody, Typography, IconButton } from "@material-tailwind/react";
import Button from "../components/common/Button";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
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

  useEffect(() => {
    async function fetchAndParseXlsx() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/VT.xlsx");
        if (!response.ok) throw new Error(t('reports.errors.fetchFailed'));
        const arrayBuffer = await response.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: "array" });
        if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
          throw new Error(t('reports.errors.noWorksheets'));
        }
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        if (!jsonData || jsonData.length === 0) {
          throw new Error(t('reports.errors.noData'));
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
                  <SimpleTable
                    title={t('reports.tripReport.title')}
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
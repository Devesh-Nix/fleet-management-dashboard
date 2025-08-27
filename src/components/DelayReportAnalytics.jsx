import React, { useState, useEffect } from "react";
import { Card, CardBody, Typography, Button } from "@material-tailwind/react";
import { useTranslation } from 'react-i18next';
import { API_BASE_URL } from "../utils/delayReasonUtils.js";

const DelayReportAnalytics = ({ vehicleNumber = null, fromDate = null, toDate = null }) => {
  const { t } = useTranslation();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch analytics data
  const fetchAnalytics = async () => {
    setLoading(true);
    setError("");
    
    try {
      const params = new URLSearchParams();
      if (vehicleNumber) params.append("vehicleNumber", vehicleNumber);
      if (fromDate) params.append("fromDate", fromDate);
      if (toDate) params.append("toDate", toDate);
      
      const token = localStorage.getItem("authToken");
      const response = await fetch(`${API_BASE_URL}/vehicle-delay-reports/analytics?${params}`, {
        headers: {
          "Authorization": token ? `Bearer ${token}` : ""
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch analytics: ${response.status}`);
      }

      const result = await response.json();
      if (!result.success) {
        throw new Error(result.message || "Failed to fetch analytics");
      }

      setAnalytics(result.data);
    } catch (err) {
      setError(err.message);
      console.error("Error fetching analytics:", err);
    } finally {
      setLoading(false);
    }
  };

  // Load analytics on component mount and when parameters change
  useEffect(() => {
    fetchAnalytics();
  }, [vehicleNumber, fromDate, toDate]);

  if (loading) {
    return (
      <Card>
        <CardBody className="text-center py-8">
          <Typography>{t("delayManagement.delayReportAnalytics.loading")}</Typography>
        </CardBody>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardBody className="text-center py-8">
          <Typography color="red">{t("delayManagement.delayReportAnalytics.error", { error })}</Typography>
          <Button onClick={fetchAnalytics} className="mt-2">
            {t("delayManagement.delayReportAnalytics.retry")}
          </Button>
        </CardBody>
      </Card>
    );
  }

  if (!analytics) {
    return null;
  }

  const { summary, breakdowns } = analytics;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <SummaryCard 
          title={t("delayManagement.delayReportAnalytics.summary.totalReports")} 
          value={summary.totalReports}
          color="blue"
        />
        <SummaryCard 
          title={t("delayManagement.delayReportAnalytics.summary.resolved")} 
          value={summary.resolvedReports}
          color="green"
        />
        <SummaryCard 
          title={t("delayManagement.delayReportAnalytics.summary.pending")} 
          value={summary.pendingReports}
          color="amber"
        />
        <SummaryCard 
          title={t("delayManagement.delayReportAnalytics.summary.resolutionRate")} 
          value={summary.resolutionRate}
          color="purple"
        />
        <SummaryCard 
          title={t("delayManagement.delayReportAnalytics.summary.avgResolutionTime")} 
          value={summary.avgResolutionTime || "N/A"}
          color="indigo"
        />
      </div>

      {/* Breakdown Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Delay Reason Breakdown */}
        <Card>
          <CardBody>
            <Typography variant="h6" className="mb-4">
              {t("delayManagement.delayReportAnalytics.breakdowns.byReason")}
            </Typography>
            <div className="space-y-2">
              {breakdowns.byReason.length > 0 ? (
                breakdowns.byReason.map((item, index) => (
                  <BreakdownItem 
                    key={index}
                    label={item._id}
                    count={item.count}
                    total={summary.totalReports}
                  />
                ))
              ) : (
                <Typography variant="small" color="gray">
                  {t("delayManagement.delayReportAnalytics.breakdowns.noData")}
                </Typography>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Vehicle Breakdown */}
        <Card>
          <CardBody>
            <Typography variant="h6" className="mb-4">
              {t("delayManagement.delayReportAnalytics.breakdowns.byVehicle")}
            </Typography>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {breakdowns.byVehicle.length > 0 ? (
                breakdowns.byVehicle.map((item, index) => (
                  <BreakdownItem 
                    key={index}
                    label={item._id}
                    count={item.count}
                    total={summary.totalReports}
                  />
                ))
              ) : (
                <Typography variant="small" color="gray">
                  {t("delayManagement.delayReportAnalytics.breakdowns.noData")}
                </Typography>
              )}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

// Summary card component
const SummaryCard = ({ title, value, color }) => (
  <Card className="border-t-4" style={{ borderTopColor: getColorValue(color) }}>
    <CardBody className="text-center">
      <Typography variant="small" color="gray" className="mb-1">
        {title}
      </Typography>
      <Typography variant="h5" color={color}>
        {value}
      </Typography>
    </CardBody>
  </Card>
);

// Breakdown item component
const BreakdownItem = ({ label, count, total }) => {
  const percentage = total > 0 ? (count / total * 100).toFixed(1) : 0;
  
  return (
    <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
      <div className="flex-1">
        <Typography variant="small" className="font-medium">
          {label}
        </Typography>
        <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
          <div 
            className="bg-blue-600 h-1.5 rounded-full" 
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
      <div className="ml-4 text-right">
        <Typography variant="small" className="font-bold">
          {count}
        </Typography>
        <Typography variant="small" color="gray">
          {percentage}%
        </Typography>
      </div>
    </div>
  );
};

// Helper function to get color values
const getColorValue = (color) => {
  const colors = {
    blue: "#2563eb",
    green: "#16a34a", 
    amber: "#d97706",
    purple: "#9333ea",
    indigo: "#4f46e5",
    red: "#dc2626"
  };
  return colors[color] || colors.blue;
};

export default DelayReportAnalytics;

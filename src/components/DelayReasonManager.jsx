import React, { useState, useEffect } from "react";
import { Button, Card, CardBody, Typography, Select, Option, Chip } from "@material-tailwind/react";
import { 
  createDelayReport, 
  updateDelayReport, 
  fetchDelayReports, 
  calculateDuration,
  formatDate,
  DELAY_REASONS
} from "../utils/delayReasonUtils.js";

const DelayReasonManager = ({ vehicleNumber, onUpdate = () => {} }) => {
  const [delayReports, setDelayReports] = useState([]);
  const [selectedReason, setSelectedReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  // Fetch delay reports for this vehicle
  useEffect(() => {
    const loadDelayReports = async () => {
      try {
        const reports = await fetchDelayReports({ vehicleNumber });
        setDelayReports(reports);
        onUpdate(reports);
      } catch (error) {
        console.error("Error loading delay reports:", error);
      }
    };

    if (vehicleNumber) {
      loadDelayReports();
    }
  }, [vehicleNumber, onUpdate]);

  // Submit new delay reason
  const handleSubmitDelay = async () => {
    if (!selectedReason.trim()) {
      alert("Please select a delay reason");
      return;
    }

    setLoading(true);
    try {
      const newReport = await createDelayReport(vehicleNumber, selectedReason);
      setDelayReports(prev => [newReport, ...prev]);
      setSelectedReason("");
      onUpdate([newReport, ...delayReports]);
      alert(`✅ Delay reason "${selectedReason}" successfully reported for vehicle ${vehicleNumber}`);
    } catch (error) {
      console.error("Error reporting delay:", error);
      alert(`❌ Failed to report delay: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };
  // Toggle delay status (resolve/unresolve)
  const handleToggleStatus = async (reportId, shouldResolve) => {
    // Find the current report to check its status
    const currentReport = delayReports.find(report => report._id === reportId);
    
    // Prevent marking resolved delays as pending
    if (currentReport && currentReport.resolved && !shouldResolve) {
      alert("❌ Cannot mark a resolved delay as pending again.");
      return;
    }

    setLoading(true);
    try {
      const updates = {
        resolved: shouldResolve,
        ...(shouldResolve && { resolvedAt: new Date() })
      };

      const updatedReport = await updateDelayReport(reportId, updates);
      
      setDelayReports(prev => 
        prev.map(report => 
          report._id === reportId 
            ? { ...report, resolved: updatedReport.resolved, resolvedAt: updatedReport.resolvedAt }
            : report
        )
      );

      const updatedReports = delayReports.map(report => 
        report._id === reportId 
          ? { ...report, resolved: updatedReport.resolved, resolvedAt: updatedReport.resolvedAt }
          : report
      );
      onUpdate(updatedReports);

      const action = shouldResolve ? "resolved" : "marked as pending";
      alert(`✅ Delay reason successfully ${action}!`);
    } catch (error) {
      console.error("Error updating delay status:", error);
      alert(`❌ Failed to update delay status: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const activeReports = delayReports.filter(report => !report.resolved);
  const resolvedReports = delayReports.filter(report => report.resolved);

  return (
    <Card className="w-full">
      <CardBody>
        <Typography variant="h6" className="mb-4 flex items-center gap-2">
          🚨 Delay Reason Management - {vehicleNumber}
          {activeReports.length > 0 && (
            <Chip size="sm" color="amber" value={`${activeReports.length} Active`} />
          )}
        </Typography>

        {/* Add New Delay Reason */}
        <div className="mb-4 p-4 bg-gray-50 rounded-lg">
          <Typography variant="h6" className="mb-2">Report New Delay</Typography>
          <div className="flex gap-2">
            <div className="flex-1">
              <Select 
                label="Select Delay Reason" 
                value={selectedReason} 
                onChange={(value) => setSelectedReason(value)}
                disabled={loading}
              >
                {DELAY_REASONS.map(reason => (
                  <Option key={reason} value={reason}>{reason}</Option>
                ))}
              </Select>
            </div>
            <Button 
              color="red" 
              onClick={handleSubmitDelay}
              disabled={loading || !selectedReason}
              loading={loading}
            >
              Report Delay
            </Button>
          </div>
        </div>

        {/* Delay History */}
        <div>
          <div 
            className="flex items-center justify-between cursor-pointer mb-2"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            <Typography variant="h6" className="flex items-center gap-2">
              📋 Delay History ({delayReports.length})
            </Typography>
            <span className="text-xl">
              {isExpanded ? "▼" : "▶"}
            </span>
          </div>

          {isExpanded && (
            <div className="max-h-96 overflow-y-auto space-y-2">
              {delayReports.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  No delay reasons reported yet
                </div>
              ) : (
                <>
                  {/* Active Delays */}
                  {activeReports.length > 0 && (
                    <div className="mb-4">
                      <Typography variant="small" color="amber" className="font-bold mb-2">
                        🟡 ACTIVE DELAYS ({activeReports.length})
                      </Typography>
                      {activeReports.map(report => (
                        <DelayReportCard 
                          key={report._id} 
                          report={report} 
                          onToggleStatus={handleToggleStatus}
                          loading={loading}
                        />
                      ))}
                    </div>
                  )}

                  {/* Resolved Delays */}
                  {resolvedReports.length > 0 && (
                    <div>
                      <Typography variant="small" color="green" className="font-bold mb-2">
                        ✅ RESOLVED DELAYS ({resolvedReports.length})
                      </Typography>
                      {resolvedReports.map(report => (
                        <DelayReportCard 
                          key={report._id} 
                          report={report} 
                          onToggleStatus={handleToggleStatus}
                          loading={loading}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  );
};

// Individual delay report card component
const DelayReportCard = ({ report, onToggleStatus, loading }) => {
  const duration = report.resolved && report.resolvedAt 
    ? calculateDuration(report.reportedAt, report.resolvedAt)
    : null;

  return (
    <div className={`p-3 rounded-lg border-l-4 mb-2 ${
      report.resolved 
        ? 'border-green-500 bg-green-50' 
        : 'border-amber-500 bg-amber-50'
    }`}>
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <Typography variant="small" className="font-semibold">
            {report.delayReason}
          </Typography>
          <div className="text-xs text-gray-600 mt-1">
            <div>Reported: {formatDate(report.reportedAt)}</div>
            {report.resolved && report.resolvedAt && (
              <>
                <div>Resolved: {formatDate(report.resolvedAt)}</div>
                {duration && <div>Duration: {duration}</div>}
              </>
            )}
          </div>        </div>
        <div className="ml-2">
          {!report.resolved ? (
            <Button
              size="sm"
              color="green"
              variant="outlined"
              onClick={() => onToggleStatus(report._id, true)}
              disabled={loading}
              className="text-xs px-2 py-1"
            >
              Mark Solved
            </Button>
          ) : (
            <Chip
              size="sm"
              color="green"
              value="✓ Resolved"
              className="text-xs px-2 py-1"
            />
          )}
        </div>
      </div>
      <div className="mt-2">
        <Chip
          size="sm"
          color={report.resolved ? "green" : "amber"}
          value={report.resolved ? "RESOLVED" : "PENDING"}
          className="text-xs"
        />
      </div>
    </div>
  );
};

export default DelayReasonManager;

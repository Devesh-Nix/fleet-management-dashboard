import React from "react";
import { Card, CardBody, Typography } from "@material-tailwind/react";

export default function KpiCard({ 
  title, 
  value, 
  percentage, 
  comparisonLabel, 
  onClick, 
  isActive = false,
  size = "normal",
  color = "default",
  dualValue = null, // Add dual value support
  dualValueLabel = null // Add dual value label support
}) {
  // Define size classes with center alignment
  const sizeClasses = {
    small: {
      card: "min-h-[70px]", // Reduced from 80px
      padding: "p-2", // Reduced from p-3
      title: "text-xs",
      value: "text-lg", // Reduced from text-xl
      comparison: "text-xs"
    },
    normal: {
      card: "min-h-[120px]",
      padding: "p-4",
      title: "text-sm",
      value: "text-2xl",
      comparison: "text-sm"
    }
  };

  // Define color themes
  const colorThemes = {
    default: {
      card: "bg-blue-50 border-blue-200", // Changed from white to blue
      title: "text-blue-700", // Changed to blue
      value: "text-blue-900",
      active: "ring-blue-500 bg-blue-100",
      hover: "hover:shadow-lg hover:border-blue-300"
    },
    white: { // Add white theme for EV/NON-EV card
      card: "bg-white border-gray-200",
      title: "text-gray-600",
      value: "text-gray-900",
      active: "ring-gray-500 bg-gray-50",
      hover: "hover:shadow-lg hover:border-gray-300"
    },
    green: {
      card: "bg-green-50 border-green-200",
      title: "text-green-700",
      value: "text-green-900",
      active: "ring-green-500 bg-green-100",
      hover: "hover:shadow-lg hover:bg-green-100 hover:border-green-300"
    },
    red: {
      card: "bg-red-50 border-red-200",
      title: "text-red-700",
      value: "text-red-900",
      active: "ring-red-500 bg-red-100",
      hover: "hover:shadow-lg hover:bg-red-100 hover:border-red-300"
    },
    orange: {
      card: "bg-orange-50 border-orange-200",
      title: "text-orange-700",
      value: "text-orange-900",
      active: "ring-orange-500 bg-orange-100",
      hover: "hover:shadow-lg hover:bg-orange-100 hover:border-orange-300"
    },
    purple: {
      card: "bg-purple-50 border-purple-200",
      title: "text-purple-700",
      value: "text-purple-900",
      active: "ring-purple-500 bg-purple-100",
      hover: "hover:shadow-lg hover:bg-purple-100 hover:border-purple-300"
    }
  };

  const currentSize = sizeClasses[size];
  const currentTheme = colorThemes[color];

  return (
    <Card 
      className={`shadow-sm cursor-pointer transition-all duration-200 border ${currentSize.card} ${currentTheme.card} ${
        isActive 
          ? `ring-2 ${currentTheme.active} shadow-md` 
          : `${currentTheme.hover} hover:-translate-y-1`
      }`}
      onClick={onClick}
    >
      <CardBody className={`${currentSize.padding} flex flex-col items-center justify-center text-center h-full`}>
        <Typography 
          variant="small" 
          className={`font-semibold mb-1 uppercase tracking-wide ${currentSize.title} ${currentTheme.title}`}
        >
          {title}
        </Typography>
        
        {/* Handle dual value display for EV/NON-EV card */}
        {dualValue !== null ? (
          <div className="flex flex-col items-center gap-1 mb-1"> {/* Reduced gap and margin */}
            <div className="flex items-center gap-2">
              <div className="text-center">
                <Typography 
                  variant="h6" 
                  className="font-bold text-green-600 text-sm" // Reduced size
                >
                  {value}
                </Typography>
                <Typography variant="small" className="text-green-600 text-xs">
                  EV
                </Typography>
              </div>
              <Typography variant="small" className="text-gray-400">
                /
              </Typography>
              <div className="text-center">
                <Typography 
                  variant="h6" 
                  className="font-bold text-blue-600 text-sm" // Reduced size
                >
                  {dualValue}
                </Typography>
                <Typography variant="small" className="text-blue-600 text-xs">
                  NON-EV
                </Typography>
              </div>
            </div>
          </div>
        ) : (
          <Typography 
            variant="h4" 
            className={`font-bold mb-1 ${currentSize.value} ${currentTheme.value}`} // Reduced margin
          >
            {value}
          </Typography>
        )}
        
        {percentage !== undefined && percentage !== 0 && (
          <div className="flex items-center justify-center gap-1">
            <Typography
              variant="small"
              className={`${
                percentage > 0 ? "text-green-600" : "text-red-600"
              } font-semibold ${currentSize.comparison}`}
            >
              {percentage > 0 ? "↗" : "↘"} {Math.abs(percentage)}%
            </Typography>
          </div>
        )}
        {comparisonLabel && (
          <Typography 
            variant="small" 
            className={`mt-1 opacity-75 ${currentSize.comparison} ${currentTheme.title}`}
          >
            {comparisonLabel}
          </Typography>
        )}
      </CardBody>
    </Card>
  );
}


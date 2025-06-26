import React from "react";
import { Typography } from "@material-tailwind/react";

const StatsCard = ({ 
  title, 
  value, 
  subtitle = null, 
  icon = null, 
  color = "blue",
  className = "",
  onClick = null 
}) => {
  const colorClasses = {
    blue: "bg-blue-50 border-blue-200",
    green: "bg-green-50 border-green-200",
    red: "bg-red-50 border-red-200",
    yellow: "bg-yellow-50 border-yellow-200",
    amber: "bg-amber-50 border-amber-200",
    gray: "bg-gray-50 border-gray-200",
  };

  const textColorClasses = {
    blue: "text-blue-700",
    green: "text-green-700",
    red: "text-red-700",
    yellow: "text-yellow-700",
    amber: "text-amber-700",
    gray: "text-gray-700",
  };

  return (
    <div
      className={`p-4 rounded-lg border shadow-sm transition-all hover:shadow-md ${
        colorClasses[color] || colorClasses.gray
      } ${onClick ? 'cursor-pointer hover:scale-[1.02]' : ''} ${className}`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <Typography
            variant="small"
            className={`font-medium ${textColorClasses[color] || textColorClasses.gray}`}
          >
            {title}
          </Typography>
          <Typography
            variant="h4"
            className={`mt-1 font-bold ${textColorClasses[color] || textColorClasses.gray}`}
          >
            {value}
          </Typography>
          {subtitle && (
            <Typography variant="small" className="text-gray-600 mt-1">
              {subtitle}
            </Typography>
          )}
        </div>
        {icon && (
          <div className={`text-2xl ${textColorClasses[color] || textColorClasses.gray}`}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
};

export default StatsCard;

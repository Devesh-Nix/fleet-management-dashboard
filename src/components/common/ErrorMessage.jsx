import React from "react";
import { Alert } from "@material-tailwind/react";

const ErrorMessage = ({ error, onRetry = null, className = "" }) => {
  if (!error) return null;

  return (
    <Alert
      variant="gradient"
      color="red"
      className={`flex items-center justify-between ${className}`}
    >
      <div className="flex items-center">
        <span className="mr-2">⚠️</span>
        <span>{typeof error === 'string' ? error : error.message || 'An error occurred'}</span>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="ml-4 px-3 py-1 bg-white text-red-600 rounded text-sm hover:bg-red-50 transition-colors"
        >
          Retry
        </button>
      )}
    </Alert>
  );
};

export default ErrorMessage;

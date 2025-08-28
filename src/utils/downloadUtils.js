// Download utilities for various file types
// Optimized with reduced lines of code and better reusability

import { API_BASE_URL } from '../services/api';

// Get the API base URL
const getApiBaseUrl = () => API_BASE_URL;
 
// Generic download function for any file
export const downloadFile = (url, filename = 'download') => {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  
  // Trigger download
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// Download driver app APK
export const downloadDriverApp = () => {
  const baseUrl = getApiBaseUrl();
  const apkUrl = `${baseUrl}/download/app`;
  downloadFile(apkUrl, 'veyza-driver-app.apk');
};

// Download any file from uploads directory
export const downloadFromUploads = (filename, downloadName = filename) => {
  const baseUrl = getApiBaseUrl();
  const fileUrl = `${baseUrl}/uploads/${filename}`;
  downloadFile(fileUrl, downloadName);
};

// CSV download helper (for reports, etc.)
export const downloadCSV = (data, filename = 'export') => {
  const blob = new Blob([data], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  downloadFile(url, `${filename}.csv`);
  URL.revokeObjectURL(url); // Clean up
};

export default {
  downloadFile,
  downloadDriverApp,
  downloadFromUploads,
  downloadCSV,
  getApiBaseUrl
};

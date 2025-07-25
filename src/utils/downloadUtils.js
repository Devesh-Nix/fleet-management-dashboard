// Download utilities for various file types
// Optimized with reduced lines of code and better reusability

// Get the correct API base URL based on environment
const getApiBaseUrl = () => {
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    
    // Production/staging domains
    if (hostname.includes('veyza.in') || hostname.includes('vercel.app')) {
      return 'https://api.veyza.in/veyza-api/v0';
    }
    
    // Local development
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'http://localhost:4000/veyza-api/v0';
    }
  }
  
  // Fallback to production
  return 'https://api.veyza.in/veyza-api/v0';
};
 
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

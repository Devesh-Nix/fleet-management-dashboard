import Papa from 'papaparse';

/**
 * Google Sheets Service
 * Fetches data from Google Sheets using CSV export URL
 */

/**
 * Converts a Google Sheets edit URL to various export URL formats
 * @param {string} editUrl - The Google Sheets edit URL
 * @returns {object} Object containing different export URL formats
 */
function getExportUrls(editUrl) {
  // Extract the spreadsheet ID from the URL
  const match = editUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!match) {
    throw new Error('Invalid Google Sheets URL');
  }
  
  const spreadsheetId = match[1];
  
  // Extract gid if present
  const gidMatch = editUrl.match(/[#&]gid=([0-9]+)/);
  const gid = gidMatch ? gidMatch[1] : '0';
  
  return {
    csvExport: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=${gid}&usp=sharing`,
    csvExportSimple: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=${gid}`,
    publicCsv: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&gid=${gid}`,
    publishedCsv: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/pub?gid=${gid}&single=true&output=csv`
  };
}

/**
 * Attempts to fetch from a URL with retry logic
 * @param {string} url - The URL to fetch from
 * @returns {Promise<string>} The response text
 */
async function tryFetchUrl(url) {
  const response = await fetch(url, {
    method: 'GET',
    mode: 'cors',
    headers: {
      'Accept': 'text/csv,*/*',
    },
  });
  
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  
  const text = await response.text();
  
  if (!text || text.trim() === '') {
    throw new Error('Empty response');
  }
  
  return text;
}

/**
 * Fetches data from Google Sheets with multiple fallback URLs
 * @param {string} sheetsUrl - The Google Sheets URL
 * @returns {Promise<{headers: string[], data: string[][]}>} Parsed sheet data
 */
export async function fetchGoogleSheetsData(sheetsUrl) {
  try {
    const urls = getExportUrls(sheetsUrl);
    const urlsToTry = [
      urls.csvExport,
      urls.publicCsv,
      urls.publishedCsv,
      urls.csvExportSimple
    ];
    
    let csvText = null;
    let lastError = null;
    
    // Try each URL until one works
    for (const url of urlsToTry) {
      try {
        console.log('Trying URL:', url);
        csvText = await tryFetchUrl(url);
        console.log('Success with URL:', url);
        break;
      } catch (error) {
        console.warn(`Failed to fetch from ${url}:`, error.message);
        lastError = error;
        continue;
      }
    }
    
    if (!csvText) {
      throw new Error(`All fetch attempts failed. Last error: ${lastError?.message || 'Unknown error'}`);
    }
    
    console.log('CSV data received, length:', csvText.length);
    
    // Parse CSV using Papa Parse
    return new Promise((resolve, reject) => {
      Papa.parse(csvText, {
        complete: (results) => {
          try {
            if (results.errors.length > 0) {
              console.warn('CSV parsing warnings:', results.errors);
            }
            
            const data = results.data;
            
            if (!data || data.length === 0) {
              throw new Error('No data found in spreadsheet');
            }
            
            // Remove empty rows at the end
            const filteredData = data.filter(row => 
              row.some(cell => cell && cell.toString().trim() !== '')
            );
            
            if (filteredData.length === 0) {
              throw new Error('No valid data found in spreadsheet');
            }
            
            const headers = filteredData[0] || [];
            const rows = filteredData.slice(1);
            
            resolve({
              headers,
              data: rows
            });
          } catch (error) {
            reject(error);
          }
        },
        error: (error) => {
          reject(new Error(`CSV parsing error: ${error.message}`));
        },
        header: false,
        skipEmptyLines: true,
        trimHeaders: true,
        transformHeader: (header) => header.trim()
      });
    });
  } catch (error) {
    // Provide helpful error message with instructions
    if (error.message.includes('400') || error.message.includes('403') || error.message.includes('401')) {
      throw new Error(`Google Sheets access denied. Please ensure the sheet is published to web or shared publicly. 
      
To fix this:
1. Open your Google Sheet
2. Go to File → Share → Publish to web
3. Choose "Entire Document" or the specific sheet
4. Set format to "Web page" 
5. Click "Publish"

OR

1. Click the "Share" button in your Google Sheet
2. Change access to "Anyone with the link can view"
3. Make sure "Restricted" is not selected

Current error: ${error.message}`);
    }
    throw new Error(`Google Sheets fetch error: ${error.message}`);
  }
}

/**
 * Fetches and filters Google Sheets data based on required columns
 * @param {string} sheetsUrl - The Google Sheets URL
 * @param {string[]} requiredColumns - Array of required column names (case-insensitive)
 * @returns {Promise<{columns: string[], data: string[][]}>} Filtered data
 */
export async function fetchFilteredGoogleSheetsData(sheetsUrl, requiredColumns = []) {
  try {
    const { headers, data } = await fetchGoogleSheetsData(sheetsUrl);
    
    if (requiredColumns.length === 0) {
      return { columns: headers, data };
    }
    
    // Create lowercase mapping for case-insensitive matching
    const headerMap = headers.map(h => (h || "").toString().trim().toLowerCase());
    
    // Find indices of required columns
    const requiredIndices = requiredColumns.map(col =>
      headerMap.findIndex(h => h === col.toLowerCase())
    );
    
    // Filter to only include found columns
    const filteredColumns = requiredColumns.filter((col, idx) => requiredIndices[idx] !== -1);
    const filteredIndices = requiredIndices.filter(idx => idx !== -1);
    
    // Filter data rows
    const filteredData = data.map(row =>
      filteredIndices.map(idx => {
        const cell = row[idx];
        return cell !== null && cell !== undefined ? String(cell) : "";
      })
    );
    
    return {
      columns: filteredColumns,
      data: filteredData
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Formats date/time fields from various formats
 * @param {string} cellValue - The cell value to format
 * @param {string} columnName - The column name to determine if it's a date field
 * @returns {string} Formatted date string or original value
 */
export function formatDateTimeCell(cellValue, columnName) {
  const isDateTimeField = columnName && (
    columnName.toLowerCase().includes('date') ||
    columnName.toLowerCase().includes('time') ||
    columnName.toLowerCase().includes('departure') ||
    columnName.toLowerCase().includes('arrival')
  );
  
  if (!isDateTimeField || !cellValue) {
    return cellValue;
  }
  
  try {
    // Try to parse as Excel serial date first
    if (!isNaN(cellValue) && cellValue > 25569) { // Excel date serial number
      const excelDate = new Date(Math.round((cellValue - 25569) * 86400 * 1000));
      const day = String(excelDate.getDate()).padStart(2, "0");
      const month = String(excelDate.getMonth() + 1).padStart(2, "0");
      const year = excelDate.getFullYear();
      const hours = String(excelDate.getHours()).padStart(2, "0");
      const minutes = String(excelDate.getMinutes()).padStart(2, "0");
      return `${day}/${month}/${year} ${hours}:${minutes}`;
    }
    
    // Try to parse as regular date
    const date = new Date(cellValue);
    if (!isNaN(date.getTime())) {
      const day = String(date.getDate()).padStart(2, "0");
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const year = date.getFullYear();
      const hours = String(date.getHours()).padStart(2, "0");
      const minutes = String(date.getMinutes()).padStart(2, "0");
      return `${day}/${month}/${year} ${hours}:${minutes}`;
    }
  } catch (error) {
    // If parsing fails, return original value
    console.warn(`Date parsing failed for value: ${cellValue}`, error);
  }
  
  return cellValue;
}
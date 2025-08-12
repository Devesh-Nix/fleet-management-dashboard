// Generic: Parse Excel rows as raw objects (no schema transform)
export const parseExcelRowsRaw = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        resolve(jsonData);
      } catch (error) {
        reject(new Error('Error parsing Excel file: ' + error.message));
      }
    };
    reader.onerror = () => {
      reject(new Error('Error reading file'));
    };
    reader.readAsBinaryString(file);
  });
};
// src/utils/bulkUploadUtils.js
import * as XLSX from 'xlsx';

export const convertExcelToJSON = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = e.target.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // Convert to JSON
        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        
        // Transform the data to match our driver schema
        const drivers = jsonData.map(row => ({
          driverName: row['Driver Name'] || row['driverName'] || '',
          mobile: row['Mobile'] || row['mobile'] || '',
          aadhar: row['Aadhar'] || row['aadhar'] || '',
          dlNumber: row['DL Number'] || row['dlNumber'] || '',
          dlIssueDate: row['DL Issue Date'] || row['dlIssueDate'] || null,
          dlExpiryDate: row['DL Expiry Date'] || row['dlExpiryDate'] || null,
          base_salary: parseFloat(row['Base Salary'] || row['base_salary'] || 0),
          variablePay: parseFloat(row['Variable Pay'] || row['variablePay'] || 0),
          variablePayType: row['Variable Pay Type'] || row['variablePayType'] || 'km',
          bank_details: {
            account_no: row['Bank Account No'] || row['account_no'] || '',
            ifsc_code: row['IFSC Code'] || row['ifsc_code'] || '',
            bank_name: row['Bank Name'] || row['bank_name'] || ''
          },
          documents: [],
          assignedUsers: [],
          kmStats: {
            ftd: 0,
            mtd: 0,
            total: 0
          }
        }));
        
        resolve(drivers);
      } catch (error) {
        reject(new Error('Error parsing Excel file: ' + error.message));
      }
    };
    
    reader.onerror = () => {
      reject(new Error('Error reading file'));
    };
    
    reader.readAsBinaryString(file);
  });
};

export const downloadExcelTemplate = () => {
  const templateData = [
    {
      'Driver Name': 'John Doe',
      'Mobile': '9876543210',
      'Aadhar': '123456789012',
      'DL Number': 'DL123456789',
      'DL Issue Date': '2020-01-01',
      'DL Expiry Date': '2025-01-01',
      'Base Salary': 25000,
      'Variable Pay': 5000,
      'Variable Pay Type': 'trip',
      'Bank Account No': '1234567890',
      'IFSC Code': 'ABCD0123456',
      'Bank Name': 'Sample Bank'
    },
    {
      'Driver Name': 'Jane Smith',
      'Mobile': '9876543211',
      'Aadhar': '123456789013',
      'DL Number': 'DL123456790',
      'DL Issue Date': '2019-06-15',
      'DL Expiry Date': '2024-06-15',
      'Base Salary': 28000,
      'Variable Pay': 6000,
      'Variable Pay Type': 'km',
      'Bank Account No': '1234567891',
      'IFSC Code': 'EFGH0123456',
      'Bank Name': 'Another Bank'
    }
  ];
  
  const ws = XLSX.utils.json_to_sheet(templateData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Drivers');
  
  // Add some styling and validation if needed
  const range = XLSX.utils.decode_range(ws['!ref']);
  
  // Set column widths
  ws['!cols'] = [
    { wch: 15 }, // Driver Name
    { wch: 12 }, // Mobile
    { wch: 15 }, // Aadhar
    { wch: 12 }, // DL Number
    { wch: 12 }, // DL Issue Date
    { wch: 12 }, // DL Expiry Date
    { wch: 12 }, // Base Salary
    { wch: 12 }, // Variable Pay
    { wch: 15 }, // Variable Pay Type
    { wch: 15 }, // Bank Account No
    { wch: 12 }, // IFSC Code
    { wch: 15 }  // Bank Name
  ];
  
  XLSX.writeFile(wb, 'bulk-driver-upload-template.xlsx');
};

export const validateDriverData = (drivers) => {
  const errors = [];
  
  drivers.forEach((driver, index) => {
    const rowErrors = [];
    
    if (!driver.driverName?.trim()) {
      rowErrors.push('Driver name is required');
    }
    
    if (!driver.mobile || !/^[0-9]{10}$/.test(driver.mobile)) {
      rowErrors.push('Valid 10-digit mobile number is required');
    }
    
    if (!driver.aadhar?.trim()) {
      rowErrors.push('Aadhar number is required');
    }
    
    if (!driver.dlNumber?.trim()) {
      rowErrors.push('DL number is required');
    }
    
    if (!driver.base_salary || driver.base_salary <= 0) {
      rowErrors.push('Valid base salary is required');
    }
    
    if (driver.variablePay < 0) {
      rowErrors.push('Variable pay cannot be negative');
    }
    
    if (!['trip', 'km'].includes(driver.variablePayType)) {
      rowErrors.push('Variable pay type must be either "trip" or "km"');
    }
    
    if (!driver.bank_details?.account_no?.trim()) {
      rowErrors.push('Bank account number is required');
    }
    
    if (!driver.bank_details?.ifsc_code?.trim()) {
      rowErrors.push('IFSC code is required');
    }
    
    if (!driver.bank_details?.bank_name?.trim()) {
      rowErrors.push('Bank name is required');
    }
    
    if (rowErrors.length > 0) {
      errors.push({
        row: index + 1,
        errors: rowErrors
      });
    }
  });
  
  return errors;
};

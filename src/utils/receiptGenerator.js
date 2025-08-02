// Professional Invoice Generator Utility
import jsPDF from 'jspdf';

export const generateReceipt = (orderDetails, accountData, paymentData) => {
  try {
    console.log('Starting receipt generation...');
    console.log('Order Details:', orderDetails);
    console.log('Account Data:', accountData);
    console.log('Payment Data:', paymentData);
    
    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.width;
    const pageHeight = pdf.internal.pageSize.height;
    
    // Professional color scheme
    const primaryColor = [41, 128, 185]; // Professional blue
    const darkGray = [52, 73, 94]; // Dark gray for headers
    const lightGray = [149, 165, 166]; // Light gray for lines
    const textColor = [44, 62, 80]; // Dark blue-gray for text
    const backgroundColor = [248, 249, 250]; // Very light gray background
    
    // Helper functions
    const addText = (text, x, y, fontSize = 10, color = textColor, style = 'normal') => {
      pdf.setFontSize(fontSize);
      pdf.setTextColor(...color);
      pdf.setFont(undefined, style);
      pdf.text(text, x, y);
    };
    
    const addLine = (x1, y1, x2, y2, color = lightGray, lineWidth = 0.5) => {
      pdf.setDrawColor(...color);
      pdf.setLineWidth(lineWidth);
      pdf.line(x1, y1, x2, y2);
    };
    
    const addRect = (x, y, width, height, fillColor = null, strokeColor = null) => {
      if (fillColor) {
        pdf.setFillColor(...fillColor);
        pdf.rect(x, y, width, height, 'F');
      }
      if (strokeColor) {
        pdf.setDrawColor(...strokeColor);
        pdf.rect(x, y, width, height, 'S');
      }
    };
    
    let yPos = 20;
    
    // Header Section
    addText("INVOICE", 20, yPos, 24, darkGray, 'bold');
    
    // Company info (top right) - more compact
    const companyInfo = [
      "VEYZA Technologies",
      "Support Contact", 
      "Najafgarh, Delhi, India",
      "New Delhi, Delhi 110043"
    ];
    
    const rightStartX = 130;
    companyInfo.forEach((line, index) => {
      addText(line, rightStartX, yPos + (index * 4), 9, textColor);
    });
    
    yPos += 25;
    
    // Bill To Section
    addText("BILL TO", 20, yPos, 11, darkGray, 'bold');
    yPos += 6;
    
    // Customer details - more compact
    const accountName = accountData?.account_name || accountData?.accountName || 'N/A';
    const contactEmail = accountData?.primary_contact_email || accountData?.contactEmail || 'N/A';
    const contactPhone = accountData?.primary_contact_phone || accountData?.contactPhone || 'N/A';
    const address = accountData?.address || '';
    
    const customerInfo = [
      accountName,
      address || "Address not provided",
      contactEmail,
      contactPhone
    ].filter(line => line && line !== 'N/A');
    
    customerInfo.forEach((line, index) => {
      addText(line, 20, yPos + (index * 4), 9, textColor);
    });
    
    // Invoice details (right side) - positioned better
    const invoiceNumber = `INV${Date.now().toString().slice(-8)}`;
    const currentDate = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
    
    const invoiceDetailsY = yPos;
    const detailsX = 130;
    
    // Invoice details box - more compact
    addRect(detailsX - 2, invoiceDetailsY - 2, 65, 35, backgroundColor);
    
    addText("Invoice #", detailsX, invoiceDetailsY + 3, 8, lightGray);
    addText("Invoice Date", detailsX, invoiceDetailsY + 9, 8, lightGray);
    addText("Terms", detailsX, invoiceDetailsY + 15, 8, lightGray);
    addText("Due Date", detailsX, invoiceDetailsY + 21, 8, lightGray);
    addText("Currency", detailsX, invoiceDetailsY + 27, 8, lightGray);
    
    addText(invoiceNumber, detailsX + 35, invoiceDetailsY + 3, 8, textColor, 'bold');
    addText(currentDate, detailsX + 35, invoiceDetailsY + 9, 8, textColor, 'bold');
    addText("Due Upon Receipt", detailsX + 35, invoiceDetailsY + 15, 8, textColor, 'bold');
    addText(currentDate, detailsX + 35, invoiceDetailsY + 21, 8, textColor, 'bold');
    addText("INR", detailsX + 35, invoiceDetailsY + 27, 8, textColor, 'bold');
    
    yPos += Math.max(customerInfo.length * 4, 35) + 10;
    
    // Items table
    yPos += 5;
    
    // Table header
    addLine(20, yPos, pageWidth - 20, yPos, darkGray, 1);
    yPos += 6;
    
    addText("QUANTITY", 20, yPos, 9, darkGray, 'bold');
    addText("DESCRIPTION", 45, yPos, 9, darkGray, 'bold');
    addText("RATE", 140, yPos, 9, darkGray, 'bold');
    addText("AMOUNT", 170, yPos, 9, darkGray, 'bold');
    
    yPos += 6;
    addLine(20, yPos, pageWidth - 20, yPos, lightGray);
    yPos += 8;
    
    // Service details
    const vehicleCount = orderDetails.selectedVehicles?.length || 0;
    const totalAmount = orderDetails.totalAmount || 0;
    const gstAmount = orderDetails.gstAmount || 0;
    const totalWithGst = orderDetails.totalWithGst || totalAmount;
    
    // Item row
    addText(vehicleCount.toString(), 20, yPos, 9, textColor);
    
    // Description with date range
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1);
    const dateRange = `${currentDate} - ${endDate.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })}`;
    
    addText("Vehicle Tracking Subscription - Monthly Plan", 45, yPos, 9, textColor);
    addText(dateRange, 45, yPos + 4, 8, lightGray);
    
    addText(`₹${(totalAmount/vehicleCount).toLocaleString('en-IN')}`, 140, yPos, 9, textColor);
    addText(`₹${totalAmount.toLocaleString('en-IN')}`, 170, yPos, 9, textColor);
    
    yPos += 20;
    
    // Totals section
    const totalsX = 130;
    
    addText("SUBTOTAL:", totalsX, yPos, 9, textColor);
    addText(`₹${totalAmount.toLocaleString('en-IN')}`, 170, yPos, 9, textColor);
    
    yPos += 8;
    
    // GST note and amount
    if (gstAmount > 0) {
      addText("GST (18%):", totalsX, yPos, 9, textColor);
      addText(`₹${gstAmount.toLocaleString('en-IN')}`, 170, yPos, 9, textColor);
      yPos += 8;
    }
    
    // Add GST note (compact)
    addText("If applicable, customer should account for the respective GST reverse charge.", 20, yPos, 8, lightGray);
    
    yPos += 12;
    
    // Invoice total
    addLine(totalsX, yPos, pageWidth - 20, yPos, darkGray, 1);
    yPos += 6;
    
    addText("INVOICE TOTAL:", totalsX, yPos, 11, darkGray, 'bold');
    addText(`₹${totalWithGst.toLocaleString('en-IN')}`, 170, yPos, 11, darkGray, 'bold');
    
    yPos += 15;
    
    // Applied transactions
    addText("APPLIED TRANSACTIONS:", 20, yPos, 10, darkGray, 'bold');
    yPos += 8;
    
    const transactionId = paymentData.transactionId || `P-${Date.now().toString().slice(-8)}`;
    const paymentMethod = paymentData.paymentMethod || 'UPI';
    
    addText(`${transactionId} ${currentDate} -₹${totalWithGst.toLocaleString('en-IN')}`, 20, yPos, 9, textColor);
    yPos += 12;
    
    // Balance due
    addLine(130, yPos, pageWidth - 20, yPos, darkGray, 1);
    yPos += 6;
    
    addText("BALANCE DUE:", 130, yPos, 11, darkGray, 'bold');
    addText("₹0.00", 170, yPos, 11, [22, 160, 133], 'bold'); // Green for paid
    
    yPos += 20;
    
    // Payment status box (more compact)
    addRect(20, yPos, pageWidth - 40, 15, [240, 253, 244]); // Light green
    addRect(20, yPos, pageWidth - 40, 15, null, [34, 197, 94]); // Green border
    
    addText("✓ PAYMENT CONFIRMED - SUBSCRIPTION ACTIVATED", 25, yPos + 6, 10, [21, 128, 61], 'bold');
    addText(`Payment Method: ${paymentMethod.toUpperCase()}`, 25, yPos + 12, 8, [21, 128, 61]);
    
    yPos += 25;
    
    // Vehicle details (if reasonable number)
    const selectedVehicles = orderDetails.selectedVehicles || [];
    
    if (selectedVehicles.length > 0 && selectedVehicles.length <= 10) {
      addText("SUBSCRIBED VEHICLES:", 20, yPos, 10, darkGray, 'bold');
      yPos += 8;
      
      selectedVehicles.forEach((vehicle, index) => {
        if (yPos > pageHeight - 40) {
          pdf.addPage();
          yPos = 20;
        }
        const vehicleNumber = vehicle.vehicleNumber || vehicle.vehicle_number || `Vehicle ${index + 1}`;
        addText(`${index + 1}. ${vehicleNumber}`, 25, yPos, 8, textColor);
        yPos += 5;
      });
      yPos += 8;
    } else if (selectedVehicles.length > 10) {
      addText("SUBSCRIBED VEHICLES:", 20, yPos, 10, darkGray, 'bold');
      yPos += 6;
      addText(`Total ${selectedVehicles.length} vehicles subscribed (detailed list available in customer portal)`, 25, yPos, 8, textColor);
      yPos += 12;
    }
    
    // Notes section (compact)
    if (yPos > pageHeight - 60) {
      pdf.addPage();
      yPos = 20;
    }
    
    addText("Notes", 20, yPos, 10, darkGray, 'bold');
    yPos += 8;
    
    const notes = [
      "• Subscription is valid for 30 days from the date of purchase",
      "• Services will be activated within 24 hours of payment confirmation", 
      "• Vehicle tracking data available 24/7 through web portal and mobile app",
      "• For support, contact: support@veyza.in or +91-XXXXXXXXXX",
      "• This is a computer-generated invoice and does not require signature",
      "*GST is included in the sales price when and where applicable."
    ];
    
    notes.forEach(note => {
      if (yPos > pageHeight - 15) {
        pdf.addPage();
        yPos = 20;
      }
      addText(note, 20, yPos, 7, textColor);
      yPos += 5;
    });
    
    // Footer (ensure it fits)
    const footerY = Math.max(yPos + 10, pageHeight - 15);
    if (footerY >= pageHeight - 15 && yPos > pageHeight - 30) {
      pdf.addPage();
      yPos = 20;
    }
    
    const finalFooterY = pageHeight - 15;
    addLine(20, finalFooterY - 5, pageWidth - 20, finalFooterY - 5, lightGray);
    addText("Thank you for choosing VEYZA Technologies!", 20, finalFooterY, 9, primaryColor, 'bold');
    addText("support@veyza.in", pageWidth - 60, finalFooterY, 7, lightGray);
    
    // Generate filename
    const filename = `VEYZA_Invoice_${invoiceNumber}_${new Date().toISOString().split('T')[0]}.pdf`;
    
    // Save the PDF
    pdf.save(filename);
    
    console.log('Invoice generated successfully:', filename);
    
    return {
      receiptNumber: invoiceNumber,
      filename,
      generatedAt: new Date().toISOString()
    };

  } catch (error) {
    console.error('Error generating invoice:', error);
    throw new Error(`Failed to generate invoice: ${error.message}`);
  }
};
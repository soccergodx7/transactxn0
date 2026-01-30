import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface TransferReceiptData {
  referenceNumber: string;
  amount: number;
  fromAccount: string;
  toAccount?: string;
  recipientName?: string;
  recipientAccount?: string;
  bankName?: string;
  bankAddress?: string;
  correspondentBank?: string;
  routingCode?: string;
  swiftCode?: string;
  iban?: string;
  recipientCountry?: string;
  recipientAddress?: string;
  timestamp: string;
  status: string;
  priority?: string;
  description?: string;
  transactionType: 'internal' | 'external' | 'international';
  currency?: string;
  // Sender details for international transfers
  senderName?: string;
  senderAccountNumber?: string;
  senderAccountType?: string;
}

interface BankSettings {
  bankName: string;
  bankAddress: string;
  bankPhone: string;
  contactEmail: string;
  logoUrl: string | null;
  receiptHeaderColor?: string;
  receiptAccentColor?: string;
  receiptTitle?: string;
  receiptShowLogo?: boolean;
  receiptShowWatermark?: boolean;
  receiptWatermarkText?: string;
  receiptFooterDisclaimer?: string;
  receiptCustomMessage?: string | null;
  receiptReferencePrefix?: string;
}

const formatAmount = (amount: number): string => {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

const loadImageAsBase64 = async (url: string): Promise<string | null> => {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error('Failed to load logo:', error);
    return null;
  }
};

const getTransferTypeLabel = (type: string): string => {
  switch (type) {
    case 'internal': return 'Internal Transfer';
    case 'external': return 'External Bank Transfer';
    case 'international': return 'International Wire Transfer';
    default: return 'Transfer';
  }
};

const getStatusLabel = (status: string): string => {
  switch (status.toLowerCase()) {
    case 'completed': return 'Completed';
    case 'pending': return 'Pending Approval';
    case 'processing': return 'Processing';
    case 'approved': return 'Approved';
    case 'submitted': return 'Submitted';
    default: return status;
  }
};

const getProcessingTime = (type: string, priority?: string): string => {
  switch (type) {
    case 'internal': return 'Instant';
    case 'external': return '1-3 business days';
    case 'international': 
      return priority === 'urgent' ? 'Same day' :
             priority === 'high' ? '1-2 business days' :
             '2-5 business days';
    default: return 'Processing';
  }
};

const hexToRgb = (hex: string): [number, number, number] => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result 
    ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)]
    : [0, 51, 102];
};

// Calculate logo dimensions preserving aspect ratio
const calculateLogoDimensions = (
  naturalWidth: number,
  naturalHeight: number,
  maxWidth: number = 30,
  maxHeight: number = 20
): { width: number; height: number } => {
  if (!naturalWidth || !naturalHeight) {
    return { width: maxWidth, height: maxHeight };
  }
  
  const aspectRatio = naturalWidth / naturalHeight;
  let width = maxWidth;
  let height = width / aspectRatio;
  
  if (height > maxHeight) {
    height = maxHeight;
    width = height * aspectRatio;
  }
  
  return { width, height };
};

export const generateTransferReceipt = async (
  data: TransferReceiptData,
  bankSettings: BankSettings
): Promise<void> => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const footerReserve = 40;
  let yPosition = 15;

  // Get customization settings with defaults
  const headerColor = bankSettings.receiptHeaderColor || '#003366';
  const accentColor = bankSettings.receiptAccentColor || '#22c55e';
  const receiptTitle = bankSettings.receiptTitle || 'Transfer Confirmation Receipt';
  const showLogo = bankSettings.receiptShowLogo !== false;
  const showWatermark = bankSettings.receiptShowWatermark || false;
  const watermarkText = bankSettings.receiptWatermarkText || 'COPY';
  const footerDisclaimer = bankSettings.receiptFooterDisclaimer || 'This is a computer-generated receipt and is valid without signature.';
  const customMessage = bankSettings.receiptCustomMessage;
  const referencePrefix = bankSettings.receiptReferencePrefix || 'TXN';

  // Parse colors
  const [headerR, headerG, headerB] = hexToRgb(headerColor);
  const [accentR, accentG, accentB] = hexToRgb(accentColor);

  // Helper to check available space and add new page if needed
  const checkPageSpace = (requiredHeight: number): void => {
    const availableSpace = pageHeight - footerReserve - yPosition;
    if (availableSpace < requiredHeight) {
      doc.addPage();
      yPosition = 15;
    }
  };

  // Add watermark if enabled
  if (showWatermark && watermarkText) {
    doc.setTextColor(240, 240, 240);
    doc.setFontSize(50);
    doc.setFont('helvetica', 'bold');
    const centerX = pageWidth / 2;
    const centerY = pageHeight / 2;
    doc.text(watermarkText, centerX, centerY, {
      align: 'center',
      angle: -45,
    });
  }

  // Try to load logo and calculate dimensions
  let logoBase64: string | null = null;
  let logoDimensions = { width: 25, height: 18 };
  
  if (showLogo && bankSettings.logoUrl) {
    logoBase64 = await loadImageAsBase64(bankSettings.logoUrl);
    if (logoBase64) {
      // Create image to get natural dimensions
      const img = new Image();
      img.src = logoBase64;
      await new Promise<void>((resolve) => {
        img.onload = () => {
          logoDimensions = calculateLogoDimensions(img.naturalWidth, img.naturalHeight, 30, 20);
          resolve();
        };
        img.onerror = () => resolve();
        setTimeout(resolve, 500); // Timeout fallback
      });
    }
  }

  // Header with logo and bank name
  if (logoBase64 && showLogo) {
    try {
      doc.addImage(logoBase64, 'PNG', margin, yPosition, logoDimensions.width, logoDimensions.height);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(headerR, headerG, headerB);
      doc.text(bankSettings.bankName, margin + logoDimensions.width + 5, yPosition + 8);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text(receiptTitle, margin + logoDimensions.width + 5, yPosition + 14);
      yPosition += Math.max(logoDimensions.height, 18) + 5;
    } catch (error) {
      console.error('Error adding logo to PDF:', error);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(headerR, headerG, headerB);
      doc.text(bankSettings.bankName, margin, yPosition + 8);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text(receiptTitle, margin, yPosition + 14);
      yPosition += 18;
    }
  } else {
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(headerR, headerG, headerB);
    doc.text(bankSettings.bankName, margin, yPosition + 8);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100);
    doc.text(receiptTitle, margin, yPosition + 14);
    yPosition += 18;
  }

  // Divider line
  doc.setDrawColor(headerR, headerG, headerB);
  doc.setLineWidth(0.4);
  doc.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 8;

  // Success indicator box with customizable accent color
  const bgR = Math.min(255, accentR + (255 - accentR) * 0.9);
  const bgG = Math.min(255, accentG + (255 - accentG) * 0.9);
  const bgB = Math.min(255, accentB + (255 - accentB) * 0.9);
  
  checkPageSpace(20);
  doc.setFillColor(bgR, bgG, bgB);
  doc.setDrawColor(accentR, accentG, accentB);
  doc.roundedRect(margin, yPosition, pageWidth - 2 * margin, 18, 2, 2, 'FD');
  
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(accentR * 0.7, accentG * 0.7, accentB * 0.7);
  const successText = data.transactionType === 'internal' ? 'Transfer Completed Successfully' : 'Transfer Submitted Successfully';
  doc.text(successText, pageWidth / 2, yPosition + 7, { align: 'center' });
  
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(accentR * 0.5, accentG * 0.5, accentB * 0.5);
  
  const displayReference = referencePrefix && !data.referenceNumber.startsWith(referencePrefix) 
    ? `${referencePrefix}-${data.referenceNumber}` 
    : data.referenceNumber;
  doc.text(`Reference: ${displayReference}`, pageWidth / 2, yPosition + 13, { align: 'center' });
  
  yPosition += 24;

  // For international transfers, use 3-section layout
  if (data.transactionType === 'international') {
    // SECTION 1: Sender Details
    checkPageSpace(40);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(headerR, headerG, headerB);
    doc.text('Sender Details', margin, yPosition);
    yPosition += 4;

    const senderDetails: [string, string][] = [];
    if (data.senderName) {
      senderDetails.push(['Account Holder', data.senderName]);
    }
    if (data.senderAccountNumber) {
      senderDetails.push(['Account Number', data.senderAccountNumber]);
    }
    if (data.senderAccountType) {
      senderDetails.push(['Account Type', data.senderAccountType]);
    }
    // Fallback if sender details not provided
    if (senderDetails.length === 0) {
      senderDetails.push(['From Account', data.fromAccount]);
    }

    autoTable(doc, {
      startY: yPosition,
      head: [],
      body: senderDetails,
      theme: 'plain',
      styles: { fontSize: 9, cellPadding: 2 },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 42, textColor: [60, 60, 60] },
        1: { cellWidth: 'auto', textColor: [30, 30, 30] },
      },
      margin: { left: margin, right: margin },
    });
    yPosition = (doc as any).lastAutoTable.finalY + 8;

    // SECTION 2: Receiver Details
    checkPageSpace(60);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(headerR, headerG, headerB);
    doc.text('Receiver Details', margin, yPosition);
    yPosition += 4;

    const receiverDetails: [string, string][] = [
      ['Recipient Name', data.recipientName || '-'],
    ];
    if (data.recipientAccount) {
      receiverDetails.push(['Account Number', data.recipientAccount]);
    }
    receiverDetails.push(['Bank Name', data.bankName || '-']);
    if (data.bankAddress) {
      receiverDetails.push(['Bank Address', data.bankAddress]);
    }
    if (data.correspondentBank) {
      receiverDetails.push(['Correspondent Bank', data.correspondentBank]);
    }
    if (data.swiftCode) {
      receiverDetails.push(['SWIFT/BIC Code', data.swiftCode]);
    }
    if (data.iban) {
      receiverDetails.push(['IBAN', data.iban]);
    }
    if (data.recipientAddress) {
      receiverDetails.push(['Recipient Address', data.recipientAddress]);
    }
    if (data.recipientCountry) {
      receiverDetails.push(['Country', data.recipientCountry]);
    }

    autoTable(doc, {
      startY: yPosition,
      head: [],
      body: receiverDetails,
      theme: 'plain',
      styles: { fontSize: 9, cellPadding: 2 },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 42, textColor: [60, 60, 60] },
        1: { cellWidth: 'auto', textColor: [30, 30, 30] },
      },
      margin: { left: margin, right: margin },
    });
    yPosition = (doc as any).lastAutoTable.finalY + 8;

    // SECTION 3: Transfer Information
    checkPageSpace(50);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(headerR, headerG, headerB);
    doc.text('Transfer Information', margin, yPosition);
    yPosition += 4;

    const transferInfo: [string, string][] = [
      ['Transfer Type', getTransferTypeLabel(data.transactionType)],
      ['Amount', `$${formatAmount(data.amount)}${data.currency && data.currency !== 'USD' ? ` (${data.currency})` : ''}`],
      ['Status', getStatusLabel(data.status)],
    ];
    if (data.priority) {
      transferInfo.push(['Priority', data.priority.charAt(0).toUpperCase() + data.priority.slice(1)]);
    }
    transferInfo.push(['Processing Time', getProcessingTime(data.transactionType, data.priority)]);
    transferInfo.push(['Date & Time', data.timestamp]);
    transferInfo.push(['Transaction Reference', displayReference]);
    if (data.description) {
      transferInfo.push(['Reference', data.description]);
    }

    autoTable(doc, {
      startY: yPosition,
      head: [],
      body: transferInfo,
      theme: 'plain',
      styles: { fontSize: 9, cellPadding: 2 },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 42, textColor: [60, 60, 60] },
        1: { cellWidth: 'auto', textColor: [30, 30, 30] },
      },
      margin: { left: margin, right: margin },
    });
    yPosition = (doc as any).lastAutoTable.finalY + 8;

  } else {
    // Original layout for internal and external transfers
    // Transfer Details Section
    checkPageSpace(50);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(headerR, headerG, headerB);
    doc.text('Transfer Details', margin, yPosition);
    yPosition += 4;

    const mainDetails: [string, string][] = [
      ['Transfer Type', getTransferTypeLabel(data.transactionType)],
      ['Amount', `$${formatAmount(data.amount)}${data.currency && data.currency !== 'USD' ? ` (${data.currency})` : ''}`],
      ['Status', getStatusLabel(data.status)],
      ['Processing Time', getProcessingTime(data.transactionType, data.priority)],
      ['Date & Time', data.timestamp],
      ['Reference Number', displayReference],
    ];

    if (data.priority) {
      mainDetails.push(['Priority', data.priority.charAt(0).toUpperCase() + data.priority.slice(1)]);
    }

    autoTable(doc, {
      startY: yPosition,
      head: [],
      body: mainDetails,
      theme: 'plain',
      styles: { fontSize: 9, cellPadding: 2 },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 42, textColor: [60, 60, 60] },
        1: { cellWidth: 'auto', textColor: [30, 30, 30] },
      },
      margin: { left: margin, right: margin },
    });
    yPosition = (doc as any).lastAutoTable.finalY + 8;

    // Account Information Section
    checkPageSpace(50);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(headerR, headerG, headerB);
    doc.text('Account Information', margin, yPosition);
    yPosition += 4;

    const accountDetails: [string, string][] = [
      ['From Account', data.fromAccount],
    ];

    if (data.transactionType === 'internal') {
      accountDetails.push(['To Account', data.toAccount || '-']);
    } else {
      accountDetails.push(['Recipient Name', data.recipientName || '-']);
      if (data.recipientAccount) {
        accountDetails.push(['Recipient Account', data.recipientAccount]);
      }
      accountDetails.push(['Bank Name', data.bankName || '-']);
      
      if (data.routingCode) {
        accountDetails.push(['Routing/Sort Code', data.routingCode]);
      }
    }

    if (data.description) {
      accountDetails.push(['Description', data.description]);
    }

    autoTable(doc, {
      startY: yPosition,
      head: [],
      body: accountDetails,
      theme: 'plain',
      styles: { fontSize: 9, cellPadding: 2 },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 42, textColor: [60, 60, 60] },
        1: { cellWidth: 'auto', textColor: [30, 30, 30] },
      },
      margin: { left: margin, right: margin },
    });
    yPosition = (doc as any).lastAutoTable.finalY + 8;
  }

  // Important Notice for International/External Transfers
  if (data.transactionType !== 'internal') {
    const noticeHeight = data.transactionType === 'international' ? 28 : 20;
    checkPageSpace(noticeHeight + 10);
    
    doc.setFillColor(254, 249, 195);
    doc.setDrawColor(234, 179, 8);
    doc.roundedRect(margin, yPosition, pageWidth - 2 * margin, noticeHeight, 2, 2, 'FD');
    
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(161, 98, 7);
    doc.text('Important Notice:', margin + 4, yPosition + 6);
    
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(113, 63, 18);
    if (data.transactionType === 'international') {
      doc.text('• This transfer is being processed through the SWIFT network.', margin + 4, yPosition + 12);
      doc.text('• Exchange rates are determined at time of processing.', margin + 4, yPosition + 17);
      doc.text('• Processing time may vary based on correspondent banks.', margin + 4, yPosition + 22);
    } else {
      doc.text('• This transfer is pending approval and may take 1-3 business days.', margin + 4, yPosition + 12);
    }
    
    yPosition += noticeHeight + 6;
  }

  // Custom Message Section (if provided)
  if (customMessage) {
    const textLines = doc.splitTextToSize(customMessage, pageWidth - 2 * margin - 8);
    const messageHeight = Math.max(16, textLines.length * 4 + 8);
    
    checkPageSpace(messageHeight + 6);
    doc.setFillColor(240, 249, 255);
    doc.setDrawColor(headerR, headerG, headerB);
    doc.roundedRect(margin, yPosition, pageWidth - 2 * margin, messageHeight, 2, 2, 'FD');
    
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(headerR, headerG, headerB);
    doc.text(textLines, margin + 4, yPosition + 6);
    
    yPosition += messageHeight + 6;
  }

  // Footer
  const footerY = pageHeight - 30;
  
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.2);
  doc.line(margin, footerY, pageWidth - margin, footerY);
  
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  
  doc.text(bankSettings.bankName, pageWidth / 2, footerY + 5, { align: 'center' });
  doc.text(bankSettings.bankAddress, pageWidth / 2, footerY + 10, { align: 'center' });
  doc.text(`Phone: ${bankSettings.bankPhone} | Email: ${bankSettings.contactEmail}`, pageWidth / 2, footerY + 15, { align: 'center' });
  
  doc.setFontSize(7);
  doc.setTextColor(150, 150, 150);
  doc.text(footerDisclaimer, pageWidth / 2, footerY + 22, { align: 'center' });

  // Save the PDF
  const fileName = `Transfer_Receipt_${displayReference}_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
};

export type { TransferReceiptData, BankSettings };

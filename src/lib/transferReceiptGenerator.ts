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
}

interface BankSettings {
  bankName: string;
  bankAddress: string;
  bankPhone: string;
  contactEmail: string;
  logoUrl: string | null;
  // Receipt customization options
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
    : [0, 51, 102]; // Default dark blue
};

export const generateTransferReceipt = async (
  data: TransferReceiptData,
  bankSettings: BankSettings
): Promise<void> => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  let yPosition = 20;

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

  // Add watermark if enabled
  if (showWatermark && watermarkText) {
    doc.setTextColor(230, 230, 230);
    doc.setFontSize(60);
    doc.setFont('helvetica', 'bold');
    
    // Calculate center position
    const centerX = pageWidth / 2;
    const centerY = pageHeight / 2;
    
    // Save graphics state
    doc.saveGraphicsState();
    
    // Rotate and draw watermark text
    const angle = -45 * Math.PI / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    
    doc.setTextColor(230, 230, 230);
    doc.text(watermarkText, centerX, centerY, {
      align: 'center',
      angle: -45,
    });
    
    doc.restoreGraphicsState();
  }

  // Try to load logo
  let logoBase64: string | null = null;
  if (showLogo && bankSettings.logoUrl) {
    logoBase64 = await loadImageAsBase64(bankSettings.logoUrl);
  }

  // Header with logo and bank name
  if (logoBase64 && showLogo) {
    try {
      doc.addImage(logoBase64, 'PNG', margin, yPosition, 30, 30);
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(headerR, headerG, headerB);
      doc.text(bankSettings.bankName, margin + 35, yPosition + 12);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text(receiptTitle, margin + 35, yPosition + 20);
      yPosition += 40;
    } catch (error) {
      console.error('Error adding logo to PDF:', error);
      // Fallback without logo
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(headerR, headerG, headerB);
      doc.text(bankSettings.bankName, margin, yPosition + 10);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text(receiptTitle, margin, yPosition + 18);
      yPosition += 25;
    }
  } else {
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(headerR, headerG, headerB);
    doc.text(bankSettings.bankName, margin, yPosition + 10);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100);
    doc.text(receiptTitle, margin, yPosition + 18);
    yPosition += 25;
  }

  // Divider line
  doc.setDrawColor(headerR, headerG, headerB);
  doc.setLineWidth(0.5);
  doc.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 15;

  // Success indicator box with customizable accent color
  // Calculate lighter background based on accent color
  const bgR = Math.min(255, accentR + (255 - accentR) * 0.9);
  const bgG = Math.min(255, accentG + (255 - accentG) * 0.9);
  const bgB = Math.min(255, accentB + (255 - accentB) * 0.9);
  
  doc.setFillColor(bgR, bgG, bgB);
  doc.setDrawColor(accentR, accentG, accentB);
  doc.roundedRect(margin, yPosition, pageWidth - 2 * margin, 25, 3, 3, 'FD');
  
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(accentR * 0.7, accentG * 0.7, accentB * 0.7);
  const successText = data.transactionType === 'internal' ? 'Transfer Completed Successfully' : 'Transfer Submitted Successfully';
  doc.text(successText, pageWidth / 2, yPosition + 10, { align: 'center' });
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(accentR * 0.5, accentG * 0.5, accentB * 0.5);
  
  // Use custom reference prefix
  const displayReference = referencePrefix && !data.referenceNumber.startsWith(referencePrefix) 
    ? `${referencePrefix}-${data.referenceNumber}` 
    : data.referenceNumber;
  doc.text(`Reference: ${displayReference}`, pageWidth / 2, yPosition + 18, { align: 'center' });
  
  yPosition += 35;

  // Transfer Details Section
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(headerR, headerG, headerB);
  doc.text('Transfer Details', margin, yPosition);
  yPosition += 8;

  // Main details table
  const mainDetails = [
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
    styles: {
      fontSize: 10,
      cellPadding: 4,
    },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 50, textColor: [60, 60, 60] },
      1: { cellWidth: 'auto', textColor: [30, 30, 30] },
    },
    margin: { left: margin, right: margin },
  });

  yPosition = (doc as any).lastAutoTable.finalY + 15;

  // Account Information Section
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(headerR, headerG, headerB);
  doc.text('Account Information', margin, yPosition);
  yPosition += 8;

  const accountDetails = [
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
    
    if (data.transactionType === 'international') {
      if (data.swiftCode) {
        accountDetails.push(['SWIFT/BIC Code', data.swiftCode]);
      }
      if (data.iban) {
        accountDetails.push(['IBAN', data.iban]);
      }
      if (data.recipientCountry) {
        accountDetails.push(['Recipient Country', data.recipientCountry]);
      }
      if (data.recipientAddress) {
        accountDetails.push(['Recipient Address', data.recipientAddress]);
      }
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
    styles: {
      fontSize: 10,
      cellPadding: 4,
    },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 50, textColor: [60, 60, 60] },
      1: { cellWidth: 'auto', textColor: [30, 30, 30] },
    },
    margin: { left: margin, right: margin },
  });

  yPosition = (doc as any).lastAutoTable.finalY + 15;

  // Important Notice for International/External Transfers
  if (data.transactionType !== 'internal') {
    doc.setFillColor(254, 249, 195);
    doc.setDrawColor(234, 179, 8);
    const noticeHeight = data.transactionType === 'international' ? 35 : 25;
    doc.roundedRect(margin, yPosition, pageWidth - 2 * margin, noticeHeight, 3, 3, 'FD');
    
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(161, 98, 7);
    doc.text('Important Notice:', margin + 5, yPosition + 8);
    
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(113, 63, 18);
    if (data.transactionType === 'international') {
      doc.text('• This transfer is being processed through the SWIFT network.', margin + 5, yPosition + 16);
      doc.text('• Exchange rates are determined at time of processing.', margin + 5, yPosition + 22);
      doc.text('• Processing time may vary based on correspondent banks.', margin + 5, yPosition + 28);
    } else {
      doc.text('• This transfer is pending approval and may take 1-3 business days.', margin + 5, yPosition + 16);
    }
    
    yPosition += noticeHeight + 10;
  }

  // Custom Message Section (if provided)
  if (customMessage) {
    doc.setFillColor(240, 249, 255);
    doc.setDrawColor(headerR, headerG, headerB);
    
    // Calculate required height based on text length
    const textLines = doc.splitTextToSize(customMessage, pageWidth - 2 * margin - 10);
    const messageHeight = Math.max(20, textLines.length * 5 + 10);
    
    doc.roundedRect(margin, yPosition, pageWidth - 2 * margin, messageHeight, 3, 3, 'FD');
    
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(headerR, headerG, headerB);
    doc.text(textLines, margin + 5, yPosition + 8);
    
    yPosition += messageHeight + 10;
  }

  // Footer
  const footerY = pageHeight - 35;
  
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.3);
  doc.line(margin, footerY, pageWidth - margin, footerY);
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  
  doc.text(bankSettings.bankName, pageWidth / 2, footerY + 8, { align: 'center' });
  doc.text(bankSettings.bankAddress, pageWidth / 2, footerY + 14, { align: 'center' });
  doc.text(`Phone: ${bankSettings.bankPhone} | Email: ${bankSettings.contactEmail}`, pageWidth / 2, footerY + 20, { align: 'center' });
  
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text(footerDisclaimer, pageWidth / 2, footerY + 28, { align: 'center' });

  // Save the PDF
  const fileName = `Transfer_Receipt_${displayReference}_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
};

export type { TransferReceiptData, BankSettings };

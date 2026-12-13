import { jsPDF } from 'jspdf';

export function downloadCropReportPdf(report) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 48;
  let y = 56;

  const line = (text, opts = {}) => {
    const { size = 11, bold = false, color = [23, 43, 31], spacing = 18 } = opts;
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const wrapped = doc.splitTextToSize(String(text), 500);
    doc.text(wrapped, margin, y);
    y += wrapped.length * (size + 4) + (spacing - 12);
    if (y > 760) {
      doc.addPage();
      y = 56;
    }
  };

  // Header
  doc.setFillColor(20, 83, 45);
  doc.rect(0, 0, 595, 72, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('KrishiMitra AI — Structured Crop Health Report', margin, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Voice-First Agricultural Triage & Escalation Record (Hack Odisha 6.0 Prototype)', margin, 54);

  y = 100;

  if (report.escalationRequired) {
    doc.setFillColor(254, 226, 226);
    doc.rect(margin, y - 14, 500, 58, 'F');
    line('EMERGENCY ESCALATION — HIGH PRIORITY', {
      size: 12,
      bold: true,
      color: [185, 28, 28],
      spacing: 14,
    });
    line('Action Required: Please contact your local Agriculture Officer immediately.', {
      size: 10,
      bold: true,
      color: [153, 27, 27],
      spacing: 22,
    });
  }

  const rows = [
    ['Report ID', report.reportId || 'Pending'],
    ['Submission Date', report.createdAt ? new Date(report.createdAt).toLocaleString() : new Date().toLocaleString()],
    ['Farmer Name', report.farmerName || 'Not provided'],
    ['Location', [report.village, report.district, report.state].filter(Boolean).join(', ') || 'Not provided'],
    ['Crop Name', report.crop || 'Not provided'],
    ['Sowing Date', report.sowingDate || 'Not provided'],
    ['Growth Stage', report.growthStage || 'Not provided'],
    ['Symptoms', Array.isArray(report.symptoms) && report.symptoms.length > 0 ? report.symptoms.join(', ') : 'Not provided'],
    ['Affected Area', report.affectedArea || 'Not provided'],
    ['Problem Duration', report.duration || 'Not provided'],
    ['Language', report.language || 'Not provided'],
    ['Risk Status', report.riskLevel || 'NORMAL'],
    ['Escalation Status', report.escalationRequired ? 'ESCALATED (HIGH PRIORITY)' : 'Normal — No Escalation'],
    ['Escalation Reason', report.escalationReason || 'None'],
    ['Confirmation Status', report.confirmationStatus || 'CONFIRMED'],
  ];

  rows.forEach(([label, value]) => {
    line(`${label}: ${value}`, { size: 11, bold: label === 'Report ID' || label === 'Risk Status', spacing: 14 });
  });

  if (report.escalationGuideline) {
    y += 8;
    line('Cited Agricultural Extension Guideline:', { size: 11, bold: true, color: [20, 83, 45], spacing: 14 });
    line(report.escalationGuideline, { size: 10, color: [55, 65, 81], spacing: 18 });
  }

  y += 10;
  line(
    'Disclaimer: KrishiMitra AI does not provide pesticide names, chemical dosages, or confirmed disease diagnoses. Prototype records are for demonstration and local Agriculture Officer follow-up.',
    { size: 9, color: [100, 116, 139], spacing: 12 }
  );

  doc.save(`${report.reportId || 'krishimitra-report'}.pdf`);
}

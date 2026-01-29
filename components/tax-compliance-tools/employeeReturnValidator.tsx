'use client';

import { useState, useCallback } from 'react';
import jsPDF from 'jspdf';

interface EmployeeRecord {
  rowNumber: number;
  employerId: string;
  year: string;
  month: string;
  ssn: string;
  nationalId: string;
  surname: string;
  firstName: string;
  otherName: string;
  dateOfBirth: string;
  grossPay: number;
  employeeShare: number;
  employerShare: number;
  errors: string[];
  isValid: boolean;
}

interface ValidationSummary {
  totalRecords: number;
  validRecords: number;
  invalidRecords: number;
  totalGrossPay: number;
  totalEmployeeShare: number;
  totalEmployerShare: number;
  totalContributions: number;
  contributionPeriod: string;
}

// NAPSA contribution ceiling per year (in ZMW)
const CONTRIBUTION_CEILINGS: Record<number, number> = {
  2020: 1221.80 * 12,
  2021: 1221.80 * 12,
  2022: 1278.90 * 12,
  2023: 1338.45 * 12,
  2024: 1399.60 * 12,
  2025: 1465.35 * 12,
};

const NAPSA_RATE = 0.05; // 5%

export default function EmployeeReturnValidator() {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [fileName, setFileName] = useState<string>('');
  const [records, setRecords] = useState<EmployeeRecord[]>([]);
  const [summary, setSummary] = useState<ValidationSummary | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'valid' | 'invalid'>('all');

  // Format number with commas
  const formatNumber = (num: number): string => {
    return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  // Parse CSV content
  const parseCSV = (content: string): string[][] => {
    const lines = content.trim().split(/\r?\n/);
    return lines.map(line => {
      const result: string[] = [];
      let current = '';
      let inQuotes = false;

      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          result.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      result.push(current.trim());
      return result;
    });
  };

  // Validate a single record
  const validateRecord = (row: string[], rowNumber: number): EmployeeRecord => {
    const errors: string[] = [];

    const [
      employerId = '',
      year = '',
      month = '',
      ssn = '',
      nationalId = '',
      surname = '',
      firstName = '',
      otherName = '',
      dateOfBirth = '',
      grossPayStr = '',
      employeeShareStr = '',
      employerShareStr = '',
    ] = row;

    const grossPay = parseFloat(grossPayStr) || 0;
    const employeeShare = parseFloat(employeeShareStr) || 0;
    const employerShare = parseFloat(employerShareStr) || 0;
    const yearNum = parseInt(year) || 0;
    const monthNum = parseInt(month) || 0;

    // Validation rules
    if (!employerId.trim()) {
      errors.push('Employer ID is required');
    }

    if (!yearNum || yearNum < 2000 || yearNum > 2025) {
      errors.push('Year must be between 2000 and 2025');
    }

    if (!monthNum || monthNum < 1 || monthNum > 12) {
      errors.push('Month must be between 1 and 12');
    }

    if (!ssn.trim()) {
      errors.push('SSN (Social Security Number) is required');
    }

    if (!nationalId.trim()) {
      errors.push('National ID/Passport is required');
    }

    if (!surname.trim()) {
      errors.push('Surname is required');
    }

    if (!firstName.trim()) {
      errors.push('First Name is required');
    }

    if (!dateOfBirth.trim()) {
      errors.push('Date of Birth is required');
    }

    if (grossPay <= 0) {
      errors.push('Gross Pay must be greater than zero');
    }

    // Validate contribution calculations (5% each)
    const expectedEmployeeShare = Math.round(grossPay * NAPSA_RATE * 100) / 100;
    const expectedEmployerShare = Math.round(grossPay * NAPSA_RATE * 100) / 100;

    if (grossPay > 0) {
      const employeeShareDiff = Math.abs(employeeShare - expectedEmployeeShare);
      if (employeeShareDiff > 0.01) {
        errors.push(`Employee Share should be K${formatNumber(expectedEmployeeShare)} (5% of Gross Pay), got K${formatNumber(employeeShare)}`);
      }

      const employerShareDiff = Math.abs(employerShare - expectedEmployerShare);
      if (employerShareDiff > 0.01) {
        errors.push(`Employer Share should be K${formatNumber(expectedEmployerShare)} (5% of Gross Pay), got K${formatNumber(employerShare)}`);
      }
    }

    // Check contribution ceiling
    const ceiling = CONTRIBUTION_CEILINGS[yearNum] || CONTRIBUTION_CEILINGS[2025];
    const monthlyCeiling = ceiling / 12;

    if (employeeShare > monthlyCeiling) {
      errors.push(`Employee Share exceeds monthly ceiling of K${formatNumber(monthlyCeiling)}`);
    }

    if (employerShare > monthlyCeiling) {
      errors.push(`Employer Share exceeds monthly ceiling of K${formatNumber(monthlyCeiling)}`);
    }

    return {
      rowNumber,
      employerId,
      year,
      month,
      ssn,
      nationalId,
      surname,
      firstName,
      otherName,
      dateOfBirth,
      grossPay,
      employeeShare,
      employerShare,
      errors,
      isValid: errors.length === 0,
    };
  };

  // Process uploaded file
  const processFile = useCallback(async (file: File) => {
    setIsProcessing(true);
    setUploadProgress(0);
    setFileName(file.name);

    try {
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 100);

      const content = await file.text();
      const rows = parseCSV(content);

      clearInterval(progressInterval);
      setUploadProgress(95);

      // Skip header row if present
      const dataRows = rows[0]?.some(cell =>
        cell.toLowerCase().includes('employer') ||
        cell.toLowerCase().includes('ssn') ||
        cell.toLowerCase().includes('gross')
      ) ? rows.slice(1) : rows;

      // Validate all records
      const validatedRecords = dataRows
        .filter(row => row.some(cell => cell.trim()))
        .map((row, index) => validateRecord(row, index + 2));

      setRecords(validatedRecords);

      // Calculate summary
      const validRecords = validatedRecords.filter(r => r.isValid);
      const totalGrossPay = validRecords.reduce((sum, r) => sum + r.grossPay, 0);
      const totalEmployeeShare = validRecords.reduce((sum, r) => sum + r.employeeShare, 0);
      const totalEmployerShare = validRecords.reduce((sum, r) => sum + r.employerShare, 0);

      // Determine contribution period
      const years = [...new Set(validRecords.map(r => r.year))].filter(Boolean);
      const months = [...new Set(validRecords.map(r => r.month))].filter(Boolean);
      const contributionPeriod = years.length && months.length
        ? `${months.join(', ')}/${years.join(', ')}`
        : 'N/A';

      setSummary({
        totalRecords: validatedRecords.length,
        validRecords: validRecords.length,
        invalidRecords: validatedRecords.length - validRecords.length,
        totalGrossPay,
        totalEmployeeShare,
        totalEmployerShare,
        totalContributions: totalEmployeeShare + totalEmployerShare,
        contributionPeriod,
      });

      setUploadProgress(100);
      setShowResults(true);
    } catch (error) {
      console.error('Error processing file:', error);
      alert('Error processing file. Please ensure it is a valid CSV file.');
    } finally {
      setIsProcessing(false);
    }
  }, []);

  // Handle file drop
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith('.csv') || file.name.endsWith('.txt'))) {
      processFile(file);
    } else {
      alert('Please upload a CSV or TXT file');
    }
  }, [processFile]);

  // Handle file input change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  // Download sample CSV
  const downloadSample = () => {
    const sampleData = `Employer ID,Year,Month,SSN,National ID,Surname,First Name,Other Name,Date of Birth,Gross Pay,Employee Share,Employer Share
EMP001,2025,1,SSN123456,123456/78/1,Mwansa,John,Peter,1985-06-15,15000.00,750.00,750.00
EMP001,2025,1,SSN123457,234567/89/1,Banda,Mary,Grace,1990-03-22,12000.00,600.00,600.00
EMP001,2025,1,SSN123458,345678/90/1,Phiri,David,,1988-11-08,18000.00,900.00,900.00`;

    const blob = new Blob([sampleData], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'napsa_return_sample.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Export results to PDF
  const handleExport = () => {
    if (!summary) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    let yPos = 20;

    // Bumara Logo Header
    doc.setFillColor(32, 107, 196);
    doc.rect(0, 0, pageWidth, 40, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('BUMARA', pageWidth / 2, 18, { align: 'center' });

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('NAPSA Return Validator', pageWidth / 2, 28, { align: 'center' });
    doc.text('Validation Report', pageWidth / 2, 35, { align: 'center' });

    yPos = 55;

    // Title
    doc.setTextColor(55, 65, 81);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Validation Summary', 20, yPos);

    // Date & File
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(107, 114, 128);
    doc.text(`Generated: ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`, pageWidth - 20, yPos, { align: 'right' });

    yPos += 8;
    doc.text(`File: ${fileName}`, pageWidth - 20, yPos, { align: 'right' });

    yPos += 15;

    // Summary stats
    const drawRow = (label: string, value: string, isHighlight: boolean = false) => {
      if (isHighlight) {
        doc.setFillColor(240, 253, 244);
        doc.rect(15, yPos - 5, pageWidth - 30, 12, 'F');
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(107, 114, 128);
      doc.text(label, 20, yPos);

      doc.setTextColor(isHighlight ? 21 : 55, isHighlight ? 128 : 65, isHighlight ? 61 : 81);
      doc.setFont('helvetica', 'bold');
      doc.text(value, pageWidth - 20, yPos, { align: 'right' });

      yPos += 12;
    };

    const drawSeparator = () => {
      doc.setDrawColor(229, 231, 235);
      doc.line(20, yPos - 4, pageWidth - 20, yPos - 4);
    };

    drawRow('Total Records', summary.totalRecords.toString());
    drawSeparator();
    drawRow('Valid Records', summary.validRecords.toString(), true);
    drawSeparator();

    if (summary.invalidRecords > 0) {
      doc.setFillColor(254, 242, 242);
      doc.rect(15, yPos - 5, pageWidth - 30, 12, 'F');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(107, 114, 128);
      doc.text('Invalid Records', 20, yPos);
      doc.setTextColor(220, 38, 38);
      doc.setFont('helvetica', 'bold');
      doc.text(summary.invalidRecords.toString(), pageWidth - 20, yPos, { align: 'right' });
      yPos += 12;
      drawSeparator();
    }

    drawRow('Contribution Period', summary.contributionPeriod);
    drawSeparator();

    yPos += 5;

    // Financial summary header
    doc.setFillColor(249, 250, 251);
    doc.rect(15, yPos - 5, pageWidth - 30, 10, 'F');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(107, 114, 128);
    doc.text('CONTRIBUTION SUMMARY (Valid Records Only)', 20, yPos);
    yPos += 12;

    drawRow('Total Gross Pay', `K ${formatNumber(summary.totalGrossPay)}`);
    drawSeparator();
    drawRow('Total Employee Share (5%)', `K ${formatNumber(summary.totalEmployeeShare)}`);
    drawSeparator();
    drawRow('Total Employer Share (5%)', `K ${formatNumber(summary.totalEmployerShare)}`);
    drawSeparator();

    yPos += 5;
    drawRow('Total Contributions', `K ${formatNumber(summary.totalContributions)}`, true);

    // Footer
    yPos = doc.internal.pageSize.getHeight() - 20;
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text('This is a computer-generated validation report. NAPSA Zambia', pageWidth / 2, yPos, { align: 'center' });

    doc.save(`NAPSA_Validation_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  // Reset validator
  const handleReset = () => {
    setRecords([]);
    setSummary(null);
    setShowResults(false);
    setFileName('');
    setUploadProgress(0);
  };

  // Filter records based on active tab
  const filteredRecords = records.filter(r => {
    if (activeTab === 'valid') return r.isValid;
    if (activeTab === 'invalid') return !r.isValid;
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Navigation Header */}
      <nav className="bg-gradient-to-r from-[#206bc4] to-[#1d60b0] shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <span className="text-white text-xl font-bold">Bumara ERP</span>
            </div>
            <div className="flex items-center space-x-4">
              <a href="#validator" className="text-white hover:text-blue-200 transition px-3 py-2 text-sm font-medium">
                Validator
              </a>
              <a href="#info" className="text-white hover:text-blue-200 transition px-3 py-2 text-sm font-medium">
                NAPSA Info
              </a>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">
            NAPSA Return File Validator
          </h1>
          <p className="text-gray-600">
            Validate your employer contribution returns before submission to NAPSA.
            Upload your CSV file to check for errors and ensure compliance.
          </p>
        </div>

        {!showResults ? (
          <div id="validator" className="grid lg:grid-cols-3 gap-6">
            {/* Left Column: Upload Area */}
            <div className="lg:col-span-2 space-y-6">
              {/* File Upload */}
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Upload Return File</h3>

                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 ${
                    isDragging
                      ? 'border-[#206bc4] bg-blue-50'
                      : 'border-gray-300 hover:border-[#206bc4] hover:bg-gray-50'
                  }`}
                >
                  <div className="flex flex-col items-center">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${
                      isDragging ? 'bg-[#206bc4]' : 'bg-gray-100'
                    }`}>
                      <svg className={`w-8 h-8 ${isDragging ? 'text-white' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                    </div>
                    <p className="text-gray-700 font-medium mb-2">
                      {isDragging ? 'Drop file here' : 'Drag and drop your file here'}
                    </p>
                    <p className="text-gray-500 text-sm mb-4">or</p>
                    <label className="px-5 py-2.5 bg-[#206bc4] text-white rounded-lg font-medium cursor-pointer hover:bg-[#1d60b0] transition">
                      Browse Files
                      <input
                        type="file"
                        accept=".csv,.txt"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                    <p className="text-gray-400 text-xs mt-4">Supported formats: CSV, TXT (Max 200MB)</p>
                  </div>
                </div>

                {isProcessing && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600">Processing {fileName}...</span>
                      <span className="text-sm text-[#206bc4] font-medium">{uploadProgress}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-[#206bc4] h-2 rounded-full transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="mt-6 flex items-center justify-between">
                  <button
                    onClick={downloadSample}
                    className="text-[#206bc4] hover:text-[#1d60b0] text-sm font-medium flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Download Sample CSV
                  </button>
                </div>
              </div>

              {/* Expected Format */}
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Expected File Format</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-[#206bc4] text-white">
                        <th className="p-2 text-left">Column</th>
                        <th className="p-2 text-left">Description</th>
                        <th className="p-2 text-left">Required</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ['Employer ID', 'Unique employer identifier', 'Yes'],
                        ['Year', 'Contribution year (2000-2025)', 'Yes'],
                        ['Month', 'Contribution month (1-12)', 'Yes'],
                        ['SSN', 'Social Security Number', 'Yes'],
                        ['National ID', 'National ID or Passport', 'Yes'],
                        ['Surname', 'Employee surname', 'Yes'],
                        ['First Name', 'Employee first name', 'Yes'],
                        ['Other Name', 'Other names', 'No'],
                        ['Date of Birth', 'DOB (YYYY-MM-DD)', 'Yes'],
                        ['Gross Pay', 'Monthly gross pay', 'Yes'],
                        ['Employee Share', '5% of gross pay', 'Yes'],
                        ['Employer Share', '5% of gross pay', 'Yes'],
                      ].map(([col, desc, req], i) => (
                        <tr key={i} className="border-b hover:bg-gray-50">
                          <td className="p-2 font-medium">{col}</td>
                          <td className="p-2 text-gray-600">{desc}</td>
                          <td className="p-2">
                            <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                              req === 'Yes' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'
                            }`}>
                              {req}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Right Column: Info */}
            <div id="info" className="space-y-6">
              {/* Validation Rules */}
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Validation Rules</h3>
                <div className="space-y-3 text-sm">
                  {[
                    'All required columns must be present',
                    'Valid Employer ID must be provided',
                    'Both SSN and National ID required',
                    'Year must be between 2000-2025',
                    'Month must be between 1-12',
                    'Gross Pay must be greater than zero',
                    'Employee Share must be 5% of Gross Pay',
                    'Employer Share must be 5% of Gross Pay',
                    'Shares cannot exceed annual ceiling',
                  ].map((rule, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <svg className="w-4 h-4 text-[#206bc4] mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <span className="text-gray-600">{rule}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* NAPSA Rates */}
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">NAPSA Contribution Rates</h3>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="p-3 bg-blue-50 rounded-lg text-center">
                    <p className="text-xs text-gray-500">Employee</p>
                    <p className="text-2xl font-bold text-[#206bc4]">5%</p>
                  </div>
                  <div className="p-3 bg-green-50 rounded-lg text-center">
                    <p className="text-xs text-gray-500">Employer</p>
                    <p className="text-2xl font-bold text-green-600">5%</p>
                  </div>
                </div>

                <div className="p-3 bg-amber-50 rounded-lg">
                  <p className="text-xs text-amber-700 font-medium mb-1">2025 Monthly Ceiling</p>
                  <p className="text-lg font-bold text-amber-800">K 1,465.35</p>
                </div>
              </div>

              {/* Compliance */}
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Compliance Deadlines</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-start gap-2">
                    <span className="w-2 h-2 bg-[#206bc4] rounded-full mt-1.5"></span>
                    <p className="text-gray-600"><span className="font-medium">Filing:</span> 10th of following month</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-2 h-2 bg-[#206bc4] rounded-full mt-1.5"></span>
                    <p className="text-gray-600"><span className="font-medium">Payment:</span> Due with return</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-2 h-2 bg-red-500 rounded-full mt-1.5"></span>
                    <p className="text-gray-600"><span className="font-medium">Penalties:</span> 5% per month late</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Results View */
          <div className="space-y-6">
            {/* Summary Cards */}
            {summary && (
              <div className="grid md:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl shadow-lg p-6">
                  <p className="text-gray-500 text-sm">Total Records</p>
                  <p className="text-3xl font-bold text-gray-800">{summary.totalRecords}</p>
                </div>
                <div className="bg-white rounded-xl shadow-lg p-6">
                  <p className="text-gray-500 text-sm">Valid Records</p>
                  <p className="text-3xl font-bold text-green-600">{summary.validRecords}</p>
                </div>
                <div className="bg-white rounded-xl shadow-lg p-6">
                  <p className="text-gray-500 text-sm">Invalid Records</p>
                  <p className="text-3xl font-bold text-red-600">{summary.invalidRecords}</p>
                </div>
                <div className="bg-gradient-to-r from-[#206bc4] to-[#1d60b0] rounded-xl shadow-lg p-6 text-white">
                  <p className="text-blue-100 text-sm">Total Contributions</p>
                  <p className="text-2xl font-bold">K {formatNumber(summary.totalContributions)}</p>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="bg-white rounded-xl shadow-lg p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="text-gray-600">File:</span>
                <span className="font-medium">{fileName}</span>
                {summary && (
                  <span className="text-gray-500">• Period: {summary.contributionPeriod}</span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleExport}
                  className="px-4 py-2 bg-[#206bc4] text-white rounded-lg font-medium hover:bg-[#1d60b0] transition flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Export Report
                </button>
                <button
                  onClick={handleReset}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition"
                >
                  Validate Another File
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <div className="border-b flex">
                {[
                  { key: 'all', label: 'All Records', count: records.length },
                  { key: 'valid', label: 'Valid', count: records.filter(r => r.isValid).length },
                  { key: 'invalid', label: 'Invalid', count: records.filter(r => !r.isValid).length },
                ].map(tab => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key as typeof activeTab)}
                    className={`px-6 py-3 font-medium transition-colors ${
                      activeTab === tab.key
                        ? 'text-[#206bc4] border-b-2 border-[#206bc4] bg-blue-50'
                        : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
                    }`}
                  >
                    {tab.label}
                    <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                      activeTab === tab.key ? 'bg-[#206bc4] text-white' : 'bg-gray-200'
                    }`}>
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              {/* Records Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="p-3 text-left">Row</th>
                      <th className="p-3 text-left">Name</th>
                      <th className="p-3 text-left">SSN</th>
                      <th className="p-3 text-left">Period</th>
                      <th className="p-3 text-right">Gross Pay</th>
                      <th className="p-3 text-right">Employee</th>
                      <th className="p-3 text-right">Employer</th>
                      <th className="p-3 text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRecords.slice(0, 100).map((record, i) => (
                      <tr key={i} className={`border-b hover:bg-gray-50 ${!record.isValid ? 'bg-red-50' : ''}`}>
                        <td className="p-3">{record.rowNumber}</td>
                        <td className="p-3 font-medium">
                          {record.surname}, {record.firstName}
                        </td>
                        <td className="p-3">{record.ssn}</td>
                        <td className="p-3">{record.month}/{record.year}</td>
                        <td className="p-3 text-right">K {formatNumber(record.grossPay)}</td>
                        <td className="p-3 text-right">K {formatNumber(record.employeeShare)}</td>
                        <td className="p-3 text-right">K {formatNumber(record.employerShare)}</td>
                        <td className="p-3">
                          {record.isValid ? (
                            <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-medium">
                              Valid
                            </span>
                          ) : (
                            <div>
                              <span className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs font-medium">
                                Invalid
                              </span>
                              <div className="mt-1 text-xs text-red-600">
                                {record.errors.map((err, j) => (
                                  <div key={j}>• {err}</div>
                                ))}
                              </div>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredRecords.length > 100 && (
                  <div className="p-4 text-center text-gray-500">
                    Showing first 100 of {filteredRecords.length} records
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="mt-12 text-center text-gray-500 text-sm">
          <p>NAPSA Return Validator · Zambia National Pension Scheme</p>
          <p className="mt-1">Free compliance tool · No registration required</p>
        </footer>
      </div>
    </div>
  );
}

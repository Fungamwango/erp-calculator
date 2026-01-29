'use client';

import { useState, useEffect, useCallback } from 'react';
import jsPDF from 'jspdf';

type BenefitType = 'notice' | 'severance' | 'redundancy' | 'leave' | 'gratuity';
type SeveranceMethod = 'fixed_term' | 'medical_death';
type NoticePeriod = '1_week' | '2_weeks' | '1_month' | '2_months' | '3_months';

interface BenefitResults {
  benefitType: BenefitType;
  grossBenefits: number;
  taxExemptAmount: number;
  taxableAmount: number;
  napsa: number;
  paye: number;
  nhima: number;
  totalDeductions: number;
  netBenefits: number;
  calculationDetails: {
    label: string;
    value: number;
  }[];
}

const BENEFIT_TYPES = [
  { value: 'notice', label: 'Notice Pay (Section 53)', section: '53' },
  { value: 'severance', label: 'Severance Pay (Section 54)', section: '54' },
  { value: 'redundancy', label: 'Redundancy Pay (Section 55)', section: '55' },
  { value: 'leave', label: 'Leave Pay (Sections 36-37)', section: '36-37' },
  { value: 'gratuity', label: 'Gratuity (Section 73)', section: '73' },
];

const SEVERANCE_METHODS = [
  { value: 'fixed_term', label: '25% of Basic Pay (Fixed-term contracts)' },
  { value: 'medical_death', label: '2 Months per Year (Medical/Death)' },
];

const NOTICE_PERIODS = [
  { value: '1_week', label: '1 Week', days: 7 },
  { value: '2_weeks', label: '2 Weeks', days: 14 },
  { value: '1_month', label: '1 Month', days: 30 },
  { value: '2_months', label: '2 Months', days: 60 },
  { value: '3_months', label: '3 Months', days: 90 },
];

// 2025 Tax Bands (Zambian Kwacha)
const TAX_BANDS = [
  { min: 0, max: 5100, rate: 0 },
  { min: 5100, max: 7100, rate: 0.20 },
  { min: 7100, max: 9200, rate: 0.30 },
  { min: 9200, max: Infinity, rate: 0.375 },
];

const NAPSA_RATE = 0.05;
const NHIMA_RATE = 0.01;
const REDUNDANCY_TAX_EXEMPT = 2000000; // K2,000,000 tax exempt for redundancy
const WORKING_DAYS_PER_MONTH = 26;

export default function TerminalBenefitsCalculator() {
  const [benefitType, setBenefitType] = useState<BenefitType>('severance');
  const [severanceMethod, setSeveranceMethod] = useState<SeveranceMethod>('fixed_term');
  const [basicSalaryInput, setBasicSalaryInput] = useState<string>('10000');
  const [yearsOfService, setYearsOfService] = useState<string>('2');
  const [contractPeriodMonths, setContractPeriodMonths] = useState<string>('24');
  const [accruedLeaveDays, setAccruedLeaveDays] = useState<string>('15');
  const [noticePeriod, setNoticePeriod] = useState<NoticePeriod>('1_month');
  const [applyTaxDeductions, setApplyTaxDeductions] = useState<boolean>(true);
  const [results, setResults] = useState<BenefitResults>({
    benefitType: 'severance',
    grossBenefits: 0,
    taxExemptAmount: 0,
    taxableAmount: 0,
    napsa: 0,
    paye: 0,
    nhima: 0,
    totalDeductions: 0,
    netBenefits: 0,
    calculationDetails: [],
  });

  // Parse input value
  const parseValue = (val: string): number => {
    const num = parseFloat(val.replace(/,/g, ''));
    return isNaN(num) ? 0 : num;
  };

  // Format number with commas
  const formatNumber = (num: number): string => {
    return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  // Calculate PAYE tax using progressive tax bands
  const calculatePAYE = useCallback((taxableIncome: number): number => {
    if (taxableIncome <= 0) return 0;

    let tax = 0;
    let previousMax = 0;

    for (const band of TAX_BANDS) {
      if (taxableIncome <= previousMax) break;

      const taxableInThisBand = Math.min(taxableIncome, band.max) - previousMax;
      if (taxableInThisBand > 0) {
        tax += taxableInThisBand * band.rate;
      }
      previousMax = band.max;
    }

    return Math.round(tax * 100) / 100;
  }, []);

  // Calculate benefits
  const calculateBenefits = useCallback(() => {
    const basicSalary = parseValue(basicSalaryInput);
    const years = parseValue(yearsOfService);
    const contractMonths = parseValue(contractPeriodMonths);
    const leaveDays = parseValue(accruedLeaveDays);
    const noticeDays = NOTICE_PERIODS.find(n => n.value === noticePeriod)?.days || 30;

    let grossBenefits = 0;
    let taxExemptAmount = 0;
    const calculationDetails: { label: string; value: number }[] = [];

    switch (benefitType) {
      case 'notice':
        // Notice Pay = (Basic Salary / 30) × Notice Days
        const dailyRate = basicSalary / 30;
        grossBenefits = Math.round(dailyRate * noticeDays * 100) / 100;
        calculationDetails.push(
          { label: 'Monthly Basic Salary', value: basicSalary },
          { label: 'Daily Rate (Salary ÷ 30)', value: Math.round(dailyRate * 100) / 100 },
          { label: `Notice Period (${noticeDays} days)`, value: noticeDays },
          { label: 'Notice Pay', value: grossBenefits }
        );
        break;

      case 'severance':
        if (severanceMethod === 'fixed_term') {
          // 25% of basic pay earned during contract
          const totalEarnings = basicSalary * contractMonths;
          grossBenefits = Math.round(totalEarnings * 0.25 * 100) / 100;
          calculationDetails.push(
            { label: 'Monthly Basic Salary', value: basicSalary },
            { label: 'Contract Period (Months)', value: contractMonths },
            { label: 'Total Earnings', value: totalEarnings },
            { label: 'Severance Rate', value: 25 },
            { label: 'Severance Pay (25%)', value: grossBenefits }
          );
        } else {
          // 2 months per year for medical/death
          grossBenefits = Math.round(basicSalary * 2 * years * 100) / 100;
          calculationDetails.push(
            { label: 'Monthly Basic Salary', value: basicSalary },
            { label: 'Years of Service', value: years },
            { label: 'Months per Year', value: 2 },
            { label: 'Severance Pay (2 months × years)', value: grossBenefits }
          );
        }
        break;

      case 'redundancy':
        // Minimum 2 months basic salary per completed year
        grossBenefits = Math.round(basicSalary * 2 * Math.floor(years) * 100) / 100;
        // First K2,000,000 is tax exempt
        taxExemptAmount = Math.min(grossBenefits, REDUNDANCY_TAX_EXEMPT);
        calculationDetails.push(
          { label: 'Monthly Basic Salary', value: basicSalary },
          { label: 'Completed Years of Service', value: Math.floor(years) },
          { label: 'Months per Year', value: 2 },
          { label: 'Gross Redundancy Pay', value: grossBenefits },
          { label: 'Tax Exempt Amount (Max K2M)', value: taxExemptAmount }
        );
        break;

      case 'leave':
        // Leave Pay = (Monthly Pay × Accrued Days) ÷ 26
        const leavePayPerDay = basicSalary / WORKING_DAYS_PER_MONTH;
        grossBenefits = Math.round(leavePayPerDay * leaveDays * 100) / 100;
        calculationDetails.push(
          { label: 'Monthly Basic Salary', value: basicSalary },
          { label: `Daily Rate (Salary ÷ ${WORKING_DAYS_PER_MONTH})`, value: Math.round(leavePayPerDay * 100) / 100 },
          { label: 'Accrued Leave Days', value: leaveDays },
          { label: 'Leave Pay', value: grossBenefits }
        );
        break;

      case 'gratuity':
        // 25% of basic pay earned during contract (minimum legal)
        const gratuityEarnings = basicSalary * contractMonths;
        grossBenefits = Math.round(gratuityEarnings * 0.25 * 100) / 100;
        calculationDetails.push(
          { label: 'Monthly Basic Salary', value: basicSalary },
          { label: 'Contract Period (Months)', value: contractMonths },
          { label: 'Total Earnings', value: gratuityEarnings },
          { label: 'Gratuity Rate (Minimum 25%)', value: 25 },
          { label: 'Gratuity Pay', value: grossBenefits }
        );
        break;
    }

    // Calculate tax deductions
    let napsa = 0;
    let paye = 0;
    let nhima = 0;
    let taxableAmount = grossBenefits - taxExemptAmount;

    if (applyTaxDeductions && taxableAmount > 0) {
      // NAPSA on taxable amount
      napsa = Math.round(taxableAmount * NAPSA_RATE * 100) / 100;

      // PAYE on (taxable - NAPSA)
      const payeBase = taxableAmount - napsa;
      paye = calculatePAYE(payeBase);

      // NHIMA on taxable amount
      nhima = Math.round(taxableAmount * NHIMA_RATE * 100) / 100;
    }

    const totalDeductions = Math.round((napsa + paye + nhima) * 100) / 100;
    const netBenefits = Math.round((grossBenefits - totalDeductions) * 100) / 100;

    setResults({
      benefitType,
      grossBenefits,
      taxExemptAmount,
      taxableAmount: Math.max(0, taxableAmount),
      napsa,
      paye,
      nhima,
      totalDeductions,
      netBenefits,
      calculationDetails,
    });
  }, [
    benefitType,
    severanceMethod,
    basicSalaryInput,
    yearsOfService,
    contractPeriodMonths,
    accruedLeaveDays,
    noticePeriod,
    applyTaxDeductions,
    calculatePAYE,
  ]);

  // Calculate on changes
  useEffect(() => {
    calculateBenefits();
  }, [calculateBenefits]);

  // Get benefit type label
  const getBenefitLabel = () => {
    return BENEFIT_TYPES.find(b => b.value === benefitType)?.label || 'Benefits';
  };

  // Export results to PDF
  const handleExport = () => {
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
    doc.text('Terminal Benefits Calculator', pageWidth / 2, 28, { align: 'center' });
    doc.text('Employment Code Act 2019', pageWidth / 2, 35, { align: 'center' });

    yPos = 55;

    // Title
    doc.setTextColor(55, 65, 81);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(getBenefitLabel(), 20, yPos);

    // Date
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(107, 114, 128);
    doc.text(`Generated: ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`, pageWidth - 20, yPos, { align: 'right' });

    yPos += 15;

    // Helper functions
    const drawRow = (label: string, value: string, isDeduction: boolean = false, isBold: boolean = false, isHighlight: boolean = false) => {
      if (isHighlight) {
        doc.setFillColor(240, 253, 244);
        doc.rect(15, yPos - 5, pageWidth - 30, 12, 'F');
      }

      doc.setFont('helvetica', isBold ? 'bold' : 'normal');
      doc.setFontSize(11);
      if (isBold) {
        doc.setTextColor(55, 65, 81);
      } else {
        doc.setTextColor(107, 114, 128);
      }
      doc.text(label, 20, yPos);

      if (isDeduction) {
        doc.setTextColor(220, 38, 38);
      } else if (isHighlight) {
        doc.setTextColor(21, 128, 61);
      } else {
        doc.setTextColor(55, 65, 81);
      }
      doc.setFont('helvetica', isBold ? 'bold' : 'normal');
      doc.text(value, pageWidth - 20, yPos, { align: 'right' });

      yPos += 12;
    };

    const drawSeparator = () => {
      doc.setDrawColor(229, 231, 235);
      doc.line(20, yPos - 4, pageWidth - 20, yPos - 4);
    };

    // Calculation details
    doc.setFillColor(249, 250, 251);
    doc.rect(15, yPos - 5, pageWidth - 30, 10, 'F');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(107, 114, 128);
    doc.text('CALCULATION DETAILS', 20, yPos);
    yPos += 12;

    results.calculationDetails.forEach((detail, index) => {
      const isLast = index === results.calculationDetails.length - 1;
      drawRow(detail.label, typeof detail.value === 'number' && detail.label.includes('Rate') ? `${detail.value}%` : `K ${formatNumber(detail.value)}`, false, isLast);
      if (!isLast) drawSeparator();
    });

    yPos += 5;

    // Gross benefits
    doc.setFillColor(249, 250, 251);
    doc.rect(15, yPos - 5, pageWidth - 30, 12, 'F');
    drawRow('Gross Benefits', `K ${formatNumber(results.grossBenefits)}`, false, true);

    if (results.taxExemptAmount > 0) {
      drawRow('Tax Exempt Amount', `K ${formatNumber(results.taxExemptAmount)}`);
      drawSeparator();
      drawRow('Taxable Amount', `K ${formatNumber(results.taxableAmount)}`);
      drawSeparator();
    }

    if (applyTaxDeductions && results.totalDeductions > 0) {
      yPos += 5;
      doc.setFillColor(249, 250, 251);
      doc.rect(15, yPos - 5, pageWidth - 30, 10, 'F');
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(107, 114, 128);
      doc.text('TAX DEDUCTIONS', 20, yPos);
      yPos += 12;

      drawRow('NAPSA (5%)', `- K ${formatNumber(results.napsa)}`, true);
      drawSeparator();
      drawRow('PAYE (ZRA)', `- K ${formatNumber(results.paye)}`, true);
      drawSeparator();
      drawRow('NHIMA (1%)', `- K ${formatNumber(results.nhima)}`, true);
      drawSeparator();

      doc.setFillColor(249, 250, 251);
      doc.rect(15, yPos - 5, pageWidth - 30, 12, 'F');
      drawRow('Total Deductions', `- K ${formatNumber(results.totalDeductions)}`, true, true);
    }

    yPos += 5;

    // Net benefits (highlighted)
    drawRow('Net Benefits (Final Amount)', `K ${formatNumber(results.netBenefits)}`, false, true, true);

    // Footer
    yPos = doc.internal.pageSize.getHeight() - 20;
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text('This is a computer-generated document. Employment Code Act 2019 Zambia', pageWidth / 2, yPos, { align: 'center' });

    doc.save(`Terminal_Benefits_${benefitType}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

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
              <a href="#calculator" className="text-white hover:text-blue-200 transition px-3 py-2 text-sm font-medium">
                Calculator
              </a>
              <a href="#info" className="text-white hover:text-blue-200 transition px-3 py-2 text-sm font-medium">
                Benefits Info
              </a>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">
            Terminal Benefits Calculator
          </h1>
          <p className="text-gray-600">
            Calculate end-of-employment benefits including Notice Pay, Severance Pay, Redundancy Pay,
            Leave Pay, and Gratuity based on the Employment Code Act 2019.
          </p>
        </div>

        <div id="calculator" className="grid lg:grid-cols-3 gap-6">
          {/* Left Column: Inputs */}
          <div className="lg:col-span-2 space-y-6">
            {/* Calculator Form */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-6">Calculate Terminal Benefits</h3>

              <div className="space-y-5">
                {/* Benefit Type */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Benefit Type
                  </label>
                  <select
                    value={benefitType}
                    onChange={(e) => setBenefitType(e.target.value as BenefitType)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition bg-white"
                  >
                    {BENEFIT_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Severance Method (only for severance) */}
                {benefitType === 'severance' && (
                  <div>
                    <label className="block text-gray-700 mb-2 font-medium">
                      Severance Calculation Method
                    </label>
                    <select
                      value={severanceMethod}
                      onChange={(e) => setSeveranceMethod(e.target.value as SeveranceMethod)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition bg-white"
                    >
                      {SEVERANCE_METHODS.map((method) => (
                        <option key={method.value} value={method.value}>
                          {method.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Basic Salary */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Monthly Basic Salary
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">K</span>
                    <input
                      type="text"
                      value={basicSalaryInput}
                      onChange={(e) => setBasicSalaryInput(e.target.value.replace(/[^0-9.,]/g, ''))}
                      className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition"
                      placeholder="Enter monthly basic salary"
                    />
                  </div>
                </div>

                {/* Conditional Fields based on benefit type */}
                <div className="grid md:grid-cols-2 gap-4">
                  {/* Years of Service (for severance, redundancy) */}
                  {(benefitType === 'severance' && severanceMethod === 'medical_death') || benefitType === 'redundancy' ? (
                    <div>
                      <label className="block text-gray-700 mb-2 font-medium">
                        Years of Service
                      </label>
                      <input
                        type="text"
                        value={yearsOfService}
                        onChange={(e) => setYearsOfService(e.target.value.replace(/[^0-9.]/g, ''))}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition"
                        placeholder="Number of years"
                      />
                    </div>
                  ) : null}

                  {/* Contract Period (for severance fixed-term, gratuity) */}
                  {(benefitType === 'severance' && severanceMethod === 'fixed_term') || benefitType === 'gratuity' ? (
                    <div>
                      <label className="block text-gray-700 mb-2 font-medium">
                        Contract Period (Months)
                      </label>
                      <input
                        type="text"
                        value={contractPeriodMonths}
                        onChange={(e) => setContractPeriodMonths(e.target.value.replace(/[^0-9]/g, ''))}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition"
                        placeholder="Total contract months"
                      />
                    </div>
                  ) : null}

                  {/* Accrued Leave Days (for leave pay) */}
                  {benefitType === 'leave' && (
                    <div>
                      <label className="block text-gray-700 mb-2 font-medium">
                        Accrued Leave Days
                      </label>
                      <input
                        type="text"
                        value={accruedLeaveDays}
                        onChange={(e) => setAccruedLeaveDays(e.target.value.replace(/[^0-9.]/g, ''))}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition"
                        placeholder="Unused leave days"
                      />
                    </div>
                  )}

                  {/* Notice Period (for notice pay) */}
                  {benefitType === 'notice' && (
                    <div>
                      <label className="block text-gray-700 mb-2 font-medium">
                        Notice Period
                      </label>
                      <select
                        value={noticePeriod}
                        onChange={(e) => setNoticePeriod(e.target.value as NoticePeriod)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition bg-white"
                      >
                        {NOTICE_PERIODS.map((period) => (
                          <option key={period.value} value={period.value}>
                            {period.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Tax Deductions Toggle */}
                <div className="border-t pt-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-gray-700 font-medium">Apply Tax Deductions</label>
                      <p className="text-sm text-gray-500">PAYE, NAPSA (5%), NHIMA (1%)</p>
                    </div>
                    <button
                      onClick={() => setApplyTaxDeductions(!applyTaxDeductions)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        applyTaxDeductions ? 'bg-[#206bc4]' : 'bg-gray-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          applyTaxDeductions ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                  {benefitType === 'redundancy' && (
                    <p className="text-sm text-amber-600 mt-2">
                      Note: First K2,000,000 of redundancy pay is tax exempt
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Benefits Information */}
            <div id="info" className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Terminal Benefits Guide</h3>

              <div className="space-y-4">
                {/* Notice Pay */}
                <div className="p-4 bg-blue-50 rounded-lg border-l-4 border-[#206bc4]">
                  <h4 className="font-semibold text-[#206bc4] mb-1">Notice Pay (Section 53)</h4>
                  <p className="text-sm text-gray-600">
                    Payment in lieu of notice period. Calculated as daily rate × notice days.
                    Notice periods vary based on length of service.
                  </p>
                </div>

                {/* Severance Pay */}
                <div className="p-4 bg-purple-50 rounded-lg border-l-4 border-purple-500">
                  <h4 className="font-semibold text-purple-700 mb-1">Severance Pay (Section 54)</h4>
                  <p className="text-sm text-gray-600">
                    <strong>Fixed-term:</strong> 25% of basic pay earned during contract.<br />
                    <strong>Medical/Death:</strong> 2 months salary per year of service.
                  </p>
                </div>

                {/* Redundancy Pay */}
                <div className="p-4 bg-amber-50 rounded-lg border-l-4 border-amber-500">
                  <h4 className="font-semibold text-amber-700 mb-1">Redundancy Pay (Section 55)</h4>
                  <p className="text-sm text-gray-600">
                    Minimum 2 months basic salary per completed year of service.
                    First K2,000,000 is tax exempt.
                  </p>
                </div>

                {/* Leave Pay */}
                <div className="p-4 bg-green-50 rounded-lg border-l-4 border-green-500">
                  <h4 className="font-semibold text-green-700 mb-1">Leave Pay (Sections 36-37)</h4>
                  <p className="text-sm text-gray-600">
                    Payment for accrued but unused annual leave days.
                    Formula: (Monthly Pay × Leave Days) ÷ 26 working days.
                  </p>
                </div>

                {/* Gratuity */}
                <div className="p-4 bg-rose-50 rounded-lg border-l-4 border-rose-500">
                  <h4 className="font-semibold text-rose-700 mb-1">Gratuity (Section 73)</h4>
                  <p className="text-sm text-gray-600">
                    Minimum 25% of basic pay earned during fixed-term contract.
                    Payable on expiry or lawful termination.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Results */}
          <div className="space-y-6">
            {/* Summary Card */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">Results</h3>
                <span className="text-xs bg-[#206bc4] text-white px-2 py-1 rounded">
                  {BENEFIT_TYPES.find(b => b.value === benefitType)?.section}
                </span>
              </div>

              <div className="space-y-4">
                {/* Final Benefits - Primary Result */}
                <div className="text-center p-5 bg-gradient-to-r from-[#206bc4] to-[#1d60b0] rounded-xl">
                  <p className="text-blue-100 text-sm mb-1">Net Benefits</p>
                  <p className="text-3xl font-bold text-white">K {formatNumber(results.netBenefits)}</p>
                </div>

                {/* Secondary Results */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-gray-500 text-xs">Gross Benefits</p>
                    <p className="text-lg font-semibold">K {formatNumber(results.grossBenefits)}</p>
                  </div>
                  <div className="p-3 bg-red-50 rounded-lg">
                    <p className="text-gray-500 text-xs">Total Deductions</p>
                    <p className="text-lg font-semibold text-red-600">K {formatNumber(results.totalDeductions)}</p>
                  </div>
                </div>

                {results.taxExemptAmount > 0 && (
                  <div className="p-3 bg-green-50 rounded-lg">
                    <p className="text-gray-500 text-xs">Tax Exempt Amount</p>
                    <p className="text-lg font-semibold text-green-700">K {formatNumber(results.taxExemptAmount)}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Detailed Breakdown */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">Breakdown</h3>
                <button
                  onClick={handleExport}
                  className="text-xs text-[#206bc4] hover:text-[#1d60b0] font-medium flex items-center gap-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Export
                </button>
              </div>

              <div className="space-y-0">
                {/* Calculation Details */}
                <div className="py-2 border-b bg-gray-50 -mx-6 px-6">
                  <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">CALCULATION</p>
                </div>

                {results.calculationDetails.map((detail, index) => (
                  <div key={index} className="flex justify-between py-3 border-b">
                    <span className="text-gray-600">{detail.label}</span>
                    <span className={`font-semibold ${index === results.calculationDetails.length - 1 ? 'text-[#206bc4]' : ''}`}>
                      {detail.label.includes('Rate') || detail.label.includes('Months') || detail.label.includes('Years') || detail.label.includes('Days') || detail.label.includes('Period')
                        ? (detail.label.includes('Rate') ? `${detail.value}%` : detail.value)
                        : `K ${formatNumber(detail.value)}`}
                    </span>
                  </div>
                ))}

                <div className="flex justify-between py-3 border-b bg-gray-50 -mx-6 px-6">
                  <span className="text-gray-700 font-medium">Gross Benefits</span>
                  <span className="font-semibold">K {formatNumber(results.grossBenefits)}</span>
                </div>

                {results.taxExemptAmount > 0 && (
                  <>
                    <div className="flex justify-between py-3 border-b">
                      <span className="text-gray-600">Tax Exempt Amount</span>
                      <span className="font-semibold text-green-600">K {formatNumber(results.taxExemptAmount)}</span>
                    </div>
                    <div className="flex justify-between py-3 border-b">
                      <span className="text-gray-600">Taxable Amount</span>
                      <span className="font-semibold">K {formatNumber(results.taxableAmount)}</span>
                    </div>
                  </>
                )}

                {applyTaxDeductions && results.totalDeductions > 0 && (
                  <>
                    <div className="py-2 border-b bg-gray-50 -mx-6 px-6">
                      <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">TAX DEDUCTIONS</p>
                    </div>

                    <div className="flex justify-between py-3 border-b">
                      <span className="text-gray-600">NAPSA (5%)</span>
                      <span className="font-semibold text-red-600">- K {formatNumber(results.napsa)}</span>
                    </div>

                    <div className="flex justify-between py-3 border-b">
                      <span className="text-gray-600">PAYE (ZRA)</span>
                      <span className="font-semibold text-red-600">- K {formatNumber(results.paye)}</span>
                    </div>

                    <div className="flex justify-between py-3 border-b">
                      <span className="text-gray-600">NHIMA (1%)</span>
                      <span className="font-semibold text-red-600">- K {formatNumber(results.nhima)}</span>
                    </div>

                    <div className="flex justify-between py-3 border-b bg-gray-50 -mx-6 px-6">
                      <span className="text-gray-700 font-medium">Total Deductions</span>
                      <span className="font-semibold text-red-600">- K {formatNumber(results.totalDeductions)}</span>
                    </div>
                  </>
                )}

                <div className="flex justify-between py-4 bg-gradient-to-r from-green-50 to-emerald-50 -mx-6 px-6 -mb-6 rounded-b-xl">
                  <span className="text-gray-800 font-bold">Net Benefits</span>
                  <span className="text-xl font-bold text-green-700">K {formatNumber(results.netBenefits)}</span>
                </div>
              </div>
            </div>

            {/* Legal Reference */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Legal Reference</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-start gap-2">
                  <span className="w-2 h-2 bg-[#206bc4] rounded-full mt-1.5"></span>
                  <p className="text-gray-600">Employment Code Act No. 3 of 2019</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-2 h-2 bg-[#206bc4] rounded-full mt-1.5"></span>
                  <p className="text-gray-600">Statutory Instrument No. 48 of 2019</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-2 h-2 bg-amber-500 rounded-full mt-1.5"></span>
                  <p className="text-gray-600">Consult HR/Legal for specific cases</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-12 text-center text-gray-500 text-sm">
          <p>Terminal Benefits Calculator · Employment Code Act 2019</p>
          <p className="mt-1">Zambia Labour Laws</p>
        </footer>
      </div>
    </div>
  );
}

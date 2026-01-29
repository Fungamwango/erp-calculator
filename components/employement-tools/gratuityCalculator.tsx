'use client';

import { useState, useEffect, useCallback } from 'react';
import jsPDF from 'jspdf';

interface GratuityResults {
  basicPay: number;
  monthsInService: number;
  totalEarnings: number;
  gratuityPercentage: number;
  grossGratuity: number;
  napsa: number;
  paye: number;
  nhima: number;
  totalTaxDeductions: number;
  netGratuity: number;
}

// Gratuity percentage options (5% to 100%)
const GRATUITY_PERCENTAGES = [
  { value: 5, label: '5%' },
  { value: 10, label: '10%' },
  { value: 15, label: '15%' },
  { value: 20, label: '20%' },
  { value: 25, label: '25% (Minimum Legal)' },
  { value: 30, label: '30%' },
  { value: 35, label: '35%' },
  { value: 40, label: '40%' },
  { value: 45, label: '45%' },
  { value: 50, label: '50%' },
  { value: 55, label: '55%' },
  { value: 60, label: '60%' },
  { value: 65, label: '65%' },
  { value: 70, label: '70%' },
  { value: 75, label: '75%' },
  { value: 80, label: '80%' },
  { value: 85, label: '85%' },
  { value: 90, label: '90%' },
  { value: 95, label: '95%' },
  { value: 100, label: '100%' },
];

// 2025 Tax Bands (Zambian Kwacha)
const TAX_BANDS = [
  { min: 0, max: 5100, rate: 0 },
  { min: 5100, max: 7100, rate: 0.20 },
  { min: 7100, max: 9200, rate: 0.30 },
  { min: 9200, max: Infinity, rate: 0.375 },
];

const NAPSA_RATE = 0.05; // 5%
const NHIMA_RATE = 0.01; // 1%

export default function GratuityCalculator() {
  const [basicPayInput, setBasicPayInput] = useState<string>('10000');
  const [periodType, setPeriodType] = useState<'years' | 'months'>('years');
  const [periodValue, setPeriodValue] = useState<string>('2');
  const [gratuityPercentage, setGratuityPercentage] = useState<number>(25);
  const [applyTaxDeductions, setApplyTaxDeductions] = useState<boolean>(false);
  const [results, setResults] = useState<GratuityResults>({
    basicPay: 0,
    monthsInService: 0,
    totalEarnings: 0,
    gratuityPercentage: 25,
    grossGratuity: 0,
    napsa: 0,
    paye: 0,
    nhima: 0,
    totalTaxDeductions: 0,
    netGratuity: 0,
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

  // Calculate gratuity
  const calculateGratuity = useCallback(() => {
    const basicPay = parseValue(basicPayInput);
    const period = parseValue(periodValue);

    // Convert to months
    const monthsInService = periodType === 'years' ? Math.round(period * 12) : Math.round(period);

    // Calculate total earnings for the period
    const totalEarnings = basicPay * monthsInService;

    // Calculate gross gratuity
    const grossGratuity = Math.round(totalEarnings * (gratuityPercentage / 100) * 100) / 100;

    // Calculate tax deductions if enabled
    let napsa = 0;
    let paye = 0;
    let nhima = 0;

    if (applyTaxDeductions) {
      // NAPSA on gratuity (5%)
      napsa = Math.round(grossGratuity * NAPSA_RATE * 100) / 100;

      // Taxable income for PAYE (gratuity - NAPSA)
      const taxableForPaye = grossGratuity - napsa;
      paye = calculatePAYE(taxableForPaye);

      // NHIMA (1%)
      nhima = Math.round(grossGratuity * NHIMA_RATE * 100) / 100;
    }

    const totalTaxDeductions = Math.round((napsa + paye + nhima) * 100) / 100;
    const netGratuity = Math.round((grossGratuity - totalTaxDeductions) * 100) / 100;

    setResults({
      basicPay,
      monthsInService,
      totalEarnings,
      gratuityPercentage,
      grossGratuity,
      napsa,
      paye,
      nhima,
      totalTaxDeductions,
      netGratuity,
    });
  }, [basicPayInput, periodType, periodValue, gratuityPercentage, applyTaxDeductions, calculatePAYE]);

  // Calculate on changes
  useEffect(() => {
    calculateGratuity();
  }, [calculateGratuity]);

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
    doc.text('Gratuity Calculator', pageWidth / 2, 28, { align: 'center' });
    doc.text('Employment Code Act 2019', pageWidth / 2, 35, { align: 'center' });

    yPos = 55;

    // Title
    doc.setTextColor(55, 65, 81);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Gratuity Breakdown', 20, yPos);

    // Date
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(107, 114, 128);
    doc.text(`Generated: ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`, pageWidth - 20, yPos, { align: 'right' });

    yPos += 15;

    // Helper function to draw a row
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

    // Service details
    drawRow('Basic Pay (Monthly)', `K ${formatNumber(results.basicPay)}`, false, true);
    drawSeparator();
    drawRow('Months in Service', results.monthsInService.toString());
    drawSeparator();
    drawRow('Total Earnings for Period', `K ${formatNumber(results.totalEarnings)}`);
    drawSeparator();
    drawRow('Gratuity Rate', `${results.gratuityPercentage}%`);
    drawSeparator();

    // Gross gratuity
    doc.setFillColor(249, 250, 251);
    doc.rect(15, yPos - 5, pageWidth - 30, 12, 'F');
    drawRow('Gross Gratuity', `K ${formatNumber(results.grossGratuity)}`, false, true);

    if (applyTaxDeductions) {
      // Tax deductions section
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
      drawRow('Total Tax Deductions', `- K ${formatNumber(results.totalTaxDeductions)}`, true, true);
    }

    yPos += 5;

    // Net gratuity (highlighted)
    drawRow('Net Gratuity (Final Amount)', `K ${formatNumber(applyTaxDeductions ? results.netGratuity : results.grossGratuity)}`, false, true, true);

    // Footer
    yPos = doc.internal.pageSize.getHeight() - 25;
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text('Per Employment Code Act 2019: Minimum gratuity is 25% of basic pay during contract tenure.', pageWidth / 2, yPos, { align: 'center' });
    yPos += 8;
    doc.text('This is a computer-generated document.', pageWidth / 2, yPos, { align: 'center' });

    doc.save(`Gratuity_Breakdown_${new Date().toISOString().split('T')[0]}.pdf`);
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
                Gratuity Info
              </a>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">
            Gratuity Calculator Zambia
          </h1>
          <p className="text-gray-600">
            Calculate end-of-contract gratuity payments based on the Employment Code Act 2019.
            The legal minimum gratuity rate is 25% of basic pay earned during the contract period.
          </p>
        </div>

        <div id="calculator" className="grid lg:grid-cols-3 gap-6">
          {/* Left Column: Inputs */}
          <div className="lg:col-span-2 space-y-6">
            {/* Calculator Form */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-6">Calculate Your Gratuity</h3>

              <div className="space-y-5">
                {/* Basic Pay */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Basic Pay (Monthly)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">K</span>
                    <input
                      type="text"
                      value={basicPayInput}
                      onChange={(e) => setBasicPayInput(e.target.value.replace(/[^0-9.,]/g, ''))}
                      className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition"
                      placeholder="Enter monthly basic pay"
                    />
                  </div>
                </div>

                {/* Period Selection */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Period of Service
                  </label>
                  <div className="flex gap-3 mb-3">
                    <button
                      onClick={() => setPeriodType('years')}
                      className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                        periodType === 'years'
                          ? 'bg-[#206bc4] text-white shadow-md'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Years
                    </button>
                    <button
                      onClick={() => setPeriodType('months')}
                      className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                        periodType === 'months'
                          ? 'bg-[#206bc4] text-white shadow-md'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Months
                    </button>
                  </div>
                  <input
                    type="text"
                    value={periodValue}
                    onChange={(e) => setPeriodValue(e.target.value.replace(/[^0-9.]/g, ''))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition"
                    placeholder={`Number of ${periodType}`}
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    = {results.monthsInService} month{results.monthsInService !== 1 ? 's' : ''} total
                  </p>
                </div>

                {/* Gratuity Percentage */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Gratuity Percentage
                  </label>
                  <select
                    value={gratuityPercentage}
                    onChange={(e) => setGratuityPercentage(Number(e.target.value))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition bg-white"
                  >
                    {GRATUITY_PERCENTAGES.map((rate) => (
                      <option key={rate.value} value={rate.value}>
                        {rate.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-sm text-gray-500 mt-1">
                    Legal minimum is 25% per Employment Code Act 2019
                  </p>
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
                </div>
              </div>
            </div>

            {/* Gratuity Information */}
            <div id="info" className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Gratuity Information</h3>

              <div className="grid md:grid-cols-2 gap-4 mb-6">
                <div className="p-4 bg-blue-50 rounded-lg">
                  <h4 className="font-semibold text-[#206bc4] mb-2">Legal Minimum</h4>
                  <p className="text-3xl font-bold text-gray-800">25%</p>
                  <p className="text-sm text-gray-600 mt-1">Of basic pay earned during contract</p>
                </div>
                <div className="p-4 bg-green-50 rounded-lg">
                  <h4 className="font-semibold text-green-700 mb-2">Eligibility</h4>
                  <p className="text-lg font-bold text-gray-800">Fixed-Term Contracts</p>
                  <p className="text-sm text-gray-600 mt-1">On expiry or lawful termination</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                  <h4 className="font-semibold text-amber-800 mb-2">Employment Code Act 2019</h4>
                  <p className="text-sm text-amber-700">
                    Section 36(1): An employee on a fixed-term contract shall, on expiry of the contract or lawful
                    termination, be entitled to a gratuity of not less than twenty-five percent of the basic pay
                    earned during the subsistence of the contract.
                  </p>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-semibold text-gray-800 mb-2">Calculation Formula</h4>
                  <div className="space-y-2 text-sm text-gray-600">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 bg-[#206bc4] text-white rounded-full flex items-center justify-center text-xs">1</span>
                      <span>Total Earnings = Basic Pay × Months of Service</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 bg-[#206bc4] text-white rounded-full flex items-center justify-center text-xs">2</span>
                      <span>Gratuity = Total Earnings × Gratuity %</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 bg-[#206bc4] text-white rounded-full flex items-center justify-center text-xs">3</span>
                      <span>Net Gratuity = Gratuity - Tax Deductions (if applicable)</span>
                    </div>
                  </div>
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
                <span className="text-xs bg-[#206bc4] text-white px-2 py-1 rounded">{gratuityPercentage}% Rate</span>
              </div>

              <div className="space-y-4">
                {/* Final Gratuity - Primary Result */}
                <div className="text-center p-5 bg-gradient-to-r from-[#206bc4] to-[#1d60b0] rounded-xl">
                  <p className="text-blue-100 text-sm mb-1">
                    {applyTaxDeductions ? 'Net Gratuity' : 'Gratuity Amount'}
                  </p>
                  <p className="text-3xl font-bold text-white">
                    K {formatNumber(applyTaxDeductions ? results.netGratuity : results.grossGratuity)}
                  </p>
                </div>

                {/* Secondary Results */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-gray-500 text-xs">Basic Pay</p>
                    <p className="text-lg font-semibold">K {formatNumber(results.basicPay)}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-gray-500 text-xs">Months</p>
                    <p className="text-lg font-semibold">{results.monthsInService}</p>
                  </div>
                </div>

                <div className="p-3 bg-green-50 rounded-lg">
                  <p className="text-gray-500 text-xs">Total Earnings for Period</p>
                  <p className="text-xl font-bold text-green-700">K {formatNumber(results.totalEarnings)}</p>
                </div>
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
                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-600">Basic Pay (Monthly)</span>
                  <span className="font-semibold">K {formatNumber(results.basicPay)}</span>
                </div>

                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-600">Months in Service</span>
                  <span className="font-semibold">{results.monthsInService}</span>
                </div>

                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-600">Total Earnings</span>
                  <span className="font-semibold">K {formatNumber(results.totalEarnings)}</span>
                </div>

                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-600">Gratuity Rate</span>
                  <span className="font-semibold">{results.gratuityPercentage}%</span>
                </div>

                <div className="flex justify-between py-3 border-b bg-gray-50 -mx-6 px-6">
                  <span className="text-gray-700 font-medium">Gross Gratuity</span>
                  <span className="font-semibold">K {formatNumber(results.grossGratuity)}</span>
                </div>

                {applyTaxDeductions && (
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
                      <span className="font-semibold text-red-600">- K {formatNumber(results.totalTaxDeductions)}</span>
                    </div>
                  </>
                )}

                <div className="flex justify-between py-4 bg-gradient-to-r from-green-50 to-emerald-50 -mx-6 px-6 -mb-6 rounded-b-xl">
                  <span className="text-gray-800 font-bold">
                    {applyTaxDeductions ? 'Net Gratuity' : 'Final Gratuity'}
                  </span>
                  <span className="text-xl font-bold text-green-700">
                    K {formatNumber(applyTaxDeductions ? results.netGratuity : results.grossGratuity)}
                  </span>
                </div>
              </div>
            </div>

            {/* Important Notes */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Important Notes</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-start gap-2">
                  <span className="w-2 h-2 bg-[#206bc4] rounded-full mt-1.5"></span>
                  <p className="text-gray-600">Gratuity applies to fixed-term contracts only</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-2 h-2 bg-[#206bc4] rounded-full mt-1.5"></span>
                  <p className="text-gray-600">Payable on expiry or lawful termination</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-2 h-2 bg-amber-500 rounded-full mt-1.5"></span>
                  <p className="text-gray-600">25% is the legal minimum; employers may offer more</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-2 h-2 bg-red-500 rounded-full mt-1.5"></span>
                  <p className="text-gray-600">Tax treatment may vary; consult ZRA for specifics</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-12 text-center text-gray-500 text-sm">
          <p>Gratuity Calculator · Employment Code Act 2019</p>
          <p className="mt-1">Zambia Labour Laws</p>
        </footer>
      </div>
    </div>
  );
}

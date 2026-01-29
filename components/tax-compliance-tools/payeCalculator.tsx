'use client';

import { useState, useEffect, useCallback } from 'react';
import jsPDF from 'jspdf';

interface BreakdownResults {
  totalEarnings: number;
  paye: number;
  napsa: number;
  nhima: number;
  totalNonStatutory: number;
  totalStatutory: number;
  totalDeductions: number;
  netPay: number;
}

interface Results {
  netPay: number;
  requiredSalary: number;
  totalDeductions: number;
  grossEarnings: number;
  breakdown: BreakdownResults;
}

export default function PayeCalculator() {
  const [calculationMode, setCalculationMode] = useState<'forward' | 'reverse'>('forward');
  const [basicPay, setBasicPay] = useState<string>('10000');
  const [desiredNetPay, setDesiredNetPay] = useState<string>('');
  const [allowances, setAllowances] = useState<string>('');
  const [nonStatutoryDeductions, setNonStatutoryDeductions] = useState<string>('');
  const [results, setResults] = useState<Results>({
    netPay: 0,
    requiredSalary: 0,
    totalDeductions: 0,
    grossEarnings: 0,
    breakdown: {
      totalEarnings: 0,
      paye: 0,
      napsa: 0,
      nhima: 0,
      totalNonStatutory: 0,
      totalStatutory: 0,
      totalDeductions: 0,
      netPay: 0
    }
  });

  // 2025 Tax Bands (Zambian Kwacha)
  const taxBands = [
    { min: 0, max: 5100, rate: 0 },
    { min: 5100, max: 7100, rate: 0.20 },
    { min: 7100, max: 9200, rate: 0.30 },
    { min: 9200, max: Infinity, rate: 0.375 }
  ];

  // NAPSA and NHIMA rates
  const NAPSA_RATE = 0.05;
  const NHIMA_RATE = 0.01;

  // Calculate PAYE tax using progressive tax bands
  const calculatePAYE = useCallback((taxableIncome: number): number => {
    if (taxableIncome <= 0) return 0;

    let tax = 0;
    let previousMax = 0;

    for (const band of taxBands) {
      if (taxableIncome <= previousMax) break;

      const taxableInThisBand = Math.min(taxableIncome, band.max) - previousMax;
      if (taxableInThisBand > 0) {
        tax += taxableInThisBand * band.rate;
      }
      previousMax = band.max;
    }

    return Math.round(tax * 100) / 100;
  }, []);

  // Forward calculation: Salary → Net Pay
  const calculateForward = useCallback((gross: number, allowance: number, nonStatutory: number): Results => {
    const totalEarnings = gross + allowance;
    const napsa = Math.round(totalEarnings * NAPSA_RATE * 100) / 100;
    const taxableIncome = Math.max(0, totalEarnings - napsa);
    const paye = calculatePAYE(taxableIncome);
    const nhima = Math.round(totalEarnings * NHIMA_RATE * 100) / 100;
    const totalStatutory = Math.round((paye + napsa + nhima) * 100) / 100;
    const totalDeductions = Math.round((totalStatutory + nonStatutory) * 100) / 100;
    const netPay = Math.round((totalEarnings - totalDeductions) * 100) / 100;

    return {
      netPay,
      requiredSalary: gross,
      totalDeductions,
      grossEarnings: totalEarnings,
      breakdown: {
        totalEarnings,
        paye,
        napsa,
        nhima,
        totalNonStatutory: nonStatutory,
        totalStatutory,
        totalDeductions,
        netPay
      }
    };
  }, [calculatePAYE]);

  // Reverse calculation: Net Pay → Salary (iterative approach)
  const calculateReverse = useCallback((targetNet: number, allowance: number, nonStatutory: number): Results => {
    if (targetNet <= 0) {
      return {
        netPay: 0,
        requiredSalary: 0,
        totalDeductions: 0,
        grossEarnings: 0,
        breakdown: {
          totalEarnings: 0,
          paye: 0,
          napsa: 0,
          nhima: 0,
          totalNonStatutory: 0,
          totalStatutory: 0,
          totalDeductions: 0,
          netPay: 0
        }
      };
    }

    // Binary search for the correct gross salary
    let low = targetNet;
    let high = targetNet * 2;
    let iterations = 0;
    const maxIterations = 100;
    const tolerance = 0.01;

    while (iterations < maxIterations) {
      const mid = (low + high) / 2;
      const result = calculateForward(mid - allowance, allowance, nonStatutory);

      if (Math.abs(result.netPay - targetNet) < tolerance) {
        return {
          ...result,
          requiredSalary: Math.round((mid - allowance) * 100) / 100
        };
      }

      if (result.netPay < targetNet) {
        low = mid;
      } else {
        high = mid;
      }
      iterations++;
    }

    // Return best approximation
    const finalGross = (low + high) / 2;
    const finalResult = calculateForward(finalGross - allowance, allowance, nonStatutory);
    return {
      ...finalResult,
      requiredSalary: Math.round((finalGross - allowance) * 100) / 100
    };
  }, [calculateForward]);

  // Parse input values
  const parseValue = (val: string): number => {
    const num = parseFloat(val.replace(/,/g, ''));
    return isNaN(num) ? 0 : num;
  };

  // Format number with commas
  const formatNumber = (num: number): string => {
    return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  // Calculate on changes
  useEffect(() => {
    const gross = parseValue(basicPay);
    const allowance = parseValue(allowances);
    const nonStatutory = parseValue(nonStatutoryDeductions);

    if (calculationMode === 'forward') {
      const result = calculateForward(gross, allowance, nonStatutory);
      setResults(result);
    } else {
      const targetNet = parseValue(desiredNetPay);
      const result = calculateReverse(targetNet, allowance, nonStatutory);
      setResults(result);
    }
  }, [basicPay, allowances, nonStatutoryDeductions, desiredNetPay, calculationMode, calculateForward, calculateReverse]);

  // Export breakdown to PDF
  const handleExport = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    let yPos = 20;

    // Bumara Logo Header
    doc.setFillColor(32, 107, 196);
    doc.rect(0, 0, pageWidth, 40, 'F');

    // Logo text
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('BUMARA', pageWidth / 2, 18, { align: 'center' });

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('PAYE Tax Calculator', pageWidth / 2, 28, { align: 'center' });
    doc.text('2025 Zambian Tax Rates', pageWidth / 2, 35, { align: 'center' });

    yPos = 55;

    // Title
    doc.setTextColor(55, 65, 81);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Salary Breakdown', 20, yPos);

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

    // Draw separator line
    const drawSeparator = () => {
      doc.setDrawColor(229, 231, 235);
      doc.line(20, yPos - 4, pageWidth - 20, yPos - 4);
    };

    // Breakdown rows
    drawRow('Total Earnings', `K ${formatNumber(results.breakdown.totalEarnings)}`, false, true);
    drawSeparator();

    // Statutory Deductions Section Header
    doc.setFillColor(249, 250, 251);
    doc.rect(15, yPos - 5, pageWidth - 30, 10, 'F');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(107, 114, 128);
    doc.text('STATUTORY DEDUCTIONS', 20, yPos);
    yPos += 12;

    drawRow('PAYE (ZRA)', `- K ${formatNumber(results.breakdown.paye)}`, true);
    drawSeparator();
    drawRow('NAPSA (5%)', `- K ${formatNumber(results.breakdown.napsa)}`, true);
    drawSeparator();
    drawRow('NHIMA (1%)', `- K ${formatNumber(results.breakdown.nhima)}`, true);
    drawSeparator();

    // Total Statutory
    doc.setFillColor(249, 250, 251);
    doc.rect(15, yPos - 5, pageWidth - 30, 12, 'F');
    drawRow('Total Statutory', `- K ${formatNumber(results.breakdown.totalStatutory)}`, true, true);

    drawRow('Non-Statutory Deductions', `- K ${formatNumber(results.breakdown.totalNonStatutory)}`);
    drawSeparator();

    // Total Deductions
    doc.setFillColor(249, 250, 251);
    doc.rect(15, yPos - 5, pageWidth - 30, 12, 'F');
    drawRow('Total Deductions', `- K ${formatNumber(results.breakdown.totalDeductions)}`, true, true);

    yPos += 5;

    // Net Pay (highlighted)
    drawRow('Net Pay (Take Home)', `K ${formatNumber(results.breakdown.netPay)}`, false, true, true);

    // Footer
    yPos = doc.internal.pageSize.getHeight() - 20;
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text('This is a computer-generated document. ZRA | NAPSA | NHIMA', pageWidth / 2, yPos, { align: 'center' });

    // Save the PDF
    doc.save(`PAYE_Breakdown_${new Date().toISOString().split('T')[0]}.pdf`);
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
              <a href="#tax-bands" className="text-white hover:text-blue-200 transition px-3 py-2 text-sm font-medium">
                Tax Bands
              </a>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">
            Calculate PAYE ZRA, NAPSA, NHIMA
          </h1>
          <p className="text-gray-600">
            Calculate your income tax, NAPSA, and NHIMA contributions with our easy-to-use calculator.
            Updated for 2025 tax rates.
          </p>
        </div>

        <div id="calculator" className="grid lg:grid-cols-3 gap-6">
          {/* Left Column: Inputs */}
          <div className="lg:col-span-2 space-y-6">
            {/* Calculation Mode Toggle */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex flex-wrap gap-3 mb-6">
                <button
                  onClick={() => setCalculationMode('forward')}
                  className={`px-5 py-2.5 rounded-lg font-medium transition-all duration-200 ${
                    calculationMode === 'forward'
                      ? 'bg-[#206bc4] text-white shadow-md'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Salary → Net Pay
                </button>
                <button
                  onClick={() => setCalculationMode('reverse')}
                  className={`px-5 py-2.5 rounded-lg font-medium transition-all duration-200 ${
                    calculationMode === 'reverse'
                      ? 'bg-[#206bc4] text-white shadow-md'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Net Pay → Salary
                </button>
              </div>

              {calculationMode === 'forward' ? (
                <div className="space-y-5">
                  <div>
                    <label className="block text-gray-700 mb-2 font-medium">
                      Basic Pay
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">K</span>
                      <input
                        type="text"
                        value={basicPay}
                        onChange={(e) => setBasicPay(e.target.value.replace(/[^0-9.,]/g, ''))}
                        className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition"
                        placeholder="Enter basic salary"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-gray-700 mb-2 font-medium">
                      Allowances
                      <span className="text-gray-500 text-sm font-normal ml-2">(Optional)</span>
                    </label>
                    <p className="text-gray-500 text-sm mb-2">Includes commissions, bonuses, overtime and other emoluments</p>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">K</span>
                      <input
                        type="text"
                        value={allowances}
                        onChange={(e) => setAllowances(e.target.value.replace(/[^0-9.,]/g, ''))}
                        className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition"
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div>
                    <label className="block text-gray-700 mb-2 font-medium">
                      How much do you want to take home?
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">K</span>
                      <input
                        type="text"
                        value={desiredNetPay}
                        onChange={(e) => setDesiredNetPay(e.target.value.replace(/[^0-9.,]/g, ''))}
                        className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition"
                        placeholder="Enter desired take-home amount"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-gray-700 mb-2 font-medium">
                      Allowances
                      <span className="text-gray-500 text-sm font-normal ml-2">(Optional)</span>
                    </label>
                    <p className="text-gray-500 text-sm mb-2">Includes commissions, bonuses, overtime and other emoluments</p>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">K</span>
                      <input
                        type="text"
                        value={allowances}
                        onChange={(e) => setAllowances(e.target.value.replace(/[^0-9.,]/g, ''))}
                        className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition"
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-5">
                <label className="block text-gray-700 mb-2 font-medium">
                  Employer Deductions
                  <span className="text-gray-500 text-sm font-normal ml-2">(Optional)</span>
                </label>
                <p className="text-gray-500 text-sm mb-2">Includes payday loans, credit, and other non-statutory deductions</p>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">K</span>
                  <input
                    type="text"
                    value={nonStatutoryDeductions}
                    onChange={(e) => setNonStatutoryDeductions(e.target.value.replace(/[^0-9.,]/g, ''))}
                    className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition"
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>

            {/* Tax Bands Information */}
            <div id="tax-bands" className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">2025 Tax Bands</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-[#206bc4] text-white">
                      <th className="p-3 text-left rounded-tl-lg">Income Range</th>
                      <th className="p-3 text-left">Rate</th>
                      <th className="p-3 text-left rounded-tr-lg">Max Tax in Band</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="p-3">K1 - K5,100</td>
                      <td className="p-3">
                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded font-medium">0%</span>
                      </td>
                      <td className="p-3">K0</td>
                    </tr>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="p-3">K5,100.01 - K7,100</td>
                      <td className="p-3">
                        <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded font-medium">20%</span>
                      </td>
                      <td className="p-3">K400</td>
                    </tr>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="p-3">K7,100.01 - K9,200</td>
                      <td className="p-3">
                        <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded font-medium">30%</span>
                      </td>
                      <td className="p-3">K630</td>
                    </tr>
                    <tr className="hover:bg-gray-50">
                      <td className="p-3">Above K9,200</td>
                      <td className="p-3">
                        <span className="bg-red-100 text-red-700 px-2 py-1 rounded font-medium">37.5%</span>
                      </td>
                      <td className="p-3">-</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <h4 className="font-semibold text-gray-800 mb-2">Order of Deductions</h4>
                <div className="flex flex-wrap gap-2">
                  <span className="flex items-center bg-white px-3 py-1 rounded-full text-sm shadow-sm">
                    <span className="w-5 h-5 bg-[#206bc4] text-white rounded-full flex items-center justify-center text-xs mr-2">1</span>
                    NAPSA (5%)
                  </span>
                  <span className="text-gray-400">→</span>
                  <span className="flex items-center bg-white px-3 py-1 rounded-full text-sm shadow-sm">
                    <span className="w-5 h-5 bg-[#206bc4] text-white rounded-full flex items-center justify-center text-xs mr-2">2</span>
                    PAYE
                  </span>
                  <span className="text-gray-400">→</span>
                  <span className="flex items-center bg-white px-3 py-1 rounded-full text-sm shadow-sm">
                    <span className="w-5 h-5 bg-[#206bc4] text-white rounded-full flex items-center justify-center text-xs mr-2">3</span>
                    NHIMA (1%)
                  </span>
                  <span className="text-gray-400">→</span>
                  <span className="flex items-center bg-white px-3 py-1 rounded-full text-sm shadow-sm">
                    <span className="w-5 h-5 bg-[#206bc4] text-white rounded-full flex items-center justify-center text-xs mr-2">4</span>
                    Other
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Results */}
          <div className="space-y-6">
            {/* Summary Card */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">Summary</h3>
                <span className="text-xs bg-[#206bc4] text-white px-2 py-1 rounded">2025 Rates</span>
              </div>

              <div className="space-y-4">
                {/* Net Pay - Primary Result */}
                <div className="text-center p-5 bg-gradient-to-r from-[#206bc4] to-[#1d60b0] rounded-xl">
                  <p className="text-blue-100 text-sm mb-1">Your Net Pay</p>
                  <p className="text-3xl font-bold text-white">K {formatNumber(results.netPay)}</p>
                </div>

                {/* Secondary Results */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-gray-500 text-xs mb-1">
                      {calculationMode === 'reverse' ? 'Salary You Need' : 'Basic Pay'}
                    </p>
                    <p className="text-lg font-semibold text-gray-800">
                      K {formatNumber(calculationMode === 'reverse' ? results.requiredSalary : parseValue(basicPay))}
                    </p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-gray-500 text-xs mb-1">Total Deductions</p>
                    <p className="text-lg font-semibold text-red-600">K {formatNumber(results.totalDeductions)}</p>
                  </div>
                </div>

                <div className="p-4 bg-green-50 rounded-lg">
                  <p className="text-gray-500 text-xs mb-1">Gross Earnings</p>
                  <p className="text-xl font-bold text-green-700">K {formatNumber(results.grossEarnings)}</p>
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
                  <span className="text-gray-600">Total Earnings</span>
                  <span className="font-semibold">K {formatNumber(results.breakdown.totalEarnings)}</span>
                </div>

                <div className="py-2 border-b bg-gray-50 -mx-6 px-6">
                  <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Statutory Deductions</p>
                </div>

                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-600">PAYE (ZRA)</span>
                  <span className="font-semibold text-red-600">- K {formatNumber(results.breakdown.paye)}</span>
                </div>
                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-600">NAPSA (5%)</span>
                  <span className="font-semibold text-red-600">- K {formatNumber(results.breakdown.napsa)}</span>
                </div>
                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-600">NHIMA (1%)</span>
                  <span className="font-semibold text-red-600">- K {formatNumber(results.breakdown.nhima)}</span>
                </div>

                <div className="flex justify-between py-3 border-b bg-gray-50 -mx-6 px-6">
                  <span className="text-gray-700 font-medium">Total Statutory</span>
                  <span className="font-semibold text-red-600">- K {formatNumber(results.breakdown.totalStatutory)}</span>
                </div>

                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-600">Non-Statutory Deductions</span>
                  <span className="font-semibold">- K {formatNumber(results.breakdown.totalNonStatutory)}</span>
                </div>

                <div className="flex justify-between py-3 border-b bg-gray-50 -mx-6 px-6">
                  <span className="text-gray-700 font-medium">Total Deductions</span>
                  <span className="font-semibold text-red-600">- K {formatNumber(results.breakdown.totalDeductions)}</span>
                </div>

                <div className="flex justify-between py-4 bg-gradient-to-r from-green-50 to-emerald-50 -mx-6 px-6 -mb-6 rounded-b-xl">
                  <span className="text-gray-800 font-bold">Net Pay (Take Home)</span>
                  <span className="text-xl font-bold text-green-700">K {formatNumber(results.breakdown.netPay)}</span>
                </div>
              </div>
            </div>

            {/* Compliance Info */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Compliance Deadlines</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-start gap-2">
                  <span className="w-2 h-2 bg-[#206bc4] rounded-full mt-1.5"></span>
                  <p className="text-gray-600"><span className="font-medium">Monthly:</span> File & pay by 10th of following month</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-2 h-2 bg-[#206bc4] rounded-full mt-1.5"></span>
                  <p className="text-gray-600"><span className="font-medium">Annual:</span> Submit annual returns</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-2 h-2 bg-red-500 rounded-full mt-1.5"></span>
                  <p className="text-gray-600"><span className="font-medium">Penalties:</span> 5% per month + interest on late payments</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-12 text-center text-gray-500 text-sm">
          <p>PAYE Calculator · Updated for 2025 Zambian Tax Rates</p>
          <p className="mt-1">ZRA · NAPSA · NHIMA</p>
        </footer>
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect, useCallback } from 'react';
import jsPDF from 'jspdf';

type TermType = 'years' | 'months';

interface LoanResults {
  principal: number;
  termMonths: number;
  annualRate: number;
  monthlyRate: number;
  monthlyPayment: number;
  totalPayment: number;
  totalInterest: number;
}

interface AmortizationRow {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}

// Interest rate options (1% to 50%)
const INTEREST_RATES = Array.from({ length: 50 }, (_, i) => i + 1);

export default function LoanCalculator() {
  const [loanAmountInput, setLoanAmountInput] = useState<string>('50000');
  const [termType, setTermType] = useState<TermType>('years');
  const [termValueInput, setTermValueInput] = useState<string>('3');
  const [annualRate, setAnnualRate] = useState<number>(24);
  const [showAmortization, setShowAmortization] = useState<boolean>(false);
  const [results, setResults] = useState<LoanResults>({
    principal: 0,
    termMonths: 0,
    annualRate: 0,
    monthlyRate: 0,
    monthlyPayment: 0,
    totalPayment: 0,
    totalInterest: 0,
  });
  const [amortizationSchedule, setAmortizationSchedule] = useState<AmortizationRow[]>([]);

  // Parse input value
  const parseValue = (val: string): number => {
    const num = parseFloat(val.replace(/,/g, ''));
    return isNaN(num) ? 0 : num;
  };

  // Format number with commas
  const formatNumber = (num: number): string => {
    return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  // Calculate loan
  const calculateLoan = useCallback(() => {
    const principal = parseValue(loanAmountInput);
    const termValue = parseValue(termValueInput);
    const termMonths = termType === 'years' ? Math.round(termValue * 12) : Math.round(termValue);

    if (principal <= 0 || termMonths <= 0 || annualRate <= 0) {
      setResults({
        principal: 0,
        termMonths: 0,
        annualRate: 0,
        monthlyRate: 0,
        monthlyPayment: 0,
        totalPayment: 0,
        totalInterest: 0,
      });
      setAmortizationSchedule([]);
      return;
    }

    const monthlyRate = annualRate / 100 / 12;

    // Monthly payment formula: M = P * [r(1+r)^n] / [(1+r)^n - 1]
    const monthlyPayment = principal * (monthlyRate * Math.pow(1 + monthlyRate, termMonths)) / (Math.pow(1 + monthlyRate, termMonths) - 1);

    const totalPayment = monthlyPayment * termMonths;
    const totalInterest = totalPayment - principal;

    setResults({
      principal,
      termMonths,
      annualRate,
      monthlyRate: monthlyRate * 100,
      monthlyPayment: Math.round(monthlyPayment * 100) / 100,
      totalPayment: Math.round(totalPayment * 100) / 100,
      totalInterest: Math.round(totalInterest * 100) / 100,
    });

    // Generate amortization schedule
    const schedule: AmortizationRow[] = [];
    let balance = principal;

    for (let month = 1; month <= termMonths; month++) {
      const interestPayment = balance * monthlyRate;
      const principalPayment = monthlyPayment - interestPayment;
      balance = Math.max(0, balance - principalPayment);

      schedule.push({
        month,
        payment: Math.round(monthlyPayment * 100) / 100,
        principal: Math.round(principalPayment * 100) / 100,
        interest: Math.round(interestPayment * 100) / 100,
        balance: Math.round(balance * 100) / 100,
      });
    }

    setAmortizationSchedule(schedule);
  }, [loanAmountInput, termType, termValueInput, annualRate]);

  // Calculate on changes
  useEffect(() => {
    calculateLoan();
  }, [calculateLoan]);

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
    doc.text('Loan Calculator', pageWidth / 2, 28, { align: 'center' });
    doc.text('Zambia Personal Loans', pageWidth / 2, 35, { align: 'center' });

    yPos = 55;

    // Title
    doc.setTextColor(55, 65, 81);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Loan Summary', 20, yPos);

    // Date
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(107, 114, 128);
    doc.text(`Generated: ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`, pageWidth - 20, yPos, { align: 'right' });

    yPos += 15;

    // Helper functions
    const drawRow = (label: string, value: string, isBold: boolean = false, isHighlight: boolean = false) => {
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

      if (isHighlight) {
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

    // Loan details
    doc.setFillColor(249, 250, 251);
    doc.rect(15, yPos - 5, pageWidth - 30, 10, 'F');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(107, 114, 128);
    doc.text('LOAN DETAILS', 20, yPos);
    yPos += 12;

    drawRow('Principal Amount', `K ${formatNumber(results.principal)}`);
    drawSeparator();
    drawRow('Loan Term', `${results.termMonths} months`);
    drawSeparator();
    drawRow('Annual Interest Rate', `${results.annualRate}%`);
    drawSeparator();
    drawRow('Monthly Interest Rate', `${results.monthlyRate.toFixed(2)}%`);
    drawSeparator();

    yPos += 5;

    // Payment summary
    doc.setFillColor(249, 250, 251);
    doc.rect(15, yPos - 5, pageWidth - 30, 10, 'F');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(107, 114, 128);
    doc.text('PAYMENT SUMMARY', 20, yPos);
    yPos += 12;

    drawRow('Monthly Payment', `K ${formatNumber(results.monthlyPayment)}`, true);
    drawSeparator();
    drawRow('Total Interest', `K ${formatNumber(results.totalInterest)}`);
    drawSeparator();

    yPos += 5;

    // Total payment (highlighted)
    drawRow('Total Payment', `K ${formatNumber(results.totalPayment)}`, true, true);

    // Footer
    yPos = doc.internal.pageSize.getHeight() - 25;
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text('Interest rates in Zambia typically range from 10% to 28%.', pageWidth / 2, yPos, { align: 'center' });
    yPos += 8;
    doc.text('This is a computer-generated estimate. Actual rates may vary.', pageWidth / 2, yPos, { align: 'center' });

    doc.save(`Loan_Summary_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  // Calculate interest to principal ratio for visual
  const interestRatio = results.totalPayment > 0 ? (results.totalInterest / results.totalPayment) * 100 : 0;
  const principalRatio = 100 - interestRatio;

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
                Loan Info
              </a>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">
            Personal Loan Calculator Zambia
          </h1>
          <p className="text-gray-600">
            Calculate your monthly payments, total interest, and view a complete amortization schedule.
            Interest rates on personal loans in Zambia typically range from 10% to 28%.
          </p>
        </div>

        <div id="calculator" className="grid lg:grid-cols-3 gap-6">
          {/* Left Column: Inputs */}
          <div className="lg:col-span-2 space-y-6">
            {/* Calculator Form */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-6">Loan Details</h3>

              <div className="space-y-5">
                {/* Loan Amount */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Loan Amount
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">K</span>
                    <input
                      type="text"
                      value={loanAmountInput}
                      onChange={(e) => setLoanAmountInput(e.target.value.replace(/[^0-9.,]/g, ''))}
                      className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition"
                      placeholder="Enter loan amount"
                    />
                  </div>
                </div>

                {/* Loan Term */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Loan Term
                  </label>
                  <div className="flex gap-3 mb-3">
                    <button
                      onClick={() => setTermType('years')}
                      className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                        termType === 'years'
                          ? 'bg-[#206bc4] text-white shadow-md'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Years
                    </button>
                    <button
                      onClick={() => setTermType('months')}
                      className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                        termType === 'months'
                          ? 'bg-[#206bc4] text-white shadow-md'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Months
                    </button>
                  </div>
                  <input
                    type="text"
                    value={termValueInput}
                    onChange={(e) => setTermValueInput(e.target.value.replace(/[^0-9.]/g, ''))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition"
                    placeholder={`Number of ${termType}`}
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    = {results.termMonths} month{results.termMonths !== 1 ? 's' : ''} total
                  </p>
                </div>

                {/* Interest Rate */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Annual Interest Rate
                  </label>
                  <select
                    value={annualRate}
                    onChange={(e) => setAnnualRate(Number(e.target.value))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition bg-white"
                  >
                    {INTEREST_RATES.map((rate) => (
                      <option key={rate} value={rate}>
                        {rate}% {rate >= 10 && rate <= 28 ? '(Typical Zambian Range)' : rate < 10 ? '(Below Average)' : '(Above Average)'}
                      </option>
                    ))}
                  </select>
                  <p className="text-sm text-gray-500 mt-1">
                    Monthly rate: {results.monthlyRate.toFixed(2)}%
                  </p>
                </div>
              </div>
            </div>

            {/* Payment Breakdown Visual */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Payment Breakdown</h3>

              <div className="mb-4">
                <div className="flex h-8 rounded-lg overflow-hidden">
                  <div
                    className="bg-[#206bc4] transition-all duration-500"
                    style={{ width: `${principalRatio}%` }}
                  />
                  <div
                    className="bg-amber-500 transition-all duration-500"
                    style={{ width: `${interestRatio}%` }}
                  />
                </div>
                <div className="flex justify-between mt-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 bg-[#206bc4] rounded"></span>
                    <span className="text-gray-600">Principal ({principalRatio.toFixed(1)}%)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 bg-amber-500 rounded"></span>
                    <span className="text-gray-600">Interest ({interestRatio.toFixed(1)}%)</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-gray-500">Principal</p>
                  <p className="text-xl font-bold text-[#206bc4]">K {formatNumber(results.principal)}</p>
                </div>
                <div className="p-4 bg-amber-50 rounded-lg">
                  <p className="text-sm text-gray-500">Total Interest</p>
                  <p className="text-xl font-bold text-amber-600">K {formatNumber(results.totalInterest)}</p>
                </div>
              </div>
            </div>

            {/* Amortization Schedule */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">Amortization Schedule</h3>
                <button
                  onClick={() => setShowAmortization(!showAmortization)}
                  className="text-[#206bc4] hover:text-[#1d60b0] font-medium text-sm flex items-center gap-1"
                >
                  {showAmortization ? 'Hide' : 'Show'} Schedule
                  <svg className={`w-4 h-4 transition-transform ${showAmortization ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
              </div>

              {showAmortization && amortizationSchedule.length > 0 && (
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-gray-50">
                      <tr>
                        <th className="p-2 text-left font-medium text-gray-600">Month</th>
                        <th className="p-2 text-right font-medium text-gray-600">Payment</th>
                        <th className="p-2 text-right font-medium text-gray-600">Principal</th>
                        <th className="p-2 text-right font-medium text-gray-600">Interest</th>
                        <th className="p-2 text-right font-medium text-gray-600">Balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {amortizationSchedule.map((row) => (
                        <tr key={row.month} className="border-t hover:bg-gray-50">
                          <td className="p-2 font-medium">{row.month}</td>
                          <td className="p-2 text-right">K {formatNumber(row.payment)}</td>
                          <td className="p-2 text-right text-[#206bc4]">K {formatNumber(row.principal)}</td>
                          <td className="p-2 text-right text-amber-600">K {formatNumber(row.interest)}</td>
                          <td className="p-2 text-right font-medium">K {formatNumber(row.balance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {!showAmortization && (
                <p className="text-gray-500 text-sm">
                  Click "Show Schedule" to view the complete month-by-month payment breakdown.
                </p>
              )}
            </div>

            {/* Loan Information */}
            <div id="info" className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Zambian Loan Information</h3>

              <div className="grid md:grid-cols-2 gap-4 mb-6">
                <div className="p-4 bg-blue-50 rounded-lg">
                  <h4 className="font-semibold text-[#206bc4] mb-2">Typical Rate Range</h4>
                  <p className="text-2xl font-bold text-gray-800">10% - 28%</p>
                  <p className="text-sm text-gray-600 mt-1">Annual interest rate</p>
                </div>
                <div className="p-4 bg-green-50 rounded-lg">
                  <h4 className="font-semibold text-green-700 mb-2">Best Available</h4>
                  <p className="text-2xl font-bold text-gray-800">7%+</p>
                  <p className="text-sm text-gray-600 mt-1">For qualified borrowers</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-semibold text-gray-800 mb-2">Loan Calculation Formula</h4>
                  <p className="text-sm text-gray-600 font-mono bg-white p-2 rounded">
                    M = P × [r(1+r)ⁿ] / [(1+r)ⁿ - 1]
                  </p>
                  <p className="text-sm text-gray-500 mt-2">
                    Where: M = Monthly Payment, P = Principal, r = Monthly Rate, n = Number of Payments
                  </p>
                </div>

                <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                  <h4 className="font-semibold text-amber-800 mb-2">Before Applying</h4>
                  <ul className="text-sm text-amber-700 space-y-1">
                    <li>• Compare rates from multiple lenders</li>
                    <li>• Check for hidden fees and charges</li>
                    <li>• Ensure monthly payments fit your budget</li>
                    <li>• Read the loan agreement carefully</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Results */}
          <div className="space-y-6">
            {/* Summary Card */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">Payment Summary</h3>
                <span className="text-xs bg-[#206bc4] text-white px-2 py-1 rounded">
                  {results.annualRate}% APR
                </span>
              </div>

              <div className="space-y-4">
                {/* Monthly Payment - Primary Result */}
                <div className="text-center p-5 bg-gradient-to-r from-[#206bc4] to-[#1d60b0] rounded-xl">
                  <p className="text-blue-100 text-sm mb-1">Monthly Payment</p>
                  <p className="text-3xl font-bold text-white">K {formatNumber(results.monthlyPayment)}</p>
                </div>

                {/* Total Payment */}
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-gray-500 text-xs mb-1">Total Payment</p>
                  <p className="text-xl font-bold text-gray-800">K {formatNumber(results.totalPayment)}</p>
                </div>
              </div>
            </div>

            {/* Detailed Breakdown */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">Loan Details</h3>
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
                  <span className="text-gray-600">Principal Amount</span>
                  <span className="font-semibold">K {formatNumber(results.principal)}</span>
                </div>

                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-600">Loan Term</span>
                  <span className="font-semibold">{results.termMonths} months</span>
                </div>

                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-600">Interest Rate (Annual)</span>
                  <span className="font-semibold">{results.annualRate}%</span>
                </div>

                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-600">Interest Rate (Monthly)</span>
                  <span className="font-semibold">{results.monthlyRate.toFixed(2)}%</span>
                </div>

                <div className="flex justify-between py-3 border-b bg-amber-50 -mx-6 px-6">
                  <span className="text-gray-700 font-medium">Total Interest</span>
                  <span className="font-semibold text-amber-600">K {formatNumber(results.totalInterest)}</span>
                </div>

                <div className="flex justify-between py-4 bg-gradient-to-r from-green-50 to-emerald-50 -mx-6 px-6 -mb-6 rounded-b-xl">
                  <span className="text-gray-800 font-bold">Total Payment</span>
                  <span className="text-xl font-bold text-green-700">K {formatNumber(results.totalPayment)}</span>
                </div>
              </div>
            </div>

            {/* Quick Tips */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Quick Tips</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-start gap-2">
                  <span className="w-2 h-2 bg-[#206bc4] rounded-full mt-1.5"></span>
                  <p className="text-gray-600">Shorter terms mean higher payments but less total interest</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-2 h-2 bg-[#206bc4] rounded-full mt-1.5"></span>
                  <p className="text-gray-600">A lower interest rate saves more on longer loans</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-2 h-2 bg-amber-500 rounded-full mt-1.5"></span>
                  <p className="text-gray-600">Consider making extra payments to reduce total interest</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-12 text-center text-gray-500 text-sm">
          <p>Personal Loan Calculator · Zambia Financial Tools</p>
          <p className="mt-1">Estimates only · Actual rates and terms may vary</p>
        </footer>
      </div>
    </div>
  );
}

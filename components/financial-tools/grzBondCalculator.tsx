'use client';

import { useState, useEffect } from 'react';
import jsPDF from 'jspdf';

// Coupon rates based on December 19, 2025 Bank of Zambia auction data
const COUPON_RATES: Record<number, number> = {
  2: 18.5,   // 2-year bond
  3: 19.0,   // 3-year bond
  5: 20.5,   // 5-year bond
  7: 22.0,   // 7-year bond
  10: 24.0,  // 10-year bond
  15: 25.5,  // 15-year bond
};

const TENURE_OPTIONS = [2, 3, 5, 7, 10, 15];

interface BondResults {
  investmentAmount: number;
  bondPeriod: number;
  interestRate: number;
  numberOfPayments: number;
  semiAnnualPayment: number;
  monthlyEquivalent: number;
  annualIncome: number;
  totalReturnPercent: number;
  totalInterestEarned: number;
  investmentRecovery: number;
  totalMaturityValue: number;
  // Tax adjusted values
  withholdingTaxAmount: number;
  handlingFeeAmount: number;
  netTotalInterest: number;
  netMaturityValue: number;
}

export default function GrzBondCalculator() {
  const [investmentAmount, setInvestmentAmount] = useState<string>('');
  const [tenure, setTenure] = useState<number>(5);
  const [couponRate, setCouponRate] = useState<string>(COUPON_RATES[5].toString());
  const [faceValue, setFaceValue] = useState<string>('');
  const [applyTaxAndFees, setApplyTaxAndFees] = useState<boolean>(false);
  const [withholdingTax, setWithholdingTax] = useState<string>('15');
  const [handlingFee, setHandlingFee] = useState<string>('0.5');
  const [results, setResults] = useState<BondResults | null>(null);

  // Auto-adjust coupon rate based on tenure
  useEffect(() => {
    setCouponRate(COUPON_RATES[tenure].toString());
  }, [tenure]);

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-ZM', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const calculateBond = () => {
    const principal = parseFloat(investmentAmount) || 0;
    const rate = parseFloat(couponRate) || 0;
    const years = tenure;
    const taxRate = applyTaxAndFees ? (parseFloat(withholdingTax) || 0) / 100 : 0;
    const feeRate = applyTaxAndFees ? (parseFloat(handlingFee) || 0) / 100 : 0;

    if (principal < 5000) {
      alert('Minimum investment amount is ZMW 5,000');
      return;
    }

    // Number of semi-annual payments
    const numberOfPayments = years * 2;

    // Annual interest calculation
    const annualInterest = principal * (rate / 100);

    // Semi-annual interest payment (every 6 months)
    const semiAnnualPayment = annualInterest / 2;

    // Monthly equivalent
    const monthlyEquivalent = annualInterest / 12;

    // Total interest earned over bond lifetime
    const totalInterestEarned = annualInterest * years;

    // Investment recovery (principal returned at maturity)
    const investmentRecovery = principal;

    // Total at maturity (principal + total interest)
    const totalMaturityValue = principal + totalInterestEarned;

    // Total return percentage
    const totalReturnPercent = (totalInterestEarned / principal) * 100;

    // Tax and fee deductions
    const withholdingTaxAmount = totalInterestEarned * taxRate;
    const handlingFeeAmount = principal * feeRate;

    // Net amounts after tax and fees
    const netTotalInterest = totalInterestEarned - withholdingTaxAmount;
    const netMaturityValue = principal + netTotalInterest - handlingFeeAmount;

    setResults({
      investmentAmount: principal,
      bondPeriod: years,
      interestRate: rate,
      numberOfPayments,
      semiAnnualPayment,
      monthlyEquivalent,
      annualIncome: annualInterest,
      totalReturnPercent,
      totalInterestEarned,
      investmentRecovery,
      totalMaturityValue,
      withholdingTaxAmount,
      handlingFeeAmount,
      netTotalInterest,
      netMaturityValue,
    });
  };

  const exportToPDF = () => {
    if (!results) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header with Bumara logo/branding
    doc.setFillColor(32, 107, 196);
    doc.rect(0, 0, pageWidth, 40, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('BUMARA', pageWidth / 2, 18, { align: 'center' });

    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('GRZ Bond Investment Calculator', pageWidth / 2, 28, { align: 'center' });

    doc.setFontSize(8);
    doc.text(`Generated on ${new Date().toLocaleDateString('en-ZM')}`, pageWidth / 2, 35, { align: 'center' });

    // Reset text color for body
    doc.setTextColor(0, 0, 0);

    let yPos = 55;

    // Semi-Annual Payment Highlight
    doc.setFillColor(240, 249, 255);
    doc.rect(20, yPos - 5, pageWidth - 40, 25, 'F');
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('Every 6 Months You Will Receive:', 25, yPos + 3);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(32, 107, 196);
    doc.text(`K ${formatCurrency(results.semiAnnualPayment)}`, 25, yPos + 14);
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text(`≈ K ${formatCurrency(results.monthlyEquivalent)} per month`, pageWidth - 25, yPos + 14, { align: 'right' });

    yPos += 35;
    doc.setTextColor(0, 0, 0);

    // Investment Summary Section
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Investment Summary', 20, yPos);
    yPos += 10;

    doc.setFontSize(10);

    const summaryData = [
      ['Investment Amount', `K ${formatCurrency(results.investmentAmount)}`],
      ['Bond Period', `${results.bondPeriod} Years`],
      ['Interest Rate', `${results.interestRate}%`],
      ['Number of Payments', `${results.numberOfPayments} payments`],
      ['Annual Income', `K ${formatCurrency(results.annualIncome)}`],
      ['Total Return', `${results.totalReturnPercent.toFixed(2)}%`],
      ['Total Interest Earned', `K ${formatCurrency(results.totalInterestEarned)}`],
      ['Investment Recovery', `K ${formatCurrency(results.investmentRecovery)}`],
      ['Total Maturity Value', `K ${formatCurrency(results.totalMaturityValue)}`],
    ];

    summaryData.forEach(([label, value], index) => {
      const bgColor = index % 2 === 0 ? 250 : 255;
      doc.setFillColor(bgColor, bgColor, bgColor);
      doc.rect(20, yPos - 4, pageWidth - 40, 8, 'F');

      doc.setFont('helvetica', 'normal');
      doc.text(label, 25, yPos);
      doc.setFont('helvetica', 'bold');
      doc.text(value, pageWidth - 25, yPos, { align: 'right' });
      yPos += 8;
    });

    // Tax deductions if applicable
    if (applyTaxAndFees) {
      yPos += 10;
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('After Tax & Fees', 20, yPos);
      yPos += 8;

      doc.setFontSize(10);
      const taxData = [
        ['Withholding Tax (15%)', `- K ${formatCurrency(results.withholdingTaxAmount)}`],
        ['Handling Fee', `- K ${formatCurrency(results.handlingFeeAmount)}`],
        ['Net Interest Earned', `K ${formatCurrency(results.netTotalInterest)}`],
        ['Net Maturity Value', `K ${formatCurrency(results.netMaturityValue)}`],
      ];

      taxData.forEach(([label, value]) => {
        doc.setFont('helvetica', 'normal');
        doc.text(label, 25, yPos);
        doc.setFont('helvetica', 'bold');
        doc.text(value, pageWidth - 25, yPos, { align: 'right' });
        yPos += 7;
      });
    }

    yPos += 15;

    // Footer note
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(100, 100, 100);
    doc.text('Interest rates based on GRZ bond auction results from December 19, 2025.', 20, yPos);
    yPos += 4;
    doc.text('Actual rates determined at weekly Bank of Zambia auctions and may vary.', 20, yPos);

    doc.save('grz-bond-calculation.pdf');
  };

  const resetForm = () => {
    setInvestmentAmount('');
    setTenure(5);
    setCouponRate(COUPON_RATES[5].toString());
    setFaceValue('');
    setApplyTaxAndFees(false);
    setWithholdingTax('15');
    setHandlingFee('0.5');
    setResults(null);
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#206bc4] to-[#1d60b0] text-white py-4 px-6 shadow-lg">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">GRZ Bond Calculator</h1>
            <p className="text-blue-100 text-sm mt-1">Calculate returns on Government of Zambia bonds</p>
          </div>
          {results && (
            <button
              onClick={exportToPDF}
              className="px-4 py-2 bg-white text-blue-600 rounded-md hover:bg-blue-50 transition-colors font-medium flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export Results
            </button>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Input Section */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b">
                Investment Details
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Investment Amount */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Investment Amount
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-gray-500">K</span>
                    <input
                      type="number"
                      value={investmentAmount}
                      onChange={(e) => setInvestmentAmount(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="0"
                      min="5000"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Minimum investment: K5,000</p>
                </div>

                {/* Bond Tenure */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Bond Tenure
                  </label>
                  <select
                    value={tenure}
                    onChange={(e) => setTenure(parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {TENURE_OPTIONS.map((year) => (
                      <option key={year} value={year}>
                        {year} Years
                      </option>
                    ))}
                  </select>
                </div>

                {/* Coupon Rate */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Coupon Rate (%)
                  </label>
                  <input
                    type="number"
                    value={couponRate}
                    onChange={(e) => setCouponRate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
                    step="0.1"
                  />
                  <p className="text-xs text-gray-500 mt-1">Rate adjusts automatically based on tenure</p>
                </div>

                {/* Face Value */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Face Value
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-gray-500">K</span>
                    <input
                      type="number"
                      value={faceValue}
                      onChange={(e) => setFaceValue(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="0"
                    />
                  </div>
                </div>
              </div>

              {/* Tax & Fees Section */}
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center mb-4">
                  <input
                    type="checkbox"
                    id="applyTaxAndFees"
                    checked={applyTaxAndFees}
                    onChange={(e) => setApplyTaxAndFees(e.target.checked)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="applyTaxAndFees" className="ml-2 text-sm font-medium text-gray-700">
                    Apply withholding tax and handling fees
                  </label>
                </div>

                {applyTaxAndFees && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Withholding Tax (%)
                      </label>
                      <input
                        type="number"
                        value={withholdingTax}
                        onChange={(e) => setWithholdingTax(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        step="0.1"
                      />
                      <p className="text-xs text-gray-500 mt-1">Standard: 15% (lower than bank interest tax)</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Handling Fee (%)
                      </label>
                      <input
                        type="number"
                        value={handlingFee}
                        onChange={(e) => setHandlingFee(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        step="0.1"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Buttons */}
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  onClick={calculateBond}
                  className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-medium"
                >
                  Calculate Returns
                </button>
                <button
                  onClick={resetForm}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors font-medium"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* Results Section */}
            {results && (
              <div className="bg-white rounded-lg shadow-md p-6 mt-6">
                {/* Semi-Annual Payment Highlight */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Every 6 Months You Will Receive</p>
                      <p className="text-3xl font-bold text-blue-600">K {formatCurrency(results.semiAnnualPayment)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500">≈ K {formatCurrency(results.monthlyEquivalent)} per month</p>
                    </div>
                  </div>
                </div>

                {/* Investment Summary Table */}
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-semibold text-gray-800">Investment Summary</h2>
                  <button
                    onClick={exportToPDF}
                    className="px-4 py-1.5 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors text-sm font-medium"
                  >
                    Save Results
                  </button>
                </div>

                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full">
                    <tbody>
                      <tr className="border-b bg-gray-50">
                        <td className="px-4 py-3 text-gray-600">Investment Amount</td>
                        <td className="px-4 py-3 text-right font-semibold">K {formatCurrency(results.investmentAmount)}</td>
                      </tr>
                      <tr className="border-b">
                        <td className="px-4 py-3 text-gray-600">Bond Period</td>
                        <td className="px-4 py-3 text-right font-semibold">{results.bondPeriod} Years</td>
                      </tr>
                      <tr className="border-b bg-gray-50">
                        <td className="px-4 py-3 text-gray-600">Interest Rate</td>
                        <td className="px-4 py-3 text-right font-semibold">{results.interestRate}%</td>
                      </tr>
                      <tr className="border-b">
                        <td className="px-4 py-3 text-gray-600">Number of Payments</td>
                        <td className="px-4 py-3 text-right font-semibold">{results.numberOfPayments} payments</td>
                      </tr>
                      <tr className="border-b bg-gray-50">
                        <td className="px-4 py-3 text-gray-600">Annual Income</td>
                        <td className="px-4 py-3 text-right font-semibold text-green-600">K {formatCurrency(results.annualIncome)}</td>
                      </tr>
                      <tr className="border-b">
                        <td className="px-4 py-3 text-gray-600">Total Return</td>
                        <td className="px-4 py-3 text-right font-semibold text-blue-600">{results.totalReturnPercent.toFixed(2)}%</td>
                      </tr>
                      <tr className="border-b bg-gray-50">
                        <td className="px-4 py-3 text-gray-600">Total Interest Earned</td>
                        <td className="px-4 py-3 text-right font-semibold text-green-600">K {formatCurrency(results.totalInterestEarned)}</td>
                      </tr>
                      <tr className="border-b">
                        <td className="px-4 py-3 text-gray-600">Investment Recovery</td>
                        <td className="px-4 py-3 text-right font-semibold">K {formatCurrency(results.investmentRecovery)}</td>
                      </tr>
                      <tr className="bg-blue-50">
                        <td className="px-4 py-3 text-gray-800 font-semibold">Total Maturity Value</td>
                        <td className="px-4 py-3 text-right font-bold text-blue-600 text-lg">K {formatCurrency(results.totalMaturityValue)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Tax Adjusted Results */}
                {applyTaxAndFees && (
                  <div className="mt-6">
                    <h3 className="text-md font-semibold text-gray-800 mb-3">After Tax & Fees</h3>
                    <div className="border rounded-lg overflow-hidden">
                      <table className="w-full">
                        <tbody>
                          <tr className="border-b bg-red-50">
                            <td className="px-4 py-3 text-gray-600">Withholding Tax ({withholdingTax}%)</td>
                            <td className="px-4 py-3 text-right font-semibold text-red-600">- K {formatCurrency(results.withholdingTaxAmount)}</td>
                          </tr>
                          <tr className="border-b bg-red-50">
                            <td className="px-4 py-3 text-gray-600">Handling Fee ({handlingFee}%)</td>
                            <td className="px-4 py-3 text-right font-semibold text-red-600">- K {formatCurrency(results.handlingFeeAmount)}</td>
                          </tr>
                          <tr className="border-b">
                            <td className="px-4 py-3 text-gray-600">Net Interest Earned</td>
                            <td className="px-4 py-3 text-right font-semibold text-green-600">K {formatCurrency(results.netTotalInterest)}</td>
                          </tr>
                          <tr className="bg-green-50">
                            <td className="px-4 py-3 text-gray-800 font-semibold">Net Maturity Value</td>
                            <td className="px-4 py-3 text-right font-bold text-green-600 text-lg">K {formatCurrency(results.netMaturityValue)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Bond Information Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b">
                Bond Information
              </h2>

              <div className="space-y-4">
                <div className="p-3 bg-blue-50 rounded-lg">
                  <h3 className="text-sm font-semibold text-blue-800">Issuer</h3>
                  <p className="text-gray-700">Government of the Republic of Zambia</p>
                </div>

                <div className="p-3 bg-gray-50 rounded-lg">
                  <h3 className="text-sm font-semibold text-gray-800">Minimum Investment</h3>
                  <p className="text-gray-700 font-bold">K5,000</p>
                </div>

                <div className="p-3 bg-gray-50 rounded-lg">
                  <h3 className="text-sm font-semibold text-gray-800">Interest Payment</h3>
                  <p className="text-gray-700">Semi-annual (every 6 months)</p>
                </div>

                <div className="p-3 bg-gray-50 rounded-lg">
                  <h3 className="text-sm font-semibold text-gray-800">Auction Schedule</h3>
                  <p className="text-gray-700">New bond issues every Tuesday</p>
                </div>

                <div className="p-3 bg-gray-50 rounded-lg">
                  <h3 className="text-sm font-semibold text-gray-800">Secondary Market</h3>
                  <p className="text-gray-700">Bonds can be sold before maturity</p>
                </div>
              </div>

              {/* BOZ Auction Link */}
              <div className="mt-4 pt-4 border-t">
                <a
                  href="https://www.boz.zm/auction-results.htm"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                  View Latest BOZ Auction Results
                </a>
              </div>
            </div>

            {/* Current Coupon Rates */}
            <div className="bg-white rounded-lg shadow-md p-6 mt-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-2 pb-2 border-b">
                Current Coupon Rates
              </h2>
              <p className="text-xs text-gray-500 mb-3">Based on December 19, 2025 BOZ Auction</p>

              <div className="space-y-2">
                {TENURE_OPTIONS.map((year) => (
                  <div
                    key={year}
                    className={`flex justify-between p-2 rounded cursor-pointer transition-colors ${
                      tenure === year
                        ? 'bg-blue-100 border border-blue-300'
                        : 'bg-gray-50 hover:bg-gray-100'
                    }`}
                    onClick={() => setTenure(year)}
                  >
                    <span className="text-gray-700">{year}-Year Bond</span>
                    <span className="font-bold text-blue-600">{COUPON_RATES[year]}%</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Tax Information */}
            <div className="bg-white rounded-lg shadow-md p-6 mt-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b">
                Tax Information
              </h2>

              <div className="space-y-3">
                <div className="flex items-start">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-2 flex-shrink-0"></div>
                  <p className="text-sm text-gray-600">
                    <span className="font-semibold">Withholding Tax:</span> 15% on interest income (lower than bank deposit interest at 20%)
                  </p>
                </div>
                <div className="flex items-start">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-2 flex-shrink-0"></div>
                  <p className="text-sm text-gray-600">
                    <span className="font-semibold">Handling Fees:</span> May apply based on broker/bank
                  </p>
                </div>
                <div className="flex items-start">
                  <div className="w-2 h-2 bg-green-500 rounded-full mt-2 mr-2 flex-shrink-0"></div>
                  <p className="text-sm text-gray-600">
                    <span className="font-semibold">Benefit:</span> Government bonds are considered low-risk investments backed by the state
                  </p>
                </div>
              </div>
            </div>

            {/* Disclaimer */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-6">
              <p className="text-xs text-yellow-800">
                <span className="font-semibold">Note:</span> Interest rates shown in this calculator are based on GRZ bond auction results from December 19, 2025. Actual rates are determined at weekly Bank of Zambia auctions and may vary.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

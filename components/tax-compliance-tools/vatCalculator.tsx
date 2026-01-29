'use client';

import { useState, useEffect, useCallback } from 'react';
import jsPDF from 'jspdf';

interface VatResults {
  originalPrice: number;
  exciseDutyAmount: number;
  taxableValue: number;
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
}

// VAT rates from 1% to 50% with 16% as standard
const VAT_RATES = Array.from({ length: 50 }, (_, i) => ({
  value: i + 1,
  label: i + 1 === 16 ? '16% (Standard VAT rate in Zambia)' : `${i + 1}%`,
}));

const EXCISE_RATES = [
  { value: 5, label: '5%' },
  { value: 10, label: '10%' },
  { value: 15, label: '15%' },
  { value: 20, label: '20%' },
  { value: 25, label: '25%' },
  { value: 30, label: '30%' },
];

const PRODUCT_CATEGORIES = [
  { value: 'alcoholic', label: 'Alcoholic Beverages' },
  { value: 'tobacco', label: 'Tobacco Products' },
  { value: 'petroleum', label: 'Petroleum Products' },
  { value: 'luxury', label: 'Luxury Goods' },
  { value: 'other', label: 'Other Excisable Goods' },
];

export default function VatCalculator() {
  const [priceInput, setPriceInput] = useState<string>('');
  const [vatRate, setVatRate] = useState<number>(16);
  const [includeExcise, setIncludeExcise] = useState<boolean>(false);
  const [exciseRate, setExciseRate] = useState<number>(10);
  const [productCategory, setProductCategory] = useState<string>('alcoholic');
  const [results, setResults] = useState<VatResults>({
    originalPrice: 0,
    exciseDutyAmount: 0,
    taxableValue: 0,
    vatRate: 16,
    vatAmount: 0,
    totalAmount: 0,
  });

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-ZM', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  // Calculate VAT - Add VAT to price
  const calculateVat = useCallback(() => {
    const price = parseFloat(priceInput.replace(/,/g, '')) || 0;

    // Formula:
    // 1. Base Price × Excise Rate = Excise Duty Amount (if enabled)
    // 2. (Base Price + Excise Duty) × VAT Rate / 100 = VAT Amount
    // 3. Total = Base Price + Excise Duty + VAT Amount

    const exciseDutyAmount = includeExcise ? price * (exciseRate / 100) : 0;
    const taxableValue = price + exciseDutyAmount;
    const vatAmount = taxableValue * (vatRate / 100);
    const totalAmount = taxableValue + vatAmount;

    setResults({
      originalPrice: price,
      exciseDutyAmount: Math.round(exciseDutyAmount * 100) / 100,
      taxableValue: Math.round(taxableValue * 100) / 100,
      vatRate,
      vatAmount: Math.round(vatAmount * 100) / 100,
      totalAmount: Math.round(totalAmount * 100) / 100,
    });
  }, [priceInput, vatRate, includeExcise, exciseRate]);

  // Calculate on changes
  useEffect(() => {
    calculateVat();
  }, [calculateVat]);

  // Export to PDF
  const exportToPDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header with Bumara branding
    doc.setFillColor(32, 107, 196);
    doc.rect(0, 0, pageWidth, 40, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('BUMARA', pageWidth / 2, 18, { align: 'center' });

    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('VAT Calculator - Zambia', pageWidth / 2, 28, { align: 'center' });

    doc.setFontSize(8);
    doc.text(`Generated on ${new Date().toLocaleDateString('en-ZM')}`, pageWidth / 2, 35, { align: 'center' });

    doc.setTextColor(0, 0, 0);

    let yPos = 55;

    // Results Summary
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('VAT Calculation Results', 20, yPos);
    yPos += 15;

    // Summary cards
    doc.setFillColor(254, 243, 199);
    doc.rect(20, yPos - 5, 80, 25, 'F');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(146, 64, 14);
    doc.text('Excise Duty Amount', 25, yPos + 2);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(`K ${formatCurrency(results.exciseDutyAmount)}`, 25, yPos + 14);

    doc.setFillColor(219, 234, 254);
    doc.rect(105, yPos - 5, 80, 25, 'F');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 64, 175);
    doc.text('VAT Amount', 110, yPos + 2);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(`K ${formatCurrency(results.vatAmount)}`, 110, yPos + 14);

    yPos += 35;

    doc.setFillColor(220, 252, 231);
    doc.rect(20, yPos - 5, pageWidth - 40, 25, 'F');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(21, 128, 61);
    doc.text('Total Amount Including VAT', 25, yPos + 2);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(`K ${formatCurrency(results.totalAmount)}`, 25, yPos + 14);

    yPos += 40;

    // Detailed Breakdown
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Detailed Breakdown', 20, yPos);
    yPos += 10;

    const breakdownData = [
      ['Original Price', `K ${formatCurrency(results.originalPrice)}`],
      [`Excise Duty (${exciseRate}%)`, `K ${formatCurrency(results.exciseDutyAmount)}`],
      ['Taxable Value', `K ${formatCurrency(results.taxableValue)}`],
      ['VAT Rate', `${results.vatRate}%`],
      ['VAT Amount', `K ${formatCurrency(results.vatAmount)}`],
      ['Total Amount', `K ${formatCurrency(results.totalAmount)}`],
    ];

    doc.setFontSize(10);
    breakdownData.forEach(([label, value], index) => {
      const bgColor = index % 2 === 0 ? 250 : 255;
      doc.setFillColor(bgColor, bgColor, bgColor);
      doc.rect(20, yPos - 4, pageWidth - 40, 8, 'F');

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text(label, 25, yPos);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      doc.text(value, pageWidth - 25, yPos, { align: 'right' });
      yPos += 8;
    });

    yPos += 15;

    // Footer
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(100, 100, 100);
    doc.text('Standard VAT rate in Zambia: 16%. Administered by Zambia Revenue Authority (ZRA).', 20, yPos);

    doc.save('vat-calculation.pdf');
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#206bc4] to-[#1d60b0] text-white py-4 px-6 shadow-lg">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">VAT Calculator</h1>
            <p className="text-blue-100 text-sm mt-1">Calculate Value Added Tax for Zambia</p>
          </div>
          {results.totalAmount > 0 && (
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
                Calculate VAT
              </h2>

              <div className="space-y-4">
                {/* Price Input */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Price of Goods/Services
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-gray-500">K</span>
                    <input
                      type="text"
                      value={priceInput}
                      onChange={(e) => setPriceInput(e.target.value.replace(/[^0-9.,]/g, ''))}
                      className="w-full pl-8 pr-3 py-2.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="0"
                    />
                  </div>
                </div>

                {/* VAT Rate */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    VAT Rate
                  </label>
                  <select
                    value={vatRate}
                    onChange={(e) => setVatRate(Number(e.target.value))}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {VAT_RATES.map((rate) => (
                      <option key={rate.value} value={rate.value}>
                        {rate.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Excise Duty Toggle */}
                <div className="border-t pt-4">
                  <div className="flex items-center mb-4">
                    <input
                      type="checkbox"
                      id="includeExcise"
                      checked={includeExcise}
                      onChange={(e) => setIncludeExcise(e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="includeExcise" className="ml-2 text-sm font-medium text-gray-700">
                      Include Excise Duty
                    </label>
                  </div>

                  {includeExcise && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Excise Duty Rate
                        </label>
                        <select
                          value={exciseRate}
                          onChange={(e) => setExciseRate(Number(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          {EXCISE_RATES.map((rate) => (
                            <option key={rate.value} value={rate.value}>
                              {rate.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Product Category
                        </label>
                        <select
                          value={productCategory}
                          onChange={(e) => setProductCategory(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          {PRODUCT_CATEGORIES.map((category) => (
                            <option key={category.value} value={category.value}>
                              {category.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Results Summary */}
            <div className="bg-white rounded-lg shadow-md p-6 mt-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-gray-800">Results Summary</h2>
                {results.totalAmount > 0 && (
                  <button
                    onClick={exportToPDF}
                    className="px-3 py-1.5 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors text-sm font-medium"
                  >
                    Save Results
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-xs text-yellow-700 mb-1">Excise Duty Amount</p>
                  <p className="text-2xl font-bold text-yellow-800">K {formatCurrency(results.exciseDutyAmount)}</p>
                  <p className="text-xs text-yellow-600 mt-1">Tax amount based on selected rate</p>
                </div>

                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-xs text-blue-700 mb-1">VAT Amount</p>
                  <p className="text-2xl font-bold text-blue-800">K {formatCurrency(results.vatAmount)}</p>
                  <p className="text-xs text-blue-600 mt-1">Based on {vatRate}% VAT rate</p>
                </div>

                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-xs text-green-700 mb-1">Total Amount Including VAT</p>
                  <p className="text-2xl font-bold text-green-800">K {formatCurrency(results.totalAmount)}</p>
                  <p className="text-xs text-green-600 mt-1">Final price with all taxes</p>
                </div>
              </div>

              {/* Detailed Breakdown Table */}
              <h3 className="text-md font-semibold text-gray-800 mb-3">Detailed Breakdown</h3>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <tbody>
                    <tr className="border-b bg-gray-50">
                      <td className="px-4 py-3 text-gray-600">Original Price</td>
                      <td className="px-4 py-3 text-right font-semibold">K {formatCurrency(results.originalPrice)}</td>
                    </tr>
                    <tr className="border-b">
                      <td className="px-4 py-3 text-gray-600">Excise Duty ({exciseRate}%)</td>
                      <td className="px-4 py-3 text-right font-semibold text-yellow-600">+ K {formatCurrency(results.exciseDutyAmount)}</td>
                    </tr>
                    <tr className="border-b bg-gray-50">
                      <td className="px-4 py-3 text-gray-600">Taxable Value</td>
                      <td className="px-4 py-3 text-right font-semibold">K {formatCurrency(results.taxableValue)}</td>
                    </tr>
                    <tr className="border-b">
                      <td className="px-4 py-3 text-gray-600">VAT Rate</td>
                      <td className="px-4 py-3 text-right font-semibold">{results.vatRate}%</td>
                    </tr>
                    <tr className="border-b bg-gray-50">
                      <td className="px-4 py-3 text-gray-600">VAT Amount</td>
                      <td className="px-4 py-3 text-right font-semibold text-blue-600">+ K {formatCurrency(results.vatAmount)}</td>
                    </tr>
                    <tr className="bg-green-50">
                      <td className="px-4 py-3 text-gray-800 font-semibold">Total Amount</td>
                      <td className="px-4 py-3 text-right font-bold text-green-600 text-lg">K {formatCurrency(results.totalAmount)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            {/* VAT in Zambia Info */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b">
                VAT in Zambia
              </h2>

              <div className="space-y-4 text-sm">
                <p className="text-gray-600">
                  <span className="font-semibold text-gray-800">VAT (Value Added Tax)</span> is an indirect tax introduced in Zambia on <span className="font-semibold">1st July 1995</span> to replace sales tax.
                </p>

                <div className="p-3 bg-blue-50 rounded-lg">
                  <p className="text-xs text-blue-600 mb-1">Standard Rate</p>
                  <p className="text-2xl font-bold text-blue-700">16%</p>
                  <p className="text-xs text-blue-600 mt-1">For selected standard-rated goods and services</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                    <p className="text-gray-600">
                      <span className="font-semibold">Administration:</span> Domestic Taxes Division of Zambia Revenue Authority (ZRA)
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                    <p className="text-gray-600">
                      <span className="font-semibold">Governing Law:</span> Value Added Tax Act Chapter 331 of the Laws of Zambia
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                    <p className="text-gray-600">
                      VAT is charged at each stage from manufacturer or importer through distribution and retail to the final consumer
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full mt-1.5 flex-shrink-0"></div>
                    <p className="text-gray-600">
                      <span className="font-semibold">Input Credit:</span> Registered businesses benefit from the input credit mechanism, reducing tax burden on purchases for taxable supplies
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Advantages of VAT */}
            <div className="bg-white rounded-lg shadow-md p-6 mt-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b">
                Advantages of VAT
              </h2>

              <div className="space-y-3">
                <div className="p-3 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <h3 className="text-sm font-semibold text-green-800">Revenue Generation</h3>
                  </div>
                  <p className="text-xs text-green-700">Consistent and reliable source of government revenue</p>
                </div>

                <div className="p-3 bg-blue-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <h3 className="text-sm font-semibold text-blue-800">Self-Policing</h3>
                  </div>
                  <p className="text-xs text-blue-700">Built-in audit trail through invoicing requirements</p>
                </div>

                <div className="p-3 bg-purple-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <h3 className="text-sm font-semibold text-purple-800">Input Tax Credit</h3>
                  </div>
                  <p className="text-xs text-purple-700">Businesses can claim back VAT paid on purchases</p>
                </div>

                <div className="p-3 bg-orange-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <svg className="w-4 h-4 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <h3 className="text-sm font-semibold text-orange-800">Export Competitiveness</h3>
                  </div>
                  <p className="text-xs text-orange-700">Zero-rating on exports enhances international trade</p>
                </div>

                <div className="p-3 bg-teal-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <svg className="w-4 h-4 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                    <h3 className="text-sm font-semibold text-teal-800">Economic Neutrality</h3>
                  </div>
                  <p className="text-xs text-teal-700">Does not distort business decisions or economic activity</p>
                </div>
              </div>
            </div>

            {/* VAT Registration Info */}
            <div className="bg-white rounded-lg shadow-md p-6 mt-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b">
                VAT Registration
              </h2>

              <div className="space-y-3 text-sm">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <p className="font-semibold text-amber-800 mb-1">Registration Threshold</p>
                  <p className="text-amber-700">Businesses with annual turnover exceeding <span className="font-bold">K800,000</span> must register for VAT</p>
                </div>

                <div className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                  <p className="text-gray-600">
                    <span className="font-semibold">Filing:</span> Monthly VAT returns due by 18th of following month
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                  <p className="text-gray-600">
                    <span className="font-semibold">Payment:</span> Due with return submission
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-red-500 rounded-full mt-1.5 flex-shrink-0"></div>
                  <p className="text-gray-600">
                    <span className="font-semibold">Late Payment Penalty:</span> 5% per month on outstanding amount
                  </p>
                </div>
              </div>
            </div>

            {/* Excise Duty Rates */}
            <div className="bg-white rounded-lg shadow-md p-6 mt-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b">
                Common Excise Duty Rates
              </h2>

              <div className="space-y-2">
                <div className="flex justify-between p-2 bg-gray-50 rounded">
                  <span className="text-gray-700">Alcoholic Beverages</span>
                  <span className="font-bold text-orange-600">40-60%</span>
                </div>
                <div className="flex justify-between p-2">
                  <span className="text-gray-700">Tobacco Products</span>
                  <span className="font-bold text-red-600">145%</span>
                </div>
                <div className="flex justify-between p-2 bg-gray-50 rounded">
                  <span className="text-gray-700">Petroleum Products</span>
                  <span className="font-bold text-yellow-600">30%</span>
                </div>
                <div className="flex justify-between p-2">
                  <span className="text-gray-700">Luxury Goods</span>
                  <span className="font-bold text-purple-600">20%</span>
                </div>
              </div>
            </div>

            {/* Disclaimer */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-6">
              <p className="text-xs text-yellow-800">
                <span className="font-semibold">Disclaimer:</span> This calculator provides estimates for informational purposes only. Always consult with ZRA or a tax professional for official calculations and compliance requirements.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

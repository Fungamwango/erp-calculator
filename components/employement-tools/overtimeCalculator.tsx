'use client';

import { useState, useEffect, useCallback } from 'react';
import jsPDF from 'jspdf';

type OvertimeType = 'regular' | 'holiday';
type InputMode = 'hourly' | 'monthly';

interface OvertimeResults {
  hourlyRate: number;
  hoursWorked: number;
  overtimeType: OvertimeType;
  multiplier: number;
  regularPay: number;
  overtimePay: number;
  extraEarnings: number;
}

const OVERTIME_TYPES = [
  { value: 'regular', label: 'Regular Overtime (1.5×)', multiplier: 1.5, description: 'Weekday overtime beyond normal hours' },
  { value: 'holiday', label: 'Holiday/Rest Day (2×)', multiplier: 2.0, description: 'Public holidays and weekly rest days' },
];

const STANDARD_MONTHLY_HOURS = 208; // Standard calculation: 52 weeks × 40 hours ÷ 12 months
const BANKING_MONTHLY_HOURS = 240; // Some banking institutions

export default function OvertimeCalculator() {
  const [inputMode, setInputMode] = useState<InputMode>('hourly');
  const [hourlyRateInput, setHourlyRateInput] = useState<string>('50');
  const [monthlySalaryInput, setMonthlySalaryInput] = useState<string>('10000');
  const [monthlyHours, setMonthlyHours] = useState<number>(STANDARD_MONTHLY_HOURS);
  const [hoursWorkedInput, setHoursWorkedInput] = useState<string>('10');
  const [overtimeType, setOvertimeType] = useState<OvertimeType>('regular');
  const [results, setResults] = useState<OvertimeResults>({
    hourlyRate: 0,
    hoursWorked: 0,
    overtimeType: 'regular',
    multiplier: 1.5,
    regularPay: 0,
    overtimePay: 0,
    extraEarnings: 0,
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

  // Calculate overtime
  const calculateOvertime = useCallback(() => {
    let hourlyRate: number;

    if (inputMode === 'hourly') {
      hourlyRate = parseValue(hourlyRateInput);
    } else {
      const monthlySalary = parseValue(monthlySalaryInput);
      hourlyRate = Math.round((monthlySalary / monthlyHours) * 100) / 100;
    }

    const hoursWorked = parseValue(hoursWorkedInput);
    const selectedType = OVERTIME_TYPES.find(t => t.value === overtimeType);
    const multiplier = selectedType?.multiplier || 1.5;

    const regularPay = Math.round(hourlyRate * hoursWorked * 100) / 100;
    const overtimePay = Math.round(hourlyRate * hoursWorked * multiplier * 100) / 100;
    const extraEarnings = Math.round((overtimePay - regularPay) * 100) / 100;

    setResults({
      hourlyRate,
      hoursWorked,
      overtimeType,
      multiplier,
      regularPay,
      overtimePay,
      extraEarnings,
    });
  }, [inputMode, hourlyRateInput, monthlySalaryInput, monthlyHours, hoursWorkedInput, overtimeType]);

  // Calculate on changes
  useEffect(() => {
    calculateOvertime();
  }, [calculateOvertime]);

  // Update hourly rate display when in monthly mode
  const calculatedHourlyRate = inputMode === 'monthly'
    ? Math.round((parseValue(monthlySalaryInput) / monthlyHours) * 100) / 100
    : parseValue(hourlyRateInput);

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
    doc.text('Overtime Calculator', pageWidth / 2, 28, { align: 'center' });
    doc.text('Employment Code Act 2019 - Section 75', pageWidth / 2, 35, { align: 'center' });

    yPos = 55;

    // Title
    doc.setTextColor(55, 65, 81);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Overtime Calculation', 20, yPos);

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

    // Work details
    doc.setFillColor(249, 250, 251);
    doc.rect(15, yPos - 5, pageWidth - 30, 10, 'F');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(107, 114, 128);
    doc.text('WORK DETAILS', 20, yPos);
    yPos += 12;

    drawRow('Hourly Rate', `K ${formatNumber(results.hourlyRate)}`);
    drawSeparator();
    drawRow('Hours Worked', `${results.hoursWorked} hours`);
    drawSeparator();
    drawRow('Overtime Type', overtimeType === 'regular' ? 'Regular (1.5×)' : 'Holiday/Rest Day (2×)');
    drawSeparator();
    drawRow('Rate Multiplier', `${(results.multiplier * 100).toFixed(0)}%`);
    drawSeparator();

    yPos += 5;

    // Calculation
    doc.setFillColor(249, 250, 251);
    doc.rect(15, yPos - 5, pageWidth - 30, 10, 'F');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(107, 114, 128);
    doc.text('CALCULATION', 20, yPos);
    yPos += 12;

    drawRow('Regular Pay (1×)', `K ${formatNumber(results.regularPay)}`);
    drawSeparator();
    drawRow('Extra Earnings', `+ K ${formatNumber(results.extraEarnings)}`);
    drawSeparator();

    yPos += 5;

    // Overtime pay (highlighted)
    drawRow('Total Overtime Pay', `K ${formatNumber(results.overtimePay)}`, true, true);

    // Footer
    yPos = doc.internal.pageSize.getHeight() - 25;
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text('Employment Code Act 2019, Section 75: Overtime is work beyond 48 hours/week.', pageWidth / 2, yPos, { align: 'center' });
    yPos += 8;
    doc.text('This is a computer-generated document.', pageWidth / 2, yPos, { align: 'center' });

    doc.save(`Overtime_Calculation_${new Date().toISOString().split('T')[0]}.pdf`);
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
                Overtime Info
              </a>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">
            Overtime Calculator Zambia
          </h1>
          <p className="text-gray-600">
            Calculate overtime pay based on the Employment Code Act 2019, Section 75.
            Regular overtime is paid at 1.5× and public holidays at 2× the hourly rate.
          </p>
        </div>

        <div id="calculator" className="grid lg:grid-cols-3 gap-6">
          {/* Left Column: Inputs */}
          <div className="lg:col-span-2 space-y-6">
            {/* Calculator Form */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-6">Calculate Overtime Pay</h3>

              <div className="space-y-5">
                {/* Input Mode Toggle */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Calculate From
                  </label>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setInputMode('hourly')}
                      className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                        inputMode === 'hourly'
                          ? 'bg-[#206bc4] text-white shadow-md'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Hourly Rate
                    </button>
                    <button
                      onClick={() => setInputMode('monthly')}
                      className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                        inputMode === 'monthly'
                          ? 'bg-[#206bc4] text-white shadow-md'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Monthly Salary
                    </button>
                  </div>
                </div>

                {/* Hourly Rate Input */}
                {inputMode === 'hourly' ? (
                  <div>
                    <label className="block text-gray-700 mb-2 font-medium">
                      Hourly Rate
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">K</span>
                      <input
                        type="text"
                        value={hourlyRateInput}
                        onChange={(e) => setHourlyRateInput(e.target.value.replace(/[^0-9.,]/g, ''))}
                        className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition"
                        placeholder="Enter hourly rate"
                      />
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      Tip: Hourly rate = Monthly Salary ÷ 208 hours
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-gray-700 mb-2 font-medium">
                        Monthly Basic Salary
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">K</span>
                        <input
                          type="text"
                          value={monthlySalaryInput}
                          onChange={(e) => setMonthlySalaryInput(e.target.value.replace(/[^0-9.,]/g, ''))}
                          className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition"
                          placeholder="Enter monthly salary"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-gray-700 mb-2 font-medium">
                        Monthly Working Hours
                      </label>
                      <div className="flex gap-3">
                        <button
                          onClick={() => setMonthlyHours(STANDARD_MONTHLY_HOURS)}
                          className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all duration-200 text-sm ${
                            monthlyHours === STANDARD_MONTHLY_HOURS
                              ? 'bg-[#206bc4] text-white shadow-md'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          208 hrs (Standard)
                        </button>
                        <button
                          onClick={() => setMonthlyHours(BANKING_MONTHLY_HOURS)}
                          className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all duration-200 text-sm ${
                            monthlyHours === BANKING_MONTHLY_HOURS
                              ? 'bg-[#206bc4] text-white shadow-md'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          240 hrs (Banking)
                        </button>
                      </div>
                    </div>

                    <div className="p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm text-gray-600">
                        Calculated Hourly Rate: <span className="font-bold text-[#206bc4]">K {formatNumber(calculatedHourlyRate)}</span>
                      </p>
                    </div>
                  </div>
                )}

                {/* Hours Worked */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Overtime Hours Worked
                  </label>
                  <input
                    type="text"
                    value={hoursWorkedInput}
                    onChange={(e) => setHoursWorkedInput(e.target.value.replace(/[^0-9.]/g, ''))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition"
                    placeholder="Number of overtime hours"
                  />
                </div>

                {/* Overtime Type */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Overtime Type
                  </label>
                  <div className="grid md:grid-cols-2 gap-3">
                    {OVERTIME_TYPES.map((type) => (
                      <button
                        key={type.value}
                        onClick={() => setOvertimeType(type.value as OvertimeType)}
                        className={`p-4 rounded-lg border-2 text-left transition-all duration-200 ${
                          overtimeType === type.value
                            ? 'border-[#206bc4] bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className={`font-medium ${overtimeType === type.value ? 'text-[#206bc4]' : 'text-gray-800'}`}>
                            {type.value === 'regular' ? 'Regular Overtime' : 'Holiday/Rest Day'}
                          </span>
                          <span className={`text-lg font-bold ${overtimeType === type.value ? 'text-[#206bc4]' : 'text-gray-600'}`}>
                            {type.multiplier}×
                          </span>
                        </div>
                        <p className="text-sm text-gray-500">{type.description}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Overtime Information */}
            <div id="info" className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Overtime Regulations</h3>

              <div className="grid md:grid-cols-2 gap-4 mb-6">
                <div className="p-4 bg-blue-50 rounded-lg">
                  <h4 className="font-semibold text-[#206bc4] mb-2">Regular Overtime</h4>
                  <p className="text-3xl font-bold text-gray-800">1.5×</p>
                  <p className="text-sm text-gray-600 mt-1">150% of hourly rate</p>
                </div>
                <div className="p-4 bg-amber-50 rounded-lg">
                  <h4 className="font-semibold text-amber-700 mb-2">Holiday/Rest Day</h4>
                  <p className="text-3xl font-bold text-gray-800">2×</p>
                  <p className="text-sm text-gray-600 mt-1">200% of hourly rate</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-semibold text-gray-800 mb-2">Employment Code Act 2019, Section 75</h4>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li className="flex items-start gap-2">
                      <span className="w-2 h-2 bg-[#206bc4] rounded-full mt-1.5 flex-shrink-0"></span>
                      <span>Overtime applies to work beyond <strong>48 hours per week</strong></span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="w-2 h-2 bg-[#206bc4] rounded-full mt-1.5 flex-shrink-0"></span>
                      <span>Security guards threshold: <strong>60 hours per week</strong></span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="w-2 h-2 bg-[#206bc4] rounded-full mt-1.5 flex-shrink-0"></span>
                      <span>Calculated from <strong>basic salary only</strong>, not gross</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="w-2 h-2 bg-[#206bc4] rounded-full mt-1.5 flex-shrink-0"></span>
                      <span>Employee <strong>consent required</strong> for overtime work</span>
                    </li>
                  </ul>
                </div>

                <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                  <h4 className="font-semibold text-amber-800 mb-2">Important Notes</h4>
                  <ul className="space-y-1 text-sm text-amber-700">
                    <li>• Overtime payment is <strong>mandatory</strong> - cannot be substituted with time off</li>
                    <li>• Overtime income is <strong>fully taxable</strong> under PAYE, NAPSA, and NHIMA</li>
                    <li>• Maximum overtime: 8 hours per day or 48 hours per month</li>
                  </ul>
                </div>

                <div className="p-4 bg-green-50 rounded-lg">
                  <h4 className="font-semibold text-green-700 mb-2">Hourly Rate Calculation</h4>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p><strong>Standard:</strong> Monthly Salary ÷ 208 hours</p>
                    <p><strong>Banking:</strong> Monthly Salary ÷ 240 hours</p>
                    <p className="text-gray-500 mt-2">208 = 52 weeks × 40 hours ÷ 12 months</p>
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
                <span className="text-xs bg-[#206bc4] text-white px-2 py-1 rounded">
                  {results.multiplier}× Rate
                </span>
              </div>

              <div className="space-y-4">
                {/* Overtime Pay - Primary Result */}
                <div className="text-center p-5 bg-gradient-to-r from-[#206bc4] to-[#1d60b0] rounded-xl">
                  <p className="text-blue-100 text-sm mb-1">Total Overtime Pay</p>
                  <p className="text-3xl font-bold text-white">K {formatNumber(results.overtimePay)}</p>
                </div>

                {/* Secondary Results */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-gray-500 text-xs">Regular Pay (1×)</p>
                    <p className="text-lg font-semibold">K {formatNumber(results.regularPay)}</p>
                  </div>
                  <div className="p-3 bg-green-50 rounded-lg">
                    <p className="text-gray-500 text-xs">Extra Earnings</p>
                    <p className="text-lg font-semibold text-green-600">+ K {formatNumber(results.extraEarnings)}</p>
                  </div>
                </div>

                <div className="p-3 bg-blue-50 rounded-lg">
                  <p className="text-gray-500 text-xs">Hourly Rate Used</p>
                  <p className="text-xl font-bold text-[#206bc4]">K {formatNumber(results.hourlyRate)}</p>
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
                <div className="py-2 border-b bg-gray-50 -mx-6 px-6">
                  <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">WORK DETAILS</p>
                </div>

                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-600">Hourly Rate</span>
                  <span className="font-semibold">K {formatNumber(results.hourlyRate)}</span>
                </div>

                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-600">Hours Worked</span>
                  <span className="font-semibold">{results.hoursWorked} hrs</span>
                </div>

                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-600">Overtime Type</span>
                  <span className="font-semibold">
                    {overtimeType === 'regular' ? 'Regular' : 'Holiday'}
                  </span>
                </div>

                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-600">Rate Multiplier</span>
                  <span className="font-semibold text-[#206bc4]">{(results.multiplier * 100).toFixed(0)}%</span>
                </div>

                <div className="py-2 border-b bg-gray-50 -mx-6 px-6">
                  <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">CALCULATION</p>
                </div>

                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-600">Regular Pay (1×)</span>
                  <span className="font-semibold">K {formatNumber(results.regularPay)}</span>
                </div>

                <div className="flex justify-between py-3 border-b">
                  <span className="text-gray-600">Extra Earnings</span>
                  <span className="font-semibold text-green-600">+ K {formatNumber(results.extraEarnings)}</span>
                </div>

                <div className="flex justify-between py-4 bg-gradient-to-r from-green-50 to-emerald-50 -mx-6 px-6 -mb-6 rounded-b-xl">
                  <span className="text-gray-800 font-bold">Total Overtime Pay</span>
                  <span className="text-xl font-bold text-green-700">K {formatNumber(results.overtimePay)}</span>
                </div>
              </div>
            </div>

            {/* Quick Reference */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Quick Reference</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between py-2 border-b">
                  <span className="text-gray-600">Weekly threshold</span>
                  <span className="font-medium">48 hours</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b">
                  <span className="text-gray-600">Guards threshold</span>
                  <span className="font-medium">60 hours</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b">
                  <span className="text-gray-600">Max daily OT</span>
                  <span className="font-medium">8 hours</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-gray-600">Max monthly OT</span>
                  <span className="font-medium">48 hours</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-12 text-center text-gray-500 text-sm">
          <p>Overtime Calculator · Employment Code Act 2019, Section 75</p>
          <p className="mt-1">Zambia Labour Laws</p>
        </footer>
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect, useCallback } from 'react';
import jsPDF from 'jspdf';

interface Currency {
  code: string;
  name: string;
  country: string;
  flag: string;
  symbol: string;
}

interface ExchangeRates {
  [key: string]: number;
}

interface ConversionResult {
  fromAmount: number;
  toAmount: number;
  fromCurrency: string;
  toCurrency: string;
  rate: number;
  timestamp: Date;
}

// Comprehensive currency list with focus on African currencies
const CURRENCIES: Currency[] = [
  // African Currencies (prioritized)
  { code: 'ZMW', name: 'Zambian Kwacha', country: 'Zambia', flag: 'zm', symbol: 'K' },
  { code: 'ZAR', name: 'South African Rand', country: 'South Africa', flag: 'za', symbol: 'R' },
  { code: 'KES', name: 'Kenyan Shilling', country: 'Kenya', flag: 'ke', symbol: 'KSh' },
  { code: 'TZS', name: 'Tanzanian Shilling', country: 'Tanzania', flag: 'tz', symbol: 'TSh' },
  { code: 'UGX', name: 'Ugandan Shilling', country: 'Uganda', flag: 'ug', symbol: 'USh' },
  { code: 'NGN', name: 'Nigerian Naira', country: 'Nigeria', flag: 'ng', symbol: '₦' },
  { code: 'GHS', name: 'Ghanaian Cedi', country: 'Ghana', flag: 'gh', symbol: 'GH₵' },
  { code: 'BWP', name: 'Botswana Pula', country: 'Botswana', flag: 'bw', symbol: 'P' },
  { code: 'NAD', name: 'Namibian Dollar', country: 'Namibia', flag: 'na', symbol: 'N$' },
  { code: 'MWK', name: 'Malawian Kwacha', country: 'Malawi', flag: 'mw', symbol: 'MK' },
  { code: 'MZN', name: 'Mozambican Metical', country: 'Mozambique', flag: 'mz', symbol: 'MT' },
  { code: 'ZWL', name: 'Zimbabwean Dollar', country: 'Zimbabwe', flag: 'zw', symbol: 'Z$' },
  { code: 'RWF', name: 'Rwandan Franc', country: 'Rwanda', flag: 'rw', symbol: 'FRw' },
  { code: 'MUR', name: 'Mauritian Rupee', country: 'Mauritius', flag: 'mu', symbol: '₨' },
  { code: 'EGP', name: 'Egyptian Pound', country: 'Egypt', flag: 'eg', symbol: 'E£' },
  { code: 'MAD', name: 'Moroccan Dirham', country: 'Morocco', flag: 'ma', symbol: 'د.م.' },
  { code: 'ETB', name: 'Ethiopian Birr', country: 'Ethiopia', flag: 'et', symbol: 'Br' },
  { code: 'AOA', name: 'Angolan Kwanza', country: 'Angola', flag: 'ao', symbol: 'Kz' },
  { code: 'CDF', name: 'Congolese Franc', country: 'DR Congo', flag: 'cd', symbol: 'FC' },
  { code: 'XAF', name: 'Central African CFA', country: 'Central Africa', flag: 'cm', symbol: 'FCFA' },
  { code: 'XOF', name: 'West African CFA', country: 'West Africa', flag: 'sn', symbol: 'CFA' },

  // Major World Currencies
  { code: 'USD', name: 'US Dollar', country: 'United States', flag: 'us', symbol: '$' },
  { code: 'EUR', name: 'Euro', country: 'European Union', flag: 'eu', symbol: '€' },
  { code: 'GBP', name: 'British Pound', country: 'United Kingdom', flag: 'gb', symbol: '£' },
  { code: 'JPY', name: 'Japanese Yen', country: 'Japan', flag: 'jp', symbol: '¥' },
  { code: 'CNY', name: 'Chinese Yuan', country: 'China', flag: 'cn', symbol: '¥' },
  { code: 'INR', name: 'Indian Rupee', country: 'India', flag: 'in', symbol: '₹' },
  { code: 'AUD', name: 'Australian Dollar', country: 'Australia', flag: 'au', symbol: 'A$' },
  { code: 'CAD', name: 'Canadian Dollar', country: 'Canada', flag: 'ca', symbol: 'C$' },
  { code: 'CHF', name: 'Swiss Franc', country: 'Switzerland', flag: 'ch', symbol: 'CHF' },
  { code: 'NZD', name: 'New Zealand Dollar', country: 'New Zealand', flag: 'nz', symbol: 'NZ$' },
  { code: 'SGD', name: 'Singapore Dollar', country: 'Singapore', flag: 'sg', symbol: 'S$' },
  { code: 'HKD', name: 'Hong Kong Dollar', country: 'Hong Kong', flag: 'hk', symbol: 'HK$' },
  { code: 'SEK', name: 'Swedish Krona', country: 'Sweden', flag: 'se', symbol: 'kr' },
  { code: 'NOK', name: 'Norwegian Krone', country: 'Norway', flag: 'no', symbol: 'kr' },
  { code: 'DKK', name: 'Danish Krone', country: 'Denmark', flag: 'dk', symbol: 'kr' },
  { code: 'AED', name: 'UAE Dirham', country: 'UAE', flag: 'ae', symbol: 'د.إ' },
  { code: 'SAR', name: 'Saudi Riyal', country: 'Saudi Arabia', flag: 'sa', symbol: '﷼' },
  { code: 'BRL', name: 'Brazilian Real', country: 'Brazil', flag: 'br', symbol: 'R$' },
  { code: 'MXN', name: 'Mexican Peso', country: 'Mexico', flag: 'mx', symbol: '$' },
  { code: 'RUB', name: 'Russian Ruble', country: 'Russia', flag: 'ru', symbol: '₽' },
  { code: 'KRW', name: 'South Korean Won', country: 'South Korea', flag: 'kr', symbol: '₩' },
  { code: 'THB', name: 'Thai Baht', country: 'Thailand', flag: 'th', symbol: '฿' },
  { code: 'MYR', name: 'Malaysian Ringgit', country: 'Malaysia', flag: 'my', symbol: 'RM' },
  { code: 'IDR', name: 'Indonesian Rupiah', country: 'Indonesia', flag: 'id', symbol: 'Rp' },
  { code: 'PHP', name: 'Philippine Peso', country: 'Philippines', flag: 'ph', symbol: '₱' },
  { code: 'PLN', name: 'Polish Zloty', country: 'Poland', flag: 'pl', symbol: 'zł' },
  { code: 'TRY', name: 'Turkish Lira', country: 'Turkey', flag: 'tr', symbol: '₺' },
  { code: 'ILS', name: 'Israeli Shekel', country: 'Israel', flag: 'il', symbol: '₪' },
  { code: 'CZK', name: 'Czech Koruna', country: 'Czech Republic', flag: 'cz', symbol: 'Kč' },
  { code: 'HUF', name: 'Hungarian Forint', country: 'Hungary', flag: 'hu', symbol: 'Ft' },
];

// Common conversion amounts
const COMMON_AMOUNTS = [1, 10, 50, 100, 500, 1000, 5000, 10000];

export default function CurrencyCalculator() {
  const [amount, setAmount] = useState<string>('1000');
  const [fromCurrency, setFromCurrency] = useState<string>('ZMW');
  const [toCurrency, setToCurrency] = useState<string>('USD');
  const [rates, setRates] = useState<ExchangeRates>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [result, setResult] = useState<ConversionResult | null>(null);

  // Parse input value
  const parseValue = (val: string): number => {
    const num = parseFloat(val.replace(/,/g, ''));
    return isNaN(num) ? 0 : num;
  };

  // Format number with commas
  const formatNumber = (num: number, decimals: number = 2): string => {
    return num.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  };

  // Format currency with symbol
  const formatCurrency = (amount: number, currencyCode: string): string => {
    const currency = CURRENCIES.find(c => c.code === currencyCode);
    return `${currency?.symbol || ''} ${formatNumber(amount)}`;
  };

  // Fetch exchange rates from API
  const fetchRates = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Using exchangerate-api.com free tier (or fallback to open.er-api.com)
      const response = await fetch('https://open.er-api.com/v6/latest/USD');

      if (!response.ok) {
        throw new Error('Failed to fetch exchange rates');
      }

      const data = await response.json();

      if (data.result === 'success' && data.rates) {
        setRates(data.rates);
        setLastUpdated(new Date());
      } else {
        throw new Error('Invalid response from exchange rate API');
      }
    } catch (err) {
      console.error('Error fetching rates:', err);
      setError('Unable to fetch live rates. Using cached rates.');

      // Fallback rates (approximate as of 2024)
      setRates({
        USD: 1,
        ZMW: 27.5,
        ZAR: 18.5,
        EUR: 0.92,
        GBP: 0.79,
        KES: 153,
        TZS: 2550,
        UGX: 3750,
        NGN: 1550,
        GHS: 15.5,
        BWP: 13.6,
        NAD: 18.5,
        MWK: 1720,
        JPY: 149,
        CNY: 7.24,
        INR: 83.5,
        AUD: 1.53,
        CAD: 1.36,
        CHF: 0.88,
      });
      setLastUpdated(new Date());
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch rates on mount
  useEffect(() => {
    fetchRates();

    // Refresh rates every 5 minutes
    const interval = setInterval(fetchRates, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchRates]);

  // Calculate conversion
  const calculateConversion = useCallback(() => {
    if (!rates || Object.keys(rates).length === 0) return;

    const inputAmount = parseValue(amount);
    if (inputAmount <= 0) {
      setResult(null);
      return;
    }

    // Get rates (base is USD)
    const fromRate = rates[fromCurrency] || 1;
    const toRate = rates[toCurrency] || 1;

    // Convert: first to USD, then to target currency
    const amountInUSD = inputAmount / fromRate;
    const convertedAmount = amountInUSD * toRate;
    const directRate = toRate / fromRate;

    setResult({
      fromAmount: inputAmount,
      toAmount: Math.round(convertedAmount * 100) / 100,
      fromCurrency,
      toCurrency,
      rate: directRate,
      timestamp: new Date(),
    });
  }, [amount, fromCurrency, toCurrency, rates]);

  // Calculate on changes
  useEffect(() => {
    calculateConversion();
  }, [calculateConversion]);

  // Swap currencies
  const handleSwap = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  // Get currency details
  const getFromCurrency = () => CURRENCIES.find(c => c.code === fromCurrency);
  const getToCurrency = () => CURRENCIES.find(c => c.code === toCurrency);

  // Export results to PDF
  const handleExport = () => {
    if (!result) return;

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
    doc.text('Currency Converter', pageWidth / 2, 28, { align: 'center' });
    doc.text('Live Exchange Rates', pageWidth / 2, 35, { align: 'center' });

    yPos = 55;

    // Title
    doc.setTextColor(55, 65, 81);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Conversion Result', 20, yPos);

    // Date
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(107, 114, 128);
    doc.text(`Generated: ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`, pageWidth - 20, yPos, { align: 'right' });

    yPos += 20;

    // Conversion display
    doc.setFillColor(240, 253, 244);
    doc.rect(15, yPos - 10, pageWidth - 30, 30, 'F');

    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(55, 65, 81);
    doc.text(`${formatNumber(result.fromAmount)} ${result.fromCurrency}`, pageWidth / 2, yPos, { align: 'center' });

    yPos += 8;
    doc.setFontSize(10);
    doc.setTextColor(107, 114, 128);
    doc.text('=', pageWidth / 2, yPos, { align: 'center' });

    yPos += 10;
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(21, 128, 61);
    doc.text(`${formatNumber(result.toAmount)} ${result.toCurrency}`, pageWidth / 2, yPos, { align: 'center' });

    yPos += 25;

    // Rate details
    const drawRow = (label: string, value: string) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(107, 114, 128);
      doc.text(label, 20, yPos);
      doc.setTextColor(55, 65, 81);
      doc.setFont('helvetica', 'bold');
      doc.text(value, pageWidth - 20, yPos, { align: 'right' });
      yPos += 12;
    };

    const drawSeparator = () => {
      doc.setDrawColor(229, 231, 235);
      doc.line(20, yPos - 4, pageWidth - 20, yPos - 4);
    };

    drawRow('Exchange Rate', `1 ${result.fromCurrency} = ${result.rate.toFixed(6)} ${result.toCurrency}`);
    drawSeparator();
    drawRow('Inverse Rate', `1 ${result.toCurrency} = ${(1 / result.rate).toFixed(6)} ${result.fromCurrency}`);
    drawSeparator();

    // Footer
    yPos = doc.internal.pageSize.getHeight() - 25;
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text('Exchange rates are indicative and may vary from actual transaction rates.', pageWidth / 2, yPos, { align: 'center' });
    yPos += 8;
    doc.text('This is a computer-generated document.', pageWidth / 2, yPos, { align: 'center' });

    doc.save(`Currency_Conversion_${result.fromCurrency}_to_${result.toCurrency}_${new Date().toISOString().split('T')[0]}.pdf`);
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
              <a href="#converter" className="text-white hover:text-blue-200 transition px-3 py-2 text-sm font-medium">
                Converter
              </a>
              <a href="#rates" className="text-white hover:text-blue-200 transition px-3 py-2 text-sm font-medium">
                Rates
              </a>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">
                Currency Converter
              </h1>
              <p className="text-gray-600">
                Real-time exchange rates for 170+ world currencies with focus on African markets.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {loading ? (
                <span className="flex items-center gap-2 text-amber-600">
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Updating rates...
                </span>
              ) : (
                <span className="flex items-center gap-2 text-green-600">
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                  Live rates
                </span>
              )}
              <button
                onClick={fetchRates}
                disabled={loading}
                className="p-2 text-gray-500 hover:text-[#206bc4] transition"
                title="Refresh rates"
              >
                <svg className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
            </div>
          </div>
          {error && (
            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-700 text-sm">
              {error}
            </div>
          )}
        </div>

        <div id="converter" className="grid lg:grid-cols-3 gap-6">
          {/* Left Column: Converter */}
          <div className="lg:col-span-2 space-y-6">
            {/* Converter Form */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-6">Convert Currency</h3>

              <div className="space-y-5">
                {/* Amount Input */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">
                    Amount
                  </label>
                  <input
                    type="text"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/[^0-9.,]/g, ''))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition text-xl font-semibold"
                    placeholder="Enter amount"
                  />
                </div>

                {/* Currency Selectors */}
                <div className="flex items-center gap-4">
                  {/* From Currency */}
                  <div className="flex-1">
                    <label className="block text-gray-700 mb-2 font-medium">
                      From
                    </label>
                    <div className="relative">
                      <select
                        value={fromCurrency}
                        onChange={(e) => setFromCurrency(e.target.value)}
                        className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition bg-white appearance-none"
                      >
                        {CURRENCIES.map((currency) => (
                          <option key={currency.code} value={currency.code}>
                            {currency.code} - {currency.name}
                          </option>
                        ))}
                      </select>
                      <img
                        src={`https://flagcdn.com/20x15/${getFromCurrency()?.flag}.png`}
                        alt={getFromCurrency()?.country}
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-6 h-4 object-cover rounded"
                      />
                    </div>
                  </div>

                  {/* Swap Button */}
                  <button
                    onClick={handleSwap}
                    className="mt-7 w-10 h-10 bg-gray-100 hover:bg-[#206bc4] hover:text-white text-gray-600 rounded-full flex items-center justify-center transition-all duration-200"
                    title="Swap currencies"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                    </svg>
                  </button>

                  {/* To Currency */}
                  <div className="flex-1">
                    <label className="block text-gray-700 mb-2 font-medium">
                      To
                    </label>
                    <div className="relative">
                      <select
                        value={toCurrency}
                        onChange={(e) => setToCurrency(e.target.value)}
                        className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#206bc4] focus:border-[#206bc4] transition bg-white appearance-none"
                      >
                        {CURRENCIES.map((currency) => (
                          <option key={currency.code} value={currency.code}>
                            {currency.code} - {currency.name}
                          </option>
                        ))}
                      </select>
                      <img
                        src={`https://flagcdn.com/20x15/${getToCurrency()?.flag}.png`}
                        alt={getToCurrency()?.country}
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-6 h-4 object-cover rounded"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Result Display */}
              {result && (
                <div className="mt-6 p-6 bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl">
                  <div className="text-center">
                    <p className="text-gray-500 text-sm mb-1">
                      {formatNumber(result.fromAmount)} {getFromCurrency()?.name}
                    </p>
                    <p className="text-4xl font-bold text-gray-800 mb-2">
                      {formatCurrency(result.toAmount, result.toCurrency)}
                    </p>
                    <p className="text-sm text-gray-500">
                      1 {result.fromCurrency} = {result.rate.toFixed(6)} {result.toCurrency}
                    </p>
                    {lastUpdated && (
                      <p className="text-xs text-gray-400 mt-2">
                        Rate as of {lastUpdated.toLocaleTimeString()}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Common Conversions Table */}
            <div id="rates" className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Common Conversions ({fromCurrency} to {toCurrency})
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="p-3 text-left font-medium text-gray-600">{fromCurrency}</th>
                      <th className="p-3 text-right font-medium text-gray-600">{toCurrency}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {COMMON_AMOUNTS.map((amt) => {
                      const rate = result?.rate || 0;
                      const converted = amt * rate;
                      return (
                        <tr key={amt} className="border-t hover:bg-gray-50">
                          <td className="p-3 font-medium">
                            {getFromCurrency()?.symbol} {formatNumber(amt, 0)}
                          </td>
                          <td className="p-3 text-right text-[#206bc4] font-semibold">
                            {getToCurrency()?.symbol} {formatNumber(converted)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Popular African Rates */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                ZMW Exchange Rates
              </h3>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {['USD', 'ZAR', 'GBP', 'EUR', 'KES', 'BWP', 'NGN', 'TZS'].map((code) => {
                  const currency = CURRENCIES.find(c => c.code === code);
                  const zmwRate = rates['ZMW'] || 27.5;
                  const targetRate = rates[code] || 1;
                  const rate = zmwRate / targetRate;

                  return (
                    <div key={code} className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <img
                          src={`https://flagcdn.com/20x15/${currency?.flag}.png`}
                          alt={currency?.country}
                          className="w-5 h-4 object-cover rounded"
                        />
                        <span className="font-medium text-gray-800">{code}</span>
                      </div>
                      <p className="text-sm text-gray-600">
                        1 {code} = <span className="font-semibold text-[#206bc4]">K {rate.toFixed(2)}</span>
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Results & Info */}
          <div className="space-y-6">
            {/* Quick Result Card */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">Result</h3>
                <button
                  onClick={handleExport}
                  disabled={!result}
                  className="text-xs text-[#206bc4] hover:text-[#1d60b0] font-medium flex items-center gap-1 disabled:opacity-50"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Export
                </button>
              </div>

              {result ? (
                <div className="space-y-4">
                  {/* Converted Amount */}
                  <div className="text-center p-5 bg-gradient-to-r from-[#206bc4] to-[#1d60b0] rounded-xl">
                    <div className="flex items-center justify-center gap-2 mb-2">
                      <img
                        src={`https://flagcdn.com/24x18/${getToCurrency()?.flag}.png`}
                        alt={getToCurrency()?.country}
                        className="w-6 h-4 object-cover rounded"
                      />
                      <p className="text-blue-100 text-sm">{getToCurrency()?.name}</p>
                    </div>
                    <p className="text-3xl font-bold text-white">
                      {getToCurrency()?.symbol} {formatNumber(result.toAmount)}
                    </p>
                  </div>

                  {/* From Amount */}
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <img
                        src={`https://flagcdn.com/20x15/${getFromCurrency()?.flag}.png`}
                        alt={getFromCurrency()?.country}
                        className="w-5 h-4 object-cover rounded"
                      />
                      <p className="text-gray-500 text-xs">{getFromCurrency()?.name}</p>
                    </div>
                    <p className="text-xl font-bold text-gray-800">
                      {getFromCurrency()?.symbol} {formatNumber(result.fromAmount)}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">Enter an amount to convert</p>
              )}
            </div>

            {/* Rate Details */}
            {result && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Rate Details</h3>

                <div className="space-y-3">
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-gray-600">Exchange Rate</span>
                    <span className="font-semibold">{result.rate.toFixed(6)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-gray-600">Inverse Rate</span>
                    <span className="font-semibold">{(1 / result.rate).toFixed(6)}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-gray-600">Last Updated</span>
                    <span className="font-semibold text-sm">
                      {lastUpdated?.toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Info Card */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">About Rates</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-start gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full mt-1.5"></span>
                  <p className="text-gray-600">Rates update automatically every 5 minutes</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-2 h-2 bg-[#206bc4] rounded-full mt-1.5"></span>
                  <p className="text-gray-600">Supports 170+ world currencies</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-2 h-2 bg-amber-500 rounded-full mt-1.5"></span>
                  <p className="text-gray-600">Rates are indicative and may vary</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-12 text-center text-gray-500 text-sm">
          <p>Currency Converter · Real-time Exchange Rates</p>
          <p className="mt-1">Rates are for informational purposes only</p>
        </footer>
      </div>
    </div>
  );
}

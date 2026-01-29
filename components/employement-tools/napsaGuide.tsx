'use client';

import { useState } from 'react';

type GuideCategory = 'all' | 'getting-started' | 'monthly-operations' | 'payments' | 'account' | 'compliance';
type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

interface Guide {
  id: string;
  title: string;
  description: string;
  category: GuideCategory;
  difficulty: DifficultyLevel;
  duration: string;
  icon: string;
  content: GuideContent;
}

interface GuideContent {
  overview: string;
  sections: {
    title: string;
    content: string[];
  }[];
  tips?: string[];
  warnings?: string[];
}

const GUIDES: Guide[] = [
  {
    id: 'profile-creation',
    title: 'Profile Creation Guide',
    description: 'Complete step-by-step guide to creating your NAPSA iCare profile including document requirements and verification process',
    category: 'getting-started',
    difficulty: 'Beginner',
    duration: '45 min',
    icon: '👤',
    content: {
      overview: 'Learn how to create your NAPSA iCare profile from scratch. Registration takes 30-45 minutes with approval in 2-3 business days.',
      sections: [
        {
          title: 'Required Documents',
          content: [
            'National Registration Card (NRC) — clear color copies of both sides',
            'Passport photograph — dated within the last six months',
            'Active mobile phone number — registered with your network provider',
            'Valid email address — never previously used for NAPSA enrollment'
          ]
        },
        {
          title: 'Registration Steps',
          content: [
            'Step 1: Navigate to https://icare.napsa.co.zm and select "Create New Account"',
            'Step 2: Choose category - Zambian citizen, diaspora, or foreign national',
            'Step 3: Input full name (matching NRC), date of birth, NRC number, gender, nationality, and address',
            'Step 4: Upload NRC copies and photo (PDF, PNG, or JPG, max 5MB each)',
            'Step 5: Verify mobile and email through OTP and confirmation links',
            'Step 6: Create password with minimum 10 characters (uppercase, lowercase, numbers, special characters)',
            'Step 7: Review and accept privacy consent and terms',
            'Step 8: Record your reference number for status monitoring'
          ]
        },
        {
          title: 'Post-Approval',
          content: [
            'Gain access to member dashboard',
            'Complete KYC updates with banking details',
            'Add beneficiary information',
            'Link employment history'
          ]
        }
      ],
      tips: [
        'Ensure all documents are clear and legible',
        'Use a recent passport photo (within 6 months)',
        'Keep your reference number safe for tracking'
      ]
    }
  },
  {
    id: 'kyc-update',
    title: 'KYC Update Guide',
    description: 'Learn how to update Know Your Customer information, add banking details, and manage beneficiaries',
    category: 'getting-started',
    difficulty: 'Beginner',
    duration: '25 min',
    icon: '📋',
    content: {
      overview: 'Know Your Customer (KYC) is the process of verifying your identity and updating your personal information to ensure accurate benefit payments and communication.',
      sections: [
        {
          title: 'Accessing KYC Updates',
          content: [
            'Log into NAPSA iCare at https://icare.napsa.co.zm',
            'Select "KYC Status" from your member dashboard',
            'Click "Verify" to access update forms',
            'Review current information status'
          ]
        },
        {
          title: 'Bank Details Update',
          content: [
            'Required: Bank Name, Branch Name, Account Number, Swift Code (if applicable)',
            'Account holder name must match your registration',
            'Navigate to "Bank Details" section and select "Update"',
            'Upload supporting documentation (bank statement or letter)',
            'Ensure account is active and in your name to avoid payment delays'
          ]
        },
        {
          title: 'Beneficiary Management',
          content: [
            'Eligible beneficiaries: Legally married spouse, biological or legally adopted children',
            'Access "Beneficiaries" section and click "Add Beneficiary"',
            'Select relationship type and enter personal details',
            'Upload supporting documents (Marriage certificate, Birth certificates, NRC copies)',
            'Assign benefit percentages (must total 100%)',
            'Submit for approval'
          ]
        },
        {
          title: 'Employment History Updates',
          content: [
            'Go to "Employment History" and click "Add Employer"',
            'Enter employer details, contact information, and employment dates',
            'Indicate current employment status',
            'Upload supporting documentation',
            'Approval typically takes 3-5 business days'
          ]
        }
      ],
      tips: [
        'Update promptly when circumstances change',
        'Keep digital copies of all documents',
        'Verify bank details before submission',
        'Ensure beneficiary percentages total exactly 100%'
      ],
      warnings: [
        'Do not upload unclear or expired documents',
        'Never use incorrect account numbers',
        'Failing to balance beneficiary percentages will cause rejection'
      ]
    }
  },
  {
    id: 'employer-registration',
    title: 'Employer Registration Guide',
    description: 'Complete business registration process with NAPSA including documentation requirements and verification steps',
    category: 'getting-started',
    difficulty: 'Intermediate',
    duration: '60 min',
    icon: '🏢',
    content: {
      overview: 'This guide outlines the 7-step process for registering companies with NAPSA iCare. Applications are reviewed within 2-3 business days after submission.',
      sections: [
        {
          title: 'Pre-Registration Requirements',
          content: [
            'Certificate of Incorporation/Company Registration',
            'TPIN Certificate (tax registration)',
            'Proprietor\'s National Registration Card (both sides)',
            'Business License (if applicable)'
          ]
        },
        {
          title: 'The 7-Step Registration Process',
          content: [
            'Step 1: Profile Information — Enter company name, TPIN, business type, employee count, industry sector',
            'Step 2: Address Information — Provide physical location, postal address, optional GPS coordinates',
            'Step 3: Contact Information — Designate primary contact with phone number and business email',
            'Step 4: Proprietor Information — Supply owner details including name, title, gender, nationality, NRC',
            'Step 5: Supporting Documents — Upload files (PDF/PNG/JPG, max 5MB each)',
            'Step 6: Super User Details — Create administrator account with strong password (min 10 characters)',
            'Step 7: Review and Submit — Verify all information, accept terms, consent to data processing'
          ]
        },
        {
          title: 'Post-Approval Benefits',
          content: [
            'Unique employer number assignment',
            'Full account access activation',
            'Employee returns submission capability',
            'Payment processing features',
            'Compliance certificate generation'
          ]
        }
      ],
      tips: [
        'Prepare all documents before starting registration',
        'Use company email for official communications',
        'Keep administrator credentials secure'
      ]
    }
  },
  {
    id: 'returns-submission',
    title: 'Returns Submission Guide',
    description: 'Comprehensive guide to submitting monthly employee contribution returns with validation and troubleshooting',
    category: 'monthly-operations',
    difficulty: 'Intermediate',
    duration: '40 min',
    icon: '📤',
    content: {
      overview: 'Employers must submit monthly returns by the 15th of the following month. Returns must be submitted before payments can be processed.',
      sections: [
        {
          title: 'Method 1: CSV Upload (Recommended)',
          content: [
            'Ideal for organizations with numerous staff members',
            'Required fields: Account Number, Year, Month, Employee SSN/NRC, Names, DOB, Gross Pay',
            'Employee and employer contributions (5% each) calculated automatically',
            'Access iCare portal → Returns section → CSV Upload',
            'Validate file, address errors, then submit',
            'System generates tracking reference number'
          ]
        },
        {
          title: 'Method 2: Manual Entry',
          content: [
            'Suitable for smaller employers',
            'Directly input individual employee information',
            'Enter SSN/NRC, personal details, gross wages',
            'Specify the reporting period'
          ]
        },
        {
          title: 'Method 3: Contributions Without Returns',
          content: [
            'Addresses reconciliation when payments were made without documentation',
            'Resolves unposted or unbalanced return scenarios'
          ]
        },
        {
          title: 'Common Issues',
          content: [
            'Date formatting problems (use DD/MM/YYYY)',
            'Incomplete employee information',
            'Invalid NRC entries',
            'Calculation discrepancies',
            'Duplicate records'
          ]
        }
      ],
      tips: [
        'Always use the current year\'s template from NAPSA',
        'The 2025 template is available for download',
        'Save tracking numbers for all submissions'
      ],
      warnings: [
        'Late submission attracts 25% penalty plus 2% monthly interest',
        'Non-submission may result in criminal prosecution'
      ]
    }
  },
  {
    id: 'return-types',
    title: 'Return Types Guide',
    description: 'Detailed explanation of Monthly, NIL, Top-up, and Correction returns with legal implications and penalties',
    category: 'monthly-operations',
    difficulty: 'Intermediate',
    duration: '25 min',
    icon: '📊',
    content: {
      overview: 'All return types must be submitted by the 15th of the following month, regardless of type. Understanding each type ensures proper compliance.',
      sections: [
        {
          title: 'Monthly Returns (Standard)',
          content: [
            'For employers with active employees who earned wages',
            'Required data: Employee ID (NRC, SSN), Gross wages, 5% employee contribution, 5% employer contribution',
            'Submission options: CSV upload (recommended), manual entry, or API integration'
          ]
        },
        {
          title: 'NIL Returns (Zero Contributions)',
          content: [
            'For months with no employee wages or contributions',
            'Scenarios: No employees worked, business temporarily closed, seasonal off-season, new business not yet operational',
            'CRITICAL: NIL returns are NOT optional — failure to submit is non-compliance and attracts K500 penalty',
            'Process: Select "NIL Return" option, confirm month/year, provide reason (optional), submit by deadline'
          ]
        },
        {
          title: 'Top-up Returns (Additional)',
          content: [
            'For supplementary contributions beyond monthly requirements',
            'Situations: Missed employees, salary adjustments/bonuses, calculation errors, voluntary additions, court-ordered adjustments',
            'Process: Identify period, calculate additional amounts, reference original return, provide explanation'
          ]
        },
        {
          title: 'Correction Returns',
          content: [
            'For fixing errors in previously submitted returns',
            'Error types: Name/NRC/SSN mistakes, incorrect salary amounts, wrong contribution percentages, duplicates, period misallocations',
            'Process: Identify error, document required fix, reference original return, explain each correction, submit with documentation'
          ]
        }
      ],
      warnings: [
        'Late Monthly returns: 25% of contributions + 2% monthly interest',
        'Late NIL returns: K500 fixed penalty',
        'Non-submission: Criminal prosecution under NAPSA Act',
        'False information carries criminal charges'
      ]
    }
  },
  {
    id: 'return-tracking',
    title: 'Return Tracking Guide',
    description: 'Monitor submission status, understand error codes, and resolve common return processing issues',
    category: 'monthly-operations',
    difficulty: 'Beginner',
    duration: '20 min',
    icon: '🔍',
    content: {
      overview: 'Track your return submissions and understand status codes to ensure timely processing and resolve issues quickly.',
      sections: [
        {
          title: 'Return Status Codes',
          content: [
            'Submitted/Pending Review — Awaiting NAPSA review (2-3 business days)',
            'Under Review/In Progress — Active staff assessment (1-2 additional days)',
            'Approved/Pending Payment — Payment required within 30 days',
            'Query Raised/Action Required — NAPSA seeking clarification (respond within 5 days)',
            'Rejected/Errors Found — Resubmission required due to data problems',
            'Payment Received/Completed — Final status, maintain records'
          ]
        },
        {
          title: 'Common Error Codes',
          content: [
            'E001: Invalid NRC formatting',
            'E002: Duplicate employee entries',
            'E003: Calculation errors',
            'E004: Missing required fields',
            'E005: File format issues',
            'E006: Incorrect date formatting',
            'E007: Unregistered employees',
            'E008: Previously submitted periods'
          ]
        },
        {
          title: 'Tracking Methods',
          content: [
            'Reference number search — Enter your submission reference',
            'Date range filtering — Filter by submission dates',
            'Employer dashboard overview — Monitor all submission history'
          ]
        }
      ],
      tips: [
        'Check status regularly, especially near deadlines',
        'Respond to queries within 5 business days',
        'Keep records of all reference numbers'
      ]
    }
  },
  {
    id: 'online-payments',
    title: 'Online Payments Guide',
    description: 'Complete guide to making NAPSA payments using mobile money, bank transfers, and NPIN system',
    category: 'payments',
    difficulty: 'Beginner',
    duration: '15 min',
    icon: '💳',
    content: {
      overview: 'Returns must be submitted and approved before payments can be processed. You cannot make payments for periods without approved returns.',
      sections: [
        {
          title: 'Mobile Money (Recommended)',
          content: [
            'Supports MTN Mobile Money, Airtel Money, and Zamtel Kwacha',
            'Processing: Instant (1-2 minutes)',
            'Requires active account with sufficient funds',
            'Phone number must be registered under company name'
          ]
        },
        {
          title: 'Bank Transfer',
          content: [
            'Available through: Zanaco, FNB, Standard Chartered, Barclays, Access Bank, Indo Zambia, Atlas Mara',
            'Requires direct debit mandate registration',
            'Processing: 2-4 hours'
          ]
        },
        {
          title: 'NPIN System',
          content: [
            'National Payment Identification Number — Zambia\'s national payment system',
            'Provides secure, unified payment processing across all financial institutions',
            'Processing: Instant',
            'Offers reduced transaction costs and enhanced multi-factor authentication'
          ]
        },
        {
          title: 'Security Features',
          content: [
            '256-bit SSL encryption for all transactions',
            'Two-factor SMS authentication',
            'Real-time fraud detection',
            'PCI compliance standards'
          ]
        }
      ],
      tips: [
        'Verify sufficient funds before initiating payment',
        'Keep payment receipts for your records',
        'All methods provide SMS and email receipts'
      ]
    }
  },
  {
    id: 'payment-methods',
    title: 'Payment Methods & NPIN Guide',
    description: 'Detailed breakdown of all payment methods with setup instructions, limits, and troubleshooting',
    category: 'payments',
    difficulty: 'Intermediate',
    duration: '30 min',
    icon: '🏦',
    content: {
      overview: 'NAPSA offers three payment methods, each with unique characteristics. Choose based on your transaction size and urgency.',
      sections: [
        {
          title: 'Mobile Money',
          content: [
            'Processing: Instant',
            'Fees: 1-2% of transaction amount',
            'Daily Limits: K5,000 - K20,000',
            'Availability: 24/7',
            'Setup: Log into iCare → Select mobile provider → Enter payment details → Confirm via USSD'
          ]
        },
        {
          title: 'Bank Transfer',
          content: [
            'Processing: 1-2 business days',
            'Fees: 0.5-1% of amount',
            'Daily Limits: K100,000+',
            'Availability: Banking hours only',
            'Setup: Link and verify bank account → Authorize via bank\'s secure portal'
          ]
        },
        {
          title: 'NPIN System (Recommended)',
          content: [
            'Processing: Instant',
            'Fees: 0.1-0.5% of amount (lowest)',
            'Daily Limits: K50,000+',
            'Availability: 24/7',
            'Registration: Visit NAPSA office with NRC and employment docs → Receive credentials → Link in iCare'
          ]
        }
      ],
      warnings: [
        'Never share your NPIN number or PIN with anyone',
        'Change PINs every 3-6 months',
        'Report compromised credentials immediately'
      ],
      tips: [
        'NPIN offers lowest fees and fastest processing',
        'Use bank transfer for large transactions over K50,000',
        'Mobile money is convenient for smaller, urgent payments'
      ]
    }
  },
  {
    id: 'link-employer',
    title: 'Link Existing Employer Account',
    description: 'Two-method process for linking existing employer accounts to new iCare profiles with verification steps',
    category: 'account',
    difficulty: 'Advanced',
    duration: '35 min',
    icon: '🔗',
    content: {
      overview: 'This guide enables employers with existing NAPSA numbers to access the new iCare system through two distinct linking methods.',
      sections: [
        {
          title: 'Method 1: Account Number Linking',
          content: [
            'For employers who have never used eNAPSA online services but have an employer number',
            'Requirements: NAPSA employer number and company phone number',
            'Steps: Access icare.napsa.co.zm → Register → Answer "No" to eNAPSA user question',
            'Choose "Link existing employer account"',
            'Enter employer account number and company phone',
            'Receive and enter 6-digit OTP code'
          ]
        },
        {
          title: 'Method 2: Email Address Linking',
          content: [
            'For employers previously registered for eNAPSA online services',
            'Requirements: Email address from original eNAPSA registration',
            'Steps: Visit icare.napsa.co.zm → Register → Answer "Yes" to eNAPSA user question',
            'Provide original eNAPSA email address',
            'Verify through email link and OTP',
            'System automatically identifies employer account'
          ]
        },
        {
          title: 'Post-Linking Profile Completion',
          content: [
            'Complete 7-step setup: Company details, addresses, contact information',
            'Add proprietor details and upload documents',
            'Set up administrator credentials',
            'Review and submit for final approval',
            'Expected approval: 2-3 business days'
          ]
        }
      ],
      tips: [
        'Use the same phone/email registered with NAPSA',
        'Have your employer number ready before starting',
        'Complete profile setup immediately after linking'
      ]
    }
  },
  {
    id: 'compliance-certificate',
    title: 'Compliance Certificate Guide',
    description: 'Complete guide to obtaining NAPSA compliance certificates including Standard and Enhanced types',
    category: 'compliance',
    difficulty: 'Intermediate',
    duration: '30 min',
    icon: '📜',
    content: {
      overview: 'A NAPSA Compliance Certificate confirms an employer\'s good standing, required for business licenses, tenders, and contracts.',
      sections: [
        {
          title: 'Standard Compliance Certificate',
          content: [
            'Basic certification for current compliance status',
            'Validity: 3 months',
            'Cost: Free (first annual copy); K100 for additional copies',
            'Processing: Instant to 2 business days',
            'Requirements: Current returns, paid contributions, no outstanding penalties, updated KYC'
          ]
        },
        {
          title: 'Enhanced Compliance Certificate',
          content: [
            'Detailed certification with historical compliance record',
            'Validity: 6 months',
            'Cost: K250',
            'Processing: 3-5 business days',
            'Features: 3-year compliance history, registration details, payment history, QR code verification'
          ]
        },
        {
          title: 'Application Process',
          content: [
            'Step 1: Log into NAPSA iCare, check compliance report',
            'Step 2: Resolve any issues — submit missing returns, pay arrears, update records',
            'Step 3: Apply — Select certificate type, specify intended use',
            'Step 4: Pay fees (if applicable)',
            'Step 5: Download from "My Certificates" section'
          ]
        },
        {
          title: 'Maintenance Requirements',
          content: [
            'Monthly submission by 10th',
            'Contribution processing by 25th',
            'Regular compliance monitoring',
            'Immediate NAPSA notification of issues',
            'Document retention for all submissions'
          ]
        }
      ],
      warnings: [
        'Certificates become INVALID immediately if compliance status changes, even if not expired',
        'New employers must complete registration and submit initial returns first'
      ]
    }
  },
  {
    id: 'penalty-waiver',
    title: 'Penalty Waiver Guide',
    description: 'Complete guide to applying for penalty waivers including General vs Special waiver processes and approval criteria',
    category: 'compliance',
    difficulty: 'Advanced',
    duration: '60 min',
    icon: '⚖️',
    content: {
      overview: 'NAPSA offers a formal application process for forgiveness of penalties imposed for late submissions, non-compliance, or other violations.',
      sections: [
        {
          title: 'General Waiver (Automated)',
          content: [
            'For first-time offenders with minor compliance issues',
            'Eligibility: Penalties under K5,000, late submissions not exceeding 60 days, no previous waivers in 2 years',
            'Processing: 5-10 business days',
            'Success rate: 85-95%',
            'Required: Application form PW-001, penalty notice, explanation letter, compliance certificate, bank statement'
          ]
        },
        {
          title: 'Special Waiver (Manual Review)',
          content: [
            'For complex cases requiring detailed examination',
            'Covers: Penalties over K5,000, multiple instances, force majeure, business hardship',
            'Processing: 15-30 business days',
            'Success rate: 40-60%',
            'Required: Extended form PW-002, detailed justification, supporting evidence, financial statements, remedial action plan'
          ]
        },
        {
          title: 'Application Process',
          content: [
            'Step 1: Review penalties in NAPSA iCare account',
            'Step 2: Determine waiver type based on criteria',
            'Step 3: Prepare and scan all documentation',
            'Step 4: Submit application through portal',
            'Step 5: Track status using reference number'
          ]
        }
      ],
      warnings: [
        'Penalty waiver applications do NOT suspend penalty obligations',
        'You must continue paying while applications process',
        'Appeals available within 30 days of rejection'
      ],
      tips: [
        'Apply as soon as you identify eligibility',
        'Provide comprehensive documentation',
        'Include a remedial action plan showing prevention steps'
      ]
    }
  }
];

const CATEGORIES = [
  { id: 'all', label: 'All Guides', icon: '📚' },
  { id: 'getting-started', label: 'Getting Started', icon: '🚀' },
  { id: 'monthly-operations', label: 'Monthly Operations', icon: '📅' },
  { id: 'payments', label: 'Payments & Finance', icon: '💰' },
  { id: 'account', label: 'Account Management', icon: '⚙️' },
  { id: 'compliance', label: 'Compliance', icon: '✅' },
];

export default function NapsaGuide() {
  const [selectedCategory, setSelectedCategory] = useState<GuideCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGuide, setSelectedGuide] = useState<Guide | null>(null);

  // Filter guides
  const filteredGuides = GUIDES.filter(guide => {
    const matchesCategory = selectedCategory === 'all' || guide.category === selectedCategory;
    const matchesSearch = searchQuery === '' ||
      guide.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      guide.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Get difficulty color
  const getDifficultyColor = (difficulty: DifficultyLevel) => {
    switch (difficulty) {
      case 'Beginner': return 'bg-green-100 text-green-700';
      case 'Intermediate': return 'bg-yellow-100 text-yellow-700';
      case 'Advanced': return 'bg-red-100 text-red-700';
    }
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
              <a href="#guides" className="text-white hover:text-blue-200 transition px-3 py-2 text-sm font-medium">
                Guides
              </a>
              <a href="#categories" className="text-white hover:text-blue-200 transition px-3 py-2 text-sm font-medium">
                Categories
              </a>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-[#206bc4] to-[#1d60b0] rounded-xl shadow-lg p-8 mb-8 text-white">
          <h1 className="text-2xl md:text-3xl font-bold mb-2">
            NAPSA iCare Complete Guide Hub
          </h1>
          <p className="text-blue-100 mb-6">
            Comprehensive guides for navigating the NAPSA iCare system — from registration to compliance certificates.
          </p>

          {/* Search */}
          <div className="relative max-w-xl">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search guides..."
              className="w-full pl-10 pr-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-blue-200 focus:outline-none focus:ring-2 focus:ring-white/50"
            />
            <svg className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-blue-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          {/* Stats */}
          <div className="flex flex-wrap gap-6 mt-6">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold">{GUIDES.length}</span>
              <span className="text-blue-200">Total Guides</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold">{CATEGORIES.length - 1}</span>
              <span className="text-blue-200">Categories</span>
            </div>
          </div>
        </div>

        {/* Categories */}
        <div id="categories" className="flex flex-wrap gap-2 mb-6">
          {CATEGORIES.map(category => (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(category.id as GuideCategory)}
              className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 ${
                selectedCategory === category.id
                  ? 'bg-[#206bc4] text-white shadow-md'
                  : 'bg-white text-gray-700 hover:bg-gray-50 shadow'
              }`}
            >
              <span>{category.icon}</span>
              <span>{category.label}</span>
            </button>
          ))}
        </div>

        {/* Guides Grid */}
        <div id="guides" className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredGuides.map(guide => (
            <div
              key={guide.id}
              onClick={() => setSelectedGuide(guide)}
              className="bg-white rounded-xl shadow-lg p-6 cursor-pointer hover:shadow-xl transition-all duration-200 hover:-translate-y-1"
            >
              <div className="flex items-start justify-between mb-4">
                <span className="text-3xl">{guide.icon}</span>
                <span className={`px-2 py-1 rounded text-xs font-medium ${getDifficultyColor(guide.difficulty)}`}>
                  {guide.difficulty}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">{guide.title}</h3>
              <p className="text-gray-600 text-sm mb-4 line-clamp-2">{guide.description}</p>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {guide.duration}
                </span>
                <span className="text-[#206bc4] font-medium flex items-center gap-1">
                  Read Guide
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </div>
            </div>
          ))}
        </div>

        {filteredGuides.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500">No guides found matching your search.</p>
          </div>
        )}

        {/* Footer */}
        <footer className="mt-12 text-center text-gray-500 text-sm">
          <p>NAPSA iCare Guide Hub · Zambia National Pension Scheme Authority</p>
          <p className="mt-1">Support: 0211-228-777 | support@napsa.co.zm</p>
        </footer>
      </div>

      {/* Guide Detail Modal */}
      {selectedGuide && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full my-8">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#206bc4] to-[#1d60b0] p-6 rounded-t-xl">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <span className="text-4xl">{selectedGuide.icon}</span>
                  <div>
                    <h2 className="text-xl font-bold text-white">{selectedGuide.title}</h2>
                    <div className="flex items-center gap-3 mt-2">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getDifficultyColor(selectedGuide.difficulty)}`}>
                        {selectedGuide.difficulty}
                      </span>
                      <span className="text-blue-200 text-sm flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {selectedGuide.duration}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedGuide(null)}
                  className="text-white/80 hover:text-white transition p-1"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 max-h-[70vh] overflow-y-auto">
              {/* Overview */}
              <div className="mb-6">
                <p className="text-gray-700 leading-relaxed">{selectedGuide.content.overview}</p>
              </div>

              {/* Sections */}
              {selectedGuide.content.sections.map((section, index) => (
                <div key={index} className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                    <span className="w-6 h-6 bg-[#206bc4] text-white rounded-full flex items-center justify-center text-sm">
                      {index + 1}
                    </span>
                    {section.title}
                  </h3>
                  <ul className="space-y-2">
                    {section.content.map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-gray-600">
                        <span className="w-1.5 h-1.5 bg-[#206bc4] rounded-full mt-2 flex-shrink-0"></span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              {/* Tips */}
              {selectedGuide.content.tips && (
                <div className="mb-6 p-4 bg-green-50 rounded-lg border border-green-200">
                  <h4 className="font-semibold text-green-800 mb-2 flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Tips
                  </h4>
                  <ul className="space-y-1">
                    {selectedGuide.content.tips.map((tip, i) => (
                      <li key={i} className="text-green-700 text-sm flex items-start gap-2">
                        <span>•</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Warnings */}
              {selectedGuide.content.warnings && (
                <div className="mb-6 p-4 bg-red-50 rounded-lg border border-red-200">
                  <h4 className="font-semibold text-red-800 mb-2 flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    Important Warnings
                  </h4>
                  <ul className="space-y-1">
                    {selectedGuide.content.warnings.map((warning, i) => (
                      <li key={i} className="text-red-700 text-sm flex items-start gap-2">
                        <span>⚠️</span>
                        <span>{warning}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="border-t p-4 flex justify-end gap-3">
              <button
                onClick={() => setSelectedGuide(null)}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

# Requirements Document

## Introduction
This document outlines the requirements for fixing the admin dashboard issues in the microfinance system. The primary focus is on resolving broken links, connecting mock UI components to real backend APIs, and ensuring proper financial data flow. The admin dashboard currently has several critical issues including missing pages, hardcoded data, and disconnected API integrations that need to be addressed to provide accurate financial management capabilities.

## Requirements

### Requirement 1: Missing Profit-Loss Page
**User Story:** 1. As an administrator, I need to access a profit-loss page so that I can view financial performance and make informed decisions.

**Description:** The system currently returns a 404 error for the `/admin/finance/profit-loss` page. This page is essential for administrators to view financial performance and make informed decisions.

#### Acceptance Criteria
- AC1.1: Page accessible at `/admin/finance/profit-loss`
- AC1.2: Displays profit-loss statement for selected period (daily, weekly, monthly, quarterly, yearly)
- AC1.3: Shows revenue breakdown by category (interest income, document charges, penalties)
- AC1.4: Shows expense breakdown by category (salaries, rent, utilities, etc.)
- AC1.5: Calculates net profit/loss (Revenue - Expenses)
- AC1.6: Provides date range selector
- AC1.7: Export functionality (PDF, Excel)
- AC1.8: Comparison with previous period

### Requirement 2: Income Page API Integration
**User Story:** 2. As an administrator, I need real income data on the income page so that I can accurately track revenue and make financial decisions.

**Description:** The income page currently displays hardcoded data instead of fetching real income data from the backend API.

#### Acceptance Criteria
- AC2.1: Fetches real income data from backend API (no mock/hardcoded data)
- AC2.2: Displays loading state during data fetch with clear indicator
- AC2.3: Shows empty state when no data is available (no error)
- AC2.4: Shows error state if API fails with retry option
- AC2.5: Supports filtering by date range
- AC2.6: Supports filtering by income category
- AC2.7: Real-time data updates when new income is recorded
- AC2.8: Pagination for large datasets with clear page navigation

### Requirement 3: Transactions Page API Integration
**User Story:** 3. As an administrator, I need real transaction data on the transactions page so that I can monitor all financial activities and maintain accurate records.

**Description:** The transactions page displays hardcoded transaction data instead of connecting to the real transaction API.

#### Acceptance Criteria
- AC3.1: Fetches real transaction data from backend (no mock/hardcoded data)
- AC3.2: Displayed transaction count must exactly match actual count when API data is available
- AC3.3: Shows transaction types (Principal Recovery, Interest Collection, Loan Disbursement, Salary Payment, etc.)
- AC3.4: Displays debit/credit amounts correctly with proper accounting formatting
- AC3.5: Supports filtering by transaction type with clear filter indicators
- AC3.6: Supports filtering by date range with date picker
- AC3.7: Shows transaction status (Posted, Pending, Failed) with visual indicators
- AC3.8: Links to related documents/receipts when available

### Requirement 4: Expenses Page API Integration
**User Story:** 4. As an administrator, I need to submit expenses through a form that connects to the real API so that expenses are properly recorded in the system.

**Description:** The expenses form submits locally and shows success messages without actually calling the `/api/expenses` endpoint.

#### Acceptance Criteria
- AC4.1: Form submits to `/api/expenses` POST endpoint
- AC4.2: Validates required fields before submission
- AC4.3: Shows success/error messages from API response
- AC4.4: Fetches existing expenses from `/api/expenses` GET endpoint
- AC4.5: Supports expense approval workflow
- AC4.6: Automatic expense ID generation
- AC4.7: Updates cashbook/bankbook on successful expense posting

### Requirement 5: Cashbook & Loan-Financials Real Data
**User Story:** 5. As an administrator, I need real financial data on cashbook and loan-financials pages so that I can accurately assess the organization's financial position.

**Description:** Cashbook and loan-financials pages currently display static demo numbers instead of real financial data.

#### Acceptance Criteria
- AC5.1: Fetches cashbook data from finance API
- AC5.2: Shows opening balance, receipts, payments, closing balance
- AC5.3: Displays loan portfolio financials (total disbursed, recovered, outstanding)
- AC5.4: Calculates interest accruals
- AC5.5: Shows arrears amounts
- AC5.6: Real-time updates when transactions occur

### Requirement 6: Bank Accounts Complete Integration
**User Story:** 6. As an administrator, I need complete bank account information and functionality so that I can manage organizational funds effectively.

**Description:** The bank accounts page is partially wired but needs complete API integration and functionality.

#### Acceptance Criteria
- AC6.1: Fetches bank accounts from API
- AC6.2: Shows account balances
- AC6.3: Displays recent transactions per account
- AC6.4: Supports bank reconciliation
- AC6.5: Shows account status (Active, Inactive, Closed)
- AC6.6: Bank transfer functionality

## Glossary

- **Profit-Loss**: Financial statement showing revenue minus expenses over a specific period
- **Cashbook**: Record of cash receipts and payments, showing opening balance, transactions, and closing balance
- **Arrears**: Overdue loan payments that are past their due date
- **Principal Recovery**: Repayment of the original loan amount (not including interest)
- **Interest Collection**: Collection of interest charges on outstanding loans
- **Loan Disbursement**: Release of loan funds to a customer after approval
- **Bank Reconciliation**: Process of matching bank statement records with internal accounting records
- **API Integration**: Connecting frontend user interface to backend data services through application programming interfaces
- **Hardcoded Data**: Static data embedded directly in code rather than fetched from a database or API
- **Mock Data**: Simulated data used for testing and development before real data is available
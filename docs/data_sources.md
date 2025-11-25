# Data Sources

This document outlines the various government data sources integrated (or planned) for the dashboard.

## 1. APS Gazette (Job Vacancies)

- **Source**: [APSJobs.gov.au](https://www.apsjobs.gov.au/s/all-gazette-issues)
- **Format**: PDF (Weekly Gazette - Vacancy Notices)
- **Frequency**: Weekly (Thursdays)
- **Data Points**:
  - Agency Name
  - Job Title
  - Classification (APS Level, EL, SES)
  - Salary Range
  - Location
  - Job Description
  - Closing Date
  - Contact Details

### Integration Status
- [x] Scraper (Link Extraction)
- [x] Downloader (PDF Fetching)
- [x] Parser (Text Extraction & Pattern Matching)
- [x] Database Storage

## 2. AusTender (Contracts)

- **Source**: [tenders.gov.au](https://www.tenders.gov.au/)
- **Format**: HTML / XML / CSV exports
- **Frequency**: Daily updates
- **Data Points**:
  - CN ID (Contract Notice ID)
  - Agency
  - Supplier Name & ABN
  - Category (UNSPSC)
  - Contract Value (AUD)
  - Start/End Dates
  - Description

### Integration Status
- [ ] Scraper
- [ ] Parser
- [ ] Database Storage

## 3. Government Spending

- **Source**: Various (Budget.gov.au, Transparency Portal)
- **Format**: PDF, Excel, HTML
- **Data Points**:
  - Portfolio/Agency
  - Program Name
  - Budgeted Amount
  - Actual Spend

### Integration Status
- [ ] Scraper
- [ ] Parser
- [ ] Database Storage

## 4. Agency Annual Reports

- **Source**: [Transparency.gov.au](https://www.transparency.gov.au/)
- **Format**: HTML, PDF
- **Frequency**: Annually (October)
- **Data Points**:
  - Key Performance Indicators
  - Staffing Numbers
  - Financial Statements
  - Strategic Priorities

### Integration Status
- [ ] Scraper
- [ ] Parser
- [ ] Database Storage

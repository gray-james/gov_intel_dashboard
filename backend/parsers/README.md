# Backend Parsers

This directory contains logic to extract structured data from raw files (PDFs, HTML).

## Scripts

### `batch_process_pdfs.js`
The main entry point for processing gazette PDFs. It iterates through downloaded PDFs, extracts text, and parses vacancies.
- **Input**: `data/raw/gazettes/*.pdf`
- **Output**: `data/processed/vacancies_database.json`
- **Usage**: `npm run parse:batch`

### `pdf_extractor.js`
Low-level utility to extract raw text from a single PDF using `pdf2json`.
- **Usage**: `npm run parse:pdf`

### `vacancy_parser.js`
Contains the regex logic and rules for identifying vacancy fields (Agency, Salary, etc.) within the raw text.

### `test_parser.js`
Utility to test the parser logic against sample text strings without processing a full PDF.
- **Usage**: `npm run parse:test`

# Government Intelligence Dashboard

A comprehensive intelligence platform that aggregates, analyzes, and visualizes Australian government data to provide actionable insights.

## 🎯 Vision

To create a unified dashboard that democratizes access to government operations data, enabling researchers, businesses, and the public to understand:
- **Talent Demand**: Who is hiring, for what roles, and where? (APS Gazette)
- **Procurement**: What is the government buying and from whom? (AusTender)
- **Spending**: How are public funds being utilized? (Spending Data)
- **Strategic Direction**: What are agencies prioritizing? (Annual Reports)

## 🚀 Features

### Current Capabilities
- **APS Vacancy Scraper**: Automated extraction of job vacancies from weekly PDF gazettes.
- **Data Parsing**: Intelligent pattern matching to extract structured data (salary, location, agency, etc.).
- **SQLite Database**: Queryable local database of all government vacancies.
- **CSV Export**: Tools to export data for external analysis.

### Roadmap
- **Interactive Dashboard**: React-based web interface for data exploration.
- **AusTender Integration**: Scrapers for government contract data.
- **Spending Analysis**: Visualization of government spending trends.
- **Advanced Search**: Filter by agency, salary, location, and keywords.
- **Trend Analysis**: Visualizations of hiring and spending trends over time.

## 📂 Project Structure

```
gov_intel_dashboard/
├── backend/               # Data pipeline & API
│   ├── scrapers/          # Scripts to fetch data from sources
│   ├── parsers/           # Logic to extract structured data
│   └── database/          # Database management & schema
├── frontend/              # React Dashboard (Coming Soon)
├── data/                  # Data storage (Gitignored)
│   ├── raw/               # Original downloaded files (PDFs, etc.)
│   └── processed/         # Structured data (DB, JSON, CSV)
├── docs/                  # Detailed documentation
└── scripts/               # Utility scripts
```

## 🛠️ Quick Start

### Prerequisites
- Node.js (v14+)
- npm

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/gov-intel-dashboard.git
   cd gov-intel-dashboard
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Running the Data Pipeline

1. **Scrape Gazette Links**:
   ```bash
   npm run scrape:gazette
   ```

2. **Download Weekly PDFs**:
   ```bash
   npm run download:weekly
   ```

3. **Process PDFs & Extract Vacancies**:
   ```bash
   # Process all downloaded PDFs
   npm run parse:batch
   ```

4. **Create/Update Database**:
   ```bash
   # Note: This step is currently manual, script update pending to use new paths
   node backend/database/create_database.js ../../data/processed/vacancies_database.json ../../data/processed/vacancies.db
   ```

## 🤝 Contributing

We welcome contributors! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for details on how to get started.

## 📚 Documentation

- [Data Sources](docs/data_sources.md): Details on where data comes from and how it's structured.
- [Architecture](docs/architecture.md): System design and technology stack.
- [Backend Scrapers](backend/scrapers/README.md): Guide to scraping scripts.
- [Backend Parsers](backend/parsers/README.md): Guide to parsing logic.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

# System Architecture

## Overview

The Government Intelligence Dashboard follows a decoupled architecture, separating data collection (Backend) from data presentation (Frontend).

```mermaid
graph TD
    subgraph "Data Sources"
        APS[APS Gazette (PDF)]
        Tender[AusTender (Web)]
        Report[Annual Reports (HTML/PDF)]
    end

    subgraph "Backend (Node.js)"
        Scraper[Scrapers]
        Parser[Parsers]
        DB_Script[Database Scripts]
    end

    subgraph "Data Layer"
        Raw[Raw Files (PDF/HTML)]
        Processed[Processed Data (JSON)]
        SQLite[(SQLite Database)]
    end

    subgraph "Frontend (React)"
        API[API Layer (Future)]
        UI[Dashboard UI]
        Viz[Visualizations]
    end

    APS --> Scraper
    Tender --> Scraper
    Report --> Scraper
    
    Scraper --> Raw
    Raw --> Parser
    Parser --> Processed
    Processed --> DB_Script
    DB_Script --> SQLite
    
    SQLite --> API
    API --> UI
    UI --> Viz
```

## Components

### 1. Backend (Data Pipeline)

Located in `backend/`.
- **Scrapers**: Puppeteer scripts to navigate government websites and download raw data.
- **Parsers**: `pdf2json` and regex-based logic to extract structured data from raw files.
- **Database**: SQLite3 for efficient, serverless local storage.

### 2. Data Storage

Located in `data/`.
- **Raw**: Stores original artifacts (PDFs) for auditability and re-parsing.
- **Processed**: Intermediate JSON files and the final SQLite database.
- **Note**: This directory is gitignored to keep the repo light.

### 3. Frontend (Dashboard)

Located in `frontend/`.
- **Framework**: React (Vite)
- **Styling**: CSS Modules / Tailwind (TBD)
- **Visualization**: Recharts / D3.js
- **Deployment**: Static site hosting (Netlify/Vercel) or Containerized (Docker).

## Data Flow

1. **Ingestion**: Scheduled scripts run weekly to fetch new gazettes and daily for tenders.
2. **Processing**: Parsers normalize data into a standard schema.
3. **Storage**: Data is inserted into the SQLite database.
4. **Presentation**: The frontend queries the database (via API or direct load for static builds) to display insights.

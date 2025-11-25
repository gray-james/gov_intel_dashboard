# Contributing to Government Intelligence Dashboard

Thank you for your interest in contributing! We are building a tool to bring transparency to government operations.

## 🛠 Development Setup

1. **Fork and Clone**
   ```bash
   git clone https://github.com/YOUR_USERNAME/gov-intel-dashboard.git
   cd gov-intel-dashboard
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Directory Structure**
   - `backend/`: Node.js scripts for scraping and parsing.
   - `frontend/`: React application (under development).
   - `data/`: Local data storage (ignored by git).

## 💻 Workflow

1. **Create a Branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```

2. **Make Changes**
   - Follow the existing code style.
   - Add comments for complex logic.
   - Ensure scripts handle errors gracefully.

3. **Test Your Changes**
   - Run relevant scripts to ensure they work.
   - If adding a parser, verify it against sample data.

4. **Commit and Push**
   ```bash
   git commit -m "feat: Add AusTender scraper"
   git push origin feature/amazing-feature
   ```

5. **Open a Pull Request**
   - Describe your changes clearly.
   - Link to any relevant issues.

## 🧩 Key Areas for Contribution

### 1. Data Scrapers (`backend/scrapers/`)
We need scrapers for:
- **AusTender**: Contract notices and standing offer notices.
- **Transparency Portal**: Agency annual reports.
- **Budget.gov.au**: Budget papers and spending data.

### 2. Data Parsers (`backend/parsers/`)
- Improve regex patterns for PDF extraction.
- Add parsers for new data formats (XML, JSON, HTML).

### 3. Frontend Dashboard (`frontend/`)
- Build React components for data visualization.
- Implement search and filtering logic.
- Design responsive layouts.

## 📝 Code Style

- Use **JavaScript (ES6+)**.
- Use **Async/Await** for asynchronous operations.
- Add **JSDoc** comments to functions.
- Keep functions small and focused.

## 🐛 Reporting Issues

Please use the GitHub Issues tab to report bugs or suggest features. Include:
- Steps to reproduce.
- Expected vs. actual behavior.
- Screenshots if applicable.

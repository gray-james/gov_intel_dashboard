const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

/**
 * Export vacancies from SQLite database to CSV
 */

/**
 * Escape CSV field - handle quotes and commas
 */
function escapeCsvField(field) {
    if (field === null || field === undefined) {
        return '';
    }

    const str = String(field);

    // If field contains comma, quote, or newline, wrap in quotes and escape quotes
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
    }

    return str;
}

/**
 * Export database to CSV
 */
function exportToCSV(dbPath, outputPath, includeFullText = false) {
    return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READONLY, (err) => {
            if (err) {
                reject(err);
                return;
            }
        });

        // Define columns to export
        const columns = [
            'vacancy_number',
            'agency',
            'job_title',
            'job_type',
            'location',
            'salary_range',
            'salary_min',
            'salary_max',
            'classification',
            'position_number',
            'closing_date',
            'office_arrangement',
            'office_arrangement_details',
            'job_description_url',
            'job_description',
            'agency_website',
            'duties',
            'eligibility',
            'notes',
            'contact_person',
            'contact_phone',
            'contact_email',
            'source_file',
            'extracted_date'
        ];

        if (includeFullText) {
            columns.push('full_vacancy_text');
        }

        const sql = `SELECT ${columns.join(', ')} FROM vacancies ORDER BY closing_date DESC, vacancy_number`;

        db.all(sql, (err, rows) => {
            if (err) {
                db.close();
                reject(err);
                return;
            }

            // Create CSV header
            const csvLines = [columns.join(',')];

            // Add data rows
            rows.forEach(row => {
                const values = columns.map(col => escapeCsvField(row[col]));
                csvLines.push(values.join(','));
            });

            const csv = csvLines.join('\n');

            fs.writeFileSync(outputPath, csv, 'utf-8');

            db.close();

            resolve({
                rows: rows.length,
                columns: columns.length,
                outputPath
            });
        });
    });
}

/**
 * Export summary statistics to CSV
 */
function exportSummaryCSV(dbPath, outputPath) {
    return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READONLY, (err) => {
            if (err) {
                reject(err);
                return;
            }
        });

        const sql = `
            SELECT 
                agency,
                classification,
                COUNT(*) as vacancy_count,
                AVG(salary_min) as avg_salary_min,
                AVG(salary_max) as avg_salary_max,
                MIN(closing_date) as earliest_closing,
                MAX(closing_date) as latest_closing
            FROM vacancies
            WHERE salary_min IS NOT NULL
            GROUP BY agency, classification
            ORDER BY agency, classification
        `;

        db.all(sql, (err, rows) => {
            if (err) {
                db.close();
                reject(err);
                return;
            }

            const columns = [
                'agency',
                'classification',
                'vacancy_count',
                'avg_salary_min',
                'avg_salary_max',
                'earliest_closing',
                'latest_closing'
            ];

            const csvLines = [columns.join(',')];

            rows.forEach(row => {
                const values = columns.map(col => {
                    if (col.startsWith('avg_')) {
                        return row[col] ? Math.round(row[col]) : '';
                    }
                    return escapeCsvField(row[col]);
                });
                csvLines.push(values.join(','));
            });

            const csv = csvLines.join('\n');
            fs.writeFileSync(outputPath, csv, 'utf-8');

            db.close();

            resolve({
                rows: rows.length,
                outputPath
            });
        });
    });
}

/**
 * Main execution
 */
async function main() {
    const args = process.argv.slice(2);

    if (args.length === 0) {
        console.log('Usage: node export_to_csv.js <db_file> [output_file] [--full-text] [--summary]');
        console.log('');
        console.log('Examples:');
        console.log('  node export_to_csv.js vacancies.db');
        console.log('  node export_to_csv.js vacancies.db vacancies_export.csv');
        console.log('  node export_to_csv.js vacancies.db vacancies_full.csv --full-text');
        console.log('  node export_to_csv.js vacancies.db summary.csv --summary');
        process.exit(1);
    }

    const dbPath = args[0];
    let outputPath = args[1] || 'vacancies_export.csv';
    const includeFullText = args.includes('--full-text');
    const summaryMode = args.includes('--summary');

    if (!fs.existsSync(dbPath)) {
        console.error(`❌ Database file not found: ${dbPath}`);
        process.exit(1);
    }

    console.log('\n📤 EXPORTING TO CSV');
    console.log('='.repeat(80));
    console.log(`Database: ${dbPath}`);
    console.log(`Output: ${outputPath}`);
    console.log(`Include Full Text: ${includeFullText}`);
    console.log(`Summary Mode: ${summaryMode}`);

    try {
        let result;

        if (summaryMode) {
            if (args[1] && !args[1].startsWith('--')) {
                outputPath = args[1];
            } else {
                outputPath = 'vacancies_summary.csv';
            }
            result = await exportSummaryCSV(dbPath, outputPath);
            console.log(`\n✅ Exported summary statistics: ${result.rows} rows`);
        } else {
            result = await exportToCSV(dbPath, outputPath, includeFullText);
            console.log(`\n✅ Exported ${result.rows} vacancies to CSV`);
            console.log(`   Columns: ${result.columns}`);
        }

        console.log(`   File: ${result.outputPath}`);

        const stats = fs.statSync(result.outputPath);
        console.log(`   Size: ${(stats.size / 1024).toFixed(2)} KB\n`);

    } catch (error) {
        console.error(`\n❌ Export failed: ${error.message}`);
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = {
    exportToCSV,
    exportSummaryCSV
};

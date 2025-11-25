const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

/**
 * SQLite Database Creation and Data Import
 * Creates database schema and imports vacancy data from JSON
 */

const DB_SCHEMA = `
CREATE TABLE IF NOT EXISTS vacancies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vacancy_number TEXT UNIQUE NOT NULL,
  agency TEXT,
  division TEXT,
  closing_date DATE,
  job_title TEXT,
  job_type TEXT,
  location TEXT,
  salary_range TEXT,
  salary_min INTEGER,
  salary_max INTEGER,
  classification TEXT,
  position_number TEXT,
  office_arrangement TEXT,
  office_arrangement_details TEXT,
  job_description_url TEXT,
  job_description TEXT,
  agency_website TEXT,
  duties TEXT,
  eligibility TEXT,
  notes TEXT,
  contact_person TEXT,
  contact_phone TEXT,
  contact_email TEXT,
  source_file TEXT,
  extracted_date DATE,
  full_vacancy_text TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_agency ON vacancies(agency);
CREATE INDEX IF NOT EXISTS idx_closing_date ON vacancies(closing_date);
CREATE INDEX IF NOT EXISTS idx_classification ON vacancies(classification);
CREATE INDEX IF NOT EXISTS idx_location ON vacancies(location);
CREATE INDEX IF NOT EXISTS idx_salary_min ON vacancies(salary_min);
CREATE INDEX IF NOT EXISTS idx_salary_max ON vacancies(salary_max);
CREATE INDEX IF NOT EXISTS idx_job_type ON vacancies(job_type);
CREATE INDEX IF NOT EXISTS idx_vacancy_number ON vacancies(vacancy_number);
`;

/**
 * Create SQLite database with schema
 */
function createDatabase(dbPath) {
    return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(dbPath, (err) => {
            if (err) {
                reject(err);
                return;
            }

            console.log(`✓ Connected to database: ${dbPath}`);

            // Execute schema
            db.exec(DB_SCHEMA, (err) => {
                if (err) {
                    reject(err);
                    return;
                }
                console.log('✓ Database schema created');
                resolve(db);
            });
        });
    });
}

/**
 * Insert a single vacancy record
 */
function insertVacancy(db, vacancy) {
    return new Promise((resolve, reject) => {
        const sql = `
            INSERT OR REPLACE INTO vacancies (
                vacancy_number, agency, division, closing_date, job_title,
                job_type, location, salary_range, salary_min, salary_max,
                classification, position_number, office_arrangement, office_arrangement_details,
                job_description_url, job_description, agency_website, duties,
                eligibility, notes, contact_person, contact_phone, contact_email,
                source_file, extracted_date, full_vacancy_text
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const params = [
            vacancy.vacancy_number,
            vacancy.agency,
            vacancy.division,
            vacancy.closing_date,
            vacancy.job_title,
            vacancy.job_type,
            vacancy.location,
            vacancy.salary_range,
            vacancy.salary_min,
            vacancy.salary_max,
            vacancy.classification,
            vacancy.position_number,
            vacancy.office_arrangement,
            vacancy.office_arrangement_details,
            vacancy.job_description_url,
            vacancy.job_description,
            vacancy.agency_website,
            vacancy.duties,
            vacancy.eligibility,
            vacancy.notes,
            vacancy.contact_person,
            vacancy.contact_phone,
            vacancy.contact_email,
            vacancy.source_file,
            vacancy.extracted_date,
            vacancy.full_vacancy_text
        ];

        db.run(sql, params, function (err) {
            if (err) {
                reject(err);
            } else {
                resolve(this.lastID);
            }
        });
    });
}

/**
 * Import vacancies from JSON file
 */
async function importFromJSON(db, jsonPath) {
    console.log(`\n📥 Importing vacancies from: ${jsonPath}`);

    const data = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));

    console.log(`Found ${data.length} vacancies to import`);

    let imported = 0;
    let errors = 0;

    // Begin transaction for performance
    await new Promise((resolve, reject) => {
        db.run('BEGIN TRANSACTION', err => {
            if (err) reject(err);
            else resolve();
        });
    });

    for (const vacancy of data) {
        try {
            await insertVacancy(db, vacancy);
            imported++;

            if (imported % 50 === 0) {
                process.stdout.write(`\r  Imported: ${imported}/${data.length}`);
            }
        } catch (err) {
            errors++;
            console.error(`\n  Error importing ${vacancy.vacancy_number}: ${err.message}`);
        }
    }

    // Commit transaction
    await new Promise((resolve, reject) => {
        db.run('COMMIT', err => {
            if (err) reject(err);
            else resolve();
        });
    });

    console.log(`\n✓ Import complete: ${imported} imported, ${errors} errors`);

    return { imported, errors };
}

/**
 * Get database statistics
 */
function getDatabaseStats(db) {
    return new Promise((resolve, reject) => {
        const queries = {
            total: 'SELECT COUNT(*) as count FROM vacancies',
            by_agency: 'SELECT agency, COUNT(*) as count FROM vacancies GROUP BY agency ORDER BY count DESC LIMIT 10',
            by_classification: 'SELECT classification, COUNT(*) as count FROM vacancies GROUP BY classification ORDER BY count DESC',
            by_source: 'SELECT source_file, COUNT(*) as count FROM vacancies GROUP BY source_file',
            salary_stats: 'SELECT AVG(salary_min) as avg_min, AVG(salary_max) as avg_max, MIN(salary_min) as min_sal, MAX(salary_max) as max_sal FROM vacancies WHERE salary_min IS NOT NULL'
        };

        const stats = {};

        db.get(queries.total, (err, row) => {
            if (err) {
                reject(err);
                return;
            }
            stats.total = row.count;

            db.all(queries.by_agency, (err, rows) => {
                if (err) {
                    reject(err);
                    return;
                }
                stats.by_agency = rows;

                db.all(queries.by_classification, (err, rows) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    stats.by_classification = rows;

                    db.all(queries.by_source, (err, rows) => {
                        if (err) {
                            reject(err);
                            return;
                        }
                        stats.by_source = rows;

                        db.get(queries.salary_stats, (err, row) => {
                            if (err) {
                                reject(err);
                                return;
                            }
                            stats.salary = row;
                            resolve(stats);
                        });
                    });
                });
            });
        });
    });
}

/**
 * Main execution
 */
async function main() {
    const args = process.argv.slice(2);

    // Default paths if not provided
    const defaultJsonPath = path.join(__dirname, '../../data/processed/vacancies_database.json');
    const defaultDbPath = path.join(__dirname, '../../data/processed/vacancies.db');

    if (args.length === 0) {
        console.log('No arguments provided. Using default paths:');
        console.log(`JSON: ${defaultJsonPath}`);
        console.log(`DB:   ${defaultDbPath}`);
    }

    const jsonPath = args[0] || defaultJsonPath;
    const dbPath = args[1] || defaultDbPath;

    if (!fs.existsSync(jsonPath)) {
        console.error(`❌ JSON file not found: ${jsonPath}`);
        process.exit(1);
    }

    console.log('\n🗄️  CREATING SQLITE DATABASE');
    console.log('='.repeat(80));

    // Create database
    const db = await createDatabase(dbPath);

    // Import data
    const { imported, errors } = await importFromJSON(db, jsonPath);

    // Get statistics
    console.log('\n📊 DATABASE STATISTICS:');
    console.log('='.repeat(80));

    const stats = await getDatabaseStats(db);

    console.log(`Total Vacancies: ${stats.total}`);

    console.log('\nTop 10 Agencies:');
    stats.by_agency.forEach((row, idx) => {
        console.log(`  ${(idx + 1).toString().padStart(2)}. ${row.agency.substring(0, 50).padEnd(50)} : ${row.count}`);
    });

    console.log('\nBy Classification:');
    stats.by_classification.forEach(row => {
        console.log(`  ${(row.classification || 'Unknown').padEnd(20)} : ${row.count}`);
    });

    if (stats.salary.avg_min) {
        console.log('\nSalary Statistics:');
        console.log(`  Average Min: $${Math.round(stats.salary.avg_min).toLocaleString()}`);
        console.log(`  Average Max: $${Math.round(stats.salary.avg_max).toLocaleString()}`);
        console.log(`  Range: $${Math.round(stats.salary.min_sal).toLocaleString()} - $${Math.round(stats.salary.max_sal).toLocaleString()}`);
    }

    // Close database
    db.close((err) => {
        if (err) {
            console.error('Error closing database:', err);
        } else {
            console.log(`\n✅ Database created successfully: ${dbPath}\n`);
        }
    });
}

if (require.main === module) {
    main().catch(err => {
        console.error('❌ Fatal error:', err);
        process.exit(1);
    });
}

module.exports = {
    createDatabase,
    importFromJSON,
    getDatabaseStats
};

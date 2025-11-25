const fs = require('fs');
const path = require('path');
const { parseAllVacancies } = require('./vacancy_parser');

/**
 * Test the vacancy parser on extracted sample text
 */

async function testParser() {
    console.log('🧪 TESTING VACANCY PARSER\n');
    console.log('='.repeat(80));

    // Read the sample extracted text
    const sampleTextPath = path.join(__dirname, '../../data/cache/sample_extracted_text.txt');

    if (!fs.existsSync(sampleTextPath)) {
        console.error('❌ Sample text file not found. Run simple_pdf_extractor.js first.');
        process.exit(1);
    }

    const gazetteText = fs.readFileSync(sampleTextPath, 'utf-8');
    console.log(`📄 Loaded sample text: ${gazetteText.length} characters\n`);

    // Parse all vacancies
    console.log('Parsing vacancies...');
    const startTime = Date.now();
    const vacancies = parseAllVacancies(gazetteText, 'PS9_2025-03-05_VacancyNotices.pdf');
    const endTime = Date.now();

    console.log(`✅ Parsed ${vacancies.length} vacancies in ${endTime - startTime}ms\n`);

    // Statistics
    console.log('📊 PARSING STATISTICS:');
    console.log('='.repeat(80));

    const stats = {
        total: vacancies.length,
        with_job_title: vacancies.filter(v => v.job_title).length,
        with_salary: vacancies.filter(v => v.salary_range).length,
        with_classification: vacancies.filter(v => v.classification).length,
        with_location: vacancies.filter(v => v.location).length,
        with_closing_date: vacancies.filter(v => v.closing_date).length,
        with_job_description: vacancies.filter(v => v.job_description).length,
        with_duties: vacancies.filter(v => v.duties).length,
        with_contact: vacancies.filter(v => v.contact_person).length,
    };

    console.log(`Total Vacancies:     ${stats.total}`);
    console.log(`With Job Title:      ${stats.with_job_title} (${(stats.with_job_title / stats.total * 100).toFixed(1)}%)`);
    console.log(`With Salary:         ${stats.with_salary} (${(stats.with_salary / stats.total * 100).toFixed(1)}%)`);
    console.log(`With Classification: ${stats.with_classification} (${(stats.with_classification / stats.total * 100).toFixed(1)}%)`);
    console.log(`With Location:       ${stats.with_location} (${(stats.with_location / stats.total * 100).toFixed(1)}%)`);
    console.log(`With Closing Date:   ${stats.with_closing_date} (${(stats.with_closing_date / stats.total * 100).toFixed(1)}%)`);
    console.log(`With Job Description: ${stats.with_job_description} (${(stats.with_job_description / stats.total * 100).toFixed(1)}%)`);
    console.log(`With Duties:         ${stats.with_duties} (${(stats.with_duties / stats.total * 100).toFixed(1)}%)`);
    console.log(`With Contact:        ${stats.with_contact} (${(stats.with_contact / stats.total * 100).toFixed(1)}%)`);

    // Show sample vacancies
    console.log('\n📝 SAMPLE PARSED VACANCIES (First 3):');
    console.log('='.repeat(80));

    vacancies.slice(0, 3).forEach((v, idx) => {
        console.log(`\n--- Vacancy ${idx + 1} ---`);
        console.log(`Vacancy Number: ${v.vacancy_number}`);
        console.log(`Agency: ${v.agency}`);
        console.log(`Job Title: ${v.job_title}`);
        console.log(`Location: ${v.location}`);
        console.log(`Salary: ${v.salary_range} (Min: $${v.salary_min}, Max: $${v.salary_max})`);
        console.log(`Classification: ${v.classification}`);
        console.log(`Closing Date: ${v.closing_date}`);
        console.log(`Office Arrangement: ${v.office_arrangement}`);
        console.log(`Job Description URL: ${v.job_description_url}`);
        if (v.job_description) {
            console.log(`Job Description: ${v.job_description.substring(0, 150)}...`);
        }
        if (v.duties) {
            console.log(`Duties: ${v.duties.substring(0, 150)}...`);
        }
        console.log(`Contact: ${v.contact_person} (${v.contact_phone || v.contact_email || 'N/A'})`);
        console.log(`Full Text Length: ${v.full_vacancy_text.length} chars`);
    });

    // Save to JSON for inspection
    const outputPath = path.join(__dirname, '../../data/cache/test_parsed_vacancies.json');
    fs.writeFileSync(outputPath, JSON.stringify(vacancies, null, 2));
    console.log(`\n💾 Saved all parsed vacancies to: ${outputPath}`);

    // Field coverage analysis
    console.log('\n🔍 FIELD COVERAGE ANALYSIS:');
    console.log('='.repeat(80));

    const fields = [
        'vacancy_number', 'agency', 'job_title', 'job_type', 'location',
        'salary_range', 'salary_min', 'salary_max', 'classification',
        'position_number', 'job_description_url', 'job_description',
        'agency_website', 'duties', 'contact_person', 'closing_date'
    ];

    fields.forEach(field => {
        const count = vacancies.filter(v => v[field] !== null && v[field] !== undefined).length;
        const percentage = (count / stats.total * 100).toFixed(1);
        console.log(`${field.padEnd(25)}: ${count.toString().padStart(4)} / ${stats.total} (${percentage}%)`);
    });

    console.log('\n✅ TEST COMPLETE!\n');
}

testParser().catch(err => {
    console.error('❌ Error:', err);
    process.exit(1);
});

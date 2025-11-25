const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');

/**
 * Exploratory Data Analysis for PDF Job Vacancy Files
 * This script analyzes the structure of gazette PDFs to determine
 * the best extraction strategy for structured data
 */

async function analyzePDF(pdfPath) {
    const dataBuffer = fs.readFileSync(pdfPath);

    try {
        // pdf-parse is a function by default
        const data = await pdfParse(dataBuffer);

        console.log('='.repeat(80));
        console.log(`ANALYSIS OF: ${path.basename(pdfPath)}`);
        console.log('='.repeat(80));

        // Basic metadata
        console.log('\n📊 BASIC METADATA:');
        console.log(`  - Total Pages: ${data.numpages}`);
        console.log(`  - Total Text Length: ${data.text.length} characters`);
        console.log(`  - PDF Info:`, data.info || 'N/A');

        // Text extraction analysis
        const text = data.text;
        const lines = text.split('\n').filter(line => line.trim().length > 0);
        console.log(`  - Total Lines (non-empty): ${lines.length}`);

        // Look for common patterns
        console.log('\n🔍 PATTERN DETECTION:');

        // Detect vacancy sections
        const vacancyPattern = /Vacancy\s*VN-?\d+/gi;
        const vacancyMatches = text.match(vacancyPattern) || [];
        console.log(`  - Vacancy Numbers Found: ${vacancyMatches.length}`);
        if (vacancyMatches.length > 0) {
            console.log(`    Examples: ${vacancyMatches.slice(0, 5).join(', ')}`);
        }

        // Detect structured fields from the screenshot
        const fieldPatterns = {
            'Job Title': /Job\s+Title/gi,
            'Job Type': /Job\s+Type/gi,
            'Location': /Location(?!s)/gi,
            'Salary': /Salary/gi,
            'Classification': /Classification/gi,
            'Position Number': /Position\s+Number/gi,
            'Agency Website': /Agency\s+Website/gi,
            'Job Description': /Job\s+Description/gi,
            'Duties': /Duties/gi,
            'Eligibility': /Eligibility/gi,
            'Notes': /Notes/gi,
            'Department/Agency': /Department|Closing\s+date/gi
        };

        console.log('\n📋 FIELD DETECTION:');
        const fieldCounts = {};
        for (const [field, pattern] of Object.entries(fieldPatterns)) {
            const matches = text.match(pattern) || [];
            fieldCounts[field] = matches.length;
            console.log(`  - "${field}": ${matches.length} occurrences`);
        }

        // Detect page breaks (helps understand multi-page job listings)
        const pageBreakIndicators = text.match(/Page\s+\d+\s+of\s+(\d+)/gi) || [];
        console.log(`\n📄 PAGE STRUCTURE:`);
        console.log(`  - Page indicators found: ${pageBreakIndicators.length}`);

        // Extract a sample vacancy (first occurrence)
        console.log('\n📝 SAMPLE VACANCY EXTRACTION:');
        const sampleStart = text.indexOf('Job Title');
        if (sampleStart !== -1) {
            // Extract ~1500 chars from first "Job Title" occurrence
            const sample = text.substring(sampleStart, sampleStart + 2000);
            console.log('  First 2000 characters starting from "Job Title":');
            console.log('  ' + '-'.repeat(76));
            console.log(sample);
            console.log('  ' + '-'.repeat(76));
        } else {
            console.log('  ⚠️  "Job Title" keyword not found in document');
            console.log('  Showing first 2000 characters instead:');
            console.log('  ' + '-'.repeat(76));
            console.log(text.substring(0, 2000));
            console.log('  ' + '-'.repeat(76));
        }

        // Salary range detection
        console.log('\n💰 SALARY PATTERN DETECTION:');
        const salaryPattern = /\$[\d,]+(?:\s*-+\s*\$[\d,]+)?/g;
        const salaries = text.match(salaryPattern) || [];
        console.log(`  - Salary values found: ${salaries.length}`);
        if (salaries.length > 0) {
            const uniqueSalaries = [...new Set(salaries)];
            console.log(`    Examples: ${uniqueSalaries.slice(0, 10).join(', ')}`);
        }

        // APS Level detection
        console.log('\n🏢 CLASSIFICATION DETECTION:');
        const apsPattern = /APS\s+Level\s+\d+|EL\s*\d+|SES\s*\d*|Graduate/gi;
        const apsLevels = text.match(apsPattern) || [];
        console.log(`  - APS Classifications found: ${apsLevels.length}`);
        if (apsLevels.length > 0) {
            const uniqueAPS = [...new Set(apsLevels)];
            console.log(`    Examples: ${uniqueAPS.slice(0, 10).join(', ')}`);
        }

        // URL detection
        console.log('\n🔗 URL/WEBSITE DETECTION:');
        const urlPattern = /https?:\/\/[^\s\)]+/g;
        const urls = text.match(urlPattern) || [];
        console.log(`  - URLs found: ${urls.length}`);
        if (urls.length > 0) {
            const uniqueUrls = [...new Set(urls)];
            console.log(`    Examples:\n      ${uniqueUrls.slice(0, 3).join('\n      ')}`);
        }

        // Line length distribution (helps understand formatting)
        console.log('\n📏 LINE LENGTH ANALYSIS:');
        const lineLengths = lines.map(l => l.length);
        const avgLength = lineLengths.reduce((a, b) => a + b, 0) / lineLengths.length;
        const maxLength = Math.max(...lineLengths);
        const minLength = Math.min(...lineLengths.filter(l => l > 0));
        console.log(`  - Average line length: ${avgLength.toFixed(2)} chars`);
        console.log(`  - Max line length: ${maxLength} chars`);
        console.log(`  - Min line length: ${minLength} chars`);

        // Show first 50 lines for structure understanding
        console.log('\n📄 FIRST 50 LINES (Structure Preview):');
        console.log('  ' + '-'.repeat(76));
        lines.slice(0, 50).forEach((line, idx) => {
            console.log(`  ${String(idx + 1).padStart(3, ' ')}: ${line.substring(0, 70)}`);
        });
        console.log('  ' + '-'.repeat(76));

        return {
            filename: path.basename(pdfPath),
            pages: data.numpages,
            textLength: data.text.length,
            lineCount: lines.length,
            vacancyCount: vacancyMatches.length,
            fieldCounts: fieldCounts,
            fullText: text
        };

    } catch (error) {
        console.error(`Error parsing PDF: ${error.message}`);
        console.error(error.stack);
        throw error;
    }
}

async function exploreMultiplePDFs(directory, count = 3) {
    const files = fs.readdirSync(directory)
        .filter(f => f.endsWith('.pdf'))
        .sort()
        .reverse()
        .slice(0, count);

    console.log(`\n🔬 EXPLORING ${files.length} PDF FILES\n`);

    const results = [];
    for (const file of files) {
        const filePath = path.join(directory, file);
        console.log(`\nProcessing: ${file}...`);
        const result = await analyzePDF(filePath);
        results.push(result);
        console.log('\n' + '='.repeat(80) + '\n');
    }

    // Summary comparison
    console.log('\n📊 SUMMARY COMPARISON ACROSS FILES:');
    console.log('='.repeat(80));
    console.log('File Name'.padEnd(45) + 'Pages'.padEnd(8) + 'Lines'.padEnd(10) + 'Vacancies');
    console.log('-'.repeat(80));
    results.forEach(r => {
        console.log(
            r.filename.padEnd(45) +
            String(r.pages).padEnd(8) +
            String(r.lineCount).padEnd(10) +
            String(r.vacancyCount)
        );
    });

    return results;
}

// Main execution
(async () => {
    const pdfDirectory = path.join(__dirname, 'weekly_gazettes');

    // First, analyze a single Vacancy Notice PDF (most likely to contain job data)
    const vacancyPDFs = fs.readdirSync(pdfDirectory)
        .filter(f => f.includes('VacancyNotices'))
        .sort()
        .reverse();

    if (vacancyPDFs.length > 0) {
        console.log('🎯 ANALYZING MOST RECENT VACANCY NOTICE PDF:\n');
        const latestVacancy = vacancyPDFs[0];
        await analyzePDF(path.join(pdfDirectory, latestVacancy));

        console.log('\n\n');
        console.log('🔄 COMPARING MULTIPLE RECENT VACANCY PDFS:');
        console.log('='.repeat(80));

        // Analyze 3 recent vacancies
        for (let i = 0; i < Math.min(3, vacancyPDFs.length); i++) {
            await analyzePDF(path.join(pdfDirectory, vacancyPDFs[i]));
        }
    } else {
        console.log('⚠️  No vacancy notice PDFs found in directory');
        console.log('Looking for any PDF files...');
        const anyPDFs = fs.readdirSync(pdfDirectory).filter(f => f.endsWith('.pdf'));
        if (anyPDFs.length > 0) {
            await analyzePDF(path.join(pdfDirectory, anyPDFs[0]));
        }
    }

    console.log('\n✅ Analysis complete!');

})();

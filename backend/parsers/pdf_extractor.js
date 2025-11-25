const fs = require('fs');
const path = require('path');
const PDFParser = require('pdf2json');

/**
 * Simple PDF Text Extractor for Government Job Gazettes
 * Uses pdf2json to extract text from PDFs
 */

function extractTextFromPDF(pdfPath) {
    return new Promise((resolve, reject) => {
        const pdfParser = new PDFParser();

        pdfParser.on("pdfParser_dataError", errData => {
            reject(new Error(errData.parserError));
        });

        pdfParser.on("pdfParser_dataReady", pdfData => {
            try {
                // Extract text from all pages
                let fullText = '';

                if (pdfData.Pages) {
                    pdfData.Pages.forEach((page, pageIndex) => {
                        if (page.Texts) {
                            page.Texts.forEach(textBlock => {
                                textBlock.R.forEach(textRun => {
                                    try {
                                        fullText += decodeURIComponent(textRun.T) + ' ';
                                    } catch (e) {
                                        // Handle malformed URI - just use raw text
                                        fullText += textRun.T + ' ';
                                    }
                                });
                            });
                        }
                        fullText += '\n';  // Page break
                    });
                }

                resolve({
                    text: fullText,
                    pageCount: pdfData.Pages ? pdfData.Pages.length : 0,
                    rawData: pdfData
                });
            } catch (error) {
                reject(error);
            }
        });

        pdfParser.loadPDF(pdfPath);
    });
}

async function analyzePDF(pdfPath) {
    console.log('='.repeat(80));
    console.log(`ANALYZING: ${path.basename(pdfPath)}`);
    console.log('='.repeat(80));

    try {
        const result = await extractTextFromPDF(pdfPath);
        const text = result.text;

        console.log('\n📊 BASIC METADATA:');
        console.log(`  - Total Pages: ${result.pageCount}`);
        console.log(`  - Total Text Length: ${text.length} characters`);

        // Split into lines for analysis
        const lines = text.split('\n').filter(l => l.trim().length > 0);
        console.log(`  - Total Lines (non-empty): ${lines.length}`);

        // Pattern detection
        console.log('\n🔍 PATTERN DETECTION:');

        // Vacancy numbers
        const vacancyPattern = /Vacancy\s*VN-?\d+|Position\s*Number[:\s]+(\d+)/gi;
        const vacancyMatches = text.match(vacancyPattern) || [];
        console.log(`  - Vacancy/Position Numbers: ${vacancyMatches.length}`);
        if (vacancyMatches.length > 0) {
            console.log(`    Examples: ${[...new Set(vacancyMatches)].slice(0, 5).join(', ')}`);
        }

        // Key fields
        console.log('\n📋 KEY FIELD OCCURRENCES:');
        const fields = {
            'Job Title': /Job\s+Title/gi,
            'Job Type': /Job\s+Type/gi,
            'Location': /Location[:\s]/gi,
            'Salary': /Salary[:\s]/gi,
            'Classification': /Classification[:\s]/gi,
            'Job Description': /Job\s+Description/gi
        };

        for (const [field, pattern] of Object.entries(fields)) {
            const count = (text.match(pattern) || []).length;
            console.log(`  - ${field.padEnd(20)}: ${count}`);
        }

        // Salary detection
        console.log('\n💰 SALARY PATTERNS:');
        const salaryPattern = /\$[\d,]+(?:\s*-+\s*\$[\d,]+)?/g;
        const salaries = [...new Set((text.match(salaryPattern) || []))];
        console.log(`  - Unique salary values found: ${salaries.length}`);
        if (salaries.length > 0) {
            console.log(`    Examples: ${salaries.slice(0, 8).join(', ')}`);
        }

        // Classification detection
        console.log('\n🏢 CLASSIFICATION PATTERNS:');
        const apsPattern = /APS\s+Level\s+\d+|EL\s*\d+|SES\s*\d*/gi;
        const classifications = [...new Set((text.match(apsPattern) || []))];
        console.log(`  - Unique APS levels found: ${classifications.length}`);
        if (classifications.length > 0) {
            console.log(`    Examples: ${classifications.slice(0, 8).join(', ')}`);
        }

        // Show sample text
        console.log('\n📝 SAMPLE TEXT (First 1500 characters):');
        console.log('-'.repeat(80));
        console.log(text.substring(0, 1500));
        console.log('-'.repeat(80));

        // Try to identify vacancy structure
        console.log('\n🎯 VACANCY STRUCTURE DETECTION:');
        const jobTitleIndex = text.indexOf('Job Title');
        if (jobTitleIndex !== -1) {
            const sampleVacancy = text.substring(jobTitleIndex, jobTitleIndex + 1500);
            console.log('Sample vacancy starting from "Job Title":');
            console.log('-'.repeat(80));
            console.log(sampleVacancy);
            console.log('-'.repeat(80));
        } else {
            console.log('⚠️  "Job Title" not found in text');
        }

        return {
            filename: path.basename(pdfPath),
            pages: result.pageCount,
            textLength: text.length,
            vacancyCount: vacancyMatches.length,
            fullText: text
        };

    } catch (error) {
        console.error(`❌ Error: ${error.message}`);
        throw error;
    }
}

// Main execution
(async () => {
    const pdfDir = path.join(__dirname, '../../data/raw/gazettes');

    // Find vacancy notice PDFs
    const allFiles = fs.readdirSync(pdfDir).filter(f => f.endsWith('.pdf'));
    const vacancyPDFs = allFiles.filter(f => f.includes('VacancyNotices')).sort().reverse();

    console.log(`Found ${vacancyPDFs.length} vacancy notice PDFs`);
    console.log(`Found ${allFiles.length} total PDFs\n`);

    if (vacancyPDFs.length > 0) {
        // Analyze the most recent vacancy PDF
        const latestPDF = path.join(pdfDir, vacancyPDFs[0]);
        const result = await analyzePDF(latestPDF);

        console.log('\n\n✅ ANALYSIS COMPLETE');
        console.log(`Estimated ${result.vacancyCount} job vacancies in this file`);

        // Save the extracted text for further analysis
        const outputPath = path.join(__dirname, '../../data/cache/sample_extracted_text.txt');
        fs.writeFileSync(outputPath, result.fullText);
        console.log(`\nFull extracted text saved to: ${outputPath}`);

    } else {
        console.log('⚠️  No vacancy notice PDFs found');
        if (allFiles.length > 0) {
            console.log(`\nAnalyzing first available PDF: ${allFiles[0]}`);
            await analyzePDF(path.join(pdfDir, allFiles[0]));
        }
    }
})();

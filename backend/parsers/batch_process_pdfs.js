const fs = require('fs');
const path = require('path');
const PDFParser = require('pdf2json');
const { parseAllVacancies } = require('./vacancy_parser');

/**
 * Batch PDF Processor - Extract vacancies from multiple gazette PDFs
 */

/**
 * Extract text from a single PDF file
 */
function extractTextFromPDF(pdfPath) {
    return new Promise((resolve, reject) => {
        const pdfParser = new PDFParser();

        pdfParser.on("pdfParser_dataError", errData => {
            reject(new Error(errData.parserError));
        });

        pdfParser.on("pdfParser_dataReady", pdfData => {
            try {
                let fullText = '';

                if (pdfData.Pages) {
                    pdfData.Pages.forEach((page, pageIndex) => {
                        if (page.Texts) {
                            page.Texts.forEach(textBlock => {
                                textBlock.R.forEach(textRun => {
                                    try {
                                        fullText += decodeURIComponent(textRun.T) + ' ';
                                    } catch (e) {
                                        fullText += textRun.T + ' ';
                                    }
                                });
                            });
                        }
                        fullText += '\n';
                    });
                }

                resolve({
                    text: fullText,
                    pageCount: pdfData.Pages ? pdfData.Pages.length : 0
                });
            } catch (error) {
                reject(error);
            }
        });

        pdfParser.loadPDF(pdfPath);
    });
}

/**
 * Process a single PDF and extract all vacancies
 */
async function processSinglePDF(pdfPath) {
    const filename = path.basename(pdfPath);
    console.log(`  Processing: ${filename}...`);

    try {
        const { text, pageCount } = await extractTextFromPDF(pdfPath);
        const vacancies = parseAllVacancies(text, filename);

        console.log(`    ✓ ${vacancies.length} vacancies found (${pageCount} pages)`);

        return {
            filename,
            vacancies,
            pageCount,
            success: true
        };
    } catch (error) {
        console.error(`    ✗ Error: ${error.message}`);
        return {
            filename,
            vacancies: [],
            pageCount: 0,
            success: false,
            error: error.message
        };
    }
}

/**
 * Process multiple PDFs
 */
async function processMultiplePDFs(pdfPaths, outputDir = path.join(__dirname, '../../data/processed')) {
    console.log(`\n📦 BATCH PROCESSING ${pdfPaths.length} PDF FILES`);
    console.log('='.repeat(80));

    const allVacancies = [];
    const results = [];
    const startTime = Date.now();

    for (const pdfPath of pdfPaths) {
        const result = await processSinglePDF(pdfPath);
        results.push(result);

        if (result.success) {
            allVacancies.push(...result.vacancies);
        }
    }

    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);

    // Summary statistics
    console.log('\n📊 BATCH PROCESSING SUMMARY:');
    console.log('='.repeat(80));
    console.log(`Total PDFs Processed:    ${results.length}`);
    console.log(`Successful:              ${results.filter(r => r.success).length}`);
    console.log(`Failed:                  ${results.filter(r => !r.success).length}`);
    console.log(`Total Vacancies Found:   ${allVacancies.length}`);
    console.log(`Processing Time:         ${duration}s`);
    console.log(`Average per PDF:         ${(duration / results.length).toFixed(2)}s`);

    // Agency breakdown
    const agencyCounts = {};
    allVacancies.forEach(v => {
        const agency = v.agency || 'Unknown';
        agencyCounts[agency] = (agencyCounts[agency] || 0) + 1;
    });

    console.log('\n🏢 TOP 10 AGENCIES BY VACANCY COUNT:');
    const topAgencies = Object.entries(agencyCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

    topAgencies.forEach(([agency, count], idx) => {
        console.log(`  ${(idx + 1).toString().padStart(2)}. ${agency.substring(0, 60).padEnd(60)} : ${count}`);
    });

    // Save to JSON
    const jsonOutputPath = path.join(outputDir, 'vacancies_database.json');
    fs.writeFileSync(jsonOutputPath, JSON.stringify(allVacancies, null, 2));
    console.log(`\n💾 Saved ${allVacancies.length} vacancies to: ${jsonOutputPath}`);

    // Save processing log
    const logPath = path.join(outputDir, 'processing_log.json');
    fs.writeFileSync(logPath, JSON.stringify(results, null, 2));
    console.log(`📝 Saved processing log to: ${logPath}`);

    return {
        vacancies: allVacancies,
        results,
        stats: {
            total_pdfs: results.length,
            successful: results.filter(r => r.success).length,
            failed: results.filter(r => !r.success).length,
            total_vacancies: allVacancies.length,
            duration_seconds: parseFloat(duration)
        }
    };
}

/**
 * Main execution when run directly
 */
async function main() {
    const args = process.argv.slice(2);

    // Parse command line arguments
    let pdfDirectory = path.join(__dirname, '../../data/raw/gazettes');
    let limit = null;
    let singleFile = null;
    let pattern = 'VacancyNotices'; // Default to vacancy notices only

    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--dir' && args[i + 1]) {
            pdfDirectory = args[i + 1];
            i++;
        } else if (args[i] === '--limit' && args[i + 1]) {
            limit = parseInt(args[i + 1]);
            i++;
        } else if (args[i] === '--single' && args[i + 1]) {
            singleFile = args[i + 1];
            i++;
        } else if (args[i] === '--pattern' && args[i + 1]) {
            pattern = args[i + 1];
            i++;
        }
    }

    // Determine which files to process
    let pdfFiles = [];

    if (singleFile) {
        // Process single file
        pdfFiles = [singleFile];
    } else {
        // Get all PDFs matching pattern
        const allFiles = fs.readdirSync(pdfDirectory)
            .filter(f => f.endsWith('.pdf') && f.includes(pattern))
            .map(f => path.join(pdfDirectory, f))
            .sort();

        pdfFiles = limit ? allFiles.slice(0, limit) : allFiles;
    }

    if (pdfFiles.length === 0) {
        console.error('❌ No PDF files found to process');
        console.log('\nUsage:');
        console.log('  node batch_process_pdfs.js [options]');
        console.log('\nOptions:');
        console.log('  --dir <path>       Directory containing PDFs (default: ../../data/raw/gazettes)');
        console.log('  --limit <number>   Limit number of PDFs to process');
        console.log('  --single <file>    Process a single PDF file');
        console.log('  --pattern <text>   Filter PDFs by filename pattern (default: VacancyNotices)');
        console.log('\nExamples:');
        console.log('  node batch_process_pdfs.js --limit 5');
        console.log('  node batch_process_pdfs.js --single ../../data/raw/gazettes/PS9_2025-03-05_VacancyNotices.pdf');
        console.log('  node batch_process_pdfs.js --pattern OutcomeNotices --limit 3');
        process.exit(1);
    }

    console.log(`\n🚀 STARTING BATCH PROCESSING`);
    console.log(`Directory: ${pdfDirectory}`);
    console.log(`Pattern: ${pattern}`);
    console.log(`Files to process: ${pdfFiles.length}`);

    await processMultiplePDFs(pdfFiles);

    console.log('\n✅ BATCH PROCESSING COMPLETE!\n');
}

// Run if executed directly
if (require.main === module) {
    main().catch(err => {
        console.error('❌ Fatal error:', err);
        process.exit(1);
    });
}

module.exports = {
    extractTextFromPDF,
    processSinglePDF,
    processMultiplePDFs
};

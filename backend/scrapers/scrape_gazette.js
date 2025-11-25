const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

(async () => {
    const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    const allDownloadLinks = [];

    try {
        console.log('Navigating to page...');
        await page.goto('https://www.apsjobs.gov.au/s/all-gazette-issues', {
            waitUntil: 'networkidle2',
            timeout: 60000
        });


        console.log('Starting to load all content...');

        // Combine scrolling AND Load More button clicking
        let previousLinkCount = 0;
        let currentLinkCount = 0;
        let scrollAttempts = 0;
        let loadMoreClicks = 0;
        let noChangeCount = 0;
        const MAX_SCROLL_ATTEMPTS = 100;
        const MAX_NO_CHANGE = 3; // Stop if no new links after 3 attempts

        while (scrollAttempts < MAX_SCROLL_ATTEMPTS && noChangeCount < MAX_NO_CHANGE) {
            // Count current links
            currentLinkCount = await page.evaluate(() => {
                return document.querySelectorAll('a[href*="s3-ap-southeast-2.amazonaws.com/apsc.gazette"]').length;
            });

            console.log(`Attempt ${scrollAttempts + 1}: Found ${currentLinkCount} links`);

            // First, scroll down to trigger lazy loading
            await page.evaluate(() => {
                window.scrollBy(0, 1000);
            });

            // Wait a bit for content to load
            await new Promise(r => setTimeout(r, 1500));

            // Check if "Load More" button exists and click it
            const loadMoreClicked = await page.evaluate(() => {
                const buttons = Array.from(document.querySelectorAll('button, a, div[role="button"]'));
                const loadMoreButton = buttons.find(btn =>
                    btn.textContent && (
                        btn.textContent.includes('Load More') ||
                        btn.textContent.includes('Show More') ||
                        btn.textContent.includes('Load more') ||
                        btn.textContent.includes('Show more')
                    )
                );

                if (loadMoreButton) {
                    loadMoreButton.click();
                    return true;
                }
                return false;
            });

            if (loadMoreClicked) {
                loadMoreClicks++;
                console.log(`  ✓ Clicked "Load More" button (Click #${loadMoreClicks})`);
                // Wait longer after clicking Load More
                await new Promise(r => setTimeout(r, 3000));
            }

            scrollAttempts++;

            // Check if we got new links
            const newLinkCount = await page.evaluate(() => {
                return document.querySelectorAll('a[href*="s3-ap-southeast-2.amazonaws.com/apsc.gazette"]').length;
            });

            if (newLinkCount > currentLinkCount) {
                console.log(`  → New content loaded: ${currentLinkCount} -> ${newLinkCount} links`);
                previousLinkCount = newLinkCount;
                currentLinkCount = newLinkCount;
                noChangeCount = 0; // Reset counter
            } else {
                noChangeCount++;
                console.log(`  → No new content (${noChangeCount}/${MAX_NO_CHANGE})`);
            }
        }

        console.log(`\nContent loading complete!`);
        console.log(`  - Scroll attempts: ${scrollAttempts}`);
        console.log(`  - Load More clicks: ${loadMoreClicks}`);
        console.log(`  - Total links found: ${currentLinkCount}\n`);

        // Extract all PDF download links
        console.log('Extracting download links...');

        const downloadLinks = await page.evaluate(() => {
            const links = [];

            // Find all download links pointing to S3 bucket (use broader selector)
            const downloadAnchors = document.querySelectorAll('a[href*="s3-ap-southeast-2.amazonaws.com/apsc.gazette"]');

            downloadAnchors.forEach((anchor, index) => {
                // Try to extract filename from the URL itself as fallback
                let filename = null;

                // First try to get filename from parent's text content
                let currentElement = anchor.parentElement;
                if (currentElement) {
                    const parentText = currentElement.textContent.trim();
                    const pdfMatch = parentText.match(/([^\n]+\.pdf)/i);
                    if (pdfMatch) {
                        filename = pdfMatch[1].trim();
                        // Clean up if it includes "Download PDF" text
                        filename = filename.replace(/Download PDF/gi, '').trim();
                    }
                }

                // If still no filename, extract from URL
                if (!filename && anchor.href) {
                    const urlParts = anchor.href.split('/');
                    const lastPart = urlParts[urlParts.length - 1];
                    filename = decodeURIComponent(lastPart);
                }

                // Add all links (deduplication will happen later)
                if (filename && anchor.href) {
                    links.push({
                        filename: filename,
                        url: anchor.href
                    });
                }
            });

            return links;
        });

        console.log(`Found ${downloadLinks.length} PDF download links (including duplicates)`);

        // Deduplicate based on URL at the very end
        const uniqueLinks = [];
        const seenUrls = new Set();
        downloadLinks.forEach(item => {
            if (!seenUrls.has(item.url)) {
                seenUrls.add(item.url);
                uniqueLinks.push(item);
            }
        });

        console.log(`After deduplication: ${uniqueLinks.length} unique PDF links`);

        // Display and save results
        console.log('\n--- All PDF Download Links ---\n');
        uniqueLinks.forEach((item, index) => {
            console.log(`${index + 1}. ${item.filename}`);
            console.log(`   URL: ${item.url}\n`);
            allDownloadLinks.push(item);
        });

        // Save to JSON file
        const outputPath = path.join(__dirname, '../../data/cache/gazette_links.json');
        fs.writeFileSync(outputPath, JSON.stringify(allDownloadLinks, null, 2));
        console.log(`\nResults saved to: ${outputPath}`);

        // Save URL list to text file (one URL per line for download tools)
        const urlListPath = path.join(__dirname, '../../data/cache/gazette_urls.txt');
        fs.writeFileSync(
            urlListPath,
            allDownloadLinks.map(item => item.url).join('\n')
        );
        console.log(`URL list saved to: ${urlListPath}`);

    } catch (error) {
        console.error('Error during scraping:', error);
    } finally {
        await browser.close();
    }
})();

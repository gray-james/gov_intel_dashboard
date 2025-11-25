const fs = require('fs');
const path = require('path');
const https = require('https');

const INPUT_FILE = path.join(__dirname, '../../data/cache/gazette_links.json');
const DOWNLOAD_DIR = path.join(__dirname, '../../data/raw/gazettes');

// Ensure download directory exists
if (!fs.existsSync(DOWNLOAD_DIR)) {
    fs.mkdirSync(DOWNLOAD_DIR);
}

// Read and parse JSON
const rawData = fs.readFileSync(INPUT_FILE);
const allLinks = JSON.parse(rawData);

// Filter for Weekly Gazettes
const weeklyLinks = allLinks.filter(item => item.filename.includes('Weekly'));

console.log(`Found ${weeklyLinks.length} weekly gazettes out of ${allLinks.length} total links.`);

// Function to parse filename and generate semantic name
function generateSemanticName(originalFilename) {
    // Example: PS46+Weekly+Gazette+Thursday+(Outcome+Notices)++-+20+November+2025.pdf
    // Decode URL encoding first just in case, though JSON seems to have + signs
    const decoded = decodeURIComponent(originalFilename.replace(/\+/g, ' '));

    // Regex to capture parts
    // Matches: PS(number) ... (Type) ... - (Date).pdf
    const psMatch = decoded.match(/(PS\d+)/);
    const typeMatch = decoded.match(/\((.*?)\)/); // Matches content inside first parens e.g. (Outcome Notices)
    const dateMatch = decoded.match(/-+\s*(.*?)\.pdf$/); // Matches date at the end

    const psNum = psMatch ? psMatch[1] : 'UnknownPS';

    let type = 'General';
    if (typeMatch) {
        type = typeMatch[1].replace(/\s+/g, ''); // Remove spaces e.g. OutcomeNotices
    }

    let dateStr = 'UnknownDate';
    if (dateMatch) {
        const rawDate = dateMatch[1].trim();
        // Convert "20 November 2025" to "2025-11-20"
        const dateObj = new Date(rawDate);
        if (!isNaN(dateObj.getTime())) {
            dateStr = dateObj.toISOString().split('T')[0];
        } else {
            dateStr = rawDate.replace(/\s+/g, '-');
        }
    }

    return `${psNum}_${dateStr}_${type}.pdf`;
}

// Download function
const downloadFile = (url, dest) => {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(dest);
        https.get(url, (response) => {
            if (response.statusCode !== 200) {
                reject(new Error(`Failed to download: ${response.statusCode}`));
                return;
            }
            response.pipe(file);
            file.on('finish', () => {
                file.close();
                resolve();
            });
        }).on('error', (err) => {
            fs.unlink(dest, () => { });
            reject(err);
        });
    });
};

// Main execution
(async () => {
    console.log(`Starting download of ${weeklyLinks.length} files...`);

    for (const [index, item] of weeklyLinks.entries()) {
        const newFilename = generateSemanticName(item.filename);
        const destPath = path.join(DOWNLOAD_DIR, newFilename);

        process.stdout.write(`[${index + 1}/${weeklyLinks.length}] Downloading ${newFilename}... `);

        try {
            await downloadFile(item.url, destPath);
            console.log('Done.');
        } catch (error) {
            console.error(`Failed: ${error.message}`);
        }

        // Small delay to be nice to the server
        await new Promise(r => setTimeout(r, 200));
    }

    console.log('\nAll downloads complete!');
})();

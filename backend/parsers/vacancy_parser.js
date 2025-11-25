const fs = require('fs');
const path = require('path');

/**
 * Vacancy Parser - Extracts structured data from job vacancy text
 * 
 * Parses individual vacancy records from Australian Public Service gazette PDFs
 * into structured JSON format.
 */

/**
 * Split full gazette text into individual vacancy records
 * Each vacancy starts with "Vacancy VN-XXXXXXX"
 */
function splitIntoVacancies(text) {
    const vacancyPattern = /Vacancy VN-\d{7}/g;
    const matches = [...text.matchAll(vacancyPattern)];

    if (matches.length === 0) {
        return [];
    }

    const vacancies = [];

    for (let i = 0; i < matches.length; i++) {
        const startIndex = matches[i].index;
        const endIndex = i < matches.length - 1 ? matches[i + 1].index : text.length;
        const vacancyText = text.substring(startIndex, endIndex).trim();
        vacancies.push(vacancyText);
    }

    return vacancies;
}

/**
 * Extract vacancy number (VN-XXXXXXX)
 */
function extractVacancyNumber(text) {
    const match = text.match(/Vacancy (VN-\d{7})/);
    return match ? match[1] : null;
}

/**
 * Extract text between a field label and the next field or end marker
 * @param {string} text - The full vacancy text
 * @param {string} fieldName - The field label to search for
 * @param {string[]} endMarkers - Array of possible end markers
 * @param {boolean} oneLine - If true, only capture until first newline
 */
function extractField(text, fieldName, endMarkers = [], oneLine = false) {
    // Create regex pattern for the field name
    const fieldPattern = new RegExp(`${fieldName}\\s*:?\\s*`, 'i');
    const match = text.match(fieldPattern);

    if (!match) {
        return null;
    }

    let startIndex = match.index + match[0].length;
    let endIndex = text.length;

    if (oneLine) {
        // Find the first newline after the field
        const newlineIndex = text.indexOf('\n', startIndex);
        if (newlineIndex !== -1) {
            endIndex = newlineIndex;
        }
    } else if (endMarkers.length > 0) {
        // Find the nearest end marker
        for (const marker of endMarkers) {
            const markerPattern = new RegExp(`\\b${marker}\\b`, 'i');
            const markerMatch = text.substring(startIndex).match(markerPattern);
            if (markerMatch) {
                const markerIndex = startIndex + markerMatch.index;
                if (markerIndex < endIndex) {
                    endIndex = markerIndex;
                }
            }
        }
    }

    return text.substring(startIndex, endIndex).trim();
}

/**
 * Extract salary range and parse min/max values
 */
function extractSalary(text) {
    const salaryText = extractField(text, 'Salary', ['Future Merit Locations', 'Office Arrangement', 'Classification'], true);

    if (!salaryText) {
        return { salary_range: null, salary_min: null, salary_max: null };
    }

    // Pattern: $XX,XXX - $YY,YYY or $XX,XXX
    const rangeMatch = salaryText.match(/\$?([\d,]+)\s*-+\s*\$?([\d,]+)/);
    if (rangeMatch) {
        const min = parseInt(rangeMatch[1].replace(/,/g, ''));
        const max = parseInt(rangeMatch[2].replace(/,/g, ''));
        return {
            salary_range: salaryText,
            salary_min: min,
            salary_max: max
        };
    }

    // Single salary value
    const singleMatch = salaryText.match(/\$?([\d,]+)/);
    if (singleMatch) {
        const value = parseInt(singleMatch[1].replace(/,/g, ''));
        return {
            salary_range: salaryText,
            salary_min: value,
            salary_max: value
        };
    }

    return { salary_range: salaryText, salary_min: null, salary_max: null };
}

/**
 * Parse closing date into ISO format
 */
function parseClosingDate(dateStr) {
    if (!dateStr) return null;

    // Try to parse various date formats
    const date = new Date(dateStr);
    if (!isNaN(date.getTime())) {
        return date.toISOString().split('T')[0]; // YYYY-MM-DD
    }

    return dateStr; // Return original if parsing fails
}

/**
 * Extract contact information
 */
function extractContact(text) {
    const positionContactText = extractField(text, 'Position Contact', ['Agency Recruitment Site', 'This notice is part'], false);

    if (!positionContactText) {
        return { contact_person: null, contact_phone: null, contact_email: null };
    }

    // Pattern: "Name, phone" or "Name, email" or "Name, phone/email"
    const parts = positionContactText.split(',').map(p => p.trim());

    let contact_person = null;
    let contact_phone = null;
    let contact_email = null;

    if (parts.length > 0) {
        contact_person = parts[0];
    }

    if (parts.length > 1) {
        const contactInfo = parts[1];
        // Check if it's email or phone
        if (contactInfo.includes('@')) {
            contact_email = contactInfo;
        } else {
            contact_phone = contactInfo;
        }
    }

    return { contact_person, contact_phone, contact_email };
}

/**
 * Extract job description paragraph (between "Job Description" and "Duties")
 */
function extractJobDescription(text) {
    // Look for the URL first, then get the text after it until "Duties"
    const jobDescUrlMatch = text.match(/Job Description\s+(https?:\/\/[^\s]+)/i);

    if (!jobDescUrlMatch) {
        return null;
    }

    const startIndex = jobDescUrlMatch.index + jobDescUrlMatch[0].length;

    // Find "Duties" marker
    const dutiesMatch = text.substring(startIndex).match(/\bDuties\b/i);
    const endIndex = dutiesMatch ? startIndex + dutiesMatch.index : text.length;

    const description = text.substring(startIndex, endIndex).trim();

    // Return only if there's meaningful content (more than just whitespace/newlines)
    return description.length > 10 ? description : null;
}

/**
 * Parse a single vacancy record into structured data
 */
function parseVacancy(vacancyText, sourceFile = null) {
    const vacancy = {
        vacancy_number: extractVacancyNumber(vacancyText),
        agency: extractField(vacancyText, 'Vacancy VN-\\d{7}\\s+([^\\n]+)', [], true), // Agency is on same line after VN
        division: null, // Often appears on line after agency, requires more complex parsing
        closing_date: null,
        job_title: extractField(vacancyText, 'Job Title', ['Job Type'], true),
        job_type: extractField(vacancyText, 'Job Type', ['Location'], true),
        location: extractField(vacancyText, 'Location', ['Salary', 'Future Merit'], true),
        salary_range: null,
        salary_min: null,
        salary_max: null,
        classification: extractField(vacancyText, 'Classification', ['Position Number'], true),
        position_number: extractField(vacancyText, 'Position Number', ['Agency Website'], true),
        office_arrangement: extractField(vacancyText, 'Office Arrangement', ['Office Arrangement Details', 'Classification'], true),
        office_arrangement_details: extractField(vacancyText, 'Office Arrangement Details', ['Classification'], false),
        job_description_url: null,
        job_description: extractJobDescription(vacancyText),
        agency_website: null,
        duties: extractField(vacancyText, 'Duties', ['Eligibility', 'Notes', 'About', 'To Apply'], false),
        eligibility: extractField(vacancyText, 'Eligibility', ['Notes', 'About', 'To Apply'], false),
        notes: extractField(vacancyText, 'Notes', ['About', 'To Apply'], false),
        contact_person: null,
        contact_phone: null,
        contact_email: null,
        source_file: sourceFile,
        extracted_date: new Date().toISOString().split('T')[0],
        full_vacancy_text: vacancyText
    };

    // Parse agency from the first line after Vacancy number
    const firstLineMatch = vacancyText.match(/Vacancy VN-\d{7}\s+([^\n]+)/);
    if (firstLineMatch) {
        vacancy.agency = firstLineMatch[1].trim();
    }

    // Extract closing date
    const closingDateText = extractField(vacancyText, 'Closing Date', ['Job Title'], true);
    vacancy.closing_date = parseClosingDate(closingDateText);

    // Extract salary
    const salaryData = extractSalary(vacancyText);
    vacancy.salary_range = salaryData.salary_range;
    vacancy.salary_min = salaryData.salary_min;
    vacancy.salary_max = salaryData.salary_max;

    // Extract URLs
    const jobDescUrlMatch = vacancyText.match(/Job Description\s+(https?:\/\/[^\s]+)/i);
    vacancy.job_description_url = jobDescUrlMatch ? jobDescUrlMatch[1] : null;

    const agencyWebsiteMatch = vacancyText.match(/Agency Website\s+(https?:\/\/[^\s]+)/i);
    vacancy.agency_website = agencyWebsiteMatch ? agencyWebsiteMatch[1] : null;

    // Extract contact info
    const contactInfo = extractContact(vacancyText);
    vacancy.contact_person = contactInfo.contact_person;
    vacancy.contact_phone = contactInfo.contact_phone;
    vacancy.contact_email = contactInfo.contact_email;

    return vacancy;
}

/**
 * Parse all vacancies from full gazette text
 */
function parseAllVacancies(gazetteText, sourceFile = null) {
    const vacancyTexts = splitIntoVacancies(gazetteText);
    const vacancies = vacancyTexts.map(text => parseVacancy(text, sourceFile));

    return vacancies.filter(v => v.vacancy_number !== null); // Only return valid vacancies
}

module.exports = {
    splitIntoVacancies,
    extractVacancyNumber,
    extractField,
    parseVacancy,
    parseAllVacancies
};

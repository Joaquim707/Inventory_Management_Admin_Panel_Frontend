/**
 * Returns the start and end dates of the current financial year (April 1 to March 31)
 */
export const getFinancialYearRange = (date = new Date()) => {
    const currentYear = date.getFullYear();
    const currentMonth = date.getMonth(); // 0-indexed (0 is Jan)

    let startYear, endYear;

    if (currentMonth >= 3) { // April onwards (Month index 3)
        startYear = currentYear;
        endYear = currentYear + 1;
    } else {
        startYear = currentYear - 1;
        endYear = currentYear;
    }

    const start = new Date(startYear, 3, 1, 0, 0, 0, 0); // April 1st
    const end = new Date(endYear, 2, 31, 23, 59, 59, 999); // March 31st

    return { start, end };
};

 
const getOrdinal = (n) => {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return s[(v - 20) % 10] || s[v] || s[0];
};
 
const toDate = (d) => {
    if (!d) return null;
    if (d instanceof Date) return d;
    const raw = typeof d === 'string' ? d : (d?.value || d);
    const parsed = new Date(raw);
    return isNaN(parsed) ? null : parsed;
};
 
/**
* Formats event date range in the requested format
* @param {string|Date} startIn - Start date
* @param {string|Date} endIn - End date
* @param {string} locale - Locale string (default: 'en-US')
* @param {string} format - Format type: 'short' (2 Dec, 2025) or 'long' (2nd December)
* @returns {string} Formatted date range
*/
const formatEventDateRange = (startIn, endIn, locale = 'en-US', format = 'short') => {
    const start = toDate(startIn);
    const end = toDate(endIn);
    if (!start && !end) return '';
 
    if (format === 'long') {
        // Long format: "2nd December" or "2 - 4th December" or "30th Nov - 2nd Dec"
        const monthName = (dt) => dt.toLocaleString(locale, { month: 'long' });
        const dayPart = (dt) => `${dt.getDate()}${getOrdinal(dt.getDate())}`;
 
        if (start && end) {
            const sameDay = start.getFullYear() === end.getFullYear() &&
                start.getMonth() === end.getMonth() &&
                start.getDate() === end.getDate();
            if (sameDay) {
                return `${dayPart(start)} ${monthName(start)}`;
            }
            const sameMonthYear = start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth();
            if (sameMonthYear) {
                return `${start.getDate()} - ${dayPart(end)} ${monthName(end)}`;
            }
            return `${dayPart(start)} ${monthName(start)} - ${dayPart(end)} ${monthName(end)}`;
        }
        const only = start || end;
        return `${dayPart(only)} ${monthName(only)}`;
    } else {
        // Short format: "01 Dec, 2025" or "01 Dec, 2025 - 04 Dec, 2025"
        const monthAbbr = (dt) => dt.toLocaleString(locale, { month: 'short' });
        const padDay = (d) => d.getDate().toString().padStart(2, '0');
        const single = (dt) => `${padDay(dt)} ${monthAbbr(dt)}, ${dt.getFullYear()}`;
 
        if (start && end) {
            const sameDay = start.getFullYear() === end.getFullYear() &&
                start.getMonth() === end.getMonth() &&
                start.getDate() === end.getDate();
            if (sameDay) {
                return single(start);
            }
            return `${single(start)} - ${single(end)}`;
        }
        const only = start || end;
        return single(only);
    }
};
 
/**
* DateRange Component
* Displays event date range only
* @param {string|Date} startDate - Event start date
* @param {string|Date} endDate - Event end date
* @param {string} locale - Locale for date formatting (default: 'en-US')
* @param {string} format - Format type: 'short' or 'long' (default: 'short')
* @param {string} className - Additional CSS classes for the container
*/
const DateRange = ({
    startDate,
    endDate,
    locale = 'en-US',
    format = 'short',
    className = 'text-xs text-gray-600'
}) => {
    const dateText = formatEventDateRange(startDate, endDate, locale, format);
 
    if (!dateText) return null;
 
    return <span className={className} style={{ display: 'inline' }}>{dateText}</span>;
};
 
export default DateRange;
export { formatEventDateRange };
 
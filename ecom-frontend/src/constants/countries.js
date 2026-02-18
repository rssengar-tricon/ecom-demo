import { countryService } from '../services/countryService';

/**
 * Get all available countries from CommerceTools API
 * @returns {Promise<Object[]>} Array of country objects
 * @throws {Error} If API fails to fetch countries
 */
export const getCountries = async () => {
    const countries = await countryService.getAllCountries();

    if (!countries || countries.length === 0) {
        throw new Error('No countries available from CommerceTools API');
    }

    // console.log(`Loaded ${countries.length} countries from CommerceTools API`);
    return countries;
};

/**
 * Check if a country is in the amber list
 * @param {string} countryCode - ISO country code
 * @returns {Promise<boolean>} True if amber country
 */
export const isAmberCountry = async (countryCode) => {
    return await countryService.isAmberCountryFromCache(countryCode);
};

/**
 * Get country by code from the countries list
 * @param {string} countryCode - ISO country code
 * @returns {Promise<Object|null>} Country object or null
 */
export const getCountryByCode = async (countryCode) => {
    const countries = await getCountries();
    return countries.find(country => country.code === countryCode) || null;
};

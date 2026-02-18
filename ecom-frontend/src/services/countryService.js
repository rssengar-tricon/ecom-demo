import * as api from '../core/api';
import { PROJECT, PRODUCTS_KEY } from '../constants/api';
import countries from 'i18n-iso-countries';
import { getCountryCallingCode } from 'libphonenumber-js';

// Initialize country data with English locale
try {
    countries.registerLocale(require('i18n-iso-countries/langs/en.json'));
} catch (error) {
    console.warn('Could not load country locales:', error);
}

const AMBER_COUNTRY_PRODUCT_KEY = 'amber-country';

export const countryService = {
    /**
     * Fetch project settings including supported countries from backend API
     * @returns {Promise<Object>} Project settings with countries array
     */
    async fetchProjectSettings() {
        try {
            const res = await api.get(PROJECT);

            if (!res.ok) throw new Error(`Failed to fetch project settings: ${res.status}`);
            return await res.json();
        } catch (error) {
            console.error('Error fetching project settings:', error);
            // Return null to indicate failure - let calling code handle fallback
            return null;
        }
    },

    /**
     * Fetch amber country ISO codes from backend API
     * @returns {Promise<string[]>} Array of amber country ISO codes
     */
    async fetchAmberCountries() {
        try {
            const res = await api.get(PRODUCTS_KEY(AMBER_COUNTRY_PRODUCT_KEY));

            if (!res.ok) throw new Error(`Failed to fetch amber countries product: ${res.status}`);
            const product = await res.json();

            // Try current (published) data first
            let attributes = product?.masterData?.current?.masterVariant?.attributes;

            // If current attributes are empty, try staged data
            if (!attributes || attributes.length === 0) {
                attributes = product?.masterData?.staged?.masterVariant?.attributes;
            }

            const amberAttribute = attributes?.find(attr => attr.name === 'amber-country-iso-codes');

            const amberCountryCodes = amberAttribute?.value || [];

            return amberCountryCodes;
        } catch (error) {
            console.error('Error fetching amber countries:', error);
            console.error('Error details:', error.body || error.message);
            return [];
        }
    },

    /**
     * Convert ISO country codes to full country objects with names and dial codes
     * @param {string[]} countryCodes - Array of ISO country codes
     * @returns {Object[]} Array of country objects with code, name, and dialCode
     */
    convertCountriesToObjects(countryCodes) {
        return countryCodes.map(code => {
            const countryName = countries.getName(code, 'en');
            let dialCode = '';

            try {
                dialCode = `+${getCountryCallingCode(code)}`;
            } catch (error) {
                console.warn(`Could not get dial code for country: ${code}`, error);
                dialCode = '';
            }

            return {
                code,
                name: countryName || code, // Fallback to code if name not found
                dialCode
            };
        }).filter(country => country.name !== country.code); // Filter out countries where name conversion failed
    },

    /**
     * Get all available countries with names and dial codes
     * @returns {Promise<Object[]>} Array of country objects
     */
    async getAllCountries() {
        const projectSettings = await this.fetchProjectSettings();
        if (!projectSettings || !projectSettings.countries) {
            throw new Error('Failed to fetch countries from CommerceTools API');
        }

        const countryObjects = this.convertCountriesToObjects(projectSettings.countries);
        if (countryObjects.length === 0) {
            throw new Error('No valid countries found after conversion');
        }

        return countryObjects;
    },

    /**
     * Check if a country code is in the amber list
     * @param {string} countryCode - ISO country code to check
     * @returns {Promise<boolean>} True if country is amber, false otherwise
     */
    async isAmberCountry(countryCode) {
        try {
            const amberCountries = await this.fetchAmberCountries();
            return amberCountries.includes(countryCode);
        } catch (error) {
            console.error('Error checking amber country:', error);
            return false;
        }
    },

    /**
     * Check if a country is amber (always fetches fresh data)
     * @param {string} countryCode - ISO country code to check
     * @returns {Promise<boolean>} True if country is amber, false otherwise
     */
    async isAmberCountryFromCache(countryCode) {
        try {
            // Always fetch fresh data - no caching
            const amberCountries = await this.fetchAmberCountries();
            return amberCountries.includes(countryCode);
        } catch (error) {
            console.error('Error checking amber country:', error);
            return false;
        }
    }
};
import { countryService } from '../services/countryService';

/**
 * Utility functions for amber country handling
 */

/**
 * Check if a country is in the amber list and display appropriate messages/styling
 * @param {string} countryCode - ISO country code
 * @returns {Promise<{isAmber: boolean, warning?: string}>}
 */
export const checkAmberCountry = async (countryCode) => {
    try {
        const isAmber = await countryService.isAmberCountryFromCache(countryCode);

        return {
            isAmber,
            warning: isAmber ? 'This country is currently on the amber list. Additional processing may be required for orders.' : undefined
        };
    } catch (error) {
        console.error('Error checking amber country status:', error);
        return {
            isAmber: false
        };
    }
};

/**
 * Get amber country badge/indicator for UI display
 * @param {string} countryCode - ISO country code
 * @returns {Promise<{isAmber: boolean, badge?: React.ReactNode}>}
 */
export const getAmberCountryBadge = async (countryCode) => {
    const result = await checkAmberCountry(countryCode);

    return {
        isAmber: result.isAmber,
        badge: result.isAmber ? (
            <span
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 ml-2"
                title="Amber country - additional processing may be required"
            >
                Amber
            </span>
        ) : null
    };
};

/**
 * Validate if order can be processed for amber countries (if any special rules apply)
 * @param {string} countryCode - ISO country code
 * @param {Object} orderData - Order data for validation
 * @returns {Promise<{canProcess: boolean, warnings: string[]}>}
 */
export const validateAmberCountryOrder = async (countryCode, orderData = {}) => {
    const result = await checkAmberCountry(countryCode);

    if (!result.isAmber) {
        return {
            canProcess: true,
            warnings: []
        };
    }

    const warnings = [];

    // Add specific validation rules for amber countries
    warnings.push('This order is from an amber country and may require additional verification.');

    // Additional business rules can be added here
    // For example: check order amount, customer verification status, etc.

    return {
        canProcess: true, // Allow processing but with warnings
        warnings
    };
};
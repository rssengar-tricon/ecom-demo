import * as api from '../core/api';
import { STORES, STORES_KEY } from '../constants/api';

export const storeService = {
    /**
     * Fetch store by ID via backend API
     * Note: Backend only supports fetch by key, so we fetch all stores and filter by ID.
     * If the store key is available, prefer using fetchStoreByKey instead.
     * @param {string} storeId - The ID of the store to fetch
     * @returns {Promise<Object>} The store object
     */
    async fetchStore(storeId) {
        if (!storeId) {
            console.warn('No storeId provided to fetchStore');
            return null;
        }

        try {
            // Fetch stores list
            const res = await api.get(STORES);

            if (!res.ok) throw new Error(`Failed to fetch stores: ${res.status}`);
            const data = await res.json();

            // Find the store by ID from the list
            const store = data.results?.find(s => s.id === storeId);
            if (!store) {
                console.warn(`Store with ID ${storeId} not found`);
                return null;
            }
            return store;
        } catch (error) {
            console.error('Error fetching store:', error);
            return null;
        }
    },

    /**
     * Fetch store by key via backend API
     * @param {string} storeKey - The key of the store to fetch
     * @returns {Promise<Object>} The store object
     */
    async fetchStoreByKey(storeKey) {
        if (!storeKey) {
            console.warn('No storeKey provided to fetchStoreByKey');
            return null;
        }

        try {
            const res = await api.get(STORES_KEY(storeKey));

            if (!res.ok) throw new Error(`Failed to fetch store: ${res.status}`);
            return await res.json();
        } catch (error) {
            console.error('Error fetching store by key:', error);
            return null;
        }
    },
};

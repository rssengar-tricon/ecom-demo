import React, { createContext, useState, useEffect, useCallback, useRef } from 'react';
import { fetchEventConfiguration, fetchCustomerGroups } from '../services/eventService';
import { CACHE_TTL_MS } from '../constants/cacheConstants';

const EventContext = createContext();

const EVENT_CATEGORY_ID = process.env.REACT_APP_CATEGORY_ID;

export const EventProvider = ({ children }) => {
    const [eventData, setEventData] = useState(null);
    const [customerGroups, setCustomerGroups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Track when data was last fetched
    const lastFetchedAt = useRef(null);
    const isFetching = useRef(false);

    const fetchData = useCallback(async (forceRefresh = false) => {
        // Prevent duplicate fetches
        if (isFetching.current && !forceRefresh) return;

        // Check if cache is still valid (skip if not forced and cache is fresh)
        const now = Date.now();
        if (!forceRefresh && lastFetchedAt.current && (now - lastFetchedAt.current) < CACHE_TTL_MS) {
            return; // Cache is still fresh
        }

        try {
            isFetching.current = true;

            // Only show loading spinner on initial load, not on background refreshes
            if (!eventData) {
                setLoading(true);
            }

            // Fetch Event Configuration
            const data = await fetchEventConfiguration(EVENT_CATEGORY_ID);
            setEventData(data);

            // Fetch Customer Groups
            const customerGroupsResp = await fetchCustomerGroups();
            if (customerGroupsResp && Array.isArray(customerGroupsResp.results)) {
                setCustomerGroups(customerGroupsResp.results);
            } else {
                setCustomerGroups([]);
            }

            lastFetchedAt.current = Date.now();
            setError(null);
        } catch (err) {
            console.error('Error in EventContext:', err);
            setError(err);
        } finally {
            setLoading(false);
            isFetching.current = false;
        }
    }, [eventData]);

    // Initial fetch on mount
    useEffect(() => {
        if (EVENT_CATEGORY_ID) {
            fetchData();
        } else {
            setLoading(false);
            setError(new Error('No Category ID provided'));
        }
    }, []);

    /**
     * Refetch event data - call this when entering critical pages like checkout
     * Uses stale-while-revalidate: returns immediately with cached data,
     * but triggers background refresh if cache is stale.
     * @param {boolean} forceRefresh - If true, bypasses cache TTL check
     */
    const refetchEventData = useCallback((forceRefresh = false) => {
        fetchData(forceRefresh);
    }, [fetchData]);

    return (
        <EventContext.Provider value={{
            eventData,
            customerGroups,
            loading,
            error,
            refetchEventData
        }}>
            {children}
        </EventContext.Provider>
    );
};

export default EventContext;


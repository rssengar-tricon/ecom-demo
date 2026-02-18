import { useState, useRef, useEffect, useCallback } from 'react';
import { getCountries } from '../../constants/countries';

import helpIcon from '../../assets/icons/billing/help.svg';

const CountrySelect = ({ value, onChange }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [showTooltip, setShowTooltip] = useState(false);
    const [countries, setCountries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filteredCountries, setFilteredCountries] = useState([]);
    const [activeFilter, setActiveFilter] = useState(''); // Keeps the filter active
    const dropdownRef = useRef(null);
    const resetTimeoutRef = useRef(null);
    
    const selectedCountry = countries.find(c => c.code === value) || countries[0];

    // Update filtered countries when activeFilter or countries change
    useEffect(() => {
        if (activeFilter) {
            const filtered = countries.filter(country =>
                country.name.toLowerCase().startsWith(activeFilter.toLowerCase())
            );
            setFilteredCountries(filtered.length > 0 ? filtered : countries);
        } else {
            setFilteredCountries(countries);
        }
    }, [activeFilter, countries]);

    // Handle keyboard input for type-ahead search
    const handleKeyDown = useCallback((e) => {
        if (!isOpen) return;
        
        // Only handle letter keys for search
        if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
            e.preventDefault();
            
            // Clear previous timeout
            if (resetTimeoutRef.current) {
                clearTimeout(resetTimeoutRef.current);
            }
            
            // Add to search term and update active filter
            const newSearchTerm = searchTerm + e.key;
            setSearchTerm(newSearchTerm);
            setActiveFilter(newSearchTerm);
            
            // Set cooldown to reset only the search term (not the filter)
            resetTimeoutRef.current = setTimeout(() => {
                setSearchTerm('');
            }, 1500);
        }
        
        // Handle backspace to clear search and filter
        if (e.key === 'Backspace') {
            e.preventDefault();
            setSearchTerm('');
            setActiveFilter('');
            if (resetTimeoutRef.current) {
                clearTimeout(resetTimeoutRef.current);
            }
        }
        
        // Handle escape to close
        if (e.key === 'Escape') {
            setIsOpen(false);
            setSearchTerm('');
            setActiveFilter('');
        }
    }, [isOpen, searchTerm]);

    // Add keyboard listener when dropdown is open
    useEffect(() => {
        if (isOpen) {
            document.addEventListener('keydown', handleKeyDown);
        }
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, handleKeyDown]);

    // Cleanup timeout on unmount
    useEffect(() => {
        return () => {
            if (resetTimeoutRef.current) {
                clearTimeout(resetTimeoutRef.current);
            }
        };
    }, []);

    useEffect(() => {
        const loadCountries = async () => {
            try {
                setLoading(true);
                const countryList = await getCountries();
                setCountries(countryList);
                setFilteredCountries(countryList);
            } catch (error) {
                console.error('Failed to load countries:', error);
                setCountries([]);
                setFilteredCountries([]);
            } finally {
                setLoading(false);
            }
        };

        loadCountries();
    }, []);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelect = (country) => {
        onChange(country);
        setIsOpen(false);
        setSearchTerm('');
        setActiveFilter('');
    };

    const handleToggle = () => {
        setIsOpen(!isOpen);
        if (isOpen) {
            setSearchTerm('');
            setActiveFilter('');
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col mb-[10px] bg-white">
                <div className="flex items-center justify-between mb-[10px]">
                    <label className="font-noto font-medium text-[14px] text-[#667085] leading-[20px]">Country or Region of residence</label>
                </div>
                <div className="h-[44px] bg-gray-100 animate-pulse rounded-[6px]"></div>
            </div>
        );
    }

    if (countries.length === 0) {
        return (
            <div className="flex flex-col mb-[10px] bg-white">
                <div className="flex items-center justify-between mb-[10px]">
                    <label className="font-noto font-medium text-[14px] text-[#667085] leading-[20px]">Country or Region of residence</label>
                </div>
                <div className="h-[44px] bg-red-50 border border-red-200 rounded-[6px] flex items-center justify-center">
                    <span className="text-red-600 text-sm">Failed to load countries</span>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col mb-[10px] bg-white">
            <div className="flex items-center justify-between mb-[10px]">
                <label className="font-noto font-medium text-[14px] text-[#667085] leading-[20px]">Country or Region of residence</label>
                <div
                    className="relative flex items-center"
                    onMouseEnter={() => setShowTooltip(true)}
                    onMouseLeave={() => setShowTooltip(false)}
                >
                    <img
                        src={helpIcon}
                        alt="Help"
                        className="w-4 h-4 cursor-pointer"
                    />

                    {showTooltip && (
                        <div
                            className="absolute bottom-full mb-2 right-[-18px] w-[320px] p-[12px] bg-[#101828] text-white rounded-[8px] shadow-lg z-50 pointer-events-none"
                            style={{
                                fontFamily: 'Inter, sans-serif',
                                fontWeight: 600,
                                fontSize: '12px',
                                lineHeight: '18px',
                                letterSpacing: '0%'
                            }}
                        >
                            If your country isn't listed, we may not be able to register you. Contact us at support@example.com if you'd like to check.
                            <div className="absolute top-full right-[20px] w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-[#101828]"></div>
                        </div>
                    )}
                </div>
            </div>
            <div className="relative" ref={dropdownRef}>
                <button
                    type="button"
                    onClick={handleToggle}
                    className="flex items-center w-full px-3 h-[40px] border border-[#D0D5DD] rounded-[6px] text-[14px] font-noto text-gray-900 bg-white focus:outline-none focus:border-[#030407] transition-colors"
                >
                    <div className="w-5 h-5 rounded-full overflow-hidden flex-shrink-0 border border-gray-200 relative bg-gray-100 flex items-center justify-center mr-3">
                        <span className={`fi fi-${selectedCountry.code.toLowerCase()} scale-150`} style={{ lineHeight: '1em' }} />
                    </div>
                    <span className="flex-1 text-left">{selectedCountry.name}</span>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                    </svg>
                </button>

                {isOpen && (
                    <div className="absolute top-full left-0 mt-1 w-full bg-white border border-gray-200 rounded-md shadow-lg z-20 max-h-60 overflow-y-auto">
                            {filteredCountries.map((country) => (
                                <button
                                    key={country.code}
                                    type="button"
                                    className="flex items-center w-full px-4 py-2 text-sm text-left hover:bg-gray-50 transition-colors text-gray-700"
                                    onClick={() => handleSelect(country)}
                                >
                                    <div className="w-5 h-5 rounded-full overflow-hidden mr-3 border border-gray-200 flex-shrink-0 relative flex items-center justify-center bg-gray-100">
                                        <span className={`fi fi-${country.code.toLowerCase()} scale-150`} />
                                    </div>
                                    <span className="font-medium">{country.name}</span>
                                </button>
                            ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default CountrySelect;

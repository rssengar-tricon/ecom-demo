import { useState, useEffect } from 'react';
import CountrySelect from '../shared/CountrySelect';
import ManualAddressForm from './ManualAddressForm';
import AddressCapture from '../../features/loqate/AddressCapture';

const BillingAddressForm = ({ onValidityChange, onAddressChange, errors = {}, onClearErrors, initialAddress, onInteraction }) => {
    const [country, setCountry] = useState(
        initialAddress?.country
            ? { code: initialAddress.country, name: initialAddress.countryName || initialAddress.country }
            : { code: 'US', name: 'United States' }
    );

    // Normalize initial address: mapped backend keys (streetName) to form keys (line1)
    const normalizedInitialAddress = initialAddress ? {
        ...initialAddress,
        line1: initialAddress.line1 || initialAddress.streetName || '',
        line2: initialAddress.line2 || initialAddress.houseNumber || '',
        postcode: initialAddress.postcode || initialAddress.postalCode || initialAddress.zip || '',
        zip: initialAddress.zip || initialAddress.postalCode || initialAddress.postcode || '', // Support both for safety
        state: initialAddress.state || initialAddress.province || ''
    } : {};

    const [mode, setMode] = useState(initialAddress && Object.keys(initialAddress).length > 0 ? 'manual' : 'search');
    const [address, setAddress] = useState(normalizedInitialAddress);
    const [searchAddress, setSearchAddress] = useState('');

    const [dynamicRules, setDynamicRules] = useState({ showState: false, showBuilding: false });

    // We need to fetch rules when country changes. 
    // BUT we must allow initialization from prop without forcing reset.
    // The previous useEffect reset address on country change.

    // If we change country manually, we might want to reset. 
    // But on first mount with initialAddress, we don't want to reset.
    // We can use a ref to track if it's the first mount/initialization.

    useEffect(() => {
        // Only reset if it's NOT the initial mount with data matching the country?
        // Actually, if user changes country, they effectively want a new address context.
        // But if we initialized with 'GB', this effect runs.

        // If we initialized `address` from state, we don't want to wipe it immediately.
        // We can check if `address` is already populated and matches the country?

        // Simpler: Just don't reset if address.country matches country.code?
        // Or separate the rule fetching from the address reset.

        const fetchRules = async () => {
            if (country.code !== 'RU') {
                const { getCountryRules } = await import('../../features/loqate/LoqateService');
                const rules = await getCountryRules(country.code, process.env.REACT_APP_LOQATE_API_KEY);
                setDynamicRules(rules);
            }
        };
        fetchRules();

        if (country.code === 'RU') {
            setMode('manual');
        }
        // else setMode('manual') is default.

        // Reset logic:
        // If the current address has a country that DOES NOT match the new country, reset.
        // Or if we are switching countries explicitly.
        // On mount, address.country should match country.code (from init).

        // Let's implement a check: data preservation.
        setAddress(prev => {
            if (prev.country && prev.country !== country.code) {
                // Country changed, clear address parts specific to country if needed? 
                // Or just clear all.
                setSearchAddress('');
                if (onClearErrors) onClearErrors();
                return {};
            }
            return prev;
        });

    }, [country]); // This dependency list needs care.

    useEffect(() => {
        const checkValidity = () => {
            if (country.code === 'RU') return false;

            if (mode === 'search') {
                return searchAddress.trim().length > 0;
            } else {
                const hasLine1 = address['line1'] && address['line1'].trim().length > 0;
                const hasCity = address['city'] && address['city'].trim().length > 0;
                const hasPostalCode = (address['postcode'] && address['postcode'].trim().length > 0) ||
                    (address['zip'] && address['zip'].trim().length > 0);

                return hasLine1 && hasCity && hasPostalCode;
            }
        };

        if (onValidityChange) {
            onValidityChange(checkValidity());
        }

        if (onAddressChange) {
            onAddressChange({
                ...address,
                country: country.code,
                countryName: country.name
            });
        }
    }, [country, mode, address, searchAddress, onValidityChange, onAddressChange]);

    const updateField = (key, value) => {
        setAddress(prev => ({ ...prev, [key]: value }));
        if (onInteraction) onInteraction();
    };

    const handleAddressSelected = (selectedAddress) => {
        // console.log('BillingAddressForm: handleAddressSelected', selectedAddress);
        if (onClearErrors) {
            onClearErrors();
        }
        const newAddress = {
            line1: selectedAddress.addressLine1,
            line2: selectedAddress.addressLine2,
            city: selectedAddress.city,
            state: selectedAddress.region,
            postcode: selectedAddress.postalCode,
            zip: selectedAddress.postalCode
        };

        setAddress(prev => ({ ...prev, ...newAddress }));
        setSearchAddress(selectedAddress.addressLine1);
        setMode('manual');
        if (onInteraction) onInteraction();
    };

    const handleManualClick = () => {
        setMode('manual');
        if (onInteraction) onInteraction();
    };

    const handleSearchClick = () => {
        setMode('search');
        if (onInteraction) onInteraction();
    };

    return (
        <div className="w-full">
            <h2 className="font-noto font-semibold text-[18px] text-[#182230] mb-[26px]">Billing address</h2>

            <CountrySelect value={country.code} onChange={(v) => { setCountry(v); if (onInteraction) onInteraction(); }} />

            {country.code === 'RU' ? (
                <div className="mt-4 w-full h-[80px] bg-[#F9FAFB] rounded-[8px] py-[16px] px-[24px] flex items-center justify-center gap-[24px]">
                    <p className="font-noto font-normal text-[12px] leading-[20px] text-[#667085] m-0 text-center">
                        Your region is currently subject to regulatory restrictions
                        preventing us from processing purchases in your region.
                    </p>
                </div>
            ) : (
                <>
                    {mode === 'search' ? (
                        <>
                            <AddressCapture
                                apiKey={process.env.REACT_APP_LOQATE_API_KEY}
                                country={country.code}
                                onAddressSelected={handleAddressSelected}
                                onInteraction={onInteraction}
                            />
                            <div className="text-center mt-3 mb-0">
                                <button
                                    type="button"
                                    onClick={handleManualClick}
                                    className="bg-transparent border-none font-noto font-normal text-[14px] text-[#667085] leading-[20px] cursor-pointer underline hover:text-[#182230] p-0"
                                >
                                    Enter address manually
                                </button>
                            </div>
                        </>
                    ) : (
                        <>
                            <ManualAddressForm
                                country={country.code}
                                address={address}
                                onChange={updateField}
                                errors={errors}
                                dynamicRules={dynamicRules}
                                onInteraction={onInteraction}
                            />
                            <div className="text-center mt-0 mb-0">
                                <button
                                    type="button"
                                    onClick={handleSearchClick}
                                    className="bg-transparent border-none font-noto font-normal text-[14px] text-[#667085] leading-[20px] cursor-pointer underline hover:text-[#182230] p-0"
                                >
                                    Enter address automatically
                                </button>
                            </div>
                        </>
                    )}
                </>
            )}
        </div>
    );
};

export default BillingAddressForm;

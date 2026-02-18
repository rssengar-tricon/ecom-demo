import React, { useState, useRef } from 'react';
import { findAddresses, retrieveAddressDetails } from './LoqateService';

const AddressCapture = ({ apiKey, onAddressSelected, country, onInteraction }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(false);
  const debounceTimerRef = useRef(null);

  const handleInputChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    if (onInteraction) onInteraction();

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (value.length < 3) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    debounceTimerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const results = await findAddresses(value, apiKey, country);
        setSuggestions(results);
        setShowSuggestions(true);
      } catch (error) {
        console.error("Error finding addresses:", error);
      } finally {
        setLoading(false);
      }
    }, 300);
  };

  const handleSelect = async (item) => {
    // console.log('AddressCapture: handleSelect called with', item);
    try {
      if (item.Type !== 'Address' && item.Type !== 'FastAddress') {
        // console.log('AddressCapture: Item is not Address, drilling down');
        const results = await findAddresses('', apiKey, country, item.Id);
        setSuggestions(results);
        setSearchTerm(item.Text);
        setShowSuggestions(true);
        if (onInteraction) onInteraction();
        return;
      }

      // console.log('AddressCapture: Retrieving details for', item.Id);
      const details = await retrieveAddressDetails(item.Id, apiKey);
      // console.log('AddressCapture: Details received', details);

      const formattedAddress = {
        addressLine1: details.Line1,
        addressLine2: details.Line2,
        city: details.City,
        postalCode: details.PostalCode,
        country: details.CountryIso2 || details.CountryName,
        region: details.Province || details.AdminAreaName
      };

      // console.log('AddressCapture: formattedAddress', formattedAddress);
      onAddressSelected(formattedAddress);
      setSuggestions([]);
      setShowSuggestions(false);
      setSearchTerm(details.Line1);
      if (onInteraction) onInteraction();
    } catch (error) {
      console.error("Error retrieving address details:", error);
    }
  };

  return (
    <div className="loqate-address-capture relative">
      <input
        type="text"
        className="w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-gray-950 focus:outline-none"
        placeholder="Enter address here..."
        value={searchTerm}
        onChange={handleInputChange}
        onFocus={() => onInteraction && onInteraction()}
      />

      {showSuggestions && suggestions.length > 0 && (
        <ul className="absolute z-10 w-full bg-white border border-gray-300 rounded-b mt-1 max-h-60 overflow-y-auto shadow-lg">
          {suggestions.map((item) => (
            <li
              key={item.Id}
              className="p-2 hover:bg-gray-100 cursor-pointer text-sm"
              onClick={() => handleSelect(item)}
            >
              {item.Text} <span className="text-gray-500 text-xs">{item.Description}</span>
            </li>
          ))}
        </ul>
      )}

      {loading && <div className="absolute right-3 top-9"><div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div></div>}
    </div>
  );
};

export default AddressCapture;

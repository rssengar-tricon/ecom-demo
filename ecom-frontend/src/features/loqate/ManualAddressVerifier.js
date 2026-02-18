const API_URL = 'https://api.addressy.com/Cleansing/International/Batch/v1.20/json6.ws';

// Helper to normalize for comparison
const normalize = (str) => str ? str.toLowerCase().trim().replace(/[\s\W]+/g, '') : '';

export const verifyAddress = async (address, key) => {
  if (!address || !key) return { isValid: false, errors: {} };

  const payload = {
    Key: key,
    GeoCode: false,
    Addresses: [{
      // Address1: address.line1 || "",
      // Address2: address.line2 || "",
      Locality: address.city || "",
      AdministrativeArea: address.state || "",
      PostalCode: address.postcode || address.zip || "",
      Country: address.country || ""
    }]
  };

  const options = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  };

  try {
    const response = await fetch(API_URL, options);
    const data = await response.json();

    if (data && data.length > 0 && data[0].Matches.length > 0) {
      const result = data[0].Matches[0];
      const fieldErrors = {};
      
      // Use AQI (Address Quality Index) for validation
      // A = Excellent, B = Good, C = Average (Likely deliverable)
      // D, E, F = Poor (unlikely to be deliverable or very incorrect)
      const validAQIs = ['A', 'B', 'C'];
      
      // If AQI is present, use it. Otherwise fall back to relaxed AVC check (V or P)
      // Note: AQI might not be present for all countries/queries, so we keep a fallback.
      let isQualityValid = false;
      
      if (result.AQI) {
          isQualityValid = validAQIs.includes(result.AQI);
      } else {
          // Fallback: Accept Verified (V) or Partial (P) if high score? 
          // Or just V and P.
          // User complained about V check failing for valid city/zip.
          if (result.AVC && (result.AVC.startsWith('V') || result.AVC.startsWith('P'))) {
              isQualityValid = true;
          }
      }

      if (!isQualityValid) {
          return { 
              isValid: false, 
              errors: {
                  city: "Please check this city",
                  postcode: "Please check this postal code",
                  zip: "Please check this postal code"
              } 
          };
      }

      let score = 0;
      if (result.MatchScore) {
          score = parseInt(result.MatchScore, 10);
      } else if (result.AVC) {
          const parts = result.AVC.split('-');
          if (parts.length > 0) {
              score = parseInt(parts[parts.length - 1], 10);
          }
      }
      
      const isValid = score > 80;

      if (!isValid) {
          // Identify mismatches
          if (normalize(address.city) !== normalize(result.Locality)) {
              fieldErrors.city = `Did you mean ${result.Locality}?`;
          }
          if (normalize(address.postcode || address.zip) !== normalize(result.PostalCode)) {
              fieldErrors.postcode = `Did you mean ${result.PostalCode}?`;
              fieldErrors.zip = `Did you mean ${result.PostalCode}?`;
          }
          // Assuming State/Country usually match if City/Zip matches or are less critical for simple validation
          
          // Fallback if no specific diff found but score is low
          if (Object.keys(fieldErrors).length === 0) {
              //  fieldErrors.line1 = "Please check this address";
               fieldErrors.city = "Please check this city";
               fieldErrors.postcode = "Please check this postal code";
               fieldErrors.zip = "Please check this postal code";
          }
      }

      return {
          isValid,
          details: result,
          errors: fieldErrors
      };
    }
    
    return { isValid: false, errors: { form: 'No data returned' } };
  } catch (error) {
    console.error("Manual Address Verification Error:", error);
    return { isValid: false, errors: { form: error.message } };
  }
};

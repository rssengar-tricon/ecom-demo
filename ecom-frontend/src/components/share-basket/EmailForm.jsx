import React, { useState } from 'react';

const EmailForm = ({ 
  formData, 
  onChange, 
  errors,
  showAllErrors = false
}) => {
  const [touchedFields, setTouchedFields] = useState({});

  const handleBlur = (fieldName) => {
    setTouchedFields(prev => ({ ...prev, [fieldName]: true }));
  };

  const showError = (fieldName) => {
    return (touchedFields[fieldName] || showAllErrors) && errors[fieldName];
  };

  return (
    <div className="space-y-4">
      {/* Recipients details section */}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Recipients details:</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* First name */}
          <div>
            <label htmlFor="firstName" className="block text-sm text-gray-700 mb-1">
              First Name
            </label>
            <input
              type="text"
              id="firstName"
              name="firstName"
              value={formData.firstName}
              onChange={onChange}
              onBlur={() => handleBlur('firstName')}
              className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-black ${
                showError('firstName') ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            {showError('firstName') && (
              <p className="text-xs text-red-500 mt-1">{errors.firstName}</p>
            )}
          </div>

          {/* Last name */}
          <div>
            <label htmlFor="lastName" className="block text-sm text-gray-700 mb-1">
              Last name
            </label>
            <input
              type="text"
              id="lastName"
              name="lastName"
              value={formData.lastName}
              onChange={onChange}
              onBlur={() => handleBlur('lastName')}
              className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-black ${
                showError('lastName') ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            {showError('lastName') && (
              <p className="text-xs text-red-500 mt-1">{errors.lastName}</p>
            )}
          </div>
        </div>

        {/* Email address - full width */}
        <div className="mt-4">
          <label htmlFor="email" className="block text-sm text-gray-700 mb-1">
            Email Address
          </label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={onChange}
            onBlur={() => handleBlur('email')}
            className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-black ${
              showError('email') ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {showError('email') && (
            <p className="text-xs text-red-500 mt-1">{errors.email}</p>
          )}
        </div>
      </div>

      {/* Privacy notice */}
      {/* <div className="text-xs text-gray-600 leading-relaxed mt-6">
        By clicking Send Email, you agree to receive emails from Informa Group about Industry 
        updates, products and services that match your interests. You can opt out at any time by 
        clicking unsubscribe on our emails or by contacting us. Please find full information about 
        how we use your data in our privacy policy.
      </div> */}
    </div>
  );
};

export default EmailForm;

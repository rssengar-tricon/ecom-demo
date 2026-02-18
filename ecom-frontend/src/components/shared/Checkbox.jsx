/**
 * Shared Checkbox Component
 * 
 * A reusable, accessible checkbox component with support for labels and descriptions.
 * Styled with Tailwind CSS, Storybook compliant.
 * 
 * @param {boolean} checked - Whether the checkbox is checked
 * @param {Function} onChange - Callback when checkbox state changes
 * @param {string} label - Label text or JSX content
 * @param {string} id - Unique identifier for the checkbox
 * @param {string} name - Name attribute for form submission
 * @param {boolean} disabled - Whether the checkbox is disabled
 * @param {string} variant - 'default' | 'with-label' for styling variants
 * @param {string} className - Additional custom classes
 */
const Checkbox = ({
  checked = false,
  onChange,
  label,
  id,
  name,
  disabled = false,
  variant = 'default',
  className = '',
}) => {
  const handleChange = (e) => {
    if (onChange) {
      onChange(e.target.checked);
    }
  };

  return (
    <label className={`flex items-start gap-2 ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}>
      <input
        id={id}
        name={name}
        type="checkbox"
        checked={checked}
        onChange={handleChange}
        disabled={disabled}
        className="w-4 h-4 mt-[3px] accent-black rounded border-gray-300 cursor-pointer focus:outline-none flex-shrink-0"
      />
      {label && (
        <span>
          {label}
        </span>
      )}
    </label>
  );
};

export default Checkbox;

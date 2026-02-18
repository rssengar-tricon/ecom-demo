
const DiscountCodeInput = ({ value, onChange, onApply }) => {
  return (
    <div className="flex gap-2 items-center">
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Discount code"
        className="
          px-4 py-2 border border-gray-300 rounded-md 
          focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent
          text-sm w-48
        "
      />
      <button
        onClick={onApply}
        className="
          px-6 py-2 bg-black text-white rounded-md font-medium text-sm
          hover:bg-gray-800 transition-colors
          focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black
        "
      >
        Apply
      </button>
    </div>
  );
};

export default DiscountCodeInput;

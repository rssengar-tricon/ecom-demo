import { useState, useRef, useEffect } from "react";

const CustomDropdown = ({ options, value, onChange, placeholder }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const selected =
    options.find((o) => o.value === value) || options[0];

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () =>
      document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative w-[335px]">
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="
          w-full h-[36px]
          px-3
          flex items-center justify-between
          border border-[#D0D5DD]
          rounded-[6px]
          bg-white
          text-[14px]
          text-[#182230]
        "
      >
        <span className="truncate">
          {selected?.label || placeholder}
        </span>

        <svg
          className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""
            }`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown */}
      {open && (
        <div
          className="
            absolute left-0 mt-2
            w-[335px] max-h-[134px]
            bg-white
            border border-[#D0D5DD]
            rounded-[8px]
            shadow-[0px_8px_20px_-2px_rgba(12,17,29,0.12)]
            overflow-y-auto
            z-50
          "
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;

            return (
              <div
                key={opt.value}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`
                  mx-2 my-1
                  px-4
                  min-h-[40px]
                  flex items-center justify-between
                  rounded-[6px]
                  cursor-pointer
                  ${isSelected
                    ? "bg-[#F9FAFB]"
                    : "bg-transparent hover:bg-[#F9FAFB]"
                  }
                `}
              >
                {/* Label */}
                <span
                  className="
                    text-[14px]
                    leading-[20px]
                    text-[#182230]
                    truncate
                  "
                >
                  {opt.label}
                </span>

                {/* Checkmark */}
                {isSelected && (
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 16 16"
                    fill="none"
                  >
                    <path
                      d="M4 8l3 3 5-5"
                      stroke="#E5F2FF"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CustomDropdown;

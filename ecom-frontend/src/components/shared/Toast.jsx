import React, { useEffect, useState } from 'react';
import ToastCheckIcon from '../../assets/icons/check/ToastNotificationCheck.svg';

const Toast = ({ id, title, message, onClose, duration = 3000, type = 'success' }) => {
  const [isExiting, setIsExiting] = useState(false);

  const isError = type === 'error';

  useEffect(() => {
    // Auto-dismiss after duration
    const timer = setTimeout(() => {
      handleClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration]);

  const handleClose = () => {
    setIsExiting(true);
    // Wait for animation to complete before removing
    setTimeout(() => {
      onClose(id);
    }, 300);
  };

  return (
    <div
      className={`
        toast-item relative
        bg-white rounded-lg shadow-[0px_10px_30px_0px_rgba(12,17,29,0.14)]
        flex items-start gap-3
        transition-all duration-300 ease-in-out
        w-[295px] md:w-[500px] min-h-[84px]
        ${isExiting
          ? 'translate-x-[120%] opacity-0'
          : 'translate-x-0 opacity-100'
        }
      `}
      style={{
        paddingTop: '24px',
        paddingRight: '56px',
        paddingBottom: '24px',
        paddingLeft: '24px',
      }}
    >
      {/* Icon - Success Checkmark or Error X */}
      <div className="flex-shrink-0" style={{ width: 36, height: 36 }}>
        {isError ? (
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="text-red-600"
          >
            <circle
              cx="12"
              cy="12"
              r="11"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M8 8L16 16M16 8L8 16"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          <img src={ToastCheckIcon} alt="Success" width="36" height="36" />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <h4 className="text-base font-semibold text-gray-900 leading-tight m-0">
          {title}
        </h4>
        {message && (
          <p className="text-sm text-gray-600 leading-snug">
            {message}
          </p>
        )}
      </div>

      {/* Close Button */}
      <button
        onClick={handleClose}
        className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors absolute top-6 right-6"
        aria-label="Close notification"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12 4L4 12M4 4L12 12"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
};

export default Toast;

import React from 'react';
import Toast from './Toast';

const ToastContainer = ({ toasts, removeToast }) => {
  return (
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 md:left-auto md:right-6 md:translate-x-0 z-[1200] flex flex-col-reverse gap-4 pointer-events-none w-[295px] md:w-[500px] items-center md:items-end"
    >
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <Toast
            id={toast.id}
            title={toast.title}
            message={toast.message}
            onClose={removeToast}
            duration={toast.duration}
            type={toast.type}
          />
        </div>
      ))}
    </div>
  );
};

export default ToastContainer;

import { REMOVE_PASS_DESCRIPTION_1, REMOVE_PASS_DESCRIPTION_2 } from '../../components/cart/basket/removePassModal.constants';
import { createPortal } from "react-dom";

const RemovePassModal = ({ open, onKeep, onRemove }) => {
  if (!open) return null;
  return createPortal(
    <>
      {/* OPACITY OVERLAY — NO BLUR */}
      <div
        className="fixed inset-0 z-[9998]"
        style={{ background: "rgba(17, 24, 39, 0.18)" }}
      />
      {/* MODAL */}
      <div className="fixed inset-0 z-[9999] flex items-center justify-center">
        <div
          className="relative bg-white rounded-2xl shadow-[0_10px_30px_rgba(12,17,29,0.14)] flex flex-col"
          style={{ width: 558, height: 276, padding: 40, gap: 20 }}
        >
          {/* Close */}
          <button
            onClick={onKeep}
            aria-label="Close"
            className="absolute top-5 right-5 text-gray-400 hover:text-gray-600 text-xl"
          >
            ×
          </button>
          {/* FIRST COMPARTMENT */}
          <div className="flex flex-col" style={{ width: 478, height: 128, gap: 6 }}>
            <h2 className="text-[18px] font-semibold text-[#030407]">Remove pass?</h2>
            <div className="flex flex-col gap-6 text-[16px] leading-[24px] text-[#667085]">
              <p className="m-0">{REMOVE_PASS_DESCRIPTION_1}</p>
              <p className="m-0">{REMOVE_PASS_DESCRIPTION_2}</p>
            </div>
          </div>
          {/* SECOND COMPARTMENT */}
          <div className="flex items-center gap-6" style={{ width: 478, height: 48 }}>
            <button
              onClick={onKeep}
              className="w-[110px] h-12 bg-black text-white rounded-lg font-bold text-[16px]"
            >
              Keep pass
            </button>
            <button
              onClick={onRemove}
              className="font-bold text-[16px] text-[#667085]"
            >
              Remove pass
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
};

export default {
  title: 'Basket/RemovePassModal',
  component: RemovePassModal,
};

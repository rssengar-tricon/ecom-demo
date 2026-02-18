import { Link } from 'react-router-dom';

/**
 * Cart page header: title and link to event/passes.
 * Presentational only.
 */
const CartHeader = ({ eventKey, linkText = 'Add more passes' }) => (
  <div className="cart-header flex justify-between items-baseline mb-[32px]">
    <h1 className="cart-title font-aleo text-[26px] font-semibold text-[#030407] leading-[32px]">
      Basket
    </h1>
    <Link
      to={`/${eventKey}`}
      className="font-bold text-sm leading-5 tracking-[0px] text-[#101828] no-underline hover:text-gray-700"
    >
      {linkText}
    </Link>
  </div>
);

export default CartHeader;

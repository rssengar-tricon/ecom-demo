import { Link, useParams } from 'react-router-dom';
import './payment-result.css';

const PaymentCancel = () => {
  const { eventKey } = useParams();

  return (
    <div className="payment-result-container">
      <div className="result-card cancel">
        <div className="result-icon cancel-icon">
          <svg viewBox="0 0 52 52" className="cancel-mark">
            <circle className="cancel-circle" cx="26" cy="26" r="25" fill="none" />
            <path className="cancel-x" fill="none" d="M16 16 L36 36 M36 16 L16 36" />
          </svg>
        </div>

        <h1 className="result-title">Payment Cancelled</h1>
        <p className="result-message">
          Your payment was cancelled. No charges have been made to your account.
        </p>

        <div className="result-info">
          <div className="info-item">
            <span className="info-icon"></span>
            <span>Your cart items are still saved and waiting for you.</span>
          </div>
          <div className="info-item">
            <span className="info-icon"></span>
            <span>No payment has been processed.</span>
          </div>
          <div className="info-item">
            <span className="info-icon"></span>
            <span>Your payment information was not stored.</span>
          </div>
        </div>

        <div className="reasons-section">
          <h3>Common reasons for cancellation:</h3>
          <ul className="reasons-list">
            <li>Changed your mind about the purchase</li>
            <li>Need to update payment information</li>
            <li>Want to review items before purchasing</li>
            <li>Technical issues during checkout</li>
          </ul>
        </div>

        <div className="result-actions">
          <Link to={`/${eventKey}/cart`} className="btn-primary">
            Return to Cart
          </Link>
          <Link to={`/${eventKey}`} className="btn-secondary">
            Continue Shopping
          </Link>
        </div>

        <div className="support-info">
          <p>Having trouble with payment?</p>
          <a href="mailto:support@example.com">Contact Support</a>
        </div>
      </div>
    </div>
  );
};

export default PaymentCancel;




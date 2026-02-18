import config from '../../config';
import { Link, useNavigate, useParams } from "react-router-dom";
import { formatPrice } from "../../util/priceUtil";
import { useContext, useState } from 'react';
import AppContext from '../../appContext';
import { addToCart } from '../../util/cartUtil';
import './product-list-entry.css';

const ProductListEntry = ({ product }) => {
    const [context, setContext] = useContext(AppContext);
    const [quantity, setQuantity] = useState(1);
    const [isAdding, setIsAdding] = useState(false);
    const navigate = useNavigate();
    const { eventKey } = useParams();

    const currentLocale = context.locale || config.locale;

    const handleAddToCart = async () => {
        // console.log('HandleAddToCart called. Context:', context);
        // console.log('Session storage currency:', sessionStorage.getItem('currency'));

        if (!context.currency) {
            alert('Please select a currency in the Context page first.');
            return;
        }

        setIsAdding(true);
        try {
            // Add multiple quantities if selected
            // Add multiple quantities in a single request
            const result = await addToCart(product.id, product.masterVariant.id, {}, quantity);
            if (!result) {
                alert('Failed to add product to cart');
                setIsAdding(false);
                return;
            }

            // Optionally show success message or redirect
            // navigate('/cart');
            alert(`Added ${quantity} ${product.name[currentLocale] || product.name[config.locale]} to cart!`);
        } catch (error) {
            console.error('Error adding to cart:', error);
            alert('Failed to add product to cart');
        }
        setIsAdding(false);
    };

    const getDescription = () => {
        return product.description && product.description[currentLocale]
            ? product.description[currentLocale].substring(0, 120) + (product.description[currentLocale].length > 120 ? '...' : '')
            : 'No description available';
    };

    const getCategory = () => {
        return product.categories && product.categories.length > 0
            ? product.categories[0].name?.[currentLocale] || product.categories[0].key || 'Uncategorized'
            : 'Uncategorized';
    };

    const getSku = () => {
        return product.masterVariant.sku || product.id;
    };

    const getAvailability = () => {
        if (product.masterVariant.availability) {
            return product.masterVariant.availability.isOnStock ? 'In Stock' : 'Out of Stock';
        }
        return 'Unknown';
    };

    const getAvailabilityClass = () => {
        const availability = getAvailability();
        if (availability === 'In Stock') return 'availability-in-stock';
        if (availability === 'Out of Stock') return 'availability-out-of-stock';
        return 'availability-unknown';
    };

    // Fix price display logic
    const getPrice = () => {
        // Check for selected price first (when currency is set)
        if (product.masterVariant.price) {
            return product.masterVariant.price;
        }

        // Fall back to first available price
        if (product.masterVariant.prices && product.masterVariant.prices.length > 0) {
            return product.masterVariant.prices[0];
        }

        return null;
    };

    const price = getPrice();

    return (
        <div className="product-card">
            {/* Product Image */}
            <div className="product-image-container">
                {product.masterVariant.images && product.masterVariant.images.length > 0 ? (
                    <img
                        src={product.masterVariant.images[0].url}
                        alt={product.name[currentLocale] || product.name[config.locale]}
                        className="product-image"
                    />
                ) : (
                    <div className="product-image-placeholder">
                        No Image
                    </div>
                )}

                {/* Availability Badge */}
                <span className={`availability-badge ${getAvailabilityClass()}`}>
                    {getAvailability()}
                </span>
            </div>

            {/* Product Info */}
            <div className="product-info">
                {/* Category */}
                <div className="product-category">
                    {getCategory()}
                </div>

                {/* Product Title - Reduced size */}
                <h3 className="product-title">
                    <Link to={`/${eventKey}/product-detail/${product.id}`} className="product-title-link">
                        {product.name[currentLocale] || product.name[config.locale]}
                    </Link>
                </h3>

                {/* SKU */}
                <div className="product-sku">
                    SKU: {getSku()}
                </div>

                {/* Description */}
                <p className="product-description">
                    {getDescription()}
                </p>

                {/* Price - Fixed logic */}
                <div className="product-price-section">
                    {price ? (
                        price.discounted ? (
                            <div className="price-container">
                                <div className="price-original">
                                    {formatPrice(price, currentLocale)}
                                </div>
                                <div className="price-discounted">
                                    {formatPrice(price.discounted, currentLocale)}
                                </div>
                                <div className="discount-badge">
                                    SALE
                                </div>
                            </div>
                        ) : (
                            <div className="price-regular">
                                {formatPrice(price, currentLocale)}
                            </div>
                        )
                    ) : (
                        <span className="price-unavailable">Price not available</span>
                    )}
                </div>
            </div>

            {/* Add to Cart Section */}
            <div className="product-actions">
                <div className="quantity-section">
                    <label className="quantity-label">Qty:</label>
                    <div className="quantity-controls">
                        <button
                            className="quantity-btn"
                            onClick={() => setQuantity(Math.max(1, quantity - 1))}
                            disabled={quantity <= 1}
                        >
                            -
                        </button>
                        <input
                            type="number"
                            className="quantity-input"
                            value={quantity}
                            onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                            min="1"
                        />
                        <button
                            className="quantity-btn"
                            onClick={() => setQuantity(quantity + 1)}
                        >
                            +
                        </button>
                    </div>
                </div>

                <button
                    className={`add-to-cart-button ${!context.currency ? 'disabled' : ''}`}
                    onClick={handleAddToCart}
                    disabled={isAdding || !context.currency || getAvailability() === 'Out of Stock'}
                >
                    {isAdding ? 'Adding...' : 'Add to Cart'}
                </button>

                {!context.currency && (
                    <div className="currency-warning">
                        <Link to={`/${eventKey}/context`} className="context-link">Set Currency First</Link>
                    </div>
                )}
            </div>
        </div>
    );
}

export default ProductListEntry;

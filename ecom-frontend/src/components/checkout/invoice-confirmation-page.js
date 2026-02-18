import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, useParams } from 'react-router-dom';
import { getOrderById, ensureOrderExists, getCart, getProductById, getCategoryById } from '../../util/cartUtil';
import InvoiceConfirmation from '../invoice-confirmation';


/**
 * Invoice Confirmation Page - Wrapper component that fetches order data
 * and passes it to the InvoiceConfirmation component
 */
const InvoiceConfirmationPage = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { eventKey } = useParams();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Extracted props for the dumb component
    // Extracted props for the dumb component
    const [products, setProducts] = useState([]);
    const [customerEmail, setCustomerEmail] = useState(null);


    // Helper to format date
    const formatDate = (dateString, options = { day: 'numeric', month: 'short', year: 'numeric' }) => {
        if (!dateString) return '';
        try {
            return new Date(dateString).toLocaleDateString('en-GB', options);
        } catch (e) {
            return dateString;
        }
    };

    useEffect(() => {
        const fetchOrder = async () => {
            const startTime = Date.now();
            const minLoadTime = 2000; // 2 seconds

            try {
                // Get orderId from URL query params or sessionStorage
                let orderId = searchParams.get('orderId') || sessionStorage.getItem('orderId');
                const cartId = sessionStorage.getItem('cartId');

                // If no orderId but we have a cartId, try to find or create the order
                if (!orderId && cartId) {
                    try {
                        const cart = await getCart();
                        if (cart) {
                            const order = await ensureOrderExists(cartId, cart.version);
                            if (order) {
                                orderId = order.id;
                                setOrder(order);
                            }
                        }
                    } catch (e) {
                        console.error('Error ensuring order exists:', e);
                        // Fall through to error handling below if orderId is still null
                    }
                }

                if (!orderId) {
                    setError('No order found. Please complete checkout first.');
                    // Don't disable loading here, wait for timer
                } else {
                    let orderData = await getOrderById(orderId);

                    if (!orderData) {
                        setError('Failed to load order details.');
                        // Don't disable loading here, wait for timer
                    } else {
                        setOrder(orderData);

                        // Extract Order-based data
                        setCustomerEmail(orderData.customerEmail || '');

                        // Process Line Items - Manual Aggregation by Association Key
                        const currency = orderData.totalPrice?.currencyCode || 'USD';
                        
                        // Product Type IDs
                        const PASS_PRODUCT_TYPE_ID = '245f0ef1-aa42-4822-aec3-b77791f57c56';
                        const ADDON_PRODUCT_TYPE_ID = '2e2320cf-8fb9-4a67-898e-75714e566c7d';

                        // Group line items by association-key
                        const associationGroups = {};
                        
                        orderData.lineItems.forEach(item => {
                            const assocKey = item.custom?.fields?.['association-key'];
                            if (assocKey) {
                                if (!associationGroups[assocKey]) {
                                    associationGroups[assocKey] = { passes: [], addons: [] };
                                }
                                
                                const productTypeId = item.productType?.id;
                                if (productTypeId === PASS_PRODUCT_TYPE_ID) {
                                    associationGroups[assocKey].passes.push(item);
                                } else if (productTypeId === ADDON_PRODUCT_TYPE_ID) {
                                    associationGroups[assocKey].addons.push(item);
                                }
                            }
                        });

                        let confirmationProductId = null;
                        const productsList = await Promise.all(Object.entries(associationGroups).map(async ([assocKey, group]) => {
                            // Use the first pass as the representative
                            const firstPass = group.passes[0];
                            if (!firstPass) return null;
                            
                            // Fetch Product Details
                            const productData = await getProductById(firstPass.productId);

                            // Calculate total quantity for all passes in this group
                            const totalPassQuantity = group.passes.reduce((sum, pass) => sum + (pass.quantity || 1), 0);
                            
                            // Use UNIT price directly from the first pass item (Commercetools source of truth)
                            // If discounted, 'value' is original, 'discounted.value' is actual.
                            let unitPassPrice = 0;
                            let unitOriginalPrice = 0;

                            if (firstPass.price) {
                                if (firstPass.price.discounted) {
                                    unitPassPrice = firstPass.price.discounted.value.centAmount;
                                    unitOriginalPrice = firstPass.price.value.centAmount;
                                } else {
                                    unitPassPrice = firstPass.price.value.centAmount;
                                    // No discount in line item structure
                                    unitOriginalPrice = 0; 
                                }
                            }

                            // Product Data Processing
                            let productName = 'Unknown Product';
                            let productLocation = null;
                            let productDate = null;

                            if (productData) {
                                const currentData = productData.masterData?.current || productData.masterData?.staged;

                                // 1. Name
                                const nameObj = currentData?.name;
                                if (nameObj) {
                                    productName = nameObj['en-US'] || nameObj['en'] || Object.values(nameObj)[0];
                                }

                                // 2. Fallback: Check Catalog Price if we don't have an original price yet
                                // This handles cases like "Early Bird" where the selected price is lower but not via structural discount
                                if (unitOriginalPrice === 0 || unitOriginalPrice <= unitPassPrice) {
                                    // Find correct variant
                                    const allVariants = [currentData.masterVariant, ...(currentData.variants || [])];
                                    const variant = allVariants.find(v => v.id === firstPass.variant.id) || currentData.masterVariant;
                                    
                                    if (variant && variant.prices) {
                                        const currency = firstPass.price?.value?.currencyCode || 'USD';
                                        // Try to find the highest price for this currency to show as "Original"
                                        // (Assuming standard price is higher than early bird)
                                        const prices = variant.prices.filter(p => p.value.currencyCode === currency);
                                        if (prices.length > 0) {
                                            // Sort descending
                                            prices.sort((a, b) => b.value.centAmount - a.value.centAmount);
                                            const highestPrice = prices[0].value.centAmount;
                                            
                                            if (highestPrice > unitPassPrice) {
                                                unitOriginalPrice = highestPrice;
                                            }
                                        }
                                    }
                                }

                                // 3. Location (from Category)
                                const categories = currentData?.categories;
                                if (categories && categories.length > 0) {
                                    const categoryData = await getCategoryById(categories[0].id);

                                    if (!confirmationProductId && categoryData?.custom?.fields?.confirmationProduct?.id) {
                                        confirmationProductId = categoryData.custom.fields.confirmationProduct.id;
                                    }

                                    // Check for utilityProduct (Configuration Product)
                                    const utilityProductRef = categoryData?.custom?.fields?.utilityProduct;
                                    if (utilityProductRef) {
                                        let configProduct = utilityProductRef.obj;
                                        if (!configProduct) {
                                            configProduct = await getProductById(utilityProductRef.id);
                                        }

                                        if (configProduct) {
                                            const configAttributes = configProduct.masterData?.current?.masterVariant?.attributes ||
                                                configProduct.masterData?.staged?.masterVariant?.attributes || [];

                                            const eventVenue = configAttributes.find(a => a.name === 'event-venue')?.value;
                                            const eventLocation = configAttributes.find(a => a.name === 'event-location')?.value;

                                            if (eventVenue && eventLocation) {
                                                productLocation = `${eventVenue}, ${eventLocation}`;
                                            } else {
                                                productLocation = eventVenue || eventLocation;
                                            }
                                        }
                                    } else if (categoryData?.custom?.fields?.venue) {
                                        productLocation = categoryData.custom.fields.venue;
                                    }
                                }

                                // 4. Dates (Attributes)
                                const attributes = currentData?.masterVariant?.attributes || currentData?.attributes || [];
                                const startDate = attributes.find(a => a.name === 'pass-validity-start-date' || a.name === 'passValidityStartDate')?.value;
                                const endDate = attributes.find(a => a.name === 'pass-validity-end-date' || a.name === 'passValidityEndDate')?.value;

                                if (startDate && endDate) {
                                    productDate = `${formatDate(startDate)} – ${formatDate(endDate)}`;
                                } else if (startDate) {
                                    productDate = formatDate(startDate);
                                }
                            }

                            // Use UNIT prices
                            const productObj = {
                                id: firstPass.id,
                                name: productName,
                                price: unitPassPrice,
                                originalPrice: unitOriginalPrice > unitPassPrice ? unitOriginalPrice : null,
                                date: productDate,
                                location: productLocation,
                                addOnsCount: group.addons.length,  // Count of addon line items
                                quantity: totalPassQuantity  // Total quantity of passes
                            };

                            return productObj;
                        }));

                        setProducts(productsList.filter(Boolean));

                        if (confirmationProductId) {
                            try {
                                const product = await getProductById(confirmationProductId);
                                if (product) {
                                    const current = product.masterData?.current || product.masterData?.staged;
                                    const attributes = current?.masterVariant?.attributes || [];
                                    const stepsAttr = attributes.find(a => a.name === 'payByInvoiceConfirmation');

                                    if (stepsAttr?.value && Array.isArray(stepsAttr.value)) {
                                        const formattedSteps = stepsAttr.value.map((stepAttrs, index) => {
                                            let title = '';
                                            let description = '';
                                            let icon = 'file';

                                            const getLocText = (val) => {
                                                if (!val) return '';
                                                if (typeof val === 'string') return val;
                                                return val['en-US'] || val['en'] || Object.values(val)[0] || '';
                                            };

                                            if (Array.isArray(stepAttrs)) {
                                                const titleAttr = stepAttrs.find(x => x.name === 'title');
                                                const textAttr = stepAttrs.find(x => x.name === 'text');
                                                icon = 'file';

                                                title = getLocText(titleAttr?.value);
                                                description = getLocText(textAttr?.value);
                                            }
                                            return { title, description, icon };
                                        });
                                        if (formattedSteps.length > 0) setNextSteps(formattedSteps);
                                    }

                                    const timelineAttr = attributes.find(a => a.name === 'invoicePaymentTimeline');
                                    if (timelineAttr?.value) {
                                        setPaymentDueDuration(`${timelineAttr.value} days`);
                                    }
                                }
                            } catch (e) {
                                console.warn("Error fetching invoice confirmation steps:", e);
                            }
                        }

                        // Clear cart from session storage after successful order
                        if (cartId) {
                            sessionStorage.removeItem('cartId');
                            localStorage.removeItem('cartId');
                            sessionStorage.removeItem('productStoreMap');
                            // Notify MiniBasket
                            import('../../util/cartUtil').then(({ emitCartUpdate }) => {
                                emitCartUpdate(null);
                            });
                        }
                    }
                }

            } catch (err) {
                console.error('Error fetching order:', err);
                setError('Failed to load order details.');
            } finally {
                // Ensure explicit 3-second delay
                const elapsedTime = Date.now() - startTime;
                const remainingTime = Math.max(0, minLoadTime - elapsedTime);

                setTimeout(() => {
                    setLoading(false);
                }, remainingTime);
            }
        };

        fetchOrder();
    }, [searchParams]);

    const [nextSteps, setNextSteps] = useState([]);
    const [paymentDueDuration, setPaymentDueDuration] = useState('30 days');



    const handleReturnHome = () => {
        navigate(`/${eventKey}`);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="text-gray-600 text-lg">Loading order details...</div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F9FAFB]">
            <InvoiceConfirmation
                orderData={order}
                products={products}
                customerEmail={customerEmail}
                loading={false}
                error={error}
                onReturnHome={handleReturnHome}
                nextSteps={nextSteps}
                paymentDueDuration={paymentDueDuration}
                sidebar={
                    <div className="hidden lg:block w-[327px] md:w-[400px]">
                        {/* Sidebar placeholder to maintain layout width */}
                    </div>
                }
            />
        </div>
    );
};

export default InvoiceConfirmationPage;

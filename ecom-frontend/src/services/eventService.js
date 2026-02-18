import * as api from '../core/api';
import { CATEGORIES_BY_ID, PRODUCT_DISCOUNTS, CUSTOMER_GROUPS } from '../constants/api';

// Helper to format date range
const formatEventDates = (startDateStr, endDateStr) => {
    if (!startDateStr || !endDateStr) return '';
    const start = new Date(startDateStr);
    const end = new Date(endDateStr);
    const month = start.toLocaleString('default', { month: 'short' });
    const startDay = start.getDate();
    const endDay = end.getDate();
    const year = start.getFullYear();
    return `${month} ${startDay} - ${endDay}, ${year}`;
};

export const fetchEventConfiguration = async (categoryId) => {
    const res = await api.get(CATEGORIES_BY_ID(categoryId), {
        expand: ['custom.fields.utilityProduct', 'custom.fields.policyProduct'],
    });

    if (!res.ok) throw new Error(`Failed to fetch category: ${res.status}`);
    const category = await res.json();

    // Extract utility product data
    const utilityProduct = category.custom?.fields?.utilityProduct?.obj;

    if (!utilityProduct) {
        throw new Error('Utility product not found');
    }

    const masterData = utilityProduct.masterData?.staged || utilityProduct.masterData?.current;
    const attributes = masterData?.masterVariant?.attributes || [];
    const images = masterData?.masterVariant?.images || [];

    // Extract fields
    const logoImage = images.find(img => img.label === 'event-logo');
    const venueAttr = attributes.find(attr => attr.name === 'event-venue');
    const locationAttr = attributes.find(attr => attr.name === 'event-location');
    const startDateAttr = attributes.find(attr => attr.name === 'event-start-date');
    const endDateAttr = attributes.find(attr => attr.name === 'event-end-date');

    // Fetch Product Discount (if configured)
    let discountBanner = null;
    const discountId = process.env.REACT_APP_DISCOUNT_ID;

    // 1. Get Text Content from Category Attributes (Utility Product)
    const discountBannerAttr = attributes.find(attr => attr.name === 'discount-banner');
    let bannerText = { heading: '', description: '' };

    if (discountBannerAttr && Array.isArray(discountBannerAttr.value)) {
        const fields = discountBannerAttr.value;
        bannerText = {
            heading: fields.find(f => f.name === 'heading')?.value || '',
            description: fields.find(f => f.name === 'description')?.value || ''
        };
    }

    if (discountId) {
        try {
            const discountRes = await api.get(PRODUCT_DISCOUNTS(discountId));

            if (!discountRes.ok) throw new Error(`Failed to fetch discount: ${discountRes.status}`);
            const discount = await discountRes.json();

            // 2. Logic: Status & Dates from API
            const now = new Date();
            const validFrom = discount.validFrom ? new Date(discount.validFrom) : null;
            const validUntil = discount.validUntil ? new Date(discount.validUntil) : null;

            const isValidTime = (!validFrom || now >= validFrom) && (!validUntil || now <= validUntil);

            if (discount.isActive && isValidTime) {
                // Combine: Content (Attributes) + Timer (API)
                discountBanner = {
                    heading: bannerText.heading || discount.name['en-US'] || 'Special Offer',
                    description: bannerText.description || discount.description?.['en-US'] || '',
                    countdown: discount.validUntil || null
                };
            }
        } catch (err) {
            console.error('Error fetching discount:', err);
        }
    } else {
        // Fallback: If no API ID, check if "active" in attributes manually (legacy mode)
        if (discountBannerAttr && Array.isArray(discountBannerAttr.value)) {
            const fields = discountBannerAttr.value;
            const isActive = fields.find(f => f.name === 'is-active')?.value;
            // Legacy mode uses attribute countdown
            if (isActive) {
                discountBanner = {
                    heading: bannerText.heading,
                    description: bannerText.description,
                    countdown: fields.find(f => f.name === 'countdown')?.value || null
                };
            }
        }
    }

    // 3. Extract FAQ Data
    const faqHeadingAttr = attributes.find(attr => attr.name === 'faq-section-heading');
    const faqSubheadingAttr = attributes.find(attr => attr.name === 'faq-section-subheading');
    const faqsAttr = attributes.find(attr => attr.name === 'faqs');

    let faqData = {
        heading: faqHeadingAttr?.value || 'Frequently asked questions',
        subheading: faqSubheadingAttr?.value || '',
        items: []
    };

    if (faqsAttr && Array.isArray(faqsAttr.value)) {
        // faqsAttr.value is an array of lists of attributes (nested structure)
        faqData.items = faqsAttr.value.map(faqGroup => {
            // Each faqGroup is a list of attributes [ {name: 'question', ...}, {name: 'answer', ...} ]
            const question = faqGroup.find(f => f.name === 'question')?.value || '';
            const answer = faqGroup.find(f => f.name === 'answer')?.value || '';
            return { question, answer };
        });
    }

    // 4. Extract Content Blocks
    const contentBlocksAttr = attributes.find(attr => attr.name === 'content-blocks');
    const contentBlocButtonLabelAttr = attributes.find(attr => attr.name === 'content-block-button-label');
    const buttonLabel = contentBlocButtonLabelAttr?.value || 'Learn more';

    let contentBlocks = [];
    if (contentBlocksAttr && Array.isArray(contentBlocksAttr.value)) {
        contentBlocks = contentBlocksAttr.value.map(blockGroup => {
            const heading = blockGroup.find(f => f.name === 'heading')?.value || '';
            const description = blockGroup.find(f => f.name === 'description')?.value || '';
            // Assuming linkUrl might be added later or defaults to '#'
            // If the structure has linkUrl, we would extract it here.
            // For now, mapping to title/description as expected by ContentBlock
            return {
                title: heading,
                description: description,
                linkUrl: '#' // Default link
            };
        });
    }

    // 5. Extract Group Discount
    const groupDiscountAttr = attributes.find(attr => attr.name === 'group-discount');
    let groupDiscount = {};
    if (groupDiscountAttr && Array.isArray(groupDiscountAttr.value)) {
        const fields = groupDiscountAttr.value;
        groupDiscount = {
            heading: fields.find(f => f.name === 'heading')?.value || '',
            subheading: fields.find(f => f.name === 'subheading')?.value || ''
        };
    }

    // 6. Extract Discount Blocks
    const discountBlocksAttr = attributes.find(attr => attr.name === 'discount-blocks');
    let discountBlocks = [];
    if (discountBlocksAttr && Array.isArray(discountBlocksAttr.value)) {
        discountBlocks = discountBlocksAttr.value.map(blockGroup => {
            const heading = blockGroup.find(f => f.name === 'heading')?.value || '';
            const subheading = blockGroup.find(f => f.name === 'subheading')?.value || '';
            const bullets = blockGroup.find(f => f.name === 'description-bullets')?.value || [];
            return {
                heading,
                subheading,
                'description-bullets': bullets
            };
        });
    }

    // 7. Extract Promo Banner
    const promoBannerAttr = attributes.find(attr => attr.name === 'promo-banner');
    let promoBanner = null;
    if (promoBannerAttr && Array.isArray(promoBannerAttr.value)) {
        const fields = promoBannerAttr.value;
        const isActive = fields.find(f => f.name === 'is-active')?.value || false;
        if (isActive) {
            promoBanner = {
                description: fields.find(f => f.name === 'description')?.value || ''
            };
        }
    }

    // 8. Extract Policy Product
    const policyProductObj = category.custom?.fields?.policyProduct?.obj;
    let policyProduct = null;

    if (policyProductObj) {
        const policyMasterData = policyProductObj.masterData?.staged || policyProductObj.masterData?.current;
        const policyAttributes = policyMasterData?.masterVariant?.attributes || [];
        const policySectionsAttr = policyAttributes.find(attr => attr.name === 'policy-sections');

        let sections = [];
        if (policySectionsAttr && Array.isArray(policySectionsAttr.value)) {
            // policySectionsAttr.value is an array of section objects
            // Each section object is an array of attributes: [{name: 'section-heading', value: '...'}, {name: 'section-body', value: '...'}]
            sections = policySectionsAttr.value.map(sectionAttributes => {
                const heading = sectionAttributes.find(attr => attr.name === 'section-heading')?.value || '';
                const body = sectionAttributes.find(attr => attr.name === 'section-body')?.value || '';
                return { heading, body };
            });
        }

        policyProduct = {
            title: policyMasterData?.name?.['en-US'] || '',
            description: policyMasterData?.description?.['en-US'] || '',
            sections: sections
        };
    }

    return {
        logoUrl: logoImage?.url || null,
        venue: venueAttr?.value || '',
        location: locationAttr?.value || '',
        dates: formatEventDates(startDateAttr?.value, endDateAttr?.value),
        startDate: startDateAttr?.value,
        endDate: endDateAttr?.value,
        discountBanner,
        faqData,
        contentBlocks,
        contentBlockButtonLabel: buttonLabel,
        groupDiscount,
        discountBlocks,
        promoBanner,
        policyProduct,
        // Payment configuration from category custom fields
        paymentMethodsConfig: category.custom?.fields?.['payment-methods-config'] || 'card-only',
        invoiceMinThreshold: category.custom?.fields?.['invoice-min-threshold'] || null,
        invoiceCutoffDays: category.custom?.fields?.['invoice-cutoff-days'] || 0,
    };
};

export const fetchCustomerGroups = async () => {
    try {
        const res = await api.get(CUSTOMER_GROUPS);

        if (!res.ok) throw new Error(`Failed to fetch customer groups: ${res.status}`);
        return await res.json();
    } catch (error) {
        console.error('Error fetching customer groups:', error);
        return null;
    }
};

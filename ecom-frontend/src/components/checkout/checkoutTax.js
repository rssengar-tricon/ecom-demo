/**
 * Tax calculation helpers for checkout (external tax API + request builders).
 * No React; receives cart/address as arguments.
 */
import * as api from '../../core/api';
import { PRODUCTS } from '../../constants/api';

export const fetchCognitoToken = async () => {
  const res = await fetch(
    process.env.REACT_APP_UNPT_TOKEN_URL,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: process.env.REACT_APP_UNPT_CLIENT_ID,
        client_secret: process.env.REACT_APP_UNPT_CLIENT_SECRET,
      }).toString(),
    }
  );

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Token error: ${res.status} ${txt}`);
  }

  const data = await res.json();
  return data.access_token;
};

export const callTaxApiDirect = async (taxBody) => {
  const accessToken = await fetchCognitoToken();

  const taxRes = await fetch(
    process.env.REACT_APP_UNPT_TAX_URL,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(taxBody),
    }
  );

  if (!taxRes.ok) {
    const txt = await taxRes.text();
    throw new Error(`Tax API error: ${taxRes.status} ${txt}`);
  }

  return taxRes.json();
};

export const normalizeTaxResult = (taxResult, currentCart) => {
  const subtotal = (currentCart.totalPrice?.centAmount || 0) / 100;
  const discountAmount = (currentCart.totalDiscount || 0) / 100;

  const data = taxResult?.data || {};
  const apiLineItems = data.lineItems || [];

  const firstLinePriceData =
    apiLineItems[0] && apiLineItems[0].priceData
      ? apiLineItems[0].priceData
      : null;

  const taxRate =
    firstLinePriceData && typeof firstLinePriceData.taxRate === 'number'
      ? firstLinePriceData.taxRate
      : 0;

  const taxAmount = subtotal * taxRate;
  const grandTotal = subtotal + taxAmount;

  return {
    raw: taxResult,
    taxAmount,
    taxRate,
    grandTotal,
    subtotal,
    discountAmount,
    lineItems: apiLineItems,
  };
};

export const buildTaxedPriceActions = (taxSummary, currentCart, preferredCountry) => {
  if (!taxSummary || !taxSummary.lineItems || taxSummary.lineItems.length === 0) {
    console.warn('No tax line items available to create tax actions');
    return [];
  }

  const actions = [];
  const cartLineItems = currentCart?.lineItems ?? [];
  const shippingCountry = preferredCountry || currentCart?.shippingAddress?.country || currentCart?.country;

  cartLineItems.forEach((cartItem, idx) => {
    if (!cartItem || idx >= taxSummary.lineItems.length) return;

    const apiTaxData = taxSummary.lineItems[idx];
    const taxRate = apiTaxData.priceData?.taxRate ?? 0;

    actions.push({
      action: 'setLineItemTaxRate',
      lineItemId: cartItem.id,
      externalTaxRate: {
        name: 'Custom Tax',
        amount: taxRate,
        country: shippingCountry,
        includedInPrice: false,
      },
    });
  });

  return actions;
};

export const fetchProductDescriptions = async (cart) => {
  const productIds = (cart.lineItems || []).map((item) => item.productId);
  if (productIds.length === 0) return {};

  const uniqueIds = [...new Set(productIds)];
  const where = `id in ("${uniqueIds.join('","')}")`;

  try {
    const res = await api.get(PRODUCTS, { where, limit: '50' });

    if (!res.ok) throw new Error(`Failed to fetch products: ${res.status}`);
    const data = await res.json();

    const map = {};
    (data.results || []).forEach((prod) => {
      const descObj = prod.masterData?.current?.description;
      const desc =
        descObj?.['en-US'] || descObj?.['en'] || Object.values(descObj || {})[0];
      if (desc) {
        map[prod.id] = desc;
      }
    });
    return map;
  } catch (e) {
    console.warn('Failed to fetch product descriptions for tax', e);
    return {};
  }
};

export const buildExactTaxRequest = (
  cart,
  billingAddress = {},
  shippingAddress = {},
  productDescriptions = {},
  userProfileId = ''
) => {
  const getProductName = (item) => {
    if (item.name && typeof item.name === 'object') {
      return (
        item.name['en-US'] ||
        item.name['en'] ||
        Object.values(item.name)[0] ||
        'Sample Product'
      );
    }
    return item.name || 'Sample Product';
  };

  const toLine1 = (addr) => {
    const street = (addr.streetName || addr.street || '').trim();
    const number = (addr.houseNumber || addr.streetNumber || '').trim();
    const combo = `${street} ${number}`.trim();
    return combo || '';
  };

  const dateStr = new Date().toISOString().slice(0, 10);

  const billing = {
    line1: billingAddress ? toLine1(billingAddress) : '',
    line2: billingAddress?.line2 || '',
    city: billingAddress?.city || '',
    county: billingAddress?.county || '',
    province: billingAddress?.province || '',
    state: billingAddress?.state || '',
    country: billingAddress?.country || '',
    postalCode: billingAddress?.postalCode || '',
    type: 'billing',
    customFields: [
      { name: 'countryName', value: billingAddress?.countryName || '' },
      { name: 'stateCode', value: '' },
      { name: 'taxNumber', value: billingAddress?.taxNumber || '' },
      { name: 'userProfileId', value: userProfileId || '' },
    ],
  };

  const shipping = {
    line1: toLine1(shippingAddress),
    line2: shippingAddress?.line2 || '',
    city: shippingAddress?.city || '',
    county: shippingAddress?.county || '',
    province: shippingAddress?.province || '',
    state: shippingAddress?.state || '',
    country: shippingAddress?.country || '',
    postalCode: shippingAddress?.postalCode || '',
    type: 'shipping',
    customFields: [
      { name: 'countryName', value: shippingAddress?.countryName || '' },
      { name: 'stateCode', value: '' },
      { name: 'taxNumber', value: shippingAddress?.taxNumber || '' },
      { name: 'userProfileId', value: userProfileId || '' },
    ],
  };

  const shipFrom = {
    street: toLine1(shippingAddress),
    city: shippingAddress?.city || '',
    county: shippingAddress?.county || '',
    province: shippingAddress?.province || '',
    state: shippingAddress?.state || '',
    country: shippingAddress?.country || '',
    postalCode: shippingAddress?.postalCode || '',
  };

  const eventLocation = {
    street: toLine1(shippingAddress),
    city: shippingAddress?.city || '',
    county: shippingAddress?.county || '',
    province: shippingAddress?.province || '',
    state: shippingAddress?.state || '',
    country: shippingAddress?.country || '',
    postalCode: shippingAddress?.postalCode || '',
  };

  const currencyCode =
    cart?.totalPrice?.currencyCode || cart?.currency || 'GBP';

  const getAttributeValue = (item, attrName) => {
    const attributes = item.variant?.attributes || [];
    const attr = attributes.find((a) => a.name === attrName);
    return attr ? attr.value : null;
  };

  const lineItems = (cart.lineItems ?? [])
    .filter(Boolean)
    .map((item, idx) => ({
      lineReference: idx + 1,
      transactionType: getAttributeValue(item, 'transactionType'),
      pointOfTitleTransfer: getAttributeValue(item, 'pointOfTitleTransfer') || 'I',
      priceData: {
        unitAmount: Math.round(
          (item.price?.value?.centAmount ?? 0) / 100
        ),
        productData: {
          name: getProductName(item),
          description: productDescriptions[item.productId],
          categoryCode: getAttributeValue(item, 'ProductTaxCategory'),
        },
      },
      customAttributes: [{ name: null, value: null }],
    }));

  const consumerIdentifier = process.env.REACT_APP_UNPT_CONSUMER_IDENTIFIER;
  const baseId = cart?.id || Date.now().toString();

  return {
    meta: {
      requestId: cart?.id || baseId,
      consumerIdentifier,
      primaryLanguage: 'en',
    },
    data: {
      orderId: cart?.id || baseId,
      orderDate: dateStr,
      account: {
        taxNumber: billingAddress?.taxNumber || null,
      },
      customer: {
        address: [billing, shipping],
      },
      currency: currencyCode,
      shipFrom,
      eventLocation,
      tax: { isExempt: { all: false } },
      customAttributes: [{ name: null, value: null }],
      lineItems,
    },
  };
};

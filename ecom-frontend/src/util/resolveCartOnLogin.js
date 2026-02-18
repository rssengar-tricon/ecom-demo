// SINGLE AUTHORITY: Resolve cart on login
// This MUST be called immediately after login, before any other cart operations
export const resolveCartOnLogin = async () => {
    const api = getApiRoot();
    if (!api) {
        console.error('API client not initialized');
        sessionStorage.setItem('cartResolved', 'true');
        return null;
    }

    let customerEmail = null;
    const pingUserStr = sessionStorage.getItem('ping_user_info') || localStorage.getItem('ping_user_info');

    if (pingUserStr) {
        try {
            customerEmail = JSON.parse(pingUserStr).email;
        } catch (e) {
            console.warn('Failed to parse user info:', e);
        }
    }

    if (!customerEmail) {
        customerEmail = localStorage.getItem('ping_email');
    }

    if (!customerEmail) {
        console.warn('Cannot resolve cart: no email');
        sessionStorage.setItem('cartResolved', 'true');
        return null;
    }

    // console.log(`Resolving cart for ${customerEmail}`);

    try {
        const res = await api
            .carts()
            .get({
                queryArgs: {
                    where: `customerEmail="${customerEmail}" AND cartState="Active" AND lineItems is not empty()`,
                    sort: 'lastModifiedAt desc',
                    limit: 1,
                    expand: queryArgs.expand
                }
            })
            .execute();

        if (res?.body?.results?.length > 0) {
            const cart = res.body.results[0];
            // console.log(`Cart resolved: ${cart.id} with ${cart.lineItems?.length || 0} items`);
            sessionStorage.setItem('cartId', cart.id);
            localStorage.setItem('cartId', cart.id);
            // Emit cart update event
            emitCartUpdate(cart);
            sessionStorage.setItem('cartResolved', 'true');

            return cart;
        } else {
            sessionStorage.setItem('cartResolved', 'true');

            return null;
        }
    } catch (error) {
        console.error('Error resolving cart on login:', error);

        sessionStorage.setItem('cartResolved', 'true');

        return null;
    }
};

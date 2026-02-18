import config from '../../config';
import * as api from '../../core/api';
import { PRODUCT_PROJECTIONS } from '../../constants/api';
import { useEffect, useState, useContext } from 'react';
import ProductListEntry from './product-list-entry';
import { setQueryArgs } from '../../util/searchUtil';
import AppContext from '../../appContext';
import './product-list.css';

const ProductList = (props) => {
    const [context] = useContext(AppContext);
    let [products, setProducts] = useState([]);

    useEffect(() => {
        getProducts(props.search);
    }, [props.search, context.locale]);

    const getProducts = async (searchStr) => {
        const queryArgs = {
            ...setQueryArgs(),
            limit: 50
        };

        if (searchStr && searchStr.trim()) {
            queryArgs[`name.${context.locale || config.locale}`] = searchStr;
            queryArgs.fuzzy = true;
        }

        queryArgs.expand = [
            'masterVariant.price.discounted.discount',
        ];

        try {
            const params = {};
            Object.entries(queryArgs).forEach(([key, value]) => {
                if (Array.isArray(value)) {
                    params[key] = value;
                } else if (value !== undefined && value !== null) {
                    params[key] = String(value);
                }
            });

            const res = await api.get(PRODUCT_PROJECTIONS, params);

            if (!res.ok) throw new Error(`Failed to fetch products: ${res.status}`);
            const data = await res.json();

            if (data && data.results) {
                setProducts(data.results);
            }
        } catch (err) {
            console.error('Error fetching product projections:', err);
        }
    };

    if (products.length === 0) {
        return (
            <div className="no-results">No products found</div>
        )
    }


    return (
        <div className="products-grid-container">
            <div className="products-grid">
                {products.map((product, index) =>
                    <ProductListEntry
                        key={product.id}
                        product={product}
                    />
                )}
            </div>
        </div>
    );
}

export default ProductList;

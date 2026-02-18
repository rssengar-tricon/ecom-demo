import config from "../../config";
import { formatDiscount, formatPrice } from '../../util/priceUtil';

const LineItemPriceInfo = ({ price, locale = config.locale }) => {

  // console.log('price', price);
  if (!price) {
    return <span>n/a</span>;
  }

  return (
    <span>
      {
        price.discounted ?
          <span>
            <strike>{formatPrice(price, locale)}</strike> {formatPrice(price.discounted, locale)}<br />
            <span class="small">
              <em>{formatDiscount(price.discounted.discount.obj)} off</em><br />
              Product Discount Name:<br /> {price.discounted.discount.obj.name[locale] || price.discounted.discount.obj.name[config.locale]}
            </span>
          </span>
          :
          <span>{formatPrice(price, locale)}</span>
      }
    </span>
  )
}

export default LineItemPriceInfo;

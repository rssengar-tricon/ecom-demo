import axios from "axios";
import { fetchUnptTaxToken } from "../../../unpt-tax/token";
import type { TaxCalculationRequest, TaxCalculationResponse } from "./model";
import type { TaxRepository } from "./repo";
import { getUnptConfig } from "../../../config/unpt";
import { CommercetoolsCartRepository } from "../cart/repo.commercetools";
import {
  TRANSACTION_TYPE,
  POINT_OF_TITLE_TRANSFER,
  CATEGORY_CODE,
} from "../constants/taxConstants";

export class CommercetoolsTaxRepository implements TaxRepository {
  private cartRepository = new CommercetoolsCartRepository();

  async calculateTax(
    requestBody: TaxCalculationRequest,
    req?: any
  ): Promise<TaxCalculationResponse> {
    const config = getUnptConfig();
    let cart: any;
    let accessToken: string;
    if (
      !requestBody.data.lineItems ||
      requestBody.data.lineItems.length === 0
    ) {
      const cartId = requestBody.data.orderId;
      if (!cartId)
        throw new Error(
          "orderId (cartId) required in request body to build lineItems"
        );
      [cart, accessToken] = await Promise.all([
        this.cartRepository.getCartModel(cartId, req),
        fetchUnptTaxToken(),
      ]);
      requestBody.meta.consumerIdentifier = config.customerIdentifier;
      requestBody.data.lineItems = cart.lineItems.map(
        (item: any, idx: number) => {
          let transactionTypeValue = TRANSACTION_TYPE;
          if (item.variant && Array.isArray(item.variant.attributes)) {
            const txTypeAttr = item.variant.attributes.find(
              (attr: any) => attr.name === "transactionType"
            );
            if (txTypeAttr && txTypeAttr.value) {
              transactionTypeValue = txTypeAttr.value;
            }
          }
          return {
            lineReference: idx + 1,
            quantity: item.quantity,
            transactionType: transactionTypeValue,
            pointOfTitleTransfer: POINT_OF_TITLE_TRANSFER,
            priceData: {
              unitAmount:
                ((item.totalPrice?.centAmount ?? 0) / 100) / item.quantity,
              productData: {
                name: item.name ? Object.values(item.name)[0] : "",
                description: item.name ? Object.values(item.name)[0] : "",
                categoryCode: CATEGORY_CODE,
              },
            },
            customAttributes:
              item.custom?.fields?.customAttributes || [
                {
                  name: null as string | null,
                  value: null as string | null,
                },
              ],
          };
        }
      );
    } else {
      accessToken = await fetchUnptTaxToken();
    }
    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
      customerIdentifier: config.customerIdentifier,
    };

    const response = await axios.post(config.taxUrl, requestBody, { headers });
    return response.data;
  }
}

export const COMMERCETOOLS_CONSTANTS = {
    SNS: {
        HEADER_MESSAGE_TYPE: 'x-amz-sns-message-type',
        TYPE_SUBSCRIPTION_CONFIRMATION: 'SubscriptionConfirmation',
        TYPE_UNSUBSCRIBE_CONFIRMATION: 'UnsubscribeConfirmation',
        TYPE_NOTIFICATION: 'Notification',
    },
    RESOURCE_TYPES: {
        CATEGORY: 'category',
    },
    MESSAGE_TYPES: {
        CATEGORY_CREATED: 'CategoryCreated',
        CATEGORY_DELETED: 'CategoryDeleted',
        RESOURCE_DELETED: 'ResourceDeleted',
        RESOURCE_CREATED: 'ResourceCreated',
        CATEGORY_CUSTOM_FIELD_CHANGED: 'CategoryCustomFieldChanged',
        CATEGORY_SLUG_CHANGED: 'CategorySlugChanged',
    },
    CUSTOM_FIELDS: {
        IS_QR_JOURNEY: 'is-qr-journey',
    },
    DEFAULTS: {
        FRONTEND_URL: 'http://localhost:3001',
        QR_FILENAME: 'category-qr-code.png',
    },
    MIME_TYPES: {
        PNG: 'image/png',
    },
    ACTIONS: {
        SET_IMAGE_LABEL: 'setImageLabel',
        ADD_TO_CATEGORY: 'addToCategory',
        REMOVE_IMAGE: 'removeImage',
    },
    URL_PARAMS: {
        UTM_SOURCE_QR: '?utm_source=qrcode',
    }
} as const;

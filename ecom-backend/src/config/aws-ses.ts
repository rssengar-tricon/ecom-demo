import * as dotenv from 'dotenv';

dotenv.config();

export const awsSESConfig = {
  region: process.env.AWS_SES_REGION || 'ap-south-1',
  credentials: {
    accessKeyId: process.env.AWS_SES_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SES_SECRET_ACCESS_KEY!
  },
  senderEmail: process.env.AWS_SES_SENDER_EMAIL!
};

// Validate required environment variables
if (!awsSESConfig.credentials.accessKeyId) {
  throw new Error('AWS_SES_ACCESS_KEY_ID is required in .env file');
}

if (!awsSESConfig.credentials.secretAccessKey) {
  throw new Error('AWS_SES_SECRET_ACCESS_KEY is required in .env file');
}

if (!awsSESConfig.senderEmail) {
  throw new Error('AWS_SES_SENDER_EMAIL is required in .env file');
}

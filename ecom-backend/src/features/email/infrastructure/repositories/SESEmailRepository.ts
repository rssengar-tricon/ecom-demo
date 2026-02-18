import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import { EmailRepository } from '../../domain/repositories/EmailRepository';
import { Email } from '../../domain/entities/Email';
import { awsSESConfig } from '../../../../config/aws-ses';

export class SESEmailRepository implements EmailRepository {
  private sesClient: SESClient;

  constructor() {
    this.sesClient = new SESClient({
      region: awsSESConfig.region,
      credentials: awsSESConfig.credentials
    });
  }

  async sendEmail(email: Email): Promise<void> {
    const command = new SendEmailCommand({
      Source: email.from,
      Destination: {
        ToAddresses: [email.to]
      },
      Message: {
        Subject: {
          Data: email.subject,
          Charset: 'UTF-8'
        },
        Body: {
          Html: {
            Data: email.htmlContent,
            Charset: 'UTF-8'
          },
          ...(email.textContent && {
            Text: {
              Data: email.textContent,
              Charset: 'UTF-8'
            }
          })
        }
      }
    });

    try {
      await this.sesClient.send(command);
    } catch (error) {
      console.error('[SESEmailRepository] Failed to send email:', error);
      throw new Error(`Failed to send email: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

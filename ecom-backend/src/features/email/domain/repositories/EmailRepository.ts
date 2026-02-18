import { Email } from '../entities/Email';

export interface EmailRepository {
  sendEmail(email: Email): Promise<void>;
}

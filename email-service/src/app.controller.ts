import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { MailService, type WelcomeEmailPayload } from './mail.service.js';

@Controller()
export class AppController {
  constructor(private readonly mailService: MailService) {}

  @EventPattern('user_registered')
  async handleUserRegistered(@Payload() payload: WelcomeEmailPayload) {
    await this.mailService.sendWelcomeEmail(payload);
  }
}

import { Injectable, OnModuleInit } from '@nestjs/common';
import nodemailer, { Transporter } from 'nodemailer';

export interface WelcomeEmailPayload {
  email: string;
  name: string;
  role: string;
}

@Injectable()
export class MailService implements OnModuleInit {
  private transporter: Transporter | null = null;
  private isTestAccount = false;

  async onModuleInit() {
    const smtpHost = process.env['SMTP_HOST'];
    const smtpUser = process.env['SMTP_USER'];
    const smtpPass = process.env['SMTP_PASS'];

    if (smtpHost && smtpUser && smtpPass) {
      this.transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number(process.env['SMTP_PORT'] ?? 587),
        secure: process.env['SMTP_SECURE'] === 'true',
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      return;
    }

    const testAccount = await nodemailer.createTestAccount();
    this.isTestAccount = true;
    this.transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  }

  async sendWelcomeEmail(payload: WelcomeEmailPayload) {
    if (!this.transporter) {
      return;
    }

    const info = await this.transporter.sendMail({
      from: process.env['SMTP_FROM'] ?? '"Food Delivery" <no-reply@delivery.local>',
      to: payload.email,
      subject: 'Добро пожаловать в сервис доставки!',
      text: `Привет, ${payload.name}! Вы успешно зарегистрировались с ролью ${payload.role}.`,
      html: `<h2>Привет, ${payload.name}!</h2><p>Вы успешно зарегистрировались с ролью <b>${payload.role}</b>.</p>`,
    });

    console.log(`Письмо отправлено на ${payload.email}`);
    if (this.isTestAccount) {
      console.log(`Просмотр письма: ${nodemailer.getTestMessageUrl(info)}`);
    }
  }
}

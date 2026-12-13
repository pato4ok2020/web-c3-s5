import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Collection, MongoClient } from 'mongodb';

export interface ErrorLogEntry {
  statusCode: number;
  method: string;
  path: string;
  message: unknown;
  stack: string | null;
  userId: string | null;
  createdAt: Date;
}

@Injectable()
export class ErrorLogService implements OnModuleInit, OnModuleDestroy {
  private client: MongoClient | null = null;
  private collection: Collection<ErrorLogEntry> | null = null;

  async onModuleInit() {
    const mongoUrl = process.env['MONGODB_URL'];
    if (!mongoUrl) {
      throw new Error('MONGODB_URL не задан в .env');
    }

    this.client = new MongoClient(mongoUrl);
    await this.client.connect();
    this.collection = this.client.db().collection<ErrorLogEntry>('error_logs');
    console.log('Соединение с MongoDB работает');
  }

  async onModuleDestroy() {
    await this.client?.close();
  }

  async logError(entry: ErrorLogEntry) {
    if (!this.collection) {
      return;
    }

    try {
      await this.collection.insertOne(entry);
    } catch (error) {
      console.error('Ошибка записи лога в MongoDB:', error);
    }
  }
}

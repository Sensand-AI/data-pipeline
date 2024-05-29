import 'source-map-support/register';
import './lib/tracer';

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Callback, Context, Handler } from 'aws-lambda';
import { EventService } from './event/event.service';
import { PinoLogger } from 'nestjs-pino';

// https://docs.nestjs.com/faq/serverless#using-standalone-application-feature
export const handler: Handler = async (
  event: any,
  context: Context,
  callback: Callback,
) => {
  const appContext = await NestFactory.createApplicationContext(AppModule, { bufferLogs: true });
  appContext.useLogger(appContext.get(PinoLogger));

  const eventService = appContext.get(EventService);
  const result = eventService.process(event);
  appContext.flushLogs();
  return result;
};

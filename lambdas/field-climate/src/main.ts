import 'source-map-support/register';
import './lib/tracer';

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from 'nestjs-pino';
import { EventService } from './event/event.service';
import { Callback, Context, Handler } from 'aws-lambda';

export const handler: Handler = async (
  event: any,
  context: Context,
  callback: Callback,
) => {
  const appContext = await NestFactory.createApplicationContext(AppModule, {
    bufferLogs: true,
  });
  appContext.useLogger(appContext.get(Logger));

  const eventService = appContext.get(EventService);
  const result = eventService.process(event);
  appContext.flushLogs();
  return result;
};

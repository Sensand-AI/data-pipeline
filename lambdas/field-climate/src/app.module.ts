import { Module } from '@nestjs/common';
import { EventModule } from './event/event.module';
import { LoggerModule } from 'nestjs-pino';
import { EventService } from './event/event.service';
import { PIPELINE_KYSELY_PROVIDER } from './lib/providers/pipeline-kysely.provider';
import { LAND_MANAGEMENT_KYSELY_PROVIDER } from './lib/providers/land-management-kysely.provider';

const options =
  process.env.environment === 'development'
    ? {
        pinoHttp: {
          transport: {
            target: 'pino-pretty',
            options: {
              colorize: true,
              translateTime: true,
              ignore: 'pid,hostname',
              singleLine: true,
            },
          },
        },
      }
    : {};

@Module({
  imports: [LoggerModule.forRoot(options), EventModule],
  providers: [EventService, PIPELINE_KYSELY_PROVIDER, LAND_MANAGEMENT_KYSELY_PROVIDER],
})
export class AppModule {}

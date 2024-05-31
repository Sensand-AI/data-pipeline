import { Module } from '@nestjs/common';
import { EventModule } from './event/event.module';
import { LoggerModule } from 'nestjs-pino';
import { KYSELY_PROVIDER } from './lib/providers/kysely.provider';
import { EventService } from './event/event.service';

@Module({
  imports: [LoggerModule.forRoot(), EventModule],
  providers: [EventService, KYSELY_PROVIDER],
})
export class AppModule {}

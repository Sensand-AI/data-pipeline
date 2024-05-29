import { Module } from '@nestjs/common';
import { EventModule } from './event/event.module';
import { EventService } from './event/event.service';
import { LoggerModule } from 'nestjs-pino';

@Module({
  imports: [LoggerModule.forRoot()],
  providers: [EventService, EventModule],
})
export class AppModule {}

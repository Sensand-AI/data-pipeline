import { Module } from '@nestjs/common';
import { EventService } from './event.service';
import { KYSELY_PROVIDER } from '../lib/providers/kysely.provider';

@Module({
  imports: [],
  providers: [EventService, KYSELY_PROVIDER],
})
export class EventModule {}

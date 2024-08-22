import { Module } from '@nestjs/common';
import { EventService } from './event.service';
import { PIPELINE_KYSELY_PROVIDER } from '../lib/providers/pipeline-kysely.provider';
import { LAND_MANAGEMENT_KYSELY_PROVIDER } from 'src/lib/providers/land-management-kysely.provider';

@Module({
  imports: [],
  providers: [EventService, PIPELINE_KYSELY_PROVIDER, LAND_MANAGEMENT_KYSELY_PROVIDER],
})
export class EventModule {}

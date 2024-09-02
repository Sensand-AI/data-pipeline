import { Module } from '@nestjs/common';
import { EventService } from './event.service';
import { PIPELINE_KYSELY_PROVIDER } from '../lib/providers/pipeline-kysely.provider';
import { LAND_MANAGEMENT_KYSELY_PROVIDER } from 'src/lib/providers/land-management-kysely.provider';
import { AwsCryptoService } from '../lib/services/aws-crypto.service';

@Module({
  imports: [],
  providers: [AwsCryptoService, EventService, PIPELINE_KYSELY_PROVIDER, LAND_MANAGEMENT_KYSELY_PROVIDER],
})
export class EventModule {}

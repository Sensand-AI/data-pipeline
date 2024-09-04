import { Module } from "@nestjs/common";
import { LAND_MANAGEMENT_KYSELY_PROVIDER } from "src/lib/providers/land-management-kysely.provider";
import { PIPELINE_KYSELY_PROVIDER } from "src/lib/providers/pipeline-kysely.provider";
import { EventService } from "./event.service";

@Module({
  imports: [],
  providers: [EventService, LAND_MANAGEMENT_KYSELY_PROVIDER, PIPELINE_KYSELY_PROVIDER],
})
export class EventModule {}

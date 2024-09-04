import { Module } from "@nestjs/common";
import { EventModule } from "./event/event.module";
import { LoggerModule } from "nestjs-pino";
import { LAND_MANAGEMENT_KYSELY_PROVIDER } from "./lib/providers/land-management-kysely.provider";
import { PIPELINE_KYSELY_PROVIDER } from "./lib/providers/pipeline-kysely.provider";
import { EventService } from "./event/event.service";

@Module({
  imports: [LoggerModule.forRoot(), EventModule],
  providers: [EventService, LAND_MANAGEMENT_KYSELY_PROVIDER, PIPELINE_KYSELY_PROVIDER],
})
export class AppModule {}

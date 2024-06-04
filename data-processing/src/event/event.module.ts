import { Module } from "@nestjs/common";
import { KYSELY_PROVIDER } from "src/lib/providers/kysely.provider";
import { EventService } from "./event.service";

@Module({
  imports: [],
  providers: [EventService, KYSELY_PROVIDER],
})
export class EventModule {}

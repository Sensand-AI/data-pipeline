import { Module } from "@nestjs/common";
import { EventModule } from "./event/event.module";
import { LoggerModule } from "nestjs-pino";
import { EventService } from "./event/event.service";

@Module({
  imports: [LoggerModule.forRoot(), EventModule],
  providers: [EventService],
})
export class AppModule {}

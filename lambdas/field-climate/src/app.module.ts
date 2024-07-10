import { Module } from "@nestjs/common";
import { EventModule } from "./event/event.module";
import { LoggerModule } from "nestjs-pino";
import { EventService } from "./event/event.service";
import { KYSELY_PROVIDER } from "./lib/providers/kysely.provider";

@Module({
  imports: [LoggerModule.forRoot({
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
  }), EventModule],
  providers: [EventService, KYSELY_PROVIDER],
})
export class AppModule {}

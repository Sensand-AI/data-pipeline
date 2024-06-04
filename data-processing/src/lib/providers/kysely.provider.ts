import { db, K } from "../database/db";

export const KYSELY_PROVIDER: {
  provide: string;
  useValue: K;
} = {
  provide: "kysely",
  useValue: db,
};

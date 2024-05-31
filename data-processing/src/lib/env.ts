import { ZodError, z } from 'zod';
import { Logger } from '@nestjs/common';

const zStringAsNumber = z.string().refine((val) => !isNaN(Number(val)));

const logger = new Logger('ENV');

const ENV_SCHEMA = z.object({
  NODE_ENV: z.enum(['production', 'development', 'test']).optional(),
  POSTGRES_USER: z.string(),
  POSTGRES_PASSWORD: z.string(),
  POSTGRES_DB: z.string(),
  POSTGRES_PORT: zStringAsNumber,
  POSTGRES_HOST: z.string().min(1),
});

let envResult: z.infer<typeof ENV_SCHEMA>;
try {
  envResult = ENV_SCHEMA.parse(process.env);
} catch (err) {
  if (err instanceof ZodError) {
    logger.error({
      message: 'missing env',
      errors: err.errors,
    });
  } else {
    logger.error({
      message: 'unexpected error',
      error: err,
    });
  }

  process.exit(1);
}

export const ENV = envResult;

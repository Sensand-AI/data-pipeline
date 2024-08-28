import { db, PipelineK } from '../database/pipeline-db';

export const PIPELINE_KYSELY_PROVIDER: {
  provide: string;
  useValue: PipelineK;
} = {
  provide: 'pipelineKysely',
  useValue: db,
};

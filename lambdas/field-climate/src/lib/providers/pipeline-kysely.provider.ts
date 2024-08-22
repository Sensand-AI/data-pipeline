import { db, pipelineK } from '../database/pipeline-db';

export const PIPELINE_KYSELY_PROVIDER: {
  provide: string;
  useValue: pipelineK;
} = {
  provide: 'pipelineKysely',
  useValue: db,
};

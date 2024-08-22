import { db, landManagementK } from '../database/land-management-db';

export const LAND_MANAGEMENT_KYSELY_PROVIDER: {
  provide: string;
  useValue: landManagementK;
} = {
  provide: 'landManagementKysely',
  useValue: db,
};

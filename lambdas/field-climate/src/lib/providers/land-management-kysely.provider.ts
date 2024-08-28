import { db, LandManagementK } from '../database/land-management-db';

export const LAND_MANAGEMENT_KYSELY_PROVIDER: {
  provide: string;
  useValue: LandManagementK;
} = {
  provide: 'landManagementKysely',
  useValue: db,
};

import { MasterProductDefinition } from './catalogTypes';
import { EXTENDED_EQUIPMENT_PART_1 } from './productCatalogExtended1';
import { EXTENDED_EQUIPMENT_PART_2 } from './productCatalogExtended2';
import { EXTENDED_EQUIPMENT_PART_3 } from './productCatalogExtended3';
import { EXTENDED_EQUIPMENT_PART_4 } from './productCatalogExtended4';

export const EXTENDED_EQUIPMENT_CATALOG: MasterProductDefinition[] = [
  ...EXTENDED_EQUIPMENT_PART_1,
  ...EXTENDED_EQUIPMENT_PART_2,
  ...EXTENDED_EQUIPMENT_PART_3,
  ...EXTENDED_EQUIPMENT_PART_4
];


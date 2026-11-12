export type EquipmentBrand =
  | 'AEPL'
  | 'STAKON'
  | 'DINGLI'
  | 'VANJAX'
  | 'LIUGONG'
  | 'ACE'
  | 'INDEF'
  | 'KITO';

export interface CatalogSpecRow {
  category: string;
  parameter: string;
  value: string;
}

export interface MasterProductDefinition {
  itemCode: string; // Canonical Model No. e.g. AHPT 2.5, ASP1000, ASEP 2.0
  name: string;
  brand: EquipmentBrand;
  category: string;
  presetKey: string;
  hsnCode: string;
  gstRate: number;
  basePrice: number;
  unit: string;
  stockQuantity: number;
  reorderLevel: number;
  description: string; // 5 clean Format 1 technical scope bullet lines
  specs: {
    catalogVersion: number;
    erpCode?: string; // Internal Aguatech / Stakon ERP code e.g. AEPL-E-0016, STK-E-0014
    modelNumber: string;
    brand: EquipmentBrand;
    presetKey: string;
    loadCapacity: string;
    liftHeight: string;
    dimensions: string;
    powerSupply: string;
    keyHighlights: string;
    searchAliases: string;
    specRows: CatalogSpecRow[];
  };
}

export const CATALOG_VERSION = 3;


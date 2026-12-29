import fs from 'fs';
import path from 'path';

interface SystemSettings {
  autoDispatchEnabled: boolean;
  companyName: string;
  catalogBaseUrl: string;
  salesPhone: string;
  salesEmail: string;
  marketingCcEmail: string;
  repName: string;
  autoDispatchMode: 'REVIEW_FIRST' | 'AUTO_SEND';
}

const SETTINGS_FILE = path.resolve(process.cwd(), 'system_settings.json');

const DEFAULT_SETTINGS: SystemSettings = {
  autoDispatchEnabled: false, // Paused by user (Parallel local CRM active) — manual Quotations & further communication remain enabled
  companyName: 'AGUATECH ENGINEERS PVT. LTD.',
  catalogBaseUrl: 'https://aguatech-flowerp.pages.dev/catalogs/',
  salesPhone: '+91-7030914657 / +91-7030914656 / +91-8956482548',
  salesEmail: 'info@aguatech.in',
  marketingCcEmail: 'marketing@aguatech.in',
  repName: 'Yogesh Patil',
  autoDispatchMode: 'REVIEW_FIRST'
};

export class SettingsService {
  private static cachedSettings: SystemSettings | null = null;

  public static getSettings(): SystemSettings {
    if (this.cachedSettings) return this.cachedSettings;

    try {
      if (fs.existsSync(SETTINGS_FILE)) {
        const raw = fs.readFileSync(SETTINGS_FILE, 'utf8');
        this.cachedSettings = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
        return this.cachedSettings!;
      }
    } catch (e) {
      console.warn('Could not read system_settings.json, using defaults:', e);
    }

    this.cachedSettings = { ...DEFAULT_SETTINGS };
    return this.cachedSettings;
  }

  public static updateSettings(updates: Partial<SystemSettings>): SystemSettings {
    const current = this.getSettings();
    const updated = { ...current, ...updates };
    this.cachedSettings = updated;

    try {
      fs.writeFileSync(SETTINGS_FILE, JSON.stringify(updated, null, 2), 'utf8');
    } catch (e) {
      console.warn('Could not write system_settings.json:', e);
    }

    return updated;
  }
}

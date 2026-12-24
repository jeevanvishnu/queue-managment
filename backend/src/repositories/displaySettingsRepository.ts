import { eq } from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import {
  type DisplaySettings,
  type NewDisplaySettings,
  displaySettings,
} from "../models/displaySettingsModel.js";

const DEFAULT_SETTINGS_ID = "default";

/**
 * Retrieves the singleton display_settings row, creating it with defaults if missing.
 */
export async function getOrCreateDisplaySettings(): Promise<DisplaySettings> {
  const db = getDatabase();
  const existing = await db
    .select()
    .from(displaySettings)
    .where(eq(displaySettings.id, DEFAULT_SETTINGS_ID))
    .limit(1);

  if (existing[0]) {
    return existing[0];
  }

  const inserted = await db
    .insert(displaySettings)
    .values({ id: DEFAULT_SETTINGS_ID })
    .onConflictDoNothing({ target: displaySettings.id })
    .returning();

  if (inserted[0]) {
    return inserted[0];
  }

  const retry = await db
    .select()
    .from(displaySettings)
    .where(eq(displaySettings.id, DEFAULT_SETTINGS_ID))
    .limit(1);

  return retry[0];
}

/**
 * Updates fields on the singleton display_settings row and returns the updated record.
 */
export async function updateDisplaySettings(
  patch: Partial<Omit<NewDisplaySettings, "id">>,
): Promise<DisplaySettings> {
  const db = getDatabase();
  await getOrCreateDisplaySettings();

  const updated = await db
    .update(displaySettings)
    .set({
      ...patch,
      updatedAt: new Date(),
    })
    .where(eq(displaySettings.id, DEFAULT_SETTINGS_ID))
    .returning();

  return updated[0];
}

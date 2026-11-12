/** Service for writing logs related to editing warehouse or item information */

import path from "node:path";
import { FieldChange, LogEntityType } from "../types/loggingTypes.js";
import { appendFile, mkdir } from "node:fs/promises";

/**
 * Appends a log entry describing changes made to an item or warehouse.
 * Creates the log directory and file if they do not already exist.
 *
 * @param logDirectory Directory where the log files are stored
 * @param entityType Type of entity being edited (item or warehouse)
 * @param id ID of the edited entity
 * @param name Name of the edited entity
 * @param changes Array of fields that were changed, including their old and new values
 * @throws Rethrows an error if creating the directory or appending to the log file fails
 */
async function appendChangesToLog(
  logDirectory: string,
  entityType: LogEntityType,
  id: string,
  name: string,
  changes: FieldChange[],
): Promise<void> {
  if (changes.length === 0) {
    return;
  }

  const timestamp = new Date().toISOString();

  let logFile: string;

  switch (entityType) {
    case LogEntityType.ITEM:
      logFile = "items.log";
      break;
    case LogEntityType.WAREHOUSE:
      logFile = "warehouses.log";
      break;
    default:
      throw new Error(`Invalid log entity type: ${entityType}`);
  }

  const formattedChanges = changes
    .map(
      ({ field, oldValue, newValue }) =>
        `${field} from "${formatValue(oldValue)}" to "${formatValue(newValue)}"`,
    )
    .join(", ");

  const logEntry = `[${timestamp}] ${entityType} "${name}" (ID: ${id}) changed: ${formattedChanges}.\n`;

  const logPath = path.join(logDirectory, logFile);

  try {
    await mkdir(logDirectory, { recursive: true });
    await appendFile(logPath, logEntry, "utf8");
  } catch (error) {
    console.error("Failed to append changes to log:", error);
    throw error;
  }
}

/**
 * Converts a value into a string suitable for log entries.
 * Objects and arrays are converted to JSON strings.
 * Null and undefined are represented as "null".
 *
 * @param value Value to format
 * @returns Formatted string representation of the value
 */
function formatValue(value: unknown): string {
  if (typeof value === "object" && value !== null) {
    return JSON.stringify(value) ?? null;
  }

  return String(value ?? "null");
}

export { appendChangesToLog };

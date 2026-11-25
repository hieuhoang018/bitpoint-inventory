import { describe, it, expect, afterEach } from "vitest";
import { appendChangesToLog } from "../../services/editLogService.js";
import { LogEntityType } from "../../types/loggingTypes.js";
import { readFile, rm } from "node:fs/promises";
import path from "node:path";

const logDirectory = process.env.LOG_FOLDER_PATH!;

describe("appendChangesToLog", () => {
  afterEach(async () => {
    await rm(path.join(logDirectory, "items.log"), { force: true });
    await rm(path.join(logDirectory, "warehouses.log"), { force: true });
  });

  it("creates a log file and writes an item change", async () => {
    await appendChangesToLog(
      logDirectory,
      LogEntityType.ITEM,
      "1",
      "Dell Latitude 5540",
      [{ field: "price", oldValue: 1199, newValue: 1299 }],
    );

    const log = await readFile(path.join(logDirectory, "items.log"), "utf8");

    expect(log).toContain(
      'Item "Dell Latitude 5540" (ID: 1) changed: price from "1199" to "1299".',
    );
  });

  it("writes warehouse changes to warehouses.log", async () => {
    await appendChangesToLog(
      logDirectory,
      LogEntityType.WAREHOUSE,
      "1",
      "IT Main Storage",
      [{ field: "location", oldValue: "Helsinki", newValue: "Espoo" }],
    );

    const log = await readFile(
      path.join(logDirectory, "warehouses.log"),
      "utf8",
    );

    expect(log).toContain(
      'Warehouse "IT Main Storage" (ID: 1) changed: location from "Helsinki" to "Espoo".',
    );
  });

  it("writes multiple item field changes to the log", async () => {
    await appendChangesToLog(
      logDirectory,
      LogEntityType.ITEM,
      "1",
      "Dell Latitude 5540",
      [
        {
          field: "name",
          oldValue: "Dell Latitude 5540",
          newValue: "Dell Latitude 5550",
        },
        { field: "price", oldValue: 1199, newValue: 1299 },
        { field: "unit", oldValue: "pcs", newValue: "boxes" },
      ],
    );

    const log = await readFile(path.join(logDirectory, "items.log"), "utf8");

    expect(log).toContain(
      'name from "Dell Latitude 5540" to "Dell Latitude 5550", price from "1199" to "1299", unit from "pcs" to "boxes"',
    );
  });

  it("writes nickname array changes to the log", async () => {
    await appendChangesToLog(
      logDirectory,
      LogEntityType.ITEM,
      "1",
      "Dell Latitude 5540",
      [
        {
          field: "nicknames",
          oldValue: ["Laptop", "Dell"],
          newValue: ["Work laptop", "Dell Latitude"],
        },
      ],
    );

    const log = await readFile(path.join(logDirectory, "items.log"), "utf8");

    expect(log).toContain(
      'nicknames from "["Laptop","Dell"]" to "["Work laptop","Dell Latitude"]"',
    );
  });
});

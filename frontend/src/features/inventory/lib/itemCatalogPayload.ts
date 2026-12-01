import type { ItemView } from "@/shared/model";
import type { ItemCatalogs } from "@/features/reference-data/reference.queries";
import type { ItemChanges } from "@/shared/lib/buildItemChanges";
import { buildItemCreatePayload, type ItemFormValues } from "./itemCreateForm";
import { decimalTextSchema } from "@/shared/utils/schemas/shared.schema";

function wireId(id: string): number {
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)))
    throw new Error("Choose a supported catalog ID.");
  return Number(id);
}
function selected(
  id: string | null | undefined,
  options: ItemCatalogs["manufacturers"],
) {
  if (id && !options.some((option) => option.id === id))
    throw new Error("This catalog selection is no longer available.");
  return id ? wireId(id) : undefined;
}
export function resolveItemCatalogIds(
  item: ItemView,
  catalogs: ItemCatalogs,
): ItemView {
  function resolve(
    id: string | null | undefined,
    name: string | null | undefined,
    options: ItemCatalogs["manufacturers"],
  ) {
    if (id) return id;
    const matches = options.filter((option) => option.name === name);
    return matches.length === 1 ? matches[0].id : null;
  }
  return {
    ...item,
    manufacturerId: resolve(
      item.manufacturerId,
      item.manufacturer,
      catalogs.manufacturers,
    ),
    deviceTypeId: resolve(
      item.deviceTypeId,
      item.deviceType,
      catalogs.deviceTypes,
    ),
  };
}
export function buildLiveItemCreatePayload(
  values: ItemFormValues,
  catalogs: ItemCatalogs,
) {
  const manufacturerId = selected(
    values.manufacturerId,
    catalogs.manufacturers,
  );
  const deviceTypeId = selected(values.deviceTypeId, catalogs.deviceTypes);
  if (
    values.serialNumber &&
    (!manufacturerId || !deviceTypeId || values.locations.length > 1)
  )
    throw new Error(
      "A serial number requires both catalog selections and at most one location.",
    );
  return buildItemCreatePayload(values);
}
export function buildLiveItemPatch(
  changes: ItemChanges,
  baseline: ItemView,
  catalogs: ItemCatalogs,
) {
  const { manufacturerId, deviceTypeId, price } = changes;
  const patch: Record<string, unknown> = {};
  if (changes.locations && Object.keys(changes.locations).length > 0)
    patch.locations = changes.locations;
  for (const field of [
    "name",
    "description",
    "barcode",
    "serialNumber",
    "unit",
    "nicknames",
  ] as const) {
    if (changes[field] !== undefined) patch[field] = changes[field];
  }
  if (
    manufacturerId !== undefined &&
    manufacturerId !== (baseline.manufacturerId ?? null)
  )
    patch.manufacturerId =
      selected(manufacturerId, catalogs.manufacturers) ?? null;
  if (
    deviceTypeId !== undefined &&
    deviceTypeId !== (baseline.deviceTypeId ?? null)
  )
    patch.deviceTypeId = selected(deviceTypeId, catalogs.deviceTypes) ?? null;
  if (price !== undefined)
    patch.price = price === null ? null : decimalTextSchema.parse(price).value;
  const identityChanged =
    changes.serialNumber !== undefined ||
    "manufacturerId" in patch ||
    "deviceTypeId" in patch;
  const serial =
    changes.serialNumber === undefined
      ? baseline.serialNumber
      : changes.serialNumber;
  if (
    identityChanged &&
    serial &&
    (!(manufacturerId === undefined
      ? baseline.manufacturerId
      : manufacturerId) ||
      !(deviceTypeId === undefined ? baseline.deviceTypeId : deviceTypeId) ||
      baseline.locations.length > 1)
  )
    throw new Error(
      "A serial number requires both catalog selections and at most one location.",
    );
  return patch;
}

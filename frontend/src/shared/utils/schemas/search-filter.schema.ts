import { z } from "zod";
import { isValidId } from "../idValidator";

export const SearchModeSchema = z
  .enum(["all", "name", "nickname", "serial", "barcode"])
  .catch("all");
export const SortSchema = z.enum(["name-asc", "name-desc"]).catch("name-asc");
export const InventoryViewSchema = z.enum(["list", "grid"]).catch("list");
export const WarehouseIdSchema = z.string().refine(isValidId);

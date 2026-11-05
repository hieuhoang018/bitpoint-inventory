import { z } from "zod";

export const SearchModeSchema = z.enum(
    [
        "all",
        "name",
        "nickname",
        "serial",
        "barcode"
    ])
    .catch("all"); // default to "all" if the value is not valid

export const SortSchema = z.enum(
    [
        "name-asc",
        "name-desc"
    ])
    .catch("name-asc"); // default to "name-asc" if the value is not valid

export const WarehouseIdSchema = z.string()
    .trim()
    .regex(/^\d+$/, "Warehouse ID must be a positive integer");

export const ShelfRowSchema = z.string()
    .trim()
    .min(1, "Shelf row cannot be empty");
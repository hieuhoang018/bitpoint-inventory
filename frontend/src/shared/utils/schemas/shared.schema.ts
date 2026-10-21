import { z } from "zod";

/**
 * Validates required text input.
 * -Required input to be string
 * -Trims whitespace from start and end
 * -Rejects strings that are empty after string
 * 
 * When parsing succeeds the returned value is the
 * trimmed string. 
 * 
 * Usage: required text fields e.g. names or locations
 */
export const requiredTextSchema = z.string()
    .trim()
    .min(1, "This field is required");

/**
 * Validates only that the input is a string.
 * 
 * Usage: Optional text fields
 */
export const optionalTextDraftSchema = z.string();

/**
 * Accepts any string without validating its decimal format.
 * 
 * This allows users to temporarily enter incomplete values such
 * as "-", "." or "2." while editing a price or quantity field.
 * 
 * Don't use this schema directly to validate API submissions, use
 * decimalTextSchema or optionalDecimalSubmitSchema instead.
 */
export const decimalDraftSchema = z.string();

/**
 * Converts a valid decimal string into a canonical representation.
 * 
 * Canonicalization removes:
 * -Unnecessary + sign in beginning of string
 * -Unnecessary zeros in beginning of strings integer part
 * -Trailing zeros from the fraction part of number
 * -Negative sign from zero
 * 
 * The function assumes its input already has a valid decimal format!
 * Input is not validated.
 * 
 * Examples:
 * "0012.500" -> "12.5"
 * "+12.00" -> "12"
 * "-0.00" -> "0"
 * "-003.50" -> "-3.5"
 * @param input - A decimal string that has already been validated
 * @returns The canonical decimal string
 */
export function canonicalDecimal(input: string): string {
    let value = input;

    let sign = "";
    if (value.startsWith("-") || value.startsWith("+")) {
        sign = value[0] === "-" ? "-" : "";
        value = value.slice(1);
    }

    let [integer = "0", fraction = ""] = value.split(".");
    integer ||= "0";

    // Remove leading zeros while keeping at least one digit
    integer = integer.replace(/^0+(?=\d)/, "");
    
    // Remove insignificant zeros at the end of the fraction part
    fraction = fraction.replace(/0+$/, "");

    // Consider all representations of zero as "positive" zero and remove signs
    const isZero = /^0+$/.test(integer) && fraction.length === 0;
    if (isZero) {
        sign = "";
    }

    // Rebuild the canonical string including the decimal point
    // Only when a meaningful fraction part remains.
    return `${sign}${integer || "0"}${
        fraction ? `.${fraction}` : ""
    }`;
}

/**
 * Validates and parses a decimal string for submission.
 * 
 * Accepted examples (strings):
 * 12, -12, +12, 12.5, .5, -.5, 2.
 * 
 * Rejected examples:
 * -Empty input
 * -Commas or grouping separators
 * -Exponent notations
 * -Whitespace inside the number
 * -NaN and Infinity
 * 
 * Leading dot values are normalized (.5 -> 0.5, -.5 -> -0,5).
 * 
 * The schema then canonicalizes the number with canonicalDecimal(str)
 * and converts it into a number.
 * 
 * Succesful parsing returns an object containing: 
 * -text: the canonical decimal string
 * -value: the corresponding number
 */
export const canonicalDecimalTextSchema = z.string()
    .trim()
    .transform((raw, ctx) => {
        if (raw === "") {
            ctx.addIssue({
                code: "custom",
                message: "Enter a decimal number"
            });
            return z.NEVER;
        }

        // If input starts with ".", "-." or "+." zero is added
        // .5 -> 0.5, -.5 -> -0.5
        const normalized = raw.startsWith(".")
            ? `0${raw}`
            : raw.startsWith("-.")
                ? raw.replace("-.", "-0.")
                : raw.startsWith("+.")
                    ? raw.replace("+.", "+0.")
                    : raw;

        // Require an optional sign, at least one integer digit and
        // optional decimal point followed by zero or more digits. Require
        // dot as a separator
        if (!/^[+-]?\d+(?:\.\d*)?$/.test(normalized)) {
            ctx.addIssue({
                code: "custom",
                message: "Use a decimal number with a dot as the separator."
            });
            return z.NEVER;
        }

        // Remove insignificant zeros and unnecessary signs
        const canonical = canonicalDecimal(normalized);
        return canonical;
    });

/** Expand Number's exponent notation before comparing its JSON decimal value. */
function numberDecimalText(value: number): string {
    const [coefficient, exponent] = String(value).split("e");
    if (exponent === undefined) return canonicalDecimal(coefficient);
    const sign = coefficient.startsWith("-") ? "-" : "";
    const unsigned = coefficient.replace(/^-/, "");
    const [integer, fraction = ""] = unsigned.split(".");
    const digits = integer + fraction;
    const point = integer.length + Number(exponent);
    const expanded = point <= 0 ? `0.${"0".repeat(-point)}${digits}`
        : point >= digits.length ? digits + "0".repeat(point - digits.length)
        : `${digits.slice(0, point)}.${digits.slice(point)}`;
    return canonicalDecimal(sign + expanded);
}

export const decimalTextSchema = canonicalDecimalTextSchema.transform((canonical, ctx) => {
        const numericValue = Number(canonical);

        if (!Number.isFinite(numericValue)) {
            ctx.addIssue({
                code: "custom",
                message: "This number is outside the supported numeric range."
            });
            return z.NEVER;
        }
        if (numberDecimalText(numericValue) !== canonical) {
            ctx.addIssue({ code: "custom", message: "This number cannot be saved without losing precision." });
            return z.NEVER;
        }

        return {
            text: canonical,
            value: numericValue
        };
    });

/**
 * Schema for decimal fields while editing.
 * 
 * Alias of decimalDraftSchema.
 * 
 * Accepts any string.
 * 
 * Usage idea:
 * Does not make field optional by itself, allows the draft to remain
 * incomplete while the user is typing.
 */
export const optionalDecimalDraftSchema = decimalDraftSchema;

/** Demo values retain canonical decimal text without crossing a numeric JSON boundary. */
export const optionalDecimalTextSubmitSchema = z.string().trim().pipe(z.union([
    z.literal("").transform(() => undefined),
    canonicalDecimalTextSchema.transform((text) => ({ text })),
]));

/**
 * Validates an optiomal decimal field at submission time.
 * 
 * -Trims whitespace from input.
 * -Converts blank string into undefined
 * -Validates nonblank input with decimalTextSchema
 * 
 * Example outputs:
 * "" -> undefined
 * "   " -> undefined
 * "12.50" -> { text: "12.5", value: 12.5 }
 * 
 * Usage: Optional decimal fields when creating or validating an
 * API payload. The serializer should omit fields whose value is
 * undefined when the API expects them to be absent.
 */
export const optionalDecimalSubmitSchema = z.string()
    .transform((value) => value.trim())
    .pipe(
        z.union([
            // Empty trimmed string is treated as absent value
            z.literal("").transform(() => undefined),
            decimalTextSchema
        ])
    );

/**
 * Type inferred from succesful output of decimalTextSchema.
 * 
 * Equivalent to { text: string; value: number; }
 * 
 * Using z.output captures the parsed result, not just the original
 * input type which is a string.
 */
export type ParsedDecimal = z.output<typeof decimalTextSchema>;

/**
 * Explicitly cleared optional text field is sent as null. Blank or
 * whitespace only text means "clear", never an empty string.
 * 
 * Helper schema for optional text fields in a PATCH request
 * 
 * Accepted input:
 * -Trimmed string
 * -Empty or whitespace only string which becomes null
 * -Null which remains null
 * -Undefined which means the field is omitted
 * 
 * Meanings:
 * -Nonempty string: set the field to the trimmed value
 * -Null: explicitly clear this field
 * -Undefined: do not update this field
 */
export const nullableTextForPatch = z.string()
    .nullable()
    .transform((value) => {
        if (value === null) return null;

        const trimmed = value.trim();

        return trimmed === "" ? null : trimmed;
    })
    .optional();

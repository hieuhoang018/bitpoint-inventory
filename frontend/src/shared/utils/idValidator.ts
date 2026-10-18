const ID_PATTERN = /^(0|[1-9]\d*)$/;

/**
 * Returns if the given value is valid id, integer number but as text.
 * This also assumes that the ID is greater or equal than zero.
 * @param value String that is checked if its positive or zero integer number
 * @returns True if the given value is integer type, greater or equal to zero.
 * False if the value is not entirely integer or negative integer or null.
 */
export function isValidId(value: string | null): boolean {
    if (value === null) return false;
    return ID_PATTERN.test(value);
}
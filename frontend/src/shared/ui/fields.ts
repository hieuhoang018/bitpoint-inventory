import type { ReactElement, RefObject } from 'react';

/** The future FormField renderer supplies these to its native control. */
export interface FieldControlProps {
  readonly id: string;
  readonly required: boolean;
  readonly disabled: boolean;
  readonly 'aria-invalid': boolean;
  readonly 'aria-describedby'?: string;
}

export interface FormFieldProps {
  /** Stable and unique within the mounted page/dialog; label's htmlFor target. */
  readonly id: string;
  readonly label: string;
  readonly required?: boolean;
  readonly disabled?: boolean;
  readonly hint?: string;
  readonly error?: string;
  /** Spread the supplied associations onto the actual input/select/textarea. */
  readonly control: (props: FieldControlProps) => ReactElement;
}

export interface TextFieldProps extends Omit<FormFieldProps, 'control'> {
  /** Raw text, including decimal inputs and leading-zero barcodes. */
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  readonly onBlur?: () => void;
  readonly readOnly?: boolean;
  /** Uses type=text even for decimal entry; this is only a keyboard hint. */
  readonly inputMode?: 'text' | 'decimal' | 'search';
}

export interface SelectOption {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean;
}

export interface SelectFieldProps extends Omit<FormFieldProps, 'control'> {
  readonly value: string;
  readonly options: readonly SelectOption[];
  readonly onValueChange: (value: string) => void;
  readonly onBlur?: () => void;
}

export interface FieldError {
  readonly fieldId: string;
  readonly message: string;
}

export interface ValidationSummaryProps {
  readonly title: string;
  readonly errors: readonly FieldError[];
  /** Controller focuses the summary after failed submit; each error links to its field. */
  readonly summaryRef: RefObject<HTMLDivElement | null>;
}

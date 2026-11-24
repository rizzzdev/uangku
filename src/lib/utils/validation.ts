import type { z } from 'zod';

export interface ValidationSuccess<T> {
	success: true;
	data: T;
}

export interface ValidationFailure {
	success: false;
	errorMessage: string;
	fieldErrors: Record<string, string>;
}

export type ValidationResult<T> = ValidationSuccess<T> | ValidationFailure;

/**
 * Safely converts SvelteKit FormData into a plain object,
 * trimming string values and preserving File objects.
 */
export function formDataToObject(formData: FormData): Record<string, unknown> {
	const convertedObject: Record<string, unknown> = {};
	for (const [formKey, formValue] of formData.entries()) {
		if (formValue instanceof File) {
			convertedObject[formKey] = formValue;
		} else if (typeof formValue === 'string') {
			convertedObject[formKey] = formValue.trim();
		} else {
			convertedObject[formKey] = formValue;
		}
	}
	return convertedObject;
}

/**
 * Validates a plain JavaScript object against any Zod schema.
 */
export function validateObject<T>(
	schema: z.ZodType<T>,
	rawInput: unknown
): ValidationResult<T> {
	const parseResult = schema.safeParse(rawInput);

	if (!parseResult.success) {
		const fieldErrors: Record<string, string> = {};
		for (const errorIssue of parseResult.error.issues) {
			const errorFieldName = errorIssue.path[0];
			if (errorFieldName && typeof errorFieldName === 'string' && !fieldErrors[errorFieldName]) {
				fieldErrors[errorFieldName] = errorIssue.message;
			}
		}
		const firstErrorMessage =
			parseResult.error.issues[0]?.message || 'Input formulir tidak valid.';

		return {
			success: false,
			errorMessage: firstErrorMessage,
			fieldErrors
		};
	}

	return {
		success: true,
		data: parseResult.data
	};
}

/**
 * Validates SvelteKit FormData against a Zod schema.
 * Automatically trims string inputs and extracts the first error message along with per-field errors.
 */
export function validateFormData<T>(
	schema: z.ZodType<T>,
	formData: FormData
): ValidationResult<T> {
	const rawObject = formDataToObject(formData);
	return validateObject(schema, rawObject);
}

/**
 * Validates a single field against a Zod Object or Refined schema for client-side realtime validation.
 * Returns an empty string if valid, or the error message string if invalid.
 */
export function validateFieldValue(
	targetSchema: z.ZodTypeAny,
	fieldName: string,
	fieldValue: unknown
): string {
	let resolvedSchema: unknown = targetSchema;
	let traversalDepth = 0;

	while (resolvedSchema && typeof resolvedSchema === 'object' && traversalDepth < 10) {
		traversalDepth++;
		const candidateRecord = resolvedSchema as Record<string, unknown>;

		if (
			'shape' in candidateRecord &&
			typeof candidateRecord.shape === 'object' &&
			candidateRecord.shape !== null
		) {
			const shapeObject = candidateRecord.shape as Record<string, z.ZodTypeAny>;
			const fieldValidator = shapeObject[fieldName];
			if (!fieldValidator) return '';

			let processedValue = fieldValue;
			if (typeof fieldValue === 'string') {
				processedValue = fieldValue.trim();
			}

			const parseResult = fieldValidator.safeParse(processedValue);
			if (!parseResult.success) {
				return parseResult.error.issues[0]?.message || 'Input tidak valid.';
			}
			return '';
		}

		const definitionObject =
			(candidateRecord._def as Record<string, unknown> | undefined) ||
			(candidateRecord.def as Record<string, unknown> | undefined);

		if (definitionObject && typeof definitionObject === 'object') {
			if ('schema' in definitionObject) {
				resolvedSchema = definitionObject.schema;
			} else if ('innerType' in definitionObject) {
				resolvedSchema = definitionObject.innerType;
			} else if ('in' in definitionObject) {
				resolvedSchema = definitionObject.in;
			} else {
				break;
			}
		} else if (
			'innerType' in candidateRecord &&
			typeof candidateRecord.innerType === 'function'
		) {
			resolvedSchema = (candidateRecord.innerType as () => unknown)();
		} else {
			break;
		}
	}

	return '';
}

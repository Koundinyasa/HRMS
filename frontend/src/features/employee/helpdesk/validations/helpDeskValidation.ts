import type {
  HelpDeskState,
  ValidationResult,
} from "../types/helpDesk.types";

export type HelpDeskField =
  | "departmentId"
  | "categoryId"
  | "subCategoryId"
  | "assetNumber"
  | "contactNo"
  | "subject"
  | "description";
 
export const getHelpDeskFieldError = (
  field: HelpDeskField,
  values: HelpDeskState,
  assetNumberRequired: boolean
): string | undefined => {
  switch (field) {
    case "departmentId":
      return values.departmentId
        ? undefined
        : "Please select a department.";
    case "categoryId":
      return values.categoryId
        ? undefined
        : "Please select a category.";
    case "subCategoryId":
      return values.subCategoryId
        ? undefined
        : "Please select a subcategory.";
    case "assetNumber":
      return assetNumberRequired && !values.assetNumber.trim()
        ? "Asset Number is required for Hardware Support and Software Support."
        : undefined;
    case "contactNo":
      if (!values.contactNo.trim()) {
        return "Contact number is required.";
      }
      if (!/^[0-9]{10}$/.test(values.contactNo.trim())) {
        return "Enter a valid 10-digit contact number.";
      }
      if (/^([0-9])\1{9}$/.test(values.contactNo.trim())) {
        return "Contact number cannot contain the same digit 10 times.";
      }
      return undefined;
    case "subject":
      if (!values.subject.trim()) {
        return "Subject is required.";
      }
      return values.subject.trim().length < 5
        ? "Subject should contain at least 5 characters."
        : undefined;
    case "description":
      if (!values.description.trim()) {
        return "Description is required.";
      }
      if (values.description.trim().length < 10) {
        return "Description should contain at least 10 characters.";
      }
      return values.description.trim().length > 1000
        ? "Description cannot exceed 1000 characters."
        : undefined;
  }
};
 
export const validateHelpDeskTicket = (
  values: HelpDeskState,
  assetNumberRequired: boolean
): ValidationResult => {
  const fields: HelpDeskField[] = [
    "departmentId",
    "categoryId",
    "subCategoryId",
    ...(assetNumberRequired ? ["assetNumber" as const] : []),
    "contactNo",
    "subject",
    "description",
  ];

  for (const field of fields) {
    const error = getHelpDeskFieldError(
      field,
      values,
      assetNumberRequired
    );
    if (error) {
      return { valid: false, error };
    }
  }

  return {
    valid: true,
  };
};
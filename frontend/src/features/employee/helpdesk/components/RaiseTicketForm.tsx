import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  Building2,
  Tag,
  LayoutGrid,
  Hash,
  Phone,
  MessageSquare,
  AlignLeft,
} from "lucide-react";

import { useHelpDesk } from "../hooks/useHelpDesk";
import {
  getHelpDeskFieldError,
  type HelpDeskField,
} from "../validations/helpDeskValidation";

export default function RaiseTicketForm() {
  const navigate = useNavigate();
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<HelpDeskField, string>>
  >({});

  const { domain } = useParams();

  const {
    departmentId,
    categoryId,
    subCategoryId,

    assetNumber,
    location,
    isAssetNumberRequired,
    contactNo,
    subject,
    description,

    departments,
    categories,
    subCategories,

    departmentsLoading,
    categoriesLoading,
    subCategoriesLoading,

    setDepartment,
    setCategory,
    setSubCategory,

    setAssetNumber,
    setLocation,
    setContactNo,
    setSubject,
    setDescription,

    submitTicket,

    isSubmitting,
  } = useHelpDesk();

  const values = {
    departmentId,
    categoryId,
    subCategoryId,
    assetNumber,
    location,
    contactNo,
    subject,
    description,
  };
  const valuesRef = useRef(values);
  // Keep the ref in step with the latest values (outside render).
  useEffect(() => {
    valuesRef.current = values;
  });
 
  const validateField = (field: HelpDeskField) => {
    const error = getHelpDeskFieldError(
      field,
      valuesRef.current,
      isAssetNumberRequired,
    );
    setFieldErrors((current) => ({ ...current, [field]: error }));
  };
 
  const clearFieldErrors = (...fields: HelpDeskField[]) => {
    setFieldErrors((current) => {
      const next = { ...current };
      fields.forEach((field) => delete next[field]);
      return next;
    });
  };
 
  const handleSubmit = async () => {
    const fields: HelpDeskField[] = [
      "departmentId",
      "categoryId",
      "subCategoryId",
      ...(isAssetNumberRequired ? ["assetNumber" as const] : []),
      "contactNo",
      "subject",
      "description",
    ];
    setFieldErrors(
      Object.fromEntries(
        fields
          .map((field) => [
            field,
            getHelpDeskFieldError(field, values, isAssetNumberRequired),
          ])
          .filter(([, error]) => error),
      ),
    );
 
    const success = await submitTicket();

    if (success) {
      navigate(`/${domain}/employee/helpdesk/status`);
    }
  };

  // ✅ NEW — clears every field back to its empty state using the
  // existing setters from useHelpDesk (no hook changes needed).
  const handleReset = () => {
    setDepartment(null);
    setCategory(null);
    setSubCategory(null);
    setAssetNumber("");
    setLocation("");
    setContactNo("");
    setSubject("");
    setDescription("");
    setFieldErrors({});
  };

  return (
   <Card className="mx-auto w-full max-w-3xl min-w-0 overflow-visible rounded-xl border border-[#009447] shadow-sm">
      <CardHeader className="px-4 pt-5 pb-1 font-[Urbanist] sm:px-6">
        <CardTitle className="font-[Urbanist] text-2xl font-bold sm:text-3xl">
          Raise Ticket
        </CardTitle>

        <CardDescription className="font-[Urbanist] text-sm text-muted-foreground">
          Submit a support ticket for your issue.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 px-4 pb-6 font-[Urbanist] sm:px-6">
        {/* Department / Category */}

        <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <Label className="flex items-center gap-1.5 text-sm">
              <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
              Department
              <span className="ml-1 text-red-600">*</span>
            </Label>

            <Select
              value={departmentId?.toString() ?? ""}
              disabled={departmentsLoading}
              onValueChange={(value) => {
                const nextDepartmentId = value ? Number(value) : null;
                valuesRef.current = {
                  ...valuesRef.current,
                  departmentId: nextDepartmentId,
                  categoryId: null,
                  subCategoryId: null,
                };
                setDepartment(nextDepartmentId);
                clearFieldErrors(
                  "departmentId",
                  "categoryId",
                  "subCategoryId",
                );
              }}
              onOpenChange={(open) => {
                if (!open) validateField("departmentId");
              }}
            >
              <SelectTrigger
                aria-invalid={Boolean(fieldErrors.departmentId)}
                className="h-9 w-full min-w-0 border-black focus:!ring-0 focus:!border-black data-[state=open]:!border-black data-[state=open]:!ring-0"
              >
                <SelectValue
                  placeholder={
                    departmentsLoading ? "Loading..." : "Select Department"
                  }
                >
                  {
                    departments.find(
                      (department) => department.ID === departmentId,
                    )?.DepartmentName
                  }
                </SelectValue>
              </SelectTrigger>

              <SelectContent alignItemWithTrigger={false}>
                {departments.map((department) => (
                  <SelectItem
                    key={department.ID}
                    value={department.ID.toString()}
                    className="focus:!bg-green-50 focus:!text-green-900 data-[highlighted]:!bg-green-50 data-[highlighted]:!text-green-900 data-[state=checked]:!bg-green-50 data-[state=checked]:!text-green-900 [&_svg]:!text-green-600"
                  >
                    {department.DepartmentName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldErrors.departmentId && (
              <p className="text-sm text-red-600" role="alert">
                {fieldErrors.departmentId}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5 text-sm">
              <Tag className="h-3.5 w-3.5 text-muted-foreground" />
              Category
              <span className="ml-1 text-red-600">*</span>
            </Label>

            <Select
              value={categoryId?.toString() ?? ""}
              disabled={!departmentId || categoriesLoading}
              onValueChange={(value) => {
                const nextCategoryId = value ? Number(value) : null;
                valuesRef.current = {
                  ...valuesRef.current,
                  categoryId: nextCategoryId,
                  subCategoryId: null,
                };
                setCategory(nextCategoryId);
                clearFieldErrors("categoryId", "subCategoryId");
              }}
              onOpenChange={(open) => {
                if (!open) validateField("categoryId");
              }}
              itemToStringValue={(value) => {
                const category = categories.find(
                  (item) => item.ID.toString() === value,
                );

                return category?.CategoryName ?? "";
              }}
            >
              <SelectTrigger
                aria-invalid={Boolean(fieldErrors.categoryId)}
                className="h-9 w-full min-w-0 border-black focus:!ring-0 focus:!border-black data-[state=open]:!border-black data-[state=open]:!ring-0"
              >
                <SelectValue
                  placeholder={
                    categoriesLoading ? "Loading..." : "Select Category"
                  }
                >
                  {
                    categories.find((category) => category.ID === categoryId)
                      ?.CategoryName
                  }
                </SelectValue>
              </SelectTrigger>

              <SelectContent alignItemWithTrigger={false}>
                {categories.map((category) => (
                  <SelectItem
                    key={category.ID}
                    value={category.ID.toString()}
                    className="focus:!bg-green-50 focus:!text-green-900 data-[highlighted]:!bg-green-50 data-[highlighted]:!text-green-900 data-[state=checked]:!bg-green-50 data-[state=checked]:!text-green-900 [&_svg]:!text-green-600"
                  >
                    {category.CategoryName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldErrors.categoryId && (
              <p className="text-sm text-red-600" role="alert">
                {fieldErrors.categoryId}
              </p>
            )}
          </div>
        </div>

        {/* Sub Category / Asset */}

        <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <Label className="flex items-center gap-1.5 text-sm">
              <LayoutGrid className="h-3.5 w-3.5 text-muted-foreground" />
              Sub Category
              <span className="ml-1 text-red-600">*</span>
            </Label>

            <Select
              value={subCategoryId?.toString() ?? ""}
              disabled={!categoryId || subCategoriesLoading}
              onValueChange={(value) => {
                const nextSubCategoryId = value ? Number(value) : null;
                valuesRef.current = {
                  ...valuesRef.current,
                  subCategoryId: nextSubCategoryId,
                };
                setSubCategory(nextSubCategoryId);
                clearFieldErrors("subCategoryId");
              }}
              onOpenChange={(open) => {
                if (!open) validateField("subCategoryId");
              }}
              itemToStringValue={(value) => {
                const subCategory = subCategories.find(
                  (item) => item.ID.toString() === value,
                );

                return subCategory?.SubCategoryName ?? "";
              }}
            >
              <SelectTrigger
                aria-invalid={Boolean(fieldErrors.subCategoryId)}
                className="h-9 w-full min-w-0 border-black focus:!ring-0 focus:!border-black data-[state=open]:!border-black data-[state=open]:!ring-0"
              >
                <SelectValue
                  placeholder={
                    subCategoriesLoading ? "Loading..." : "Select Sub Category"
                  }
                >
                  {
                    subCategories.find(
                      (subCategory) => subCategory.ID === subCategoryId,
                    )?.SubCategoryName
                  }
                </SelectValue>
              </SelectTrigger>

              <SelectContent alignItemWithTrigger={false}>
                {subCategories.map((subCategory) => (
                  <SelectItem
                    key={subCategory.ID}
                    value={subCategory.ID.toString()}
                    className="focus:!bg-green-50 focus:!text-green-900 data-[highlighted]:!bg-green-50 data-[highlighted]:!text-green-900 data-[state=checked]:!bg-green-50 data-[state=checked]:!text-green-900 [&_svg]:!text-green-600"
                  >
                    {subCategory.SubCategoryName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldErrors.subCategoryId && (
              <p className="text-sm text-red-600" role="alert">
                {fieldErrors.subCategoryId}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5 text-sm">
              <Hash className="h-3.5 w-3.5 text-muted-foreground" />
              Asset Number
              {isAssetNumberRequired && (
                <span className="ml-1 text-red-600">*</span>
              )}
            </Label>

            <Input
              aria-invalid={Boolean(fieldErrors.assetNumber)}
              className="h-9 border-black focus-visible:!ring-0 focus-visible:!border-black"
              value={assetNumber}
              onChange={(event) => {
                setAssetNumber(event.target.value);
                clearFieldErrors("assetNumber");
              }}
              onBlur={() => validateField("assetNumber")}
              placeholder={
                isAssetNumberRequired ? "Enter asset number" : "Optional"
              }
            />
            {fieldErrors.assetNumber && (
              <p className="text-sm text-red-600" role="alert">
                {fieldErrors.assetNumber}
              </p>
            )}
          </div>
        </div>

        {/* Contact */}

        <div >
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5 text-sm">
              <Phone className="h-3.5 w-3.5 text-muted-foreground" />
              Contact Number
              <span className="ml-1 text-red-600">*</span>
            </Label>

            <Input
              type="tel"
              inputMode="numeric"
              aria-invalid={Boolean(fieldErrors.contactNo)}
              className="h-9 border-black focus-visible:!ring-0 focus-visible:!border-black"
              value={contactNo}
              maxLength={10}
              onChange={(event) => {
                setContactNo(
                  event.target.value.replace(/\D/g, "").slice(0, 10),
                );
                clearFieldErrors("contactNo");
              }}
              onBlur={() => validateField("contactNo")}
              placeholder="Enter 10-digit number"
            />
            {fieldErrors.contactNo && (
              <p className="text-sm text-red-600" role="alert">
                {fieldErrors.contactNo}
              </p>
            )}
          </div>
        </div>

        {/* Subject */}

        <div className="space-y-1.5">
          <Label className="flex items-center gap-1.5 text-sm">
            <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />
            Subject
            <span className="ml-1 text-red-600">*</span>
          </Label>

          <Input
            aria-invalid={Boolean(fieldErrors.subject)}
            className="h-9 border-black focus-visible:!ring-0 focus-visible:!border-black"
            value={subject}
            onChange={(event) => {
              setSubject(event.target.value);
              clearFieldErrors("subject");
            }}
            onBlur={() => validateField("subject")}
            placeholder="Enter ticket subject"
          />
          {fieldErrors.subject && (
            <p className="text-sm text-red-600" role="alert">
              {fieldErrors.subject}
            </p>
          )}
        </div>

        {/* Description */}

        <div className="space-y-1.5">
          <Label className="flex items-center gap-1.5 text-sm">
            <AlignLeft className="h-3.5 w-3.5 text-muted-foreground" />
            Description
            <span className="ml-1 text-red-600">*</span>
          </Label>

          <Textarea
            rows={4}
            value={description}
            maxLength={1000}
            aria-invalid={Boolean(fieldErrors.description)}
            onChange={(event) => {
              setDescription(event.target.value);
              clearFieldErrors("description");
            }}
            onBlur={() => validateField("description")}
            placeholder="Describe your issue..."
            className="resize-none border-black"
          />
          {fieldErrors.description && (
            <p className="text-sm text-red-600" role="alert">
              {fieldErrors.description}
            </p>
          )}

          <div className="text-right text-xs text-slate-500">
            {description.length}/1000
          </div>
        </div>

        {/* Submit */}
        {/* ✅ CHANGED — Reset button restyled to match the green theme (light green tint) instead of plain slate outline */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            disabled={isSubmitting}
            className="h-10 w-full sm:w-[150px] rounded-lg border border-black bg-green-50 text-sm font-semibold text-green-700 hover:bg-green-100"
          >
            Reset
          </Button>

          <Button
            type="button"
            className="h-10 w-full sm:w-[150px] rounded-lg border border-black bg-green-700 text-sm font-semibold text-white hover:bg-green-800"
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Submitting..." : "Submit Ticket"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}


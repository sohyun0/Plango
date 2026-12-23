"use client";
import cn from "@/lib/cn";
import { ServerErrorHandler } from "@/types/api";
import { ReactNode } from "react";
import {
  useForm,
  FormProvider,
  FieldValues,
  SubmitHandler,
  UseFormProps,
  SubmitErrorHandler,
} from "react-hook-form";

type FormProps<T extends FieldValues = FieldValues> = {
  id?: string;
  form?: ReturnType<typeof useForm<T>>;
  onSubmit?: SubmitHandler<T>;
  onError?: SubmitErrorHandler<T>;
  onServerError?: ServerErrorHandler<T>;
  className?: string;
  children?: ReactNode;
} & UseFormProps<T>;

export default function Form<T extends FieldValues = FieldValues>({
  id,
  form,
  onSubmit,
  onError,
  onServerError,
  className,
  children,
  ...formOptions
}: FormProps<T>) {
  const methods = form ?? useForm<T>(formOptions);
  const {
    handleSubmit,
    setError,
    formState: { errors },
  } = methods;

  const handleFormSubmit: SubmitHandler<T> = async data => {
    try {
      const result = await onSubmit?.(data);
      return result;
    } catch (error) {
      if (onServerError) {
        onServerError(error, setError);
      } else {
        setError("root.server", {
          type: "server",
          message: "요청을 완료하지 못했습니다. 잠시 후 다시 시도해 주세요.",
        });
      }
    }
  };

  return (
    <FormProvider {...methods}>
      <form
        onSubmit={handleSubmit(handleFormSubmit, onError)}
        className={cn("flex flex-col gap-6", className)}
        id={id}
      >
        {children}
        {errors.root?.server?.message && (
          <p role="alert" className="text-sm text-red-400">
            {errors.root.server.message}
          </p>
        )}
      </form>
    </FormProvider>
  );
}

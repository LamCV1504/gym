"use client";

import { useEffect, useId, useState, type HTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { useParams } from "next/navigation";

type Control = HTMLInputElement | HTMLTextAreaElement;

function validationText(field: Control, locale: string) {
  const v = field.validity;
  if (v.customError || locale === "en") return field.validationMessage;
  const ja = locale === "ja";
  if (v.valueMissing) {
    if (field.type === "file") return ja ? "ファイルを選択してください。" : "Vui lòng chọn tệp.";
    return ja ? "この項目を入力してください。" : "Vui lòng điền trường này.";
  }
  if (field instanceof HTMLInputElement) {
    if (v.rangeUnderflow) return ja ? field.min + "以上を入力してください。" : "Giá trị tối thiểu là " + field.min + ".";
    if (v.rangeOverflow) return ja ? field.max + "以下を入力してください。" : "Giá trị tối đa là " + field.max + ".";
    if (v.stepMismatch && (!field.step || field.step === "1")) return ja ? "整数を入力してください。" : "Vui lòng nhập số nguyên.";
  }
  if (v.tooShort) return ja ? field.minLength + "文字以上入力してください。" : "Vui lòng nhập ít nhất " + field.minLength + " ký tự.";
  return ja ? "入力内容を確認してください。" : "Vui lòng kiểm tra lại giá trị đã nhập.";
}

export function useFieldValidation<T extends Control>(props: HTMLAttributes<T> & { value?: unknown; required?: boolean; disabled?: boolean }) {
  const id = useId();
  const { locale } = useParams();
  const [error, setError] = useState<{ text: string; field: T; item: Element | null; custom: boolean } | null>(null);

  function update(field: T) {
    setError(field.validity.valid ? null : {
      text: validationText(field, String(locale)),
      field,
      item: field.closest('[data-slot="form-item"]'),
      custom: field.validity.customError,
    });
  }

  // Selecting a combobox option can change the controlled value without
  // dispatching a native change event on the underlying input.
  const field = error?.custom ? null : error?.field;
  useEffect(() => {
    if (field && (field.disabled || field.validity.valid)) setError(null);
  }, [field, props.value, props.required, props.disabled]);

  const handlers: HTMLAttributes<T> = {
    onInvalid(event) {
      props.onInvalid?.(event);
      if (event.defaultPrevented) return;
      event.preventDefault();
      const field = event.currentTarget;
      update(field);
      if (field.form?.querySelector(":is(input,textarea):invalid") === field) field.focus();
    },
    onChange(event) {
      props.onChange?.(event);
      if (error) update(event.currentTarget);
    },
    "aria-invalid": error ? true : props["aria-invalid"],
    "aria-describedby": error ? [props["aria-describedby"], id].filter(Boolean).join(" ") : props["aria-describedby"],
  };
  const message = error && (
    <span id={id} role="alert" data-slot="form-message" className="mt-1 block text-sm font-medium text-destructive">
      {error.text}
    </span>
  );
  const item = error?.item;
  return { handlers, message: item ? createPortal(message, item) : message };
}

// Route schema and cross-field failures through the same inline renderer.
export function reportFieldError(form: HTMLFormElement, name: string, message: string) {
  const field = form.elements.namedItem(name);
  if (!(field instanceof HTMLInputElement)) return;
  field.setCustomValidity(message);
  field.reportValidity();
  field.setCustomValidity("");
}
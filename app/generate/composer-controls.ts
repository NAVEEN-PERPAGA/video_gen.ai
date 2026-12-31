import type { DropdownOption } from "@/app/generate/dropdown";
import { canExtend } from "@/lib/runware/extend";
import type { FieldSchema, RunwareModel } from "@/lib/runware/models";
import { choiceLabel, choices, type ComposerValues, fpsOptions, numberOptions, QWEN_IMAGE, sizeOptions } from "@/lib/runware/request";

/**
 * The composer's pick-one controls, shared by its toolbar and the preview card
 * (which edits the same values from the page), so both offer the same choices
 * and a change means the same thing from either place.
 */

/** A control by name: the toolbar's size, duration, frame rate and result count, or a model setting. */
export type ComposerControl = "size" | "duration" | "fps" | "numberResults" | `setting:${string}`;

/** A compared model's own picks: controls set on its card, which win over what it copies from the main model. */
export type ControlOverrides = Partial<Record<ComposerControl, string>>;

/** The option value that drops a compared model's own pick, so the control follows the main model again. */
export const FOLLOW_MAIN = "__follow-main__";

/** "Default · 5s" when the field has a default, else `fallback`. */
export function defaultLabel<T>(field: FieldSchema, format: (v: T) => string, fallback = "Default") {
  return field.default !== undefined ? `Default · ${format(field.default as T)}` : fallback;
}

/** Whether a setting is picked from the toolbar: a switch or a list, but not the operation of a model that has the Edit / Extend switch. */
export function isToolbarSetting(model: RunwareModel, key: string, field: FieldSchema) {
  return (field.type === "boolean" || choices(field).length > 0) && !(key === "operation" && canExtend(model));
}

export function settingAvailable(model: RunwareModel, values: ComposerValues, key: string) {
  if (model.value !== QWEN_IMAGE) return true;
  if (key === "promptExtendMode" || key === "thinking") return values.settings.promptExtend !== false;
  return true;
}

/** Duration choices: the model's default first (unless a duration is required), then each length. */
export function durationOptions(model: RunwareModel): DropdownOption[] {
  const field = model.input.duration;
  if (!field) return [];
  const format = (d: number | "auto") => (d === "auto" ? "Auto" : `${d}s`);
  return [
    ...(model.required.includes("duration") ? [] : [{ value: "", label: defaultLabel(field, format) }]),
    ...numberOptions(field).map((d) => ({ value: String(d), label: format(d) })),
  ];
}

/** Frame-rate choices: the model's default first, then the common rates it allows. */
export function frameRateOptions(model: RunwareModel): DropdownOption[] {
  const field = model.input.fps;
  if (!field) return [];
  return [
    { value: "", label: defaultLabel(field, (f) => `${f} fps`, "Auto fps") },
    ...fpsOptions(field).map((f) => ({ value: String(f), label: `${f} fps` })),
  ];
}

/** How many outputs one generation makes: 1× up to the model's maximum. */
export function resultOptions(model: RunwareModel): DropdownOption[] {
  const max = model.input.numberResults?.maximum ?? 1;
  return Array.from({ length: max }, (_, i) => ({ value: String(i + 1), label: `${i + 1}×` }));
}

/**
 * A list setting's choices, after a first "leave it to the model" option
 * labelled `defaultText`. A switch's are On and Off.
 */
export function settingOptions(field: FieldSchema, defaultText: string): DropdownOption[] {
  if (field.type === "boolean") {
    return [
      { value: "true", label: "On" },
      { value: "false", label: "Off" },
    ];
  }
  return [
    { value: "", label: defaultText },
    ...choices(field).map((c) => ({
      value: String(c),
      label: choiceLabel(field, c),
      description: field.oneOf?.find((b) => b.const === c)?.description,
    })),
  ];
}

/** What a list setting's first option says: its default, or Auto. */
export function settingDefaultText(field: FieldSchema) {
  return field.default !== undefined ? `Default · ${choiceLabel(field, field.default)}` : "Auto";
}

/** A control's choices on `model`, empty when the model doesn't have it. */
export function controlOptions(model: RunwareModel, control: ComposerControl): DropdownOption[] {
  if (control === "size") return sizeOptions(model);
  if (control === "duration") return durationOptions(model);
  if (control === "fps") return frameRateOptions(model);
  if (control === "numberResults") return model.input.numberResults ? resultOptions(model) : [];
  const key = control.slice("setting:".length);
  const field = model.input.settings?.properties?.[key];
  return field && isToolbarSetting(model, key, field) ? settingOptions(field, settingDefaultText(field)) : [];
}

/** A control's current value, as its options' `value` spells it. */
export function controlValue(model: RunwareModel, values: ComposerValues, control: ComposerControl): string {
  if (control === "size") return values.size;
  if (control === "duration") return values.duration === undefined ? "" : String(values.duration);
  if (control === "fps") return values.fps === undefined ? "" : String(values.fps);
  if (control === "numberResults") return String(values.numberResults);
  const key = control.slice("setting:".length);
  const field = model.input.settings?.properties?.[key];
  const value = values.settings[key];
  return field?.type === "boolean" ? String(value ?? field.default ?? false) : String(value ?? "");
}

/** `values` with each of a compared model's own picks applied, in the order they were made. */
export function applyOverrides(model: RunwareModel, values: ComposerValues, overrides: ControlOverrides | undefined) {
  return Object.entries(overrides ?? {}).reduce(
    (v, [control, value]) => applyControl(model, v, control as ComposerControl, value!),
    values,
  );
}

/** `values` with a control set to one of its options' values. */
export function applyControl(
  model: RunwareModel,
  values: ComposerValues,
  control: ComposerControl,
  value: string,
): ComposerValues {
  if (control === "size") return { ...values, size: value };
  if (control === "duration") {
    return { ...values, duration: value === "" ? undefined : value === "auto" ? "auto" : Number(value) };
  }
  if (control === "fps") return { ...values, fps: value ? Number(value) : undefined };
  if (control === "numberResults") return { ...values, numberResults: Number(value) };
  const key = control.slice("setting:".length);
  const field = model.input.settings?.properties?.[key];
  const setting = field?.type === "boolean" ? value === "true" : value || undefined;
  const settings = { ...values.settings, [key]: setting };
  if (model.value === QWEN_IMAGE) {
    if (settings.promptExtend === false) {
      delete settings.promptExtendMode;
      delete settings.thinking;
    }
    if (key === "consistentEdit" && setting === true) settings.background = "opaque";
    if (key === "background" && setting === "transparent") {
      delete settings.consistentEdit;
      return { ...values, settings, outputFormat: values.outputFormat === "WEBP" ? "WEBP" : "PNG" };
    }
  }
  return { ...values, settings };
}

"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { createMapLocationAction, updateMapLocationAction } from "@/lib/data/home-actions";
import { validateMapLocationInput, type MapLocationFieldErrors, type MapLocationFormInput } from "@/lib/validation/home";
import { WorldMapPreview, type MapPinData } from "./WorldMapPreview";
import type { MapLocation } from "@/lib/types";

type MapLocationFormProps =
  | { mode: "create"; otherLocations: MapLocation[]; renderTrigger: (open: () => void) => ReactNode }
  | { mode: "edit"; location: MapLocation; otherLocations: MapLocation[]; renderTrigger: (open: () => void) => ReactNode };

const emptyValues: MapLocationFormInput = { name: "", description: "", xPosition: NaN, yPosition: NaN };

function toFormValues(location?: MapLocation): MapLocationFormInput {
  if (!location) return emptyValues;
  return {
    name: location.name,
    description: location.description,
    xPosition: location.xPosition,
    yPosition: location.yPosition,
  };
}

function toContextPins(locations: MapLocation[]): MapPinData[] {
  return locations.map((loc) => ({
    id: loc.id,
    name: loc.name,
    xPosition: loc.xPosition,
    yPosition: loc.yPosition,
    isActive: loc.isActive,
  }));
}

function MapLocationForm(props: MapLocationFormProps) {
  const location = props.mode === "edit" ? props.location : undefined;
  const [open, setOpen] = useState(false);
  const [confirmingClose, setConfirmingClose] = useState(false);
  const [values, setValues] = useState<MapLocationFormInput>(() => toFormValues(location));
  const [fieldErrors, setFieldErrors] = useState<MapLocationFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const initialValues = toFormValues(location);
  const hasPosition = Number.isFinite(values.xPosition) && Number.isFinite(values.yPosition);
  const isDirty =
    values.name !== initialValues.name ||
    values.description !== initialValues.description ||
    !Object.is(values.xPosition, initialValues.xPosition) ||
    !Object.is(values.yPosition, initialValues.yPosition);

  function openModal() {
    setValues(initialValues);
    setFieldErrors({});
    setFormError(null);
    setSuccessMessage(null);
    setOpen(true);
  }

  function requestClose() {
    if (isDirty) setConfirmingClose(true);
    else setOpen(false);
  }

  function discardAndClose() {
    setConfirmingClose(false);
    setOpen(false);
  }

  function handlePick(xPosition: number, yPosition: number) {
    setValues((prev) => ({ ...prev, xPosition, yPosition }));
    setFieldErrors((prev) => ({ ...prev, yPosition: undefined }));
  }

  function submitForm() {
    const validation = validateMapLocationInput(values);
    if (!validation.valid) {
      setFieldErrors(validation.fieldErrors);
      return;
    }
    setFieldErrors({});
    setFormError(null);

    const formData = new FormData();
    formData.set("name", validation.value.name);
    formData.set("description", validation.value.description);
    formData.set("xPosition", String(validation.value.xPosition));
    formData.set("yPosition", String(validation.value.yPosition));

    startTransition(async () => {
      const result =
        props.mode === "edit"
          ? await updateMapLocationAction(props.location.id, formData)
          : await createMapLocationAction(formData);
      if (result.error) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors);
        return;
      }
      setConfirmingClose(false);
      setOpen(false);
      setSuccessMessage(props.mode === "edit" ? "Konum güncellendi." : "Konum başarıyla eklendi.");
      setTimeout(() => setSuccessMessage(null), 4000);
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitForm();
  }

  return (
    <>
      {props.renderTrigger(openModal)}

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center whitespace-normal bg-black/60 p-4">
          <div className="flex h-full max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-outline-variant bg-surface-container-high shadow-2xl">
            <div className="flex items-center justify-between border-b border-outline-variant/50 p-6">
              <h2 className="text-headline-sm font-headline-sm font-bold text-on-surface">
                {props.mode === "edit" ? "Konumu Düzenle" : "Yeni Konum Ekle"}
              </h2>
              <button
                type="button"
                onClick={requestClose}
                aria-label="Kapat"
                className="rounded p-1 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
              >
                <Icon name="close" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto">
              <div className="flex-1 space-y-4 p-6">
                <div>
                  <p className="mb-1.5 text-label-sm font-label-sm uppercase tracking-wider text-on-surface-variant">
                    Konum
                  </p>
                  <WorldMapPreview
                    locations={toContextPins(props.otherLocations)}
                    pendingPin={hasPosition ? { xPosition: values.xPosition, yPosition: values.yPosition } : null}
                    onPick={handlePick}
                  />
                  <p className="mt-1.5 text-xs text-on-surface-variant">
                    {hasPosition
                      ? `Seçilen nokta: X ${values.xPosition.toFixed(1)}% · Y ${values.yPosition.toFixed(1)}% — değiştirmek için haritaya tekrar tıklayın.`
                      : "Konumu belirlemek için haritaya tıklayın."}
                  </p>
                  {fieldErrors.yPosition && <p className="mt-1 text-xs text-error">{fieldErrors.yPosition}</p>}
                </div>

                <div>
                  <label className="mb-1.5 block text-label-sm font-label-sm uppercase tracking-wider text-on-surface-variant">
                    Ad
                  </label>
                  <input
                    type="text"
                    value={values.name}
                    onChange={(e) => setValues((prev) => ({ ...prev, name: e.target.value }))}
                    className={`w-full rounded-lg border bg-surface-deep px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-1 ${
                      fieldErrors.name
                        ? "border-error focus:border-error focus:ring-error/50"
                        : "border-outline-variant focus:border-secondary focus:ring-secondary/50"
                    }`}
                  />
                  {fieldErrors.name && <p className="mt-1 text-xs text-error">{fieldErrors.name}</p>}
                </div>

                <div>
                  <label className="mb-1.5 block text-label-sm font-label-sm uppercase tracking-wider text-on-surface-variant">
                    Açıklama (opsiyonel)
                  </label>
                  <textarea
                    value={values.description}
                    onChange={(e) => setValues((prev) => ({ ...prev, description: e.target.value }))}
                    rows={2}
                    className="w-full rounded-lg border border-outline-variant bg-surface-deep px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:border-secondary focus:outline-none focus:ring-1 focus:ring-secondary/50"
                  />
                </div>

                {formError && (
                  <p className="rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-sm text-error">
                    {formError}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3 border-t border-outline-variant/50 p-6">
                <button
                  type="button"
                  onClick={requestClose}
                  className="rounded-lg border border-outline-variant px-4 py-2 text-sm text-on-surface-variant transition-colors hover:bg-surface-container"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-primary-container transition-colors hover:bg-brand-dark disabled:opacity-50"
                >
                  {isPending ? "Kaydediliyor..." : "Kaydet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmingClose && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center whitespace-normal bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-xl border border-outline-variant bg-surface-container-high p-6 shadow-2xl">
            <h3 className="mb-2 text-headline-sm font-headline-sm font-bold text-on-surface">
              Kaydedilmemiş değişiklikler var
            </h3>
            <p className="mb-6 text-sm text-on-surface-variant">Çıkmak istediğinize emin misiniz?</p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={discardAndClose}
                className="rounded-lg border border-outline-variant px-4 py-2 text-sm text-on-surface-variant transition-colors hover:bg-surface-container"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={submitForm}
                className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-primary-container transition-colors hover:bg-brand-dark disabled:opacity-50"
              >
                {isPending ? "Kaydediliyor..." : "Kaydet"}
              </button>
            </div>
          </div>
        </div>
      )}

      {successMessage && (
        <div className="fixed bottom-6 right-6 z-50 rounded-lg border border-secondary/30 bg-secondary/10 px-4 py-3 text-sm text-secondary shadow-lg">
          {successMessage}
        </div>
      )}
    </>
  );
}

interface MapLocationCreateButtonProps {
  otherLocations: MapLocation[];
}

export function MapLocationCreateButton({ otherLocations }: MapLocationCreateButtonProps) {
  return (
    <MapLocationForm
      mode="create"
      otherLocations={otherLocations}
      renderTrigger={(open) => (
        <button
          type="button"
          onClick={open}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-primary-container transition-colors hover:bg-brand-dark"
        >
          Konum Ekle
        </button>
      )}
    />
  );
}

interface MapLocationEditButtonProps {
  location: MapLocation;
  otherLocations: MapLocation[];
}

export function MapLocationEditButton({ location, otherLocations }: MapLocationEditButtonProps) {
  return (
    <MapLocationForm
      mode="edit"
      location={location}
      otherLocations={otherLocations}
      renderTrigger={(open) => (
        <button
          type="button"
          onClick={open}
          aria-label="Düzenle"
          className="rounded p-1.5 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary"
        >
          <Icon name="edit" className="text-[20px]" />
        </button>
      )}
    />
  );
}

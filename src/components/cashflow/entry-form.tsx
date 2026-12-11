"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { CloseIcon, PlusIcon } from "@/components/ui/icons";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useSaveEntry } from "@/hooks/use-entries";
import { useIsClient } from "@/hooks/use-is-client";
import { cn } from "@/lib/cn";
import { todayISO } from "@/lib/date";
import type { EntryType, ForecastEntry, SaveEntryVariables } from "@/types";

interface EntryFormProps {
  editing: ForecastEntry | null;
  descriptions: string[];
  onFinished: () => void;
}

const NEW_DESCRIPTION = "__new__";

function typeButtonClass(active: boolean, tone: EntryType): string {
  const toneActive =
    tone === "inflow"
      ? "border-emerald-600 bg-emerald-600 text-white focus-visible:ring-emerald-600"
      : "border-red-600 bg-red-600 text-white focus-visible:ring-red-600";

  return cn(
    "min-h-11 rounded-lg border px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
    active
      ? toneActive
      : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50 focus-visible:ring-brand-600",
  );
}

export function EntryForm({
  editing,
  descriptions,
  onFinished,
}: EntryFormProps) {
  const isClient = useIsClient();
  const [date, setDate] = useState(() => editing?.date ?? "");
  const [dateTouched, setDateTouched] = useState(() => editing !== null);
  const [extraDates, setExtraDates] = useState<string[]>([]);
  const [descriptionChoice, setDescriptionChoice] = useState(
    () => editing?.title ?? "",
  );
  const [newDescription, setNewDescription] = useState("");
  const [amount, setAmount] = useState(() =>
    editing ? String(editing.amount) : "",
  );
  const [type, setType] = useState<EntryType>(
    () => editing?.type ?? "inflow",
  );
  const [error, setError] = useState("");

  const saveEntry = useSaveEntry();

  const resetForm = useCallback(() => {
    setDate("");
    setDateTouched(false);
    setExtraDates([]);
    setDescriptionChoice("");
    setNewDescription("");
    setAmount("");
    setType("inflow");
    setError("");
  }, []);

  useEffect(() => {
    if (!editing) return;
    document
      .getElementById("entry-form")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [editing]);

  const descriptionOptions = useMemo(() => {
    if (!editing) return descriptions;
    const exists = descriptions.some(
      (description) =>
        description.toLowerCase() === editing.title.toLowerCase(),
    );
    return exists ? descriptions : [editing.title, ...descriptions];
  }, [descriptions, editing]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const title =
      descriptionChoice === NEW_DESCRIPTION
        ? newDescription.trim()
        : descriptionChoice.trim();
    const value = Number.parseFloat(amount);
    const submittedDate = dateTouched ? date : todayISO();
    const dates = editing
      ? [submittedDate]
      : [...new Set([submittedDate, ...extraDates].filter(Boolean))];

    if (!title) {
      setError("Choose a description or type a new one.");
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter an expected amount above zero.");
      return;
    }
    if (dates.length === 0 || dates.some((item) => !item)) {
      setError("Choose an expected date.");
      return;
    }

    setError("");

    const variables: SaveEntryVariables = editing
      ? {
          mode: "update",
          id: editing.id,
          date: submittedDate,
          type,
          title,
          amount: value,
        }
      : { mode: "create", dates, type, title, amount: value };

    saveEntry.mutate(variables, {
      onSuccess: () => {
        resetForm();
        onFinished();
      },
      onError: (mutationError) => {
        setError(
          mutationError instanceof Error
            ? mutationError.message
            : "Could not save this entry. Please try again.",
        );
      },
    });
  }

  const isSaving = saveEntry.isPending;
  const isEditing = editing !== null;

  return (
    <section
      id="entry-form"
      aria-labelledby="entry-form-heading"
      className={cn(
        "scroll-mt-6 rounded-xl border bg-white p-4 shadow-sm transition-colors sm:p-6 print:hidden",
        isEditing
          ? "border-brand-300 ring-1 ring-brand-100"
          : "border-slate-200",
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="entry-form-heading"
          className="text-lg font-semibold text-brand-800"
        >
          {isEditing ? "Edit forecast entry" : "New forecast entry"}
        </h2>
        {isEditing ? (
          <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
            Editing
          </span>
        ) : null}
      </div>

      <form
        aria-labelledby="entry-form-heading"
        onSubmit={handleSubmit}
        autoComplete="off"
        className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12"
      >
        <div className="md:col-span-3">
          <Field label="Expected date" htmlFor="entry-date">
            <Input
              id="entry-date"
              name="date"
              type="date"
              required
              value={dateTouched ? date : isClient ? todayISO() : ""}
              onChange={(event) => {
                setDate(event.target.value);
                setDateTouched(true);
              }}
            />
          </Field>

          {!isEditing ? (
            <div className="mt-2 space-y-2">
              {extraDates.map((extraDate, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Input
                    name={`extraDate_${index + 1}`}
                    type="date"
                    aria-label={`Additional expected date ${index + 1}`}
                    value={extraDate}
                    onChange={(event) =>
                      setExtraDates((current) =>
                        current.map((value, position) =>
                          position === index ? event.target.value : value,
                        ),
                      )
                    }
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove additional date ${index + 1}`}
                    onClick={() =>
                      setExtraDates((current) =>
                        current.filter((_, position) => position !== index),
                      )
                    }
                  >
                    <CloseIcon />
                  </Button>
                </div>
              ))}
              <Button
                variant="ghost"
                size="sm"
                className="-ml-2 px-2 text-brand-700 hover:bg-brand-50/70"
                onClick={() => setExtraDates((current) => [...current, ""])}
              >
                <PlusIcon className="h-3.5 w-3.5" />
                Add another date
              </Button>
            </div>
          ) : null}
        </div>

        <div className="md:col-span-5">
          <Field label="Description" htmlFor="entry-description">
            <Select
              id="entry-description"
              name="description"
              value={descriptionChoice}
              onChange={(event) =>
                setDescriptionChoice(event.target.value)
              }
            >
              <option value="">Select description</option>
              {descriptionOptions.map((description) => (
                <option key={description} value={description}>
                  {description}
                </option>
              ))}
              <option value={NEW_DESCRIPTION}>
                + Add new description…
              </option>
            </Select>
          </Field>

          {descriptionChoice === NEW_DESCRIPTION ? (
            <Input
              name="newDescription"
              className="mt-2"
              aria-label="New description"
              maxLength={120}
              placeholder="Type the new description"
              value={newDescription}
              onChange={(event) => setNewDescription(event.target.value)}
            />
          ) : null}
        </div>

        <div className="md:col-span-4">
          <Field label="Amount (BDT)" htmlFor="entry-amount">
            <Input
              id="entry-amount"
              name="amount"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="0.00"
              required
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </Field>
        </div>

        <div className="md:col-span-8">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Entry type
          </span>
          <div
            className="mt-1.5 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2"
            role="group"
            aria-label="Entry type"
          >
            <button
              type="button"
              aria-pressed={type === "inflow"}
              className={typeButtonClass(type === "inflow", "inflow")}
              onClick={() => setType("inflow")}
            >
              Inflow (incoming)
            </button>
            <button
              type="button"
              aria-pressed={type === "outflow"}
              className={typeButtonClass(type === "outflow", "outflow")}
              onClick={() => setType("outflow")}
            >
              Outflow (outgoing)
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-2 md:col-span-4">
          <Button
            type="submit"
            className="min-h-11 flex-1"
            disabled={isSaving}
          >
            {isSaving
              ? "Saving…"
              : isEditing
                ? "Save changes"
                : "Add entry"}
          </Button>
          {isEditing ? (
            <Button
              variant="secondary"
              className="min-h-11"
              onClick={onFinished}
              disabled={isSaving}
            >
              Cancel
            </Button>
          ) : null}
        </div>

        {error ? (
          <p
            role="alert"
            className="text-sm font-medium text-red-700 md:col-span-12"
          >
            {error}
          </p>
        ) : null}
      </form>
    </section>
  );
}

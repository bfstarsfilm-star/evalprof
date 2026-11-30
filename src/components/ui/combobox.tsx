"use client";

import React, { useState, useRef, useEffect, useId } from "react";
import { ChevronDown, Check, Search, X, AlertCircle } from "lucide-react";
import { Sheet } from "@/components/ui/sheet";

export interface ComboboxOption {
  value: string;
  label: string;
  group?: string;
}

export interface ComboboxProps {
  label?: string;
  options: ComboboxOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
}

export function Combobox({
  label,
  options,
  value,
  onChange,
  placeholder = "Sélectionner…",
  searchPlaceholder = "Rechercher…",
  error,
  disabled = false,
  className = "",
  id,
}: ComboboxProps) {
  const generatedId = useId();
  const comboboxId = id || generatedId;
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isMobile, setIsMobile] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchQuery("");
    }
  }, [isOpen]);

  const selectedOption = options.find((opt) => opt.value === value);

  // Filter options
  const filteredOptions = options.filter((opt) =>
    opt.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Group options if any option has a group
  const groupedOptions = filteredOptions.reduce<Record<string, ComboboxOption[]>>(
    (acc, opt) => {
      const g = opt.group || "";
      if (!acc[g]) acc[g] = [];
      acc[g].push(opt);
      return acc;
    },
    {}
  );

  const handleSelect = (val: string) => {
    onChange(val);
    setIsOpen(false);
  };

  // Close dropdown on outside click (desktop)
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isOpen || isMobile) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen, isMobile]);

  const renderOptionList = () => (
    <div className="flex flex-col gap-1 max-h-[50dvh] overflow-y-auto">
      {/* Search Input inside popover */}
      <div className="sticky top-0 z-10 bg-[var(--black-2)] pb-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted-on-dark)]" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full h-10 pl-9 pr-8 text-small rounded-[var(--radius-sm)] border border-[var(--line)] bg-[var(--black-3)] text-[var(--text-on-dark)] placeholder:text-[var(--text-muted-on-dark)] focus:outline-none focus:border-[var(--green)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted-on-dark)] hover:text-[var(--text-on-dark)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {filteredOptions.length === 0 ? (
        <div className="py-6 text-center text-small text-[var(--text-muted-on-dark)]">
          Aucun résultat
        </div>
      ) : (
        Object.entries(groupedOptions).map(([group, opts]) => (
          <div key={group} className="flex flex-col">
            {group && (
              <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-[var(--text-muted-on-dark)] px-3 py-1.5 bg-[var(--black-3)] rounded-[var(--radius-sm)] my-1">
                {group}
              </span>
            )}
            {opts.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSelect(opt.value)}
                  className={`flex items-center justify-between min-h-[48px] px-3 py-2 rounded-[var(--radius-sm)] text-small text-left transition-colors cursor-pointer select-none ${
                    isSelected
                      ? "bg-[var(--black-3)] text-[var(--green)] font-semibold"
                      : "text-[var(--text-on-dark)] hover:bg-[var(--black-3)]"
                  }`}
                >
                  <span className="break-words-custom pr-2">{opt.label}</span>
                  {isSelected && <Check className="h-4 w-4 text-[var(--green)] shrink-0" />}
                </button>
              );
            })}
          </div>
        ))
      )}
    </div>
  );

  return (
    <div ref={containerRef} className={`w-full flex flex-col gap-[var(--space-2)] relative ${className}`}>
      {label && (
        <label
          htmlFor={comboboxId}
          className="text-small font-medium text-[var(--text-on-dark)] select-none"
        >
          {label}
        </label>
      )}

      {/* Trigger Button */}
      <button
        ref={triggerRef}
        id={comboboxId}
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`h-[var(--field-h)] min-h-[var(--field-h)] w-full px-[var(--space-4)] rounded-[var(--radius-md)] border bg-[var(--black-2)] text-[var(--text-on-dark)] flex items-center justify-between text-left transition-colors duration-[var(--dur-fast)] focus:outline-none ${
          error
            ? "border-[var(--error)] focus-visible:ring-2 focus-visible:ring-[var(--error)]"
            : isOpen
            ? "border-[var(--green)]"
            : "border-[var(--line)] hover:border-[rgba(142,240,176,0.3)]"
        } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
      >
        <span className={`truncate ${!selectedOption ? "text-[var(--text-muted-on-dark)]" : "font-medium"}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-[var(--text-muted-on-dark)] transition-transform duration-[var(--dur-fast)] shrink-0 ml-2 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {error && (
        <div className="flex items-center gap-[var(--space-1)] text-small text-[var(--error)]">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Mobile: Sheet */}
      {isMobile ? (
        <Sheet
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          title={label || placeholder}
          side="bottom"
        >
          {renderOptionList()}
        </Sheet>
      ) : (
        /* Desktop: Dropdown Popover */
        isOpen && (
          <div className="absolute top-[calc(100%+6px)] left-0 right-0 z-50 p-2 rounded-[var(--radius-md)] border border-[var(--line)] bg-[var(--black-2)] shadow-dark animate-fade-in min-w-[220px]">
            {renderOptionList()}
          </div>
        )
      )}
    </div>
  );
}

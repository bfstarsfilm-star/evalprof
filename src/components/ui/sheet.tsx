"use client";

import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";

export interface SheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  side?: "bottom" | "right" | "center" | "auto";
  className?: string;
}

export function Sheet({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  side = "auto",
  className = "",
}: SheetProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Focus restore & scroll lock
  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement as HTMLElement;
      document.body.style.overflow = "hidden";

      // Focus the sheet content or first focusable element
      const timer = setTimeout(() => {
        if (contentRef.current) {
          const focusable = contentRef.current.querySelectorAll<HTMLElement>(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
          );
          if (focusable.length > 0) {
            focusable[0].focus();
          } else {
            contentRef.current.focus();
          }
        }
      }, 50);

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          onCloseRef.current();
        }

        // Focus trap
        if (e.key === "Tab" && contentRef.current) {
          const focusables = Array.from(
            contentRef.current.querySelectorAll<HTMLElement>(
              'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          ).filter((el) => el.offsetParent !== null);

          if (focusables.length === 0) return;

          const first = focusables[0];
          const last = focusables[focusables.length - 1];

          if (e.shiftKey) {
            if (document.activeElement === first) {
              e.preventDefault();
              last.focus();
            }
          } else {
            if (document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }
        }
      };

      window.addEventListener("keydown", handleKeyDown);
      return () => {
        clearTimeout(timer);
        document.body.style.overflow = "";
        window.removeEventListener("keydown", handleKeyDown);
        if (previousActiveElement.current) {
          previousActiveElement.current.focus();
        }
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Determine classes according to side / responsive behavior
  // Mobile: bottom sheet, full width, rounded top 24px, max-h-[90dvh]
  // Desktop center: min(560px, 100% - 2 * var(--gutter)), rounded-22px
  // Desktop right (side === "right" or auto with filter panel): w-[420px] full height
  const isRightSide = side === "right";

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={typeof title === "string" ? title : undefined}
      className={`fixed inset-0 z-50 flex bg-[rgba(10,11,10,0.7)] backdrop-blur-sm animate-fade-in ${
        isRightSide
          ? "items-end sm:items-stretch sm:justify-end"
          : "items-end sm:items-center sm:justify-center p-0 sm:p-[var(--gutter)]"
      }`}
      onClick={(e) => {
        if (e.target === overlayRef.current) {
          onClose();
        }
      }}
    >
      <div
        ref={contentRef}
        tabIndex={-1}
        className={`relative flex flex-col bg-[var(--black-2)] border border-[var(--line)] shadow-dark focus:outline-none transition-all duration-[var(--dur-base)] ease-[var(--ease-out)] ${
          isRightSide
            ? "w-full max-h-[90dvh] sm:max-h-full sm:h-full sm:w-[420px] rounded-t-[24px] sm:rounded-none sm:border-l border-t sm:border-t-0"
            : "w-full sm:max-w-[560px] max-h-[90dvh] sm:max-h-[85dvh] rounded-t-[24px] sm:rounded-[var(--radius-lg)]"
        } ${className}`}
        style={{
          paddingBottom: "calc(var(--modal-pad) + env(safe-area-inset-bottom, 0px))",
        }}
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden flex items-center justify-center pt-3 pb-1 shrink-0">
          <div className="w-12 h-1.5 rounded-full bg-[var(--line)]" />
        </div>

        {/* Header */}
        {(title || description) && (
          <div className="flex items-start justify-between gap-4 px-[var(--modal-pad)] pt-4 pb-2 border-b border-[var(--line)] shrink-0">
            <div className="flex flex-col gap-1 min-w-0 pr-2">
              {title && (
                <h3 className="font-display font-bold text-lg md:text-xl text-[var(--text-on-dark)] truncate">
                  {title}
                </h3>
              )}
              {description && (
                <p className="text-small text-[var(--text-muted-on-dark)]">
                  {description}
                </p>
              )}
            </div>
            <button
              onClick={onClose}
              aria-label="Fermer"
              className="text-[var(--text-muted-on-dark)] hover:text-[var(--text-on-dark)] p-2 rounded-[var(--radius-sm)] min-w-[44px] min-h-[44px] flex items-center justify-center -mr-2 -mt-2 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}

        {!title && !description && (
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="absolute top-4 right-4 z-10 text-[var(--text-muted-on-dark)] hover:text-[var(--text-on-dark)] p-2 rounded-[var(--radius-sm)] min-w-[44px] min-h-[44px] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        {/* Body (scrollable) */}
        <div className="flex-1 overflow-y-auto px-[var(--modal-pad)] py-4 min-w-0">
          {children}
        </div>

        {/* Footer (sticky) */}
        {footer && (
          <div className="px-[var(--modal-pad)] pt-3 border-t border-[var(--line)] bg-[var(--black-2)] shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

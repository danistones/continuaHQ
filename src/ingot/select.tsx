"use client";
import { Select as S } from "@base-ui/react/select";
import { Icon } from "./icons";
import { cx } from "./cx";

export interface SelectOption {
  value: string;
  label: string;
  group?: string;
}
export interface SelectProps {
  id?: string;
  error?: string;
  options: SelectOption[];
  disabled?: boolean;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  className?: string;
  ariaLabel?: string;
  portalContainer?: React.RefObject<HTMLElement | null>;
}

export function Select({
  id,
  error,
  options,
  disabled,
  defaultValue,
  value,
  onValueChange,
  className,
  ariaLabel,
  portalContainer,
}: SelectProps) {
  const groups: { group?: string; items: SelectOption[] }[] = [];
  for (const item of options) {
    const last = groups.at(-1);
    if (last && last.group === item.group) last.items.push(item);
    else groups.push({ group: item.group, items: [item] });
  }
  function option(o: SelectOption) {
    return (
      <S.Item
        key={o.value}
        value={o.value}
        className="flex cursor-default select-none items-center justify-between gap-6 rounded-fu-xs px-2.5 py-2 text-sm text-fu-body outline-none data-[highlighted]:bg-fu-hover data-[highlighted]:text-fu-ink"
      >
        <S.ItemText>{o.label}</S.ItemText>
        <S.ItemIndicator className="text-fu-accent-text">
          <Icon name="check" size={14} />
        </S.ItemIndicator>
      </S.Item>
    );
  }
  return (
    <S.Root
      disabled={disabled}
      items={options}
      defaultValue={
        value === undefined ? (defaultValue ?? options[0]?.value) : undefined
      }
      value={value}
      onValueChange={(v) => onValueChange?.(v as string)}
    >
      <S.Trigger
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={id && error ? id + "-help" : undefined}
        aria-label={ariaLabel}
        className={cx(
          "inline-flex h-8 items-center gap-1.5 rounded-fu-sm border border-fu-line-strong bg-fu-surface pl-2.5 pr-2 text-sm font-medium text-fu-ink transition-colors hover:bg-fu-hover data-[popup-open]:bg-fu-hover focus-visible:outline-2 focus-visible:outline-fu-accent",
          className,
        )}
      >
        <S.Value />
        <S.Icon className="text-fu-muted transition-transform duration-150 data-[popup-open]:rotate-180">
          <Icon name="chevron-down" size={14} />
        </S.Icon>
      </S.Trigger>
      {error && (
        <p
          role="alert"
          id={id ? id + "-help" : undefined}
          className="text-xs text-fu-negative-text"
        >
          {error}
        </p>
      )}
      <S.Portal container={portalContainer}>
        <S.Positioner
          sideOffset={6}
          alignItemWithTrigger={false}
          className="z-50"
        >
          <S.Popup
            aria-label={ariaLabel}
            className="min-w-[var(--anchor-width)] max-w-[var(--available-width)] max-h-[var(--available-height)] overflow-y-auto overscroll-contain wrap-anywhere origin-[var(--transform-origin)] rounded-fu-md border border-fu-line bg-fu-surface p-1 shadow-fu-overlay outline-none transition-[opacity,transform] duration-150 data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0"
          >
            {groups.map(({ group, items }) =>
              group ? (
                <S.Group key={group}>
                  <S.GroupLabel className="px-2.5 pb-1 pt-2 text-xs font-medium text-fu-muted">
                    {group}
                  </S.GroupLabel>
                  {items.map(option)}
                </S.Group>
              ) : (
                items.map(option)
              ),
            )}
          </S.Popup>
        </S.Positioner>
      </S.Portal>
    </S.Root>
  );
}

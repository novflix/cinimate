import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { AltArrowDownIcon } from '@solar-icons/react/linear/alt-arrow-down'
import { CheckCircleIcon } from '@solar-icons/react/bold/check-circle'
import 'flag-icons/css/flag-icons.min.css'
import './LanguageSelect.css'

export type LanguageSelectOption<T extends string> = {
  code: T
  label: string
  flag: string
}

type LanguageSelectProps<T extends string> = {
  value: T
  options: readonly LanguageSelectOption<T>[]
  onChange: (value: T) => void
  ariaLabel: string
}

function LanguageSelect<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: LanguageSelectProps<T>) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listId = useId()
  const selected = options.find((option) => option.code === value) ?? options[0]

  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const select = (code: T) => {
    onChange(code)
    setOpen(false)
    buttonRef.current?.focus()
  }

  const onButtonKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
        return
      }
      const currentIndex = options.findIndex((option) => option.code === value)
      const delta = event.key === 'ArrowDown' ? 1 : -1
      const next = options[(currentIndex + delta + options.length) % options.length]
      if (next) onChange(next.code)
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setOpen((current) => !current)
    }
  }

  return (
    <div className={`language-select${open ? ' is-open' : ''}`} ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="language-select__button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={onButtonKeyDown}
      >
        <span className="language-select__value">
          {selected && (
            <>
              <span className={`fi fi-${selected.flag}`} aria-hidden="true" />
              <span className="language-select__label-text">{selected.label}</span>
            </>
          )}
        </span>
        <AltArrowDownIcon className="language-select__chevron" size={18} aria-hidden="true" />
      </button>

      {open && (
        <ul className="language-select__list" id={listId} role="listbox" aria-label={ariaLabel}>
          {options.map((option) => {
            const active = option.code === value
            return (
              <li key={option.code} role="none">
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={`language-select__option${active ? ' is-active' : ''}`}
                  onClick={() => select(option.code)}
                >
                  <span className="language-select__option-label">
                    <span className={`fi fi-${option.flag}`} aria-hidden="true" />
                    <span className="language-select__label-text">{option.label}</span>
                  </span>
                  {active && (
                    <CheckCircleIcon className="language-select__check" size={18} aria-hidden="true" />
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default LanguageSelect

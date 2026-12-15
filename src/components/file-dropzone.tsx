import { CloudUploadIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useRef, useState, type DragEvent } from 'react';

import { cn } from '@/lib/utils';

interface FileDropzoneProps {
  /** The file types the picker should offer, as an `accept` string such as `.xlsx`. */
  accept: string;
  /** Text shown inside the dropzone under the main prompt, such as the supported formats. */
  hint: string;
  /** The accessible name of the underlying file input. */
  inputLabel: string;
  /** Disables the dropzone, for example while a file is being read. */
  disabled?: boolean;
  /** Called with every file the user dropped or picked. */
  onFiles: (files: File[]) => void;
}

/**
 * Renders a large target that accepts files by drag and drop or through the browser's file picker.
 *
 * The whole target is a real button, so it works from the keyboard, and the file input behind it stays hidden but
 * available to assistive tools and automated tests.
 *
 * @param props The accepted file types, helper text, accessible label and the callback for chosen files.
 */
export function FileDropzone({ accept, disabled = false, hint, inputLabel, onFiles }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  /**
   * Accepts files dropped onto the target.
   */
  function handleDrop(event: DragEvent<HTMLButtonElement>): void {
    event.preventDefault();
    setIsDragging(false);

    if (!disabled) {
      onFiles(Array.from(event.dataTransfer.files));
    }
  }

  return (
    <div>
      <button
        className={cn(
          'flex w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-14 text-center transition-colors outline-none',
          'hover:border-foreground/40 hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40',
          'disabled:pointer-events-none disabled:opacity-60',
          isDragging ? 'border-foreground/60 bg-muted/60' : 'border-border',
        )}
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onDragEnter={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
        type="button"
      >
        <HugeiconsIcon aria-hidden className="size-10 text-muted-foreground" icon={CloudUploadIcon} />
        <span className="text-base font-medium">
          {isDragging ? 'Drop to upload' : 'Drag and drop your file here, or click to browse'}
        </span>
        <span className="text-sm text-muted-foreground">{hint}</span>
      </button>
      <input
        accept={accept}
        aria-label={inputLabel}
        className="hidden"
        onChange={(event) => {
          onFiles(Array.from(event.currentTarget.files ?? []));
          // Clearing the value lets the user pick the same file again after fixing it.
          event.currentTarget.value = '';
        }}
        ref={inputRef}
        tabIndex={-1}
        type="file"
      />
    </div>
  );
}

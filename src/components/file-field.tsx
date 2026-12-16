import { useId, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface FileFieldProps {
  /** The file types the picker allows, such as `.ttf,.otf`. */
  accept: string;
  /** A short hint shown under the field. */
  description: ReactNode;
  /** The files currently chosen. */
  files: readonly File[];
  /** The field's visible label. */
  label: string;
  /** Whether several files can be chosen. */
  multiple?: boolean;
  /** Called with the newly chosen files; an empty list means the selection was cleared. */
  onChange: (files: File[]) => void;
}

/**
 * Renders a labelled file picker that shows what is currently chosen and lets the user clear it.
 *
 * @param props The label, allowed types, current files and the change handler.
 */
export function FileField({ accept, description, files, label, multiple = false, onChange }: FileFieldProps) {
  const id = useId();

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <Input
          accept={accept}
          // Remounting after a clear (or a change) resets the native input so the same file can be picked again.
          key={files.map((file) => file.name).join('|')}
          id={id}
          multiple={multiple}
          onChange={(event) => {
            onChange(Array.from(event.target.files ?? []));
          }}
          type="file"
        />
        {files.length > 0 ? (
          <Button
            onClick={() => {
              onChange([]);
            }}
            size="sm"
            variant="ghost"
          >
            Clear
          </Button>
        ) : null}
      </div>
      {files.length === 0 ? null : (
        <p className="text-xs/relaxed font-medium break-all">
          {files.length === 1 ? files[0].name : `${String(files.length)} files selected`}
        </p>
      )}
      <p className="text-sm/relaxed text-muted-foreground">{description}</p>
    </div>
  );
}

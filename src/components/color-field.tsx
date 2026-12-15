import { Undo02Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';

import { Button } from '@/components/ui/button';
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerContent,
  ColorPickerEyeDropper,
  ColorPickerHueSlider,
  ColorPickerInput,
  ColorPickerSwatch,
  ColorPickerTrigger,
} from '@/components/ui/color-picker';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface ColorFieldProps {
  /** The color a reset returns to. */
  defaultValue: string;
  /** The field's visible label. */
  label: string;
  /** Called with the new color as a hex string. */
  onChange: (value: string) => void;
  /** The current color as a hex string. */
  value: string;
}

/**
 * Renders a labelled color swatch that opens a color picker, plus a button that resets it to its default.
 *
 * @param props The label, current and default colors, and the change handler.
 */
export function ColorField({ defaultValue, label, onChange, value }: ColorFieldProps) {
  const isDefault = value.toLowerCase() === defaultValue.toLowerCase();

  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      <div className="flex items-center gap-2">
        <ColorPicker format="hex" onValueChange={onChange} value={value}>
          <ColorPickerTrigger asChild>
            <Button aria-label={`${label}: ${value}`} className="gap-2 font-mono" variant="outline">
              <ColorPickerSwatch className="size-4 rounded-sm" />
              {value.toUpperCase()}
            </Button>
          </ColorPickerTrigger>
          <ColorPickerContent>
            <ColorPickerArea />
            <div className="flex items-center gap-2">
              <ColorPickerEyeDropper />
              <ColorPickerHueSlider />
            </div>
            <ColorPickerInput withoutAlpha />
          </ColorPickerContent>
        </ColorPicker>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              aria-label={`Reset ${label}`}
              disabled={isDefault}
              onClick={() => {
                onChange(defaultValue);
              }}
              size="icon"
              variant="ghost"
            >
              <HugeiconsIcon aria-hidden icon={Undo02Icon} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Reset to {defaultValue.toUpperCase()}</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}

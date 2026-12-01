import { SettingsIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useDisplaySettings } from './DisplaySettingsContext';
import { TEXT_SIZES, THEMES, type TextSize, type Theme } from './settings';

const THEME_LABELS: Record<Theme, string> = {
  system: 'Match my device',
  light: 'Light',
  dark: 'Dark',
  contrast: 'High contrast',
};

export function DisplaySettingsMenu() {
  const { textSize, theme, update } = useDisplaySettings();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        <SettingsIcon aria-hidden="true" />
        Display
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Text size</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={textSize}
            onValueChange={(value) => update({ textSize: value as TextSize })}
          >
            {TEXT_SIZES.map((size) => (
              <DropdownMenuRadioItem key={size} value={size}>
                {size}%
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Theme</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={theme}
            onValueChange={(value) => update({ theme: value as Theme })}
          >
            {THEMES.map((option) => (
              <DropdownMenuRadioItem key={option} value={option}>
                {THEME_LABELS[option]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

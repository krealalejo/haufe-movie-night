import { useId } from 'react';
import { CopyIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { announce, announceError } from '@/hooks/useAnnouncer';

interface CopyLinkProps {
  url: string;
  label: string;
  hint: string;
}

export function CopyLink({ url, label, hint }: Readonly<CopyLinkProps>) {
  const inputId = useId();
  const hintId = useId();

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      announce('Invite link copied');
    } catch {
      announceError('Could not copy the link. Select it and copy it yourself.');
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={inputId}>{label}</Label>
      <p id={hintId} className="text-muted-foreground">
        {hint}
      </p>
      <div className="flex flex-wrap gap-3">
        <Input
          id={inputId}
          value={url}
          readOnly
          aria-describedby={hintId}
          onFocus={(event) => event.target.select()}
          className="max-w-xl"
        />
        <Button type="button" variant="outline" onClick={() => void copy()}>
          <CopyIcon aria-hidden="true" />
          Copy link
        </Button>
      </div>
    </div>
  );
}

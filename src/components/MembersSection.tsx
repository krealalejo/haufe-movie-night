import type { Member } from '../../shared/types';
import { CopyLink } from '@/components/CopyLink';
import { Avatar, CARD } from '@/components/layout';
import { cn } from '@/lib/utils';
import { useSession } from '@/session/store';

interface MembersSectionProps {
  members: Member[];
  inviteUrl: string;
  inviteHint: string;
  className?: string;
}

export function MembersSection({
  members,
  inviteUrl,
  inviteHint,
  className,
}: Readonly<MembersSectionProps>) {
  const session = useSession();
  return (
    <section
      aria-labelledby="members-heading"
      className={cn(CARD, 'flex flex-col gap-5 p-4 sm:p-6', className)}
    >
      <h2 id="members-heading" className="text-h3">
        Members
      </h2>
      <ul className="flex flex-col gap-3">
        {members.map((member) => (
          <li key={member.id} className="flex min-w-0 items-center gap-3">
            <Avatar name={member.name} />
            <span className="min-w-0 font-semibold break-words">
              {member.name}
              {member.id === session?.member.id && ' (you)'}
            </span>
          </li>
        ))}
      </ul>
      <div className="border-t pt-5">
        <CopyLink url={inviteUrl} label="Invite link" hint={inviteHint} />
      </div>
    </section>
  );
}

import type { Member } from '../../shared/types';
import { CopyLink } from '@/components/CopyLink';
import { useSession } from '@/session/store';

interface MembersSectionProps {
  members: Member[];
  inviteUrl: string;
  inviteHint: string;
}

export function MembersSection({ members, inviteUrl, inviteHint }: Readonly<MembersSectionProps>) {
  const session = useSession();
  return (
    <section aria-labelledby="members-heading" className="flex flex-col gap-3">
      <h2 id="members-heading" className="text-2xl font-semibold">
        Members
      </h2>
      <ul className="flex flex-col gap-1">
        {members.map((member) => (
          <li key={member.id}>
            {member.name}
            {member.id === session?.member.id && ' (you)'}
          </li>
        ))}
      </ul>
      <CopyLink url={inviteUrl} label="Invite link" hint={inviteHint} />
    </section>
  );
}

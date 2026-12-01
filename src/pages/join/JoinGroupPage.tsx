import { api } from '@/api/endpoints';
import { groupHref } from '@/pages/groups/GroupsPage';
import { createJoinAction, createJoinLoader, JoinPage, type InviteKind } from './JoinPage';

const groupInvite: InviteKind = {
  noun: 'group',
  preview: (inviteCode, signal) => api.previewGroupInvite(inviteCode, signal),
  join: (inviteCode) => api.joinGroup(inviteCode),
  href: groupHref,
  describe: (members) =>
    `You were invited to a group with ${members}. Once you join, you can see the movies they share and share the ones you watch.`,
  home: { to: '/groups', label: 'Go to my groups' },
};

export const joinGroupLoader = createJoinLoader(groupInvite);
export const joinGroupAction = createJoinAction(groupInvite);

export function JoinGroupPage() {
  return <JoinPage kind={groupInvite} />;
}

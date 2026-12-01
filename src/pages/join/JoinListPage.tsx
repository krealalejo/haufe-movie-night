import { api } from '@/api/endpoints';
import { listHref } from '@/pages/lists/ListsPage';
import { createJoinAction, createJoinLoader, JoinPage, type InviteKind } from './JoinPage';

const listInvite: InviteKind = {
  noun: 'list',
  preview: (inviteCode, signal) => api.previewListInvite(inviteCode, signal),
  join: (inviteCode) => api.joinList(inviteCode),
  href: listHref,
  describe: (members) =>
    `You were invited to a shared watchlist with ${members}. Once you join, you can add movies, tag them and mark them as watched together.`,
  home: { to: '/lists', label: 'Go to my lists' },
};

export const joinListLoader = createJoinLoader(listInvite);
export const joinListAction = createJoinAction(listInvite);

export function JoinListPage() {
  return <JoinPage kind={listInvite} />;
}

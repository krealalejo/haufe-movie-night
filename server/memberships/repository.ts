import { randomUUID } from 'node:crypto';
import type { Collection, Filter, OptionalUnlessRequiredId } from 'mongodb';
import type { InvitePreview, Member } from '../../shared/types.js';
import { generateInviteCode } from './inviteCode.js';

export interface MembershipDoc {
  _id: string;
  name: string;
  inviteCode: string;
  members: Member[];
  createdAt: Date;
}

export function membershipRepository<T extends MembershipDoc>(collection: Collection<T>) {
  const filter = (query: Record<string, unknown>) => query as unknown as Filter<T>;
  const byIdForMember = (id: string, member: Member) =>
    filter({ _id: id, 'members.id': member.id });

  return {
    byIdForMember,

    async create(name: string, owner: Member, extra: Omit<T, keyof MembershipDoc>): Promise<T> {
      const doc = {
        ...extra,
        _id: randomUUID(),
        name,
        inviteCode: generateInviteCode(),
        members: [owner],
        createdAt: new Date(),
      } as unknown as T;
      await collection.insertOne(doc as OptionalUnlessRequiredId<T>);
      return doc;
    },

    async findForMember(id: string, member: Member): Promise<T | null> {
      return (await collection.findOne(byIdForMember(id, member))) as T | null;
    },

    async listForMember(member: Member): Promise<T[]> {
      return (await collection
        .find(filter({ 'members.id': member.id }))
        .sort({ createdAt: -1 })
        .toArray()) as T[];
    },

    async preview(inviteCode: string): Promise<InvitePreview | null> {
      const doc = (await collection.findOne(filter({ inviteCode }))) as T | null;
      return doc ? { name: doc.name, memberCount: doc.members.length } : null;
    },

    async join(inviteCode: string, member: Member): Promise<T | null> {
      return (await collection.findOneAndUpdate(
        filter({ inviteCode }),
        { $addToSet: { members: member } } as never,
        { returnDocument: 'after' },
      )) as T | null;
    },
  };
}

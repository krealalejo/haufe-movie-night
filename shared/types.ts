export interface Member {
  id: string;
  name: string;
}

export interface Session {
  member: Member;
  token: string;
}

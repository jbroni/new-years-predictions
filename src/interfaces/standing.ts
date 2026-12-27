import { Participant } from '@/interfaces/participant';

export interface Standing {
  participant: Participant;
  correct: number;
  yes: number;
  tied: boolean;
}

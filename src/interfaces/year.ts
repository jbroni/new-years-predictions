import { Participant } from '@/interfaces/participant';
import { Question } from '@/interfaces/question';

export interface Year {
  participants: Participant[];
  questions: Question[];
  id: string;
  closed?: boolean; // counts as finished despite undetermined outcomes
}

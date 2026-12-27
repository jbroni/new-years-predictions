import { Participant } from '@/interfaces/participant';
import { Question } from '@/interfaces/question';

/** An undetermined outcome (-1) is never correct, whatever the answer. */
export function isCorrect(prediction: boolean, question?: Question): boolean {
  return !!question && question.outcome === (prediction ? 1 : 0);
}

export function correctAnswers(
  participant: Participant,
  questions: Question[]
): number {
  return predictionsOf(participant).filter((prediction, index) =>
    isCorrect(prediction, (questions || [])[index])
  ).length;
}

export function yesPredictions(participant: Participant): number {
  return predictionsOf(participant).filter(prediction => prediction).length;
}

export function correctYesAnswers(
  participant: Participant,
  questions: Question[]
): number {
  return predictionsOf(participant).filter(
    (prediction, index) =>
      prediction && isCorrect(prediction, (questions || [])[index])
  ).length;
}

export function isDetermined(question: Question): boolean {
  return question.outcome !== -1;
}

export function determinedCount(questions: Question[]): number {
  return (questions || []).filter(isDetermined).length;
}

/** Everything the ranking looks at, in order of importance. */
export interface Score {
  correct: number;
  yes: number;
  correctYes: number;
}

export function scoreOf(
  participant: Participant,
  questions: Question[]
): Score {
  return {
    correct: correctAnswers(participant, questions),
    yes: yesPredictions(participant),
    correctYes: correctYesAnswers(participant, questions)
  };
}

/**
 * Sorts the best score first: most correct answers, then most yes answers,
 * then most correct yes answers. 0 means a genuine tie.
 */
export function compareScores(a: Score, b: Score): number {
  return b.correct - a.correct || b.yes - a.yes || b.correctYes - a.correctYes;
}

export function compareParticipants(
  a: Participant,
  b: Participant,
  questions: Question[]
): number {
  return compareScores(scoreOf(a, questions), scoreOf(b, questions));
}

function predictionsOf(participant: Participant): boolean[] {
  return participant.predictions || [];
}

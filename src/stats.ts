import { Participant } from '@/interfaces/participant';
import { Year } from '@/interfaces/year';
import {
  compareParticipants,
  compareScores,
  correctAnswers,
  determinedCount,
  isCorrect,
  isDetermined,
  Score,
  scoreOf,
  yesPredictions
} from '@/scoring';

export interface Player {
  id: string;
  name: string;
}

export interface LeaderboardRow extends Player {
  wins: number;
  lasts: number;
  total: number;
  average: number;
  yearsPlayed: number;
}

export interface GridCell {
  playerId: string;
  correct: number | null; // null when the player sat the year out
  percent: number;
  won: boolean;
  last: boolean;
}

export interface GridRow {
  yearId: string;
  finished: boolean;
  determined: number;
  questionCount: number;
  cells: GridCell[];
}

export interface RecordHolder {
  name: string;
  detail: string; // the year or years it happened
}

export interface StatRecord {
  title: string;
  value: string;
  holders: RecordHolder[];
}

export interface YesShareRow extends Player {
  percent: number;
}

export interface QuestionStat {
  key: string;
  yearId: string;
  question: string;
  correct: number;
  answers: number;
  who?: string; // the only one who got it right
}

export interface QuestionList {
  title: string;
  showCounts: boolean;
  questions: QuestionStat[];
}

/** How a player has done against one opponent, in the years both played. */
export interface Rivalry {
  opponent: Player;
  ahead: number;
  behind: number;
  level: number;
  agreePercent: number;
}

export interface HeadToHeadRow extends Player {
  rivalries: Rivalry[];
}

export interface LoneWolfRow extends Player {
  count: number;
}

export interface GroupYear {
  yearId: string;
  correct: number;
  determined: number;
  split: number; // determined questions without a majority
  place: number;
}

export interface GroupStats {
  years: GroupYear[]; // newest first
  wins: number;
  average: number;
}

export interface Stats {
  finishedYears: string[];
  leaderboard: LeaderboardRow[];
  records: StatRecord[];
  grid: GridRow[];
  yesShares: YesShareRow[];
  actualYesPercent: number;
  questionLists: QuestionList[];
  headToHead: HeadToHeadRow[];
  loneWolves: LoneWolfRow[];
  loneWolfQuestions: QuestionList;
  group: GroupStats;
}

interface Result {
  player: Participant;
  correct: number;
  won: boolean;
  last: boolean;
}

interface YearResult {
  year: Year;
  finished: boolean;
  determined: number;
  results: Result[];
}

interface WolfMoment {
  playerId: string;
  question: QuestionStat;
}

/** One value a player reached, before the best or worst ones are picked. */
interface Candidate extends RecordHolder {
  value: number;
  label: string;
}

export function buildStats(years: Year[]): Stats {
  const all = [...years]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map(toYearResult);
  const finished = all.filter(year => year.finished);
  const leaderboard = buildLeaderboard(all, finished);
  const wolfMoments = findWolfMoments(finished);

  return {
    finishedYears: finished.map(({ year }) => year.id),
    leaderboard,
    records: buildRecords(leaderboard, finished),
    grid: buildGrid(leaderboard, all),
    yesShares: buildYesShares(leaderboard, finished),
    actualYesPercent: percent(
      sum(
        finished.map(
          ({ year }) => year.questions.filter(q => q.outcome === 1).length
        )
      ),
      sum(finished.map(({ determined }) => determined))
    ),
    questionLists: buildQuestionLists(finished),
    headToHead: buildHeadToHead(leaderboard, finished),
    loneWolves: leaderboard
      .filter(({ yearsPlayed }) => yearsPlayed > 0)
      .map(({ id, name }) => ({
        id,
        name,
        count: wolfMoments.filter(({ playerId }) => playerId === id).length
      }))
      .sort((a, b) => b.count - a.count),
    loneWolfQuestions: {
      title: 'Kun én gættede rigtigt',
      showCounts: false,
      questions: wolfMoments.map(({ question }) => question).reverse()
    },
    group: buildGroup(finished)
  };
}

function toYearResult(year: Year): YearResult {
  const { questions } = year;
  const determined = determinedCount(questions);
  // A closed year counts even if some questions were never settled.
  const finished =
    determined > 0 && (!!year.closed || determined === questions.length);
  const ranked = year.participants
    .filter(p => Array.isArray(p.predictions) && p.predictions.length > 0)
    .sort((a, b) => compareParticipants(a, b, questions));
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  const allLevel =
    ranked.length === 0 || compareParticipants(best, worst, questions) === 0;

  return {
    year,
    finished,
    determined,
    results: ranked.map(player => ({
      player,
      correct: correctAnswers(player, questions),
      won: finished && compareParticipants(player, best, questions) === 0,
      last:
        finished &&
        !allLevel &&
        compareParticipants(player, worst, questions) === 0
    }))
  };
}

function buildLeaderboard(
  all: YearResult[],
  finished: YearResult[]
): LeaderboardRow[] {
  // Later years overwrite earlier ones, so the newest name is shown.
  const names = new Map<string, string>();
  all.forEach(({ results }) =>
    results.forEach(({ player }) => names.set(player.id, player.name))
  );

  return Array.from(names.entries())
    .map(([id, name]) => {
      const results = resultsOf(id, finished).map(({ result }) => result);
      const total = sum(results.map(result => result.correct));
      return {
        id,
        name,
        wins: results.filter(result => result.won).length,
        lasts: results.filter(result => result.last).length,
        total,
        average: results.length ? total / results.length : 0,
        yearsPlayed: results.length
      };
    })
    .sort(
      (a, b) =>
        b.wins - a.wins ||
        b.average - a.average ||
        a.lasts - b.lasts ||
        a.name.localeCompare(b.name, 'da')
    );
}

function buildGrid(leaderboard: LeaderboardRow[], all: YearResult[]) {
  return all
    .filter(({ year }) => year.questions.length > 0)
    .map(({ year, finished, determined, results }) => ({
      yearId: year.id,
      finished,
      determined,
      questionCount: year.questions.length,
      cells: leaderboard.map(({ id }) => {
        const result = results.find(({ player }) => player.id === id);
        return {
          playerId: id,
          correct: result ? result.correct : null,
          percent: result
            ? percent(
                result.correct,
                finished ? determined : year.questions.length
              )
            : 0,
          won: !!result && result.won,
          last: !!result && result.last
        };
      })
    }))
    .reverse();
}

function buildRecords(
  leaderboard: LeaderboardRow[],
  finished: YearResult[]
): StatRecord[] {
  const wins = scoresWhere(finished, result => result.won);
  const lasts = scoresWhere(finished, result => result.last);

  return [
    record('Flest sejre', countCandidates(leaderboard, row => row.wins)),
    record(
      'Flest sidstepladser',
      countCandidates(leaderboard, row => row.lasts)
    ),
    record('Bedste vindersejr', wins),
    record('Laveste vindersejr', wins, true),
    record('Bedste sidsteplads', lasts),
    record('Laveste sidsteplads', lasts, true),
    record('Længste sejrsstime', streaks(leaderboard, finished)),
    record('Største fremgang', improvements(leaderboard, finished))
  ].filter(({ holders }) => holders.length > 0);
}

function record(
  title: string,
  candidates: Candidate[],
  lowest: boolean = false
): StatRecord {
  const values = candidates.map(({ value }) => value);
  const target = lowest ? Math.min(...values) : Math.max(...values);
  const holders = candidates.filter(({ value }) => value === target);
  return {
    title,
    value: holders.length ? holders[0].label : '',
    holders: holders.map(({ name, detail }) => ({ name, detail }))
  };
}

function countCandidates(
  leaderboard: LeaderboardRow[],
  count: (row: LeaderboardRow) => number
): Candidate[] {
  return leaderboard
    .map(row => ({
      name: row.name,
      detail: '',
      value: count(row),
      label: String(count(row))
    }))
    .filter(({ value }) => value > 0);
}

function scoresWhere(
  finished: YearResult[],
  matches: (result: Result) => boolean
): Candidate[] {
  return finished.flatMap(({ year, determined, results }) =>
    results.filter(matches).map(({ player, correct }) => ({
      name: player.name,
      detail: year.id,
      value: correct,
      label: `${correct} af ${determined}`
    }))
  );
}

function streaks(players: Player[], finished: YearResult[]): Candidate[] {
  return players.flatMap(({ id, name }) => {
    const candidates: Candidate[] = [];
    let run: string[] = [];
    finished.forEach(({ year, results }) => {
      const won = results.some(({ player, won: w }) => w && player.id === id);
      run = won ? [...run, year.id] : [];
      if (run.length > 1) {
        candidates.push({
          name,
          detail: formatRun(run),
          value: run.length,
          label: `${run.length} i træk`
        });
      }
    });
    return candidates;
  });
}

/** Uncounted years can sit inside a run; then the years are listed instead. */
function formatRun(run: string[]): string {
  const first = run[0];
  const last = run[run.length - 1];
  return Number(last) - Number(first) === run.length - 1
    ? `${first}–${last}`
    : run.join(', ');
}

function improvements(players: Player[], finished: YearResult[]): Candidate[] {
  return players.flatMap(({ id, name }) => {
    const played = resultsOf(id, finished);
    return played
      .slice(1)
      .map(({ yearId, result }, index) => {
        const previous = played[index];
        const rise = result.correct - previous.result.correct;
        return {
          name,
          detail: `${previous.yearId} → ${yearId}`,
          value: rise,
          label: `+${rise}`
        };
      })
      .filter(({ value }) => value > 0);
  });
}

function buildYesShares(
  players: Player[],
  finished: YearResult[]
): YesShareRow[] {
  return players
    .map(({ id, name }) => {
      const played = resultsOf(id, finished).map(({ result }) => result.player);
      return {
        id,
        name,
        answers: sum(played.map(player => player.predictions.length)),
        yes: sum(played.map(yesPredictions))
      };
    })
    .filter(({ answers }) => answers > 0)
    .map(({ id, name, answers, yes }) => ({
      id,
      name,
      percent: percent(yes, answers)
    }))
    .sort((a, b) => b.percent - a.percent);
}

function buildQuestionLists(finished: YearResult[]): QuestionList[] {
  const questions: QuestionStat[] = finished
    .flatMap(({ year, results }) =>
      year.questions.map((question, index) => {
        const answers = results
          .map(({ player }) => player.predictions[index])
          .filter(answer => typeof answer === 'boolean');
        return {
          key: `${year.id}-${question.id}`,
          yearId: year.id,
          question: question.question,
          correct: answers.filter(answer => isCorrect(answer, question)).length,
          answers: isDetermined(question) ? answers.length : 0
        };
      })
    )
    .filter(({ answers }) => answers > 0)
    .reverse();
  if (!questions.length) {
    return [];
  }

  const share = (q: QuestionStat) => q.correct / q.answers;
  const lowest = Math.min(...questions.map(share));
  const highest = Math.max(...questions.map(share));

  return [
    {
      title: lowest === 0 ? 'Ingen gættede rigtigt' : 'Færrest gættede rigtigt',
      showCounts: lowest !== 0,
      questions: questions.filter(q => share(q) === lowest)
    },
    {
      title: highest === 1 ? 'Alle gættede rigtigt' : 'Flest gættede rigtigt',
      showCounts: highest !== 1,
      questions: questions.filter(q => share(q) === highest)
    }
  ];
}

function buildHeadToHead(
  leaderboard: LeaderboardRow[],
  finished: YearResult[]
): HeadToHeadRow[] {
  return leaderboard
    .map(({ id, name }) => ({
      id,
      name,
      rivalries: leaderboard
        .filter(other => other.id !== id)
        .map(other => rivalry(id, other, finished))
        .filter(({ ahead, behind, level }) => ahead + behind + level > 0)
    }))
    .filter(({ rivalries }) => rivalries.length > 0);
}

function rivalry(
  id: string,
  opponent: Player,
  finished: YearResult[]
): Rivalry {
  const orders: number[] = [];
  let compared = 0;
  let agreed = 0;

  finished.forEach(({ year, results }) => {
    const mine = results.find(({ player }) => player.id === id);
    const theirs = results.find(({ player }) => player.id === opponent.id);
    if (!mine || !theirs) {
      return;
    }
    orders.push(
      compareParticipants(mine.player, theirs.player, year.questions)
    );
    year.questions.forEach((_, index) => {
      const a = mine.player.predictions[index];
      const b = theirs.player.predictions[index];
      if (typeof a === 'boolean' && typeof b === 'boolean') {
        compared++;
        agreed += a === b ? 1 : 0;
      }
    });
  });

  return {
    opponent: { id: opponent.id, name: opponent.name },
    ahead: orders.filter(order => order < 0).length,
    behind: orders.filter(order => order > 0).length,
    level: orders.filter(order => order === 0).length,
    agreePercent: percent(agreed, compared)
  };
}

/** Questions one player got right while at least two others all got it wrong. */
function findWolfMoments(finished: YearResult[]): WolfMoment[] {
  return finished.flatMap(({ year, results }) =>
    year.questions.flatMap((question, index) => {
      const answered = results.filter(
        ({ player }) => typeof player.predictions[index] === 'boolean'
      );
      const right = answered.filter(({ player }) =>
        isCorrect(player.predictions[index], question)
      );
      if (right.length !== 1 || answered.length < 3) {
        return [];
      }
      const wolf = right[0].player;
      return [
        {
          playerId: wolf.id,
          question: {
            key: `${year.id}-${question.id}`,
            yearId: year.id,
            question: question.question,
            correct: 1,
            answers: answered.length,
            who: wolf.name
          }
        }
      ];
    })
  );
}

/**
 * Lets the majority answer play along as if it were a participant. A split vote
 * counts as half a yes and half a no, so it always earns half a point.
 * Undetermined questions only count towards the yes answers, as they do for
 * the participants.
 */
function buildGroup(finished: YearResult[]): GroupStats {
  const years = finished
    .filter(({ results }) => results.length > 0)
    .map(({ year, determined, results }) => {
      const score: Score = { correct: 0, yes: 0, correctYes: 0 };
      let split = 0;
      year.questions.forEach((question, index) => {
        const answers = results
          .map(({ player }) => player.predictions[index])
          .filter(given => typeof given === 'boolean');
        const yesVotes = answers.filter(given => given).length;
        const noVotes = answers.length - yesVotes;
        const isSplit = yesVotes === noVotes;
        const yes = isSplit ? 0.5 : yesVotes > noVotes ? 1 : 0;
        score.yes += yes;
        if (!isDetermined(question)) {
          return;
        }
        split += isSplit ? 1 : 0;
        score.correct += question.outcome === 1 ? yes : 1 - yes;
        score.correctYes += question.outcome === 1 ? yes : 0;
      });
      const better = results.filter(
        ({ player }) =>
          compareScores(scoreOf(player, year.questions), score) < 0
      );
      return {
        yearId: year.id,
        correct: score.correct,
        determined,
        split,
        place: better.length + 1
      };
    })
    .reverse();

  return {
    years,
    wins: years.filter(({ place }) => place === 1).length,
    average: years.length
      ? sum(years.map(({ correct }) => correct)) / years.length
      : 0
  };
}

export function formatAverage(average: number): string {
  return average.toFixed(1).replace('.', ',');
}

function resultsOf(id: string, finished: YearResult[]) {
  return finished.flatMap(({ year, results }) =>
    results
      .filter(({ player }) => player.id === id)
      .map(result => ({ yearId: year.id, result }))
  );
}

function percent(part: number, whole: number): number {
  return whole ? Math.round((part / whole) * 100) : 0;
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

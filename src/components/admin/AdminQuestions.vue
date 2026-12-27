<template>
  <div class="admin-questions">
    <div v-if="questions.length === 0" class="bulk-create">
      <p class="hint">
        Indsæt årets spørgsmål, ét spørgsmål pr. linje. Rækkefølgen bliver
        rækkefølgen på siden.
      </p>
      <textarea
        v-model="bulkText"
        class="text-input bulk-textarea"
        rows="12"
        placeholder="Vil det sne juleaften?"
      ></textarea>
      <p v-if="error" class="error">{{ error }}</p>
      <button
        class="btn primary"
        :disabled="saving || bulkLines.length === 0"
        @click="createQuestions"
      >
        Opret {{ bulkLines.length }} spørgsmål
      </button>
    </div>

    <template v-else>
      <div v-if="undeterminedCount > 0" class="year-status">
        <span v-if="closed">
          Året er afsluttet og tæller med i statistikken. Uafgjorte spørgsmål:
          {{ undeterminedCount }}.
        </span>
        <span v-else>
          Året tæller ikke med i statistikken endnu. Uafgjorte spørgsmål:
          {{ undeterminedCount }}.
        </span>
        <button
          class="btn small"
          :disabled="saving || (!closed && !canClose)"
          @click="setClosed(!closed)"
        >
          {{ closed ? 'Genåbn året' : 'Afslut året alligevel' }}
        </button>
      </div>
      <p v-if="hasPredictions" class="hint">
        Spørgsmål kan ikke slettes, når der er indtastet forudsigelser, da det
        vil forskyde svarene. Nye spørgsmål kan stadig tilføjes sidst.
      </p>
      <div
        v-for="(question, index) in questions"
        :key="question.id"
        class="admin-row question-row"
      >
        <span class="row-index">{{ index + 1 }}.</span>
        <input
          class="text-input row-main question-input"
          :value="question.question"
          @change="updateText(question, $event.target.value)"
          @keyup.enter="$event.target.blur()"
        />
        <div class="toggle-buttons">
          <button
            v-for="option in outcomeOptions"
            :key="option.value"
            :class="[
              option.className,
              { active: question.outcome === option.value }
            ]"
            @click="setOutcome(question, option.value)"
          >
            {{ option.label }}
          </button>
        </div>
        <template v-if="!hasPredictions">
          <template v-if="confirmDeleteId === question.id">
            <button class="btn small danger" @click="deleteQuestion(question)">
              Slet
            </button>
            <button class="btn small" @click="confirmDeleteId = ''">
              Fortryd
            </button>
          </template>
          <button
            v-else
            class="btn small"
            title="Slet spørgsmål"
            @click="confirmDeleteId = question.id"
          >
            ✕
          </button>
        </template>
      </div>
      <p v-if="error" class="error">{{ error }}</p>
      <form class="add-row" @submit.prevent="addQuestion">
        <input
          v-model="newQuestion"
          class="text-input"
          placeholder="Nyt spørgsmål"
        />
        <button class="btn" :disabled="saving || !newQuestion.trim()">
          Tilføj spørgsmål
        </button>
      </form>
    </template>
  </div>
</template>

<script lang="ts">
import { db } from '@/db';
import { Participant } from '@/interfaces/participant';
import { Question } from '@/interfaces/question';
import { determinedCount } from '@/scoring';
import { Component, Prop, Vue } from 'vue-property-decorator';

import 'firebase/compat/firestore';

const years = db.collection('years');

const outcomeOptions = [
  { label: 'Ja', value: 1, className: 'yes' },
  { label: 'Nej', value: 0, className: 'no' },
  { label: 'Ukendt', value: -1, className: 'unknown' }
];

/**
 * Questions are read without orderBy, so Firestore returns them ordered by
 * document ID, and predictions[i] maps to questions[i]. Zero-padded IDs keep
 * the lexical order equal to the numeric order.
 */
export function questionId(n: number): string {
  return String(n).padStart(2, '0');
}

@Component
export default class AdminQuestions extends Vue {
  @Prop({ required: true }) private yearId!: string;
  @Prop({ required: true }) private closed!: boolean;
  @Prop({ required: true }) private questions!: Question[];
  @Prop({ required: true }) private participants!: Participant[];

  private outcomeOptions = outcomeOptions;
  private bulkText: string = '';
  private newQuestion: string = '';
  private confirmDeleteId: string = '';
  private saving: boolean = false;
  private error: string = '';

  public get bulkLines(): string[] {
    return this.bulkText
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);
  }

  public get hasPredictions(): boolean {
    return this.participants.some(
      p => Array.isArray(p.predictions) && p.predictions.length > 0
    );
  }

  public get undeterminedCount(): number {
    return this.questions.length - determinedCount(this.questions);
  }

  public get canClose(): boolean {
    return determinedCount(this.questions) > 0;
  }

  private get questionsRef() {
    return years.doc(this.yearId).collection('questions');
  }

  private get nextNumber(): number {
    const numbers = this.questions.map(q => parseInt(q.id, 10) || 0);
    return Math.max(0, ...numbers) + 1;
  }

  public async createQuestions(): Promise<void> {
    await this.run(async () => {
      const batch = db.batch();
      this.bulkLines.forEach((question, index) => {
        batch.set(this.questionsRef.doc(questionId(index + 1)), {
          question,
          outcome: -1
        });
      });
      await batch.commit();
      this.bulkText = '';
    });
  }

  public async addQuestion(): Promise<void> {
    const question = this.newQuestion.trim();
    if (!question) {
      return;
    }
    await this.run(async () => {
      await this.questionsRef
        .doc(questionId(this.nextNumber))
        .set({ question, outcome: -1 });
      this.newQuestion = '';
    });
  }

  public async updateText(question: Question, text: string): Promise<void> {
    const trimmed = text.trim();
    if (!trimmed || trimmed === question.question) {
      return;
    }
    await this.run(() =>
      this.questionsRef.doc(question.id).update({ question: trimmed })
    );
  }

  public async setOutcome(question: Question, outcome: number): Promise<void> {
    await this.run(() =>
      this.questionsRef.doc(question.id).update({ outcome })
    );
  }

  /** A closed year counts in the statistics despite undetermined outcomes. */
  public async setClosed(closed: boolean): Promise<void> {
    await this.run(() => years.doc(this.yearId).update({ closed }));
  }

  public async deleteQuestion(question: Question): Promise<void> {
    this.confirmDeleteId = '';
    if (this.hasPredictions) {
      return;
    }
    await this.run(() => this.questionsRef.doc(question.id).delete());
  }

  private async run(action: () => Promise<unknown>): Promise<void> {
    this.error = '';
    this.saving = true;
    try {
      await action();
    } catch (e) {
      this.error = `Kunne ikke gemme: ${(e as Error).message}`;
    } finally {
      this.saving = false;
    }
  }
}
</script>

<style lang="scss" scoped>
@use './admin.scss';

.bulk-create {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}

.bulk-textarea {
  width: 100%;
  resize: vertical;
}

.year-status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  padding: 10px 12px;
  margin-bottom: 16px;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  font-size: 0.9em;
  text-align: left;

  span {
    flex: 1 1 240px;
  }
}

.question-input {
  border-color: transparent;
  background: transparent;
  padding: 6px 8px;

  &:hover {
    border-color: var(--color-border);
  }

  &:focus {
    border-color: var(--color-border-strong);
    background: var(--color-surface);
    outline: none;
  }
}

@media (max-width: 600px) {
  .question-row {
    flex-wrap: wrap;

    .question-input {
      flex-basis: calc(100% - 36px);
    }

    .toggle-buttons {
      margin-left: 36px;
    }
  }
}
</style>

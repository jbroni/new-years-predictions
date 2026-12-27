<template>
  <div class="admin-predictions">
    <p v-if="questions.length === 0" class="hint">
      Opret årets spørgsmål, før forudsigelserne indtastes.
    </p>
    <p v-else-if="participants.length === 0" class="hint">
      Tilføj deltagere, før forudsigelserne indtastes.
    </p>

    <template v-else>
      <div class="participant-picker">
        <button
          v-for="participant in participants"
          :key="participant.id"
          class="btn small"
          :class="{ selected: participant.id === selectedId }"
          @click="selectParticipant(participant.id)"
        >
          <span v-if="isComplete(participant)" class="done">✓</span>
          {{ participant.name }}
        </button>
      </div>

      <div v-if="pendingSwitchId" class="unsaved-warning">
        <span>Ikke gemt: {{ selectedName }} har ændringer.</span>
        <button class="btn small" :disabled="!draftComplete" @click="save">
          Gem
        </button>
        <button class="btn small danger" @click="discardAndSwitch">
          Kassér
        </button>
        <button class="btn small" @click="pendingSwitchId = ''">Bliv</button>
      </div>

      <template v-if="selectedId">
        <div
          v-for="(question, index) in questions"
          :key="question.id"
          class="admin-row prediction-row"
          :class="{ missing: draft[index] === null }"
        >
          <span class="row-index">{{ index + 1 }}.</span>
          <span class="row-main">{{ question.question }}</span>
          <div class="toggle-buttons">
            <button
              class="yes"
              :class="{ active: draft[index] === true }"
              @click="setAnswer(index, true)"
            >
              Ja
            </button>
            <button
              class="no"
              :class="{ active: draft[index] === false }"
              @click="setAnswer(index, false)"
            >
              Nej
            </button>
          </div>
        </div>

        <div class="save-bar">
          <span class="progress">
            {{ answeredCount }}/{{ questions.length }} besvaret
          </span>
          <span v-if="savedMessage" class="saved">{{ savedMessage }}</span>
          <p v-if="error" class="error">{{ error }}</p>
          <button
            class="btn primary"
            :disabled="saving || !dirty || !draftComplete"
            @click="save"
          >
            Gem {{ selectedName }}
          </button>
        </div>
      </template>
    </template>
  </div>
</template>

<script lang="ts">
import { db } from '@/db';
import { Participant } from '@/interfaces/participant';
import { Question } from '@/interfaces/question';
import { Component, Prop, Vue, Watch } from 'vue-property-decorator';

import 'firebase/compat/firestore';

const years = db.collection('years');

@Component
export default class AdminPredictions extends Vue {
  @Prop({ required: true }) private yearId!: string;
  @Prop({ required: true }) private questions!: Question[];
  @Prop({ required: true }) private participants!: Participant[];

  private selectedId: string = '';
  private draft: Array<boolean | null> = [];
  private dirty: boolean = false;
  private pendingSwitchId: string = '';
  private saving: boolean = false;
  private error: string = '';
  private savedMessage: string = '';

  public get selected(): Participant | undefined {
    return this.participants.find(p => p.id === this.selectedId);
  }

  public get selectedName(): string {
    return this.selected ? this.selected.name : '';
  }

  public get answeredCount(): number {
    return this.draft.filter(answer => answer !== null).length;
  }

  public get draftComplete(): boolean {
    return (
      this.draft.length === this.questions.length &&
      this.answeredCount === this.questions.length
    );
  }

  public isComplete(participant: Participant): boolean {
    return (
      this.questions.length > 0 &&
      Array.isArray(participant.predictions) &&
      participant.predictions.length === this.questions.length
    );
  }

  @Watch('participants', { immediate: true })
  @Watch('questions')
  public onDataChanged(): void {
    if (!this.selected) {
      // Nothing selected yet, or the selected participant was removed.
      this.dirty = false;
      this.pendingSwitchId = '';
      const firstIncomplete = this.participants.find(p => !this.isComplete(p));
      const first = firstIncomplete || this.participants[0];
      this.selectedId = first ? first.id : '';
    }
    if (!this.dirty) {
      this.loadDraft();
    } else if (this.draft.length < this.questions.length) {
      // A question was added while editing: keep the edits, extend the draft.
      while (this.draft.length < this.questions.length) {
        this.draft.push(null);
      }
    }
  }

  public selectParticipant(id: string): void {
    if (id === this.selectedId) {
      return;
    }
    if (this.dirty) {
      this.pendingSwitchId = id;
      return;
    }
    this.savedMessage = '';
    this.switchTo(id);
  }

  public discardAndSwitch(): void {
    const id = this.pendingSwitchId;
    this.dirty = false;
    this.switchTo(id);
  }

  public setAnswer(index: number, answer: boolean): void {
    this.$set(this.draft, index, answer);
    this.dirty = true;
    this.savedMessage = '';
  }

  public async save(): Promise<void> {
    if (!this.selected || !this.draftComplete) {
      return;
    }
    const saved = this.selected;
    this.error = '';
    this.saving = true;
    try {
      await years
        .doc(this.yearId)
        .collection('participants')
        .doc(saved.id)
        .update({ predictions: this.draft.slice() });
      this.dirty = false;
      this.savedMessage = `${saved.name} er gemt.`;
      const next =
        this.pendingSwitchId || this.nextIncompleteAfter(saved.id) || saved.id;
      this.switchTo(next);
    } catch (e) {
      this.error = `Kunne ikke gemme: ${(e as Error).message}`;
    } finally {
      this.saving = false;
    }
  }

  private switchTo(id: string): void {
    this.pendingSwitchId = '';
    this.error = '';
    this.selectedId = id;
    this.loadDraft();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private loadDraft(): void {
    const stored =
      this.selected && Array.isArray(this.selected.predictions)
        ? this.selected.predictions
        : [];
    this.draft = this.questions.map((_, index) =>
      typeof stored[index] === 'boolean' ? stored[index] : null
    );
  }

  /** The next participant without a full set of answers, wrapping around. */
  private nextIncompleteAfter(id: string): string {
    const start = this.participants.findIndex(p => p.id === id);
    for (let step = 1; step < this.participants.length; step++) {
      const candidate = this.participants[
        (start + step) % this.participants.length
      ];
      if (!this.isComplete(candidate)) {
        return candidate.id;
      }
    }
    return '';
  }
}
</script>

<style lang="scss" scoped>
@use './admin.scss';

.participant-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 16px;

  .selected {
    background: var(--color-border-strong);
    color: var(--color-surface);
  }

  .done {
    color: var(--color-correct);
    font-weight: 700;
  }

  .selected .done {
    color: inherit;
  }
}

.unsaved-warning {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  margin-bottom: 16px;
  background: var(--color-gold-dim);
  border: 1px solid var(--color-gold);
  border-radius: 4px;
  text-align: left;

  span {
    flex: 1;
  }
}

.prediction-row.missing .row-index {
  color: var(--color-gold);
}

.save-bar {
  position: sticky;
  bottom: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  padding: 12px 0;
  background: var(--color-bg);
  border-top: 1px solid var(--color-border-strong);

  .progress {
    margin-right: auto;
    color: var(--color-text-muted);
  }

  .saved {
    color: var(--color-correct);
  }

  .error {
    width: 100%;
    margin: 0;
  }
}
</style>

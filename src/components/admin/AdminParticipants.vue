<template>
  <div class="admin-participants">
    <div v-if="participants.length === 0 && previousYearId" class="copy-box">
      <p class="hint">Der er ingen deltagere i {{ yearId }} endnu.</p>
      <button class="btn primary" :disabled="saving" @click="copyFromPrevious">
        Kopiér deltagere fra {{ previousYearId }}
      </button>
    </div>

    <div
      v-for="participant in participants"
      :key="participant.id"
      class="admin-row"
    >
      <span class="row-main">{{ participant.name }}</span>
      <span
        class="status"
        :class="{ complete: answerCount(participant) === questions.length }"
      >
        {{ answerCount(participant) }}/{{ questions.length }} svar
      </span>
      <template v-if="confirmDeleteId === participant.id">
        <button class="btn small danger" @click="remove(participant)">
          Slet
        </button>
        <button class="btn small" @click="confirmDeleteId = ''">Fortryd</button>
      </template>
      <button
        v-else
        class="btn small"
        title="Fjern deltager"
        @click="confirmDeleteId = participant.id"
      >
        ✕
      </button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <form class="add-row" @submit.prevent="add">
      <input v-model="newName" class="text-input" placeholder="Navn" />
      <button class="btn" :disabled="saving || !newName.trim()">
        Tilføj deltager
      </button>
    </form>
  </div>
</template>

<script lang="ts">
import { db } from '@/db';
import { Participant } from '@/interfaces/participant';
import { Question } from '@/interfaces/question';
import { Year } from '@/interfaces/year';
import { Component, Prop, Vue } from 'vue-property-decorator';

import 'firebase/compat/firestore';

const years = db.collection('years');

/**
 * Participant document IDs are the lowercased name ("andreas"), and stay the
 * same from year to year so the participant remembered in localStorage by
 * Predictions.vue carries over to the next year.
 */
export function participantId(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'oe')
    .replace(/å/g, 'aa')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

@Component
export default class AdminParticipants extends Vue {
  @Prop({ required: true }) private yearId!: string;
  @Prop({ required: true }) private years!: Year[];
  @Prop({ required: true }) private questions!: Question[];
  @Prop({ required: true }) private participants!: Participant[];

  private newName: string = '';
  private confirmDeleteId: string = '';
  private saving: boolean = false;
  private error: string = '';

  public get previousYearId(): string {
    const earlier = this.years
      .map(year => year.id)
      .filter(id => id.localeCompare(this.yearId) < 0)
      .sort((a, b) => a.localeCompare(b));
    return earlier.length ? earlier[earlier.length - 1] : '';
  }

  private get participantsRef() {
    return years.doc(this.yearId).collection('participants');
  }

  public answerCount(participant: Participant): number {
    return Array.isArray(participant.predictions)
      ? participant.predictions.length
      : 0;
  }

  public async add(): Promise<void> {
    const name = this.newName.trim();
    const id = participantId(name);
    if (!id) {
      this.error = 'Ugyldigt navn.';
      return;
    }
    if (this.participants.some(p => p.id === id)) {
      this.error = `${name} er allerede med.`;
      return;
    }
    await this.run(async () => {
      await this.participantsRef.doc(id).set({ name, predictions: [] });
      this.newName = '';
    });
  }

  public async copyFromPrevious(): Promise<void> {
    await this.run(async () => {
      const snapshot = await years
        .doc(this.previousYearId)
        .collection('participants')
        .get();
      const batch = db.batch();
      snapshot.docs.forEach(doc => {
        batch.set(this.participantsRef.doc(doc.id), {
          name: doc.get('name'),
          predictions: []
        });
      });
      await batch.commit();
    });
  }

  public async remove(participant: Participant): Promise<void> {
    this.confirmDeleteId = '';
    await this.run(() => this.participantsRef.doc(participant.id).delete());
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

.copy-box {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 16px;
}

.status {
  color: var(--color-text-muted);
  font-size: 0.9em;
  white-space: nowrap;

  &.complete {
    color: var(--color-correct);
  }
}
</style>

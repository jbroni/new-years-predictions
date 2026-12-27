<template>
  <div class="comparison">
    <table>
      <thead>
        <tr>
          <th scope="col" class="cmp-question"></th>
          <th scope="col" class="cmp-outcome col-label">UDFALD</th>
          <th
            v-for="standing in standings"
            :key="standing.participant.id"
            scope="col"
            :class="{ selected: isSelected(standing) }"
          >
            <button
              type="button"
              class="cmp-name"
              :aria-pressed="String(isSelected(standing))"
              @click="$emit('select', standing.participant)"
            >
              {{ standing.participant.name }}
            </button>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(question, index) in questions" :key="question.id">
          <th scope="row" class="cmp-question">
            <div class="cmp-question-inner">
              <span class="q-num">{{ index + 1 }}</span>
              <span class="q-text">{{ question.question }}</span>
            </div>
          </th>
          <td class="cmp-outcome">
            <Outcome v-bind:outcome="question.outcome" />
          </td>
          <td
            v-for="standing in standings"
            :key="standing.participant.id"
            :class="{ selected: isSelected(standing) }"
          >
            <Answer
              v-bind:outcome="question.outcome"
              v-bind:answer="standing.participant.predictions[index]"
            />
          </td>
        </tr>
      </tbody>
      <tfoot>
        <tr class="cmp-correct">
          <th scope="row" class="cmp-question">Rigtige</th>
          <td class="cmp-outcome"></td>
          <td
            v-for="standing in standings"
            :key="standing.participant.id"
            :class="{ selected: isSelected(standing) }"
          >
            {{ standing.correct }}
          </td>
        </tr>
        <tr class="cmp-yes">
          <th scope="row" class="cmp-question">Ja-svar</th>
          <td class="cmp-outcome"></td>
          <td
            v-for="standing in standings"
            :key="standing.participant.id"
            :class="{ selected: isSelected(standing), tied: standing.tied }"
          >
            {{ standing.yes }}
          </td>
        </tr>
      </tfoot>
    </table>
  </div>
</template>

<script lang="ts">
import Answer from '@/components/answers/Answer.vue';
import Outcome from '@/components/outcomes/Outcome.vue';
import { Question } from '@/interfaces/question';
import { Standing } from '@/interfaces/standing';
import { Component, Prop, Vue } from 'vue-property-decorator';

@Component({
  components: {
    Outcome,
    Answer
  }
})
export default class Comparison extends Vue {
  @Prop({ required: true }) private questions!: Question[];
  @Prop({ required: true }) private standings!: Standing[];
  @Prop() private selectedId?: string;

  public isSelected(standing: Standing): boolean {
    return standing.participant.id === this.selectedId;
  }
}
</script>

<style lang="scss">
/* Wider than .page: grows with its columns, centred on the page column. */
.comparison {
  position: relative;
  left: 50%;
  transform: translateX(-50%);
  width: max-content;
  min-width: 100%;
  max-width: calc(100vw - 48px);
  margin-top: 14px;
  overflow-x: auto;

  table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
  }

  th,
  td {
    padding: 9px 12px;
    text-align: center;
    vertical-align: baseline;
    font-weight: 400;
    white-space: nowrap;
  }

  tbody th,
  tbody td {
    border-top: 1px solid var(--color-border);
  }

  .selected {
    background: var(--color-gold-dim);
  }

  .cmp-question {
    position: sticky;
    left: 0;
    z-index: 1;
    width: 380px;
    min-width: 280px;
    padding-left: 0;
    text-align: left;
    white-space: normal;
    background: var(--color-bg);
  }

  .cmp-question-inner {
    display: grid;
    grid-template-columns: 22px 1fr;
    gap: 0 10px;
    align-items: baseline;
  }

  .cmp-name {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    font-size: 13.5px;
    font-weight: 500;
    color: var(--color-text);
    cursor: pointer;

    &:hover {
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  }

  .selected .cmp-name {
    font-weight: 600;
  }

  tfoot th,
  tfoot td {
    font-size: 13.5px;
    font-variant-numeric: tabular-nums;
  }

  .cmp-correct th,
  .cmp-correct td {
    border-top: 2px solid var(--color-border-strong);
    font-weight: 600;
  }

  .cmp-yes th,
  .cmp-yes td {
    padding-top: 0;
    color: var(--color-text-muted);
  }

  .cmp-yes .tied {
    color: var(--color-text);
    font-weight: 600;
  }
}
</style>

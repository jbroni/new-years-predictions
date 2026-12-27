<template>
  <div class="question-list">
    <h3>
      {{ list.title }} <span class="count">{{ list.questions.length }}</span>
    </h3>
    <ul>
      <li v-for="question in visible" :key="question.key">
        <span class="text">{{ question.question }}</span>
        <span class="meta">
          <template v-if="list.showCounts">
            {{ question.correct }} af {{ question.answers }} ·
          </template>
          <template v-if="question.who">
            <span class="who">{{ question.who }}</span> ·
          </template>
          {{ question.yearId }}
        </span>
      </li>
    </ul>
    <button
      v-if="list.questions.length > limit"
      type="button"
      :aria-expanded="String(expanded)"
      @click="expanded = !expanded"
    >
      {{ expanded ? 'Vis færre' : `Vis alle ${list.questions.length}` }}
    </button>
  </div>
</template>

<script lang="ts">
import { QuestionList, QuestionStat } from '@/stats';
import { Component, Prop, Vue } from 'vue-property-decorator';

@Component
export default class QuestionExtremes extends Vue {
  public limit: number = 5;
  public expanded: boolean = false;

  @Prop({ required: true }) private list!: QuestionList;

  public get visible(): QuestionStat[] {
    return this.expanded
      ? this.list.questions
      : this.list.questions.slice(0, this.limit);
  }
}
</script>

<style lang="scss" scoped>
.question-list + .question-list {
  margin-top: 22px;
}

h3 {
  margin: 0 0 6px;
  font-size: 15px;
  font-weight: 600;
}

.count {
  font-weight: 400;
  color: var(--color-text-muted);
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  padding: 9px 0;
  border-top: 1px solid var(--color-border);
}

.text {
  font-size: 14.5px;
  line-height: 1.45;
  text-wrap: pretty;
}

.meta {
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  color: var(--color-text-muted);
}

.who {
  font-weight: 500;
  color: var(--color-text);
}

button {
  padding: 6px 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: 13.5px;
  color: var(--color-text-muted);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;

  &:hover {
    color: var(--color-text);
  }
}
</style>

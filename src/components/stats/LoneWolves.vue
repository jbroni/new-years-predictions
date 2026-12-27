<template>
  <div>
    <p class="intro">Antal gange, hvor alle andre tog fejl.</p>
    <div v-for="row in rows" :key="row.id" class="row">
      <span class="name">{{ row.name }}</span>
      <span class="track" aria-hidden="true">
        <span class="fill" :style="{ width: width(row) + '%' }"></span>
      </span>
      <span class="value">{{ row.count }}</span>
    </div>
    <QuestionExtremes class="questions" v-bind:list="list" />
  </div>
</template>

<script lang="ts">
import QuestionExtremes from '@/components/stats/QuestionExtremes.vue';
import { LoneWolfRow, QuestionList } from '@/stats';
import { Component, Prop, Vue } from 'vue-property-decorator';

@Component({ components: { QuestionExtremes } })
export default class LoneWolves extends Vue {
  @Prop({ required: true }) private rows!: LoneWolfRow[];
  @Prop({ required: true }) private list!: QuestionList;

  public width(row: LoneWolfRow): number {
    const most = Math.max(...this.rows.map(({ count }) => count));
    return most ? (row.count / most) * 100 : 0;
  }
}
</script>

<style lang="scss" scoped>
.intro {
  margin: 0 0 8px;
  font-size: 13.5px;
  color: var(--color-text-muted);
}

.row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 0;
}

.name {
  min-width: 76px;
  font-size: 15px;
  font-weight: 500;
}

.track {
  flex: 1;
  height: 5px;
  border-radius: 3px;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.08);
}

.fill {
  display: block;
  height: 100%;
  background: var(--color-gold);
}

.value {
  width: 22px;
  text-align: right;
  font-size: 15px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.questions {
  margin-top: 16px;
}
</style>

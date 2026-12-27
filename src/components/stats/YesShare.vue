<template>
  <div>
    <p class="intro">
      Andel af ja-svar. Stregen viser, hvor ofte svaret faktisk blev ja:
      <strong>{{ actual }} %</strong>.
    </p>
    <div v-for="row in rows" :key="row.id" class="row">
      <span class="name">{{ row.name }}</span>
      <span class="plot" aria-hidden="true">
        <span class="track">
          <span class="fill" :style="{ width: row.percent + '%' }"></span>
        </span>
        <span class="marker" :style="{ left: actual + '%' }"></span>
      </span>
      <span class="value">{{ row.percent }} % ja</span>
    </div>
  </div>
</template>

<script lang="ts">
import { YesShareRow } from '@/stats';
import { Component, Prop, Vue } from 'vue-property-decorator';

@Component
export default class YesShare extends Vue {
  @Prop({ required: true }) private rows!: YesShareRow[];
  @Prop({ required: true }) private actual!: number;
}
</script>

<style lang="scss" scoped>
.intro {
  margin: 0 0 8px;
  font-size: 13.5px;
  line-height: 1.45;
  color: var(--color-text-muted);

  strong {
    font-weight: 600;
    color: var(--color-text);
  }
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

.plot {
  position: relative;
  flex: 1;
}

.track {
  display: block;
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

.marker {
  position: absolute;
  top: -5px;
  bottom: -5px;
  width: 2px;
  margin-left: -1px;
  background: var(--color-text);
}

.value {
  width: 58px;
  text-align: right;
  font-size: 13.5px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>

<template>
  <dl>
    <div v-for="record in records" :key="record.title" class="record">
      <dt>{{ record.title }}</dt>
      <dd class="value">{{ record.value }}</dd>
      <dd
        v-for="holder in record.holders"
        :key="holder.name + holder.detail"
        class="holder"
      >
        {{ holder.name }}
        <span v-if="holder.detail" class="detail">{{ holder.detail }}</span>
      </dd>
    </div>
  </dl>
</template>

<script lang="ts">
import { StatRecord } from '@/stats';
import { Component, Prop, Vue } from 'vue-property-decorator';

@Component
export default class Records extends Vue {
  @Prop({ required: true }) private records!: StatRecord[];
}
</script>

<style lang="scss" scoped>
dl {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 24px;
  margin: 0;
}

.record {
  padding: 12px 0 14px;
  border-top: 1px solid var(--color-border);
}

dt {
  font-size: 13px;
  color: var(--color-text-muted);
}

dd {
  margin: 0;
}

.value {
  padding: 2px 0;
  font-family: var(--font-serif);
  font-size: 26px;
  font-weight: 500;
}

.holder {
  font-size: 14px;
  font-weight: 500;
  line-height: 1.45;
}

.detail {
  font-weight: 400;
  color: var(--color-text-muted);
  white-space: nowrap;
}

@media (max-width: 340px) {
  dl {
    grid-template-columns: 1fr;
  }
}
</style>

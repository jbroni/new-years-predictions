<template>
  <div>
    <div class="picker">
      <button
        v-for="row in rows"
        :key="row.id"
        type="button"
        :aria-pressed="String(row.id === selected.id)"
        @click="selectedId = row.id"
      >
        {{ row.name }}
      </button>
    </div>
    <table>
      <thead>
        <tr>
          <th scope="col" class="name">{{ selected.name }} mod</th>
          <th scope="col">FORAN</th>
          <th scope="col">BAGUD</th>
          <th scope="col">ENIGE</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="rivalry in selected.rivalries" :key="rivalry.opponent.id">
          <th scope="row" class="name">
            {{ rivalry.opponent.name }}
            <span v-if="rivalry.level" class="level">
              {{ rivalry.level }} uafgjort
            </span>
          </th>
          <td :class="{ leading: rivalry.ahead > rivalry.behind }">
            {{ rivalry.ahead }}
          </td>
          <td :class="{ trailing: rivalry.behind > rivalry.ahead }">
            {{ rivalry.behind }}
          </td>
          <td>{{ rivalry.agreePercent }} %</td>
        </tr>
      </tbody>
    </table>
    <p class="note">
      Antal år foran og bagud, og hvor ofte de to har svaret det samme.
    </p>
  </div>
</template>

<script lang="ts">
import { HeadToHeadRow } from '@/stats';
import { Component, Prop, Vue } from 'vue-property-decorator';

@Component
export default class HeadToHead extends Vue {
  // Start with the participant last picked on a year page (Predictions.vue).
  public selectedId: string =
    window.localStorage.getItem('selectedParticipant') || '';

  @Prop({ required: true }) private rows!: HeadToHeadRow[];

  public get selected(): HeadToHeadRow {
    return this.rows.find(({ id }) => id === this.selectedId) || this.rows[0];
  }
}
</script>

<style lang="scss" scoped>
.picker {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 18px;
  margin-bottom: 8px;

  button {
    padding: 4px 0;
    border: 0;
    border-bottom: 2px solid transparent;
    background: none;
    font: inherit;
    font-size: 13.5px;
    color: var(--color-text-muted);
    cursor: pointer;

    &:hover {
      color: var(--color-text);
    }

    &[aria-pressed='true'] {
      color: var(--color-text);
      font-weight: 600;
      border-bottom-color: var(--color-gold);
    }
  }
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 10px 0 10px 8px;
  text-align: right;
  font-size: 15px;
  font-weight: 400;
  font-variant-numeric: tabular-nums;
}

thead th {
  padding-bottom: 6px;
  font-size: 10.5px;
  letter-spacing: 0.1em;
  color: var(--color-text-muted);

  &.name {
    font-size: 13px;
    letter-spacing: 0;
  }
}

tbody tr {
  border-top: 1px solid var(--color-border);
}

.name {
  padding-left: 0;
  text-align: left;
}

tbody .name {
  font-weight: 500;
}

.level {
  font-size: 12px;
  font-weight: 400;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.leading {
  font-weight: 600;
  color: var(--color-gold);
}

.trailing {
  font-weight: 600;
  color: var(--color-wrong);
}

.note {
  margin: 6px 0 0;
  font-size: 12px;
  color: var(--color-text-muted);
}
</style>

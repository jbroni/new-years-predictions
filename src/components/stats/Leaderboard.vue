<template>
  <table>
    <thead>
      <tr>
        <th scope="col" class="player" colspan="2">
          <span class="visually-hidden">Deltager</span>
        </th>
        <th scope="col">SEJRE</th>
        <th scope="col">SIDST</th>
        <th scope="col">I ALT</th>
        <th scope="col"><abbr title="Gennemsnit pr. år">GNS.</abbr></th>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="(row, index) in rows"
        :key="row.id"
        :class="{ leader: index === 0 }"
      >
        <td class="rank">{{ index + 1 }}</td>
        <th scope="row" class="player">{{ row.name }}</th>
        <td class="wins">{{ row.wins }}</td>
        <td>{{ row.lasts }}</td>
        <td>{{ row.total }}</td>
        <td>{{ row.yearsPlayed ? formatAverage(row.average) : '–' }}</td>
      </tr>
    </tbody>
  </table>
</template>

<script lang="ts">
import { formatAverage, LeaderboardRow } from '@/stats';
import { Component, Prop, Vue } from 'vue-property-decorator';

@Component
export default class Leaderboard extends Vue {
  @Prop({ required: true }) private rows!: LeaderboardRow[];

  public formatAverage = formatAverage;
}
</script>

<style lang="scss" scoped>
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
  white-space: nowrap;
}

abbr {
  text-decoration: none;
}

tbody tr {
  border-top: 1px solid var(--color-border);
}

.rank {
  width: 16px;
  padding-left: 0;
  font-size: 12px;
  color: var(--color-text-faint);
}

.player {
  padding-left: 12px;
  text-align: left;
  font-weight: 500;
}

.wins {
  font-weight: 600;
}

.leader .rank,
.leader .wins {
  color: var(--color-gold);
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>

<template>
  <div id="stats" class="page">
    <TopBar v-bind:years="years" />
    <Loading v-if="loading" />
    <template v-else>
      <div class="page-title">
        <h1>Statistik</h1>
        <div v-if="subtitle" class="page-subtitle">{{ subtitle }}</div>
      </div>

      <p v-if="failed" class="stats-message">
        Statistikken kunne ikke hentes. Prøv at genindlæse siden.
      </p>
      <p v-else-if="!hasFinishedYears" class="stats-message">
        Statistikken kommer, når det første år er afsluttet.
      </p>

      <template v-if="hasFinishedYears">
        <section>
          <h2>Evig rangliste</h2>
          <Leaderboard v-bind:rows="stats.leaderboard" />
        </section>
        <section>
          <h2>Rekorder</h2>
          <Records v-bind:records="stats.records" />
        </section>
      </template>

      <section v-if="stats.grid.length">
        <h2>År for år</h2>
        <YearGrid v-bind:players="stats.leaderboard" v-bind:rows="stats.grid" />
      </section>

      <template v-if="hasFinishedYears">
        <section v-if="stats.headToHead.length">
          <h2>Indbyrdes opgør</h2>
          <HeadToHead v-bind:rows="stats.headToHead" />
        </section>
        <section v-if="stats.group.years.length">
          <h2>Flertallet som deltager</h2>
          <GroupPlayer v-bind:group="stats.group" />
        </section>
        <section>
          <h2>Optimister og pessimister</h2>
          <YesShare
            v-bind:rows="stats.yesShares"
            v-bind:actual="stats.actualYesPercent"
          />
        </section>
        <section v-if="stats.loneWolfQuestions.questions.length">
          <h2>Ensomme ulve</h2>
          <LoneWolves
            v-bind:rows="stats.loneWolves"
            v-bind:list="stats.loneWolfQuestions"
          />
        </section>
        <section>
          <h2>Spørgsmålene</h2>
          <QuestionExtremes
            v-for="list in stats.questionLists"
            :key="list.title"
            v-bind:list="list"
          />
        </section>
      </template>
    </template>
  </div>
</template>

<script lang="ts">
import Loading from '@/components/Loading.vue';
import GroupPlayer from '@/components/stats/GroupPlayer.vue';
import HeadToHead from '@/components/stats/HeadToHead.vue';
import Leaderboard from '@/components/stats/Leaderboard.vue';
import LoneWolves from '@/components/stats/LoneWolves.vue';
import QuestionExtremes from '@/components/stats/QuestionExtremes.vue';
import Records from '@/components/stats/Records.vue';
import YearGrid from '@/components/stats/YearGrid.vue';
import YesShare from '@/components/stats/YesShare.vue';
import TopBar from '@/components/TopBar.vue';
import { db } from '@/db';
import { Participant } from '@/interfaces/participant';
import { Question } from '@/interfaces/question';
import { Year } from '@/interfaces/year';
import { buildStats, Stats as StatsResult } from '@/stats';
import { Component, Vue } from 'vue-property-decorator';

@Component({
  components: {
    GroupPlayer,
    HeadToHead,
    Leaderboard,
    Loading,
    LoneWolves,
    QuestionExtremes,
    Records,
    TopBar,
    YearGrid,
    YesShare
  }
})
export default class Stats extends Vue {
  public years: Year[] = [];
  public loading: boolean = true;
  public failed: boolean = false;

  public get stats(): StatsResult {
    return buildStats(this.years);
  }

  public get hasFinishedYears(): boolean {
    return this.stats.finishedYears.length > 0;
  }

  public get subtitle(): string {
    const ids = this.stats.finishedYears;
    if (!ids.length) {
      return '';
    }
    const last = ids[ids.length - 1];
    return `${ids.length} ÅR · ${ids.length > 1 ? `${ids[0]}–${last}` : last}`;
  }

  public async created(): Promise<void> {
    document.title = 'Nytårsforudsigelser – Statistik';
    try {
      this.years = await fetchYears();
    } catch (error) {
      console.error('Unable to load statistics.', error);
      this.failed = true;
    } finally {
      this.loading = false;
    }
  }
}

async function fetchYears(): Promise<Year[]> {
  const { docs } = await db.collection('years').get();
  return Promise.all(
    docs.map(async year => {
      const [questions, participants] = await Promise.all([
        year.ref.collection('questions').get(),
        year.ref.collection('participants').get()
      ]);
      return {
        id: year.id,
        closed: !!year.data().closed,
        questions: questions.docs.map(
          doc => ({ ...doc.data(), id: doc.id } as Question)
        ),
        participants: participants.docs.map(
          doc => ({ ...doc.data(), id: doc.id } as Participant)
        )
      };
    })
  );
}
</script>

<style lang="scss" scoped>
section {
  padding-top: 30px;
}

h2 {
  font-family: var(--font-serif);
  font-size: 21px;
  font-weight: 500;
  margin: 0 0 8px;
}

.stats-message {
  padding: 24px 0 0;
  margin: 0;
  text-align: center;
  color: var(--color-text-muted);
}
</style>

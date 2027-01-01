<script setup>
import { ref, watch } from 'vue'
import MovieDetails from './MovieDetails.vue'

const props = defineProps({
    movies: {
        type: Array,
        required: true
    }
})

const expandedIndex = ref(null)

function toggleMovie(index) {
    expandedIndex.value =
        expandedIndex.value === index ? null : index
}

watch(
    () => props.movies,
    () => {
        expandedIndex.value = null
    }
)
</script>

<template>
    <div class="table-container">
        <table class="movie-table">
            <thead>
                <tr>
                    <th scope="col" class="index-heading">No.</th>
                    <th scope="col">Title</th>
                    <th scope="col">Actors</th>
                    <th scope="col">Year</th>
                    <th scope="col">Genre</th>
                </tr>
            </thead>

            <tbody>
                <template
                    v-for="movie in movies"
                    :key="movie.index"
                >
                    <tr
                        class="movie-row"
                        :class="{
                            expanded: expandedIndex === movie.index
                        }"
                        @click="toggleMovie(movie.index)"
                    >
                        <td>
                            <span class="movie-index">
                                {{ String(movie.index).padStart(2, '0') }}
                            </span>
                        </td>

                        <td>
                            <button
                                type="button"
                                class="movie-title"
                                :aria-expanded="
                                    expandedIndex === movie.index
                                "
                                @click.stop="toggleMovie(movie.index)"
                            >
                                <span class="row-caret" aria-hidden="true"></span>
                                {{ movie.title }}
                            </button>
                        </td>

                        <td class="actors-cell">
                            {{ movie.actors.join(', ') }}
                        </td>

                        <td>
                            {{ movie.year }}
                        </td>

                        <td>
                            {{ movie.genre }}
                        </td>
                    </tr>

                    <tr v-if="expandedIndex === movie.index">
                        <td colspan="5" class="details-cell">
                            <div :id="`movie-details-${movie.index}`">
                                <MovieDetails :movie="movie" />
                            </div>
                        </td>
                    </tr>
                </template>
            </tbody>
        </table>
    </div>
</template>

<style scoped>
.table-container {
    overflow-x: auto;
    border-top: 1px solid var(--line-strong);
    border-bottom: 1px solid var(--line);
    scrollbar-color: var(--line-strong) transparent;
    scrollbar-width: thin;
}

.movie-table {
    width: 100%;
    min-width: 760px;
    border-collapse: collapse;
    text-align: left;
}

.movie-table th {
    padding: 12px 14px;
    border-bottom: 1px solid var(--line);
    color: var(--text-subtle);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
}

.movie-table td {
    padding: 13px 14px;
    border-bottom: 1px solid var(--line);
    color: var(--text-muted);
    font-size: 14px;
}

.movie-table th:first-child,
.movie-table td:first-child {
    width: 72px;
    padding-left: 18px;
}

.movie-table th:nth-child(2) {
    width: 27%;
}

.movie-table th:nth-child(3) {
    width: 34%;
}

.movie-table th:nth-child(4) {
    width: 90px;
}

.movie-table th:nth-child(5) {
    width: 17%;
}

.movie-index {
    color: var(--text-subtle);
    font-family: var(--mono);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
}

.movie-row {
    cursor: pointer;
    transition: background-color 140ms ease;
}

.movie-row:hover {
    background: var(--surface);
}

.movie-row.expanded {
    background: var(--surface-raised);
}

.movie-row.expanded td {
    color: var(--text);
    border-bottom-color: var(--line-strong);
}

.movie-title {
    display: inline-flex;
    align-items: center;
    gap: 11px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--text);
    font-family: var(--serif);
    font-size: 16px;
    text-align: left;
}

.row-caret {
    width: 7px;
    height: 7px;
    flex: 0 0 7px;
    border-right: 1px solid var(--accent);
    border-bottom: 1px solid var(--accent);
    transform: rotate(-45deg);
    transition: transform 140ms ease;
}

.expanded .row-caret {
    transform: translateY(-2px) rotate(45deg);
}

.movie-title:hover {
    color: var(--accent);
}

.actors-cell {
    max-width: 360px;
    line-height: 1.55;
}

.details-cell {
    padding: 0 !important;
    background: var(--surface-raised);
}

.details-cell > div {
    border-bottom: 1px solid var(--line-strong);
}

@media (max-width: 700px) {
    .movie-table th,
    .movie-table td {
        padding-right: 10px;
        padding-left: 10px;
    }

    .movie-table th:first-child,
    .movie-table td:first-child {
        padding-left: 13px;
    }

    .movie-title {
        font-size: 15px;
    }
}
</style>
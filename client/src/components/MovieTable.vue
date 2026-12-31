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
                    <th>#</th>
                    <th>Title</th>
                    <th>Actors</th>
                    <th>Year</th>
                    <th>Genre</th>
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
                            {{ movie.index }}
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
                                <span>
                                    {{
                                        expandedIndex === movie.index
                                            ? '▾'
                                            : '▸'
                                    }}
                                </span>

                                {{ movie.title }}
                            </button>
                        </td>

                        <td>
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
                        <td colspan="5">
                            <MovieDetails :movie="movie" />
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
}

.movie-table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
}

.movie-table th,
.movie-table td {
    padding: 14px 16px;
    border-bottom: 1px solid #8884;
}

.movie-row {
    cursor: pointer;
    transition: background-color 0.15s;
}

.movie-row:hover,
.movie-row.expanded {
    background-color: #8881;
}

.movie-title {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0;
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
}
</style>
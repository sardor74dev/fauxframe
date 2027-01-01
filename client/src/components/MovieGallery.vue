<script setup>
import { ref, watch, onBeforeUnmount } from 'vue'
import { useMoviesStore } from '../stores/movies.js'
import MovieDetails from './MovieDetails.vue'
import TrailerPreview from './TrailerPreview.vue'

const store = useMoviesStore()

const sentinel = ref(null)
const expandedIndex = ref(null)

let observer = null

function toggleMovie(index) {
    expandedIndex.value =
        expandedIndex.value === index ? null : index
}

watch(
    sentinel,
    (element) => {
        observer?.disconnect()

        if (!element) return

        observer = new IntersectionObserver(
            (entries) => {
                if (
                    entries[0].isIntersecting &&
                    !store.loading &&
                    !store.error
                ) {
                    store.loadMore()
                }
            },
            {
                rootMargin: '200px',
                threshold: 0
            }
        )

        observer.observe(element)
    },
    {
        flush: 'post'
    }
)

watch(
    () => [
        store.params.seed,
        store.params.locale,
        store.params.likes,
        store.params.reviews
    ],
    () => {
        expandedIndex.value = null

        window.scrollTo(0, 0)
    },
    {
        flush: 'post'
    }
)

onBeforeUnmount(() => {
    observer?.disconnect()
})
</script>

<template>
    <div class="gallery-container">
        <div class="movie-gallery">
            <article
                v-for="movie in store.movies"
                :key="movie.index"
                class="movie-card"
                :class="{
                    expanded: expandedIndex === movie.index
                }"
            >
                <button
                    type="button"
                    class="movie-card-content"
                    :aria-expanded="expandedIndex === movie.index"
                    @click="toggleMovie(movie.index)"
                >
                    <TrailerPreview :trailer="movie.trailer" />
                    <span class="movie-index">
                        #{{ movie.index }}
                    </span>

                    <h2>{{ movie.title }}</h2>

                    <p>
                        {{ movie.year }} · {{ movie.genre }}
                    </p>

                    <p class="movie-actors">
                        {{ movie.actors.join(', ') }}
                    </p>

                    <span class="details-toggle">
                        {{
                            expandedIndex === movie.index
                                ? 'Hide details'
                                : 'Show details'
                        }}
                    </span>
                </button>

                <MovieDetails
                    v-if="expandedIndex === movie.index"
                    :movie="movie"
                />
            </article>
        </div>

        <div
            v-if="
                store.movies.length &&
                !store.loading &&
                !store.error
            "
            ref="sentinel"
            class="gallery-sentinel"
            aria-hidden="true"
        />
    </div>
</template>

<style scoped>
.movie-gallery {
    display: grid;
    grid-template-columns:
        repeat(auto-fill, minmax(min(100%, 280px), 1fr));
    gap: 16px;
}

.movie-card {
    border: 1px solid #8885;
    border-radius: 8px;
    overflow: hidden;
}

.movie-card.expanded {
    grid-column: 1 / -1;
}

.movie-card-content {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    width: 100%;
    padding: 20px;
    gap: 8px;
    background: none;
    border: none;
    color: inherit;
    text-align: left;
    font: inherit;
    cursor: pointer;
}

.movie-card-content h2,
.movie-card-content p {
    margin: 0;
}

.movie-index,
.movie-actors {
    opacity: 0.7;
    font-size: 14px;
}

.details-toggle {
    margin-top: 8px;
    font-size: 14px;
}

.gallery-sentinel {
    height: 1px;
    margin-top: 24px;
}
</style>
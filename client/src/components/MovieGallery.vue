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
        <p
            v-if="!store.movies.length && !store.loading && !store.error"
            class="gallery-empty"
        >
            No films found for these parameters.
        </p>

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
                    <TrailerPreview
                        v-if="expandedIndex !== movie.index"
                        :trailer="movie.trailer"
                    />
                    <span class="card-copy">
                        <span class="card-kicker">
                            <span class="movie-index">
                                {{ String(movie.index).padStart(2, '0') }}
                            </span>
                            <span>{{ movie.year }}</span>
                        </span>

                        <span class="movie-card-title">{{ movie.title }}</span>

                        <span class="card-genre">{{ movie.genre }}</span>

                        <span class="movie-actors">
                            {{ movie.actors.join(', ') }}
                        </span>

                        <span class="details-toggle">
                            {{
                                expandedIndex === movie.index
                                    ? 'Hide details'
                                    : 'View details'
                            }}
                            <span aria-hidden="true">↗</span>
                        </span>
                    </span>
                </button>

                <div
                    v-if="expandedIndex === movie.index"
                    :id="`gallery-details-${movie.index}`"
                    class="card-details"
                >
                    <MovieDetails :movie="movie" />
                </div>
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
        repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    gap: 22px 18px;
}

.movie-card {
    min-width: 0;
    border: 1px solid var(--line);
    overflow: hidden;
    background: var(--surface);
    transition: border-color 140ms ease;
}

.movie-card:hover {
    border-color: var(--line-strong);
}

.movie-card.expanded {
    grid-column: 1 / -1;
    border-color: var(--line-strong);
}

.movie-card.expanded .movie-card-content {
    border-bottom: 1px solid var(--line);
}

.movie-card.expanded .card-copy {
    display: grid;
    grid-template-columns:
        max-content minmax(130px, 1fr) max-content minmax(120px, 1.3fr) max-content;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
}

.movie-card.expanded .card-kicker {
    width: auto;
    margin: 0;
    gap: 8px;
}

.movie-card.expanded .movie-card-title {
    font-size: 18px;
}

.movie-card.expanded .card-genre,
.movie-card.expanded .movie-actors {
    min-width: 0;
    margin: 0;
}

.movie-card.expanded .details-toggle {
    width: auto;
    gap: 8px;
    margin: 0;
    padding: 0;
    border: 0;
    white-space: nowrap;
}

.movie-card-content {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    width: 100%;
    padding: 0;
    background: transparent;
    border: none;
    text-align: left;
}

.card-copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 15px 17px 17px;
}

.card-kicker {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    margin-bottom: 7px;
    color: var(--text-subtle);
    font-family: var(--mono);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
}

.card-kicker .movie-index {
    color: var(--accent);
}

.movie-card-title {
    color: var(--text);
    font-family: var(--serif);
    font-size: 21px;
    line-height: 1.25;
}

.card-genre {
    margin-top: 5px;
    color: var(--text-muted);
    font-size: 13px;
}

.movie-actors {
    margin-top: 12px;
    color: var(--text-subtle);
    font-size: 13px;
    line-height: 1.55;
}

.details-toggle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    margin-top: 15px;
    padding-top: 11px;
    border-top: 1px solid var(--line);
    color: var(--text-muted);
    font-size: 12px;
    letter-spacing: 0.035em;
}

.details-toggle span {
    color: var(--accent);
    font-size: 14px;
}

.movie-card-content:hover .details-toggle {
    color: var(--accent);
}

.card-details {
    border-top: 1px solid var(--line);
    background: var(--surface-raised);
}

.card-details :deep(.movie-details) {
    width: 100%;
    max-width: 1050px;
    margin: 0 auto;
    padding: 20px;
}

.card-details :deep(.trailer-player) {
    max-width: 600px;
}

.gallery-sentinel {
    height: 1px;
    margin-top: 24px;
}

.gallery-empty {
    padding: 58px 20px;
    border-top: 1px solid var(--line-strong);
    border-bottom: 1px solid var(--line);
    color: var(--text-muted);
    text-align: center;
}

@media (max-width: 700px) {
    .movie-gallery {
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 265px), 1fr));
        gap: 15px;
    }

    .card-copy {
        padding: 13px 14px 15px;
    }

    .movie-card-title {
        font-size: 19px;
    }

    .movie-card.expanded .card-copy {
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 8px 12px;
        padding: 12px 14px;
    }

    .movie-card.expanded .card-kicker {
        grid-column: 1;
    }

    .movie-card.expanded .movie-card-title {
        grid-column: 1;
        grid-row: 2;
    }

    .movie-card.expanded .card-genre {
        grid-column: 2;
        grid-row: 2;
        justify-self: end;
    }

    .movie-card.expanded .movie-actors {
        grid-column: 1 / -1;
        grid-row: 3;
    }

    .movie-card.expanded .details-toggle {
        grid-column: 2;
        grid-row: 1;
        justify-self: end;
    }

    .card-details :deep(.movie-details) {
        padding: 16px;
    }
}
</style>
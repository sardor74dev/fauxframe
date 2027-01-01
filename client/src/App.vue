<script setup>
import { ref, computed, onMounted } from 'vue'

import { useMoviesStore } from './stores/movies.js'

import Toolbar from './components/Toolbar.vue'
import MovieTable from './components/MovieTable.vue'
import MovieGallery from './components/MovieGallery.vue'

const store = useMoviesStore()

const view = ref('table')

const PAGE_WINDOW_SIZE = 5

const pageNumbers = computed(() => {
    const firstPage = Math.max(
        1,
        store.page - Math.floor(PAGE_WINDOW_SIZE / 2)
    )

    return Array.from(
        { length: PAGE_WINDOW_SIZE },
        (_, index) => firstPage + index
    )
})

function switchView(newView) {
    if (view.value === newView) return

    view.value = newView

    store.resetCatalog()

    window.scrollTo(0, 0)
}

function goToPage(pageNumber) {
    if (store.loading || pageNumber === store.page) return

    return store.loadPage(pageNumber)
}

function retry() {
    if (
        view.value === 'gallery' &&
        store.movies.length
    ) {
        store.loadMore()
        return
    }

    store.loadPage(store.page)
}

onMounted(() => {
    store.loadPage()
})
</script>

<template>
    <main class="app-container">
        <header class="site-header">
            <h1 class="wordmark">Fauxframe</h1>
        </header>

        <Toolbar :view="view" @view-change="switchView" />

        <template v-if="view === 'table'">
            <MovieTable
                v-if="store.movies.length"
                :movies="store.movies"
            />

            <p
                v-else-if="!store.loading && !store.error"
                class="empty-state"
            >
                No films found for these parameters.
            </p>

            <nav class="pagination" aria-label="Pagination">
                <p v-if="store.movies.length" class="pagination-range">
                    Showing movies
                    {{ (store.page - 1) * store.pageSize + 1 }}–{{ (store.page - 1) * store.pageSize + store.movies.length }}
                </p>

                <div class="pagination-pages">
                    <button
                        type="button"
                        class="page-button page-arrow"
                        aria-label="Previous page"
                        :disabled="store.page === 1 || store.loading"
                        @click="store.previousPage"
                    >
                        <span aria-hidden="true">‹</span>
                    </button>

                    <button
                        v-for="pageNumber in pageNumbers"
                        :key="pageNumber"
                        type="button"
                        class="page-button"
                        :class="{ active: store.page === pageNumber }"
                        :aria-current="store.page === pageNumber ? 'page' : undefined"
                        :disabled="store.loading"
                        @click="goToPage(pageNumber)"
                    >
                        {{ pageNumber }}
                    </button>

                    <button
                        type="button"
                        class="page-button page-arrow"
                        aria-label="Next page"
                        :disabled="store.loading"
                        @click="store.nextPage"
                    >
                        <span aria-hidden="true">›</span>
                    </button>
                </div>
            </nav>
        </template>

        <MovieGallery v-else />

        <p v-if="store.loading" class="loading-state" role="status">
            <span class="loading-mark" aria-hidden="true"></span>
            Loading films
        </p>

        <div v-if="store.error" class="error-state" role="alert">
            <p>{{ store.error }}</p>

            <button type="button" class="retry-button" @click="retry">
                Try again
            </button>
        </div>
    </main>
</template>

<style scoped>
.app-container {
    width: 100%;
    max-width: 1360px;
    margin: 0 auto;
    padding: 0 48px 56px;
}

.site-header {
    display: flex;
    align-items: center;
    min-height: 68px;
    border-bottom: 1px solid var(--line);
}

.wordmark {
    margin: 0;
    color: var(--text);
    font-family: var(--serif);
    font-size: 24px;
    font-weight: 400;
    letter-spacing: -0.35px;
}

.pagination {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    gap: 16px;
    padding: 18px 0 8px;
}

.pagination-range {
    grid-column: 1;
    color: var(--text-muted);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
}

.pagination-pages {
    display: flex;
    grid-column: 2;
    align-items: center;
    justify-self: center;
    gap: 5px;
}

.page-button,
.retry-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border: 1px solid var(--line);
    background: transparent;
    color: var(--text-muted);
    transition: color 140ms ease, border-color 140ms ease;
}

.retry-button {
    width: auto;
    padding: 0 13px;
}

.page-button:hover:not(:disabled),
.retry-button:hover {
    border-color: var(--line-strong);
    color: var(--text);
}

.page-button.active {
    border-color: var(--accent);
    background: var(--accent-soft);
    color: var(--accent);
}

.page-button:disabled {
    opacity: 0.4;
}

.page-arrow {
    color: var(--text);
    font-size: 23px;
    line-height: 1;
}

.page-arrow span {
    display: grid;
    width: 100%;
    height: 100%;
    place-items: center;
    line-height: 1;
}

.empty-state {
    padding: 58px 20px;
    border-bottom: 1px solid var(--line);
    color: var(--text-muted);
    text-align: center;
}

.loading-state {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 18px;
    color: var(--text-muted);
    font-size: 13px;
}

.loading-mark {
    width: 7px;
    height: 7px;
    background: var(--accent);
}

.error-state {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
    padding: 20px;
    color: var(--danger);
}

@media (max-width: 700px) {
    .app-container {
        padding: 0 20px 36px;
    }

    .site-header {
        min-height: 60px;
    }

    .wordmark {
        font-size: 22px;
    }

    .pagination {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding-top: 15px;
    }

    .pagination-range {
        order: 1;
    }
}

@media (max-width: 380px) {
    .app-container {
        padding-right: 14px;
        padding-left: 14px;
    }

}
</style>
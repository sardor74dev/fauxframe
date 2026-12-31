<script setup>
import { ref, onMounted } from 'vue'

import { useMoviesStore } from './stores/movies.js'

import Toolbar from './components/Toolbar.vue'
import MovieTable from './components/MovieTable.vue'
import MovieGallery from './components/MovieGallery.vue'

const store = useMoviesStore()

const view = ref('table')

function switchView(newView) {
    if (view.value === newView) return

    view.value = newView

    store.resetCatalog()

    window.scrollTo(0, 0)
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
        <h1>Fauxframe</h1>

        <Toolbar />

        <div class="view-switcher">
            <button
                :class="{ active: view === 'table' }"
                :aria-pressed="view === 'table'"
                @click="switchView('table')"
            >
                Table
            </button>

            <button
                :class="{ active: view === 'gallery' }"
                :aria-pressed="view === 'gallery'"
                @click="switchView('gallery')"
            >
                Gallery
            </button>
        </div>

        <template v-if="view === 'table'">
            <MovieTable
                v-if="store.movies.length"
                :movies="store.movies"
            />

            <div class="pagination">
                <button
                    @click="store.previousPage"
                    :disabled="store.page === 1 || store.loading"
                >
                    Previous
                </button>

                <span>
                    Page {{ store.page }}
                </span>

                <button
                    @click="store.nextPage"
                    :disabled="store.loading"
                >
                    Next
                </button>
            </div>
        </template>

        <MovieGallery v-else />

        <p v-if="store.loading">
            Loading movies...
        </p>

        <div v-if="store.error" class="error">
            <p>{{ store.error }}</p>

            <button @click="retry">
                Retry
            </button>
        </div>
    </main>
</template>

<style scoped>
.app-container {
    width: 100%;
    max-width: 1440px;
    margin: 0 auto;
    padding: 24px;
    box-sizing: border-box;
}

.view-switcher {
    display: flex;
    gap: 8px;
    margin: 16px 0 24px;
}

.view-switcher button.active {
    background-color: #333;
    color: white;
}

.pagination {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 16px;
    padding: 24px 0;
}

.error {
    color: red;
}
</style>
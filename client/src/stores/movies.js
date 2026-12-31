import { defineStore } from 'pinia'
import { ref, reactive } from 'vue'
import { fetchMovies } from '../api/movies.js'

export const useMoviesStore = defineStore('movies', () => {
    const params = reactive({
        locale: 'en_US',
        seed: '1',
        likes: 3.7,
        reviews: 2.5
    })

    const movies = ref([])
    const page = ref(1)
    const pageSize = ref(20)

    const loading = ref(false)
    const error = ref(null)

    let controller = null

    async function loadPage(targetPage = 1, append = false) {
        controller?.abort()

        const requestController = new AbortController()

        controller = requestController

        loading.value = true
        error.value = null

        try {
            const data = await fetchMovies(
                {
                    ...params,
                    page: targetPage
                },
                requestController.signal
            )

            if (controller !== requestController) return

            movies.value = append
                ? [...movies.value, ...data.movies]
                : data.movies

            page.value = data.page
            pageSize.value = data.pageSize

        } catch (err) {
            if (
                err.name !== 'AbortError' &&
                controller === requestController
            ) {
                error.value = err.message
            }
        } finally {
            if (controller === requestController) {
                loading.value = false
                controller = null
            }
        }
    }

    function resetCatalog() {
        page.value = 1
        movies.value = []

        return loadPage(1)
    }

    function setParams(newParams) {
        Object.assign(params, newParams)

        return resetCatalog()
    }

    function nextPage() {
        if (loading.value) return

        return loadPage(page.value + 1)
    }

    function previousPage() {
        if (loading.value || page.value <= 1) return

        return loadPage(page.value - 1)
    }

    function loadMore() {
        if (loading.value) return

        return loadPage(page.value + 1, true)
    }

    return {
        params,
        movies,
        page,
        pageSize,
        loading,
        error,
        loadPage,
        resetCatalog,
        setParams,
        nextPage,
        previousPage,
        loadMore
    }
})
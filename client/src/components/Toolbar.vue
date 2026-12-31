<script setup>
import { ref, computed, onMounted } from 'vue'
import { useMoviesStore } from '../stores/movies.js'
import {
    fetchLocales,
    fetchRandomSeed
} from '../api/movies.js'

const store = useMoviesStore()

const locales = ref([])
const seedInput = ref(store.params.seed)
const generatingSeed = ref(false)
const error = ref('')

const MAX_SEED = (1n << 64n) - 1n

const isSeedValid = computed(() => {
    return (
        /^\d{1,20}$/.test(seedInput.value) &&
        BigInt(seedInput.value) <= MAX_SEED
    )
})

function updateLocale(event) {
    store.setParams({
        locale: event.target.value
    })
}

function updateSeed(value) {
    seedInput.value = value

    if (!isSeedValid.value) return

    const seed = BigInt(value).toString()

    if (seed === store.params.seed) return

    store.setParams({ seed })
}

async function randomizeSeed() {
    generatingSeed.value = true
    error.value = ''

    try {
        const seed = await fetchRandomSeed()

        updateSeed(seed)
    } catch (err) {
        error.value = err.message
    } finally {
        generatingSeed.value = false
    }
}

function updateAverage(key, event) {
    const input = event.target.value

    if (input === '') return

    const value = Number(input)

    if (
        !Number.isFinite(value) ||
        value < 0 ||
        value > 10 ||
        value === store.params[key]
    ) {
        return
    }

    store.setParams({
        [key]: value
    })
}

onMounted(async () => {
    try {
        locales.value = await fetchLocales()
    } catch (err) {
        error.value = err.message
    }
})
</script>

<template>
    <div>
        <div class="toolbar">
            <div class="toolbar-field">
                <label for="locale">Language</label>

                <select
                    id="locale"
                    :value="store.params.locale"
                    @change="updateLocale"
                >
                    <option
                        v-for="locale in locales"
                        :key="locale.code"
                        :value="locale.code"
                    >
                        {{ locale.label }}
                    </option>
                </select>
            </div>

            <div class="toolbar-field">
                <label for="seed">Seed</label>

                <div class="seed-control">
                    <input
                        id="seed"
                        type="text"
                        inputmode="numeric"
                        :value="seedInput"
                        :disabled="generatingSeed"
                        :aria-invalid="!isSeedValid"
                        @input="updateSeed($event.target.value)"
                    />

                    <button
                        @click="randomizeSeed"
                        :disabled="generatingSeed"
                    >
                        Random
                    </button>
                </div>
            </div>

            <div class="toolbar-field">
                <label for="likes">
                    Likes: {{ store.params.likes.toFixed(1) }}
                </label>

                <input
                    id="likes"
                    type="range"
                    min="0"
                    max="10"
                    step="0.1"
                    :value="store.params.likes"
                    @input="updateAverage('likes', $event)"
                />
            </div>

            <div class="toolbar-field">
                <label for="reviews">Reviews</label>

                <input
                    id="reviews"
                    type="number"
                    min="0"
                    max="10"
                    step="0.1"
                    :value="store.params.reviews"
                    @input="updateAverage('reviews', $event)"
                    @blur="$event.target.value = store.params.reviews"
                />
            </div>
        </div>

        <p v-if="!isSeedValid">
            Enter a valid unsigned 64-bit seed.
        </p>

        <p v-if="error">
            {{ error }}
        </p>
    </div>
</template>

<style scoped>
.toolbar {
    display: flex;
    align-items: end;
    gap: 24px;
    overflow-x: auto;
    padding: 16px 0;
}

.toolbar-field {
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex-shrink: 0;
}

.seed-control {
    display: flex;
    gap: 8px;
}

input[type="number"] {
    width: 80px;
}

input[aria-invalid="true"] {
    outline: 1px solid red;
}
</style>
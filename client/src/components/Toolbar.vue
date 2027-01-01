<script setup>
import { ref, computed, onMounted } from 'vue'
import { useMoviesStore } from '../stores/movies.js'
import {
    fetchLocales,
    fetchRandomSeed
} from '../api/movies.js'

const props = defineProps({
    view: {
        type: String,
        required: true
    }
})

const emit = defineEmits(['view-change'])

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
    <section class="toolbar-section" aria-label="Catalog controls">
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
                        autocomplete="off"
                        :value="seedInput"
                        :disabled="generatingSeed"
                        :aria-invalid="!isSeedValid"
                        aria-describedby="seed-hint"
                        @input="updateSeed($event.target.value)"
                    />

                    <button
                        type="button"
                        class="random-button"
                        aria-label="Generate a random seed"
                        @click="randomizeSeed"
                        :disabled="generatingSeed"
                    >
                        <span aria-hidden="true">↻</span>
                        {{ generatingSeed ? 'Working' : 'Random' }}
                    </button>
                </div>
            </div>

            <div class="toolbar-field">
                <div class="range-label">
                    <label for="likes">Likes</label>
                    <output for="likes">{{ store.params.likes.toFixed(1) }}</output>
                </div>

                <input
                    id="likes"
                    class="likes-slider"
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

            <div class="view-control" role="group" aria-label="Catalog view">
                <button
                    type="button"
                    :class="{ active: props.view === 'table' }"
                    :aria-pressed="props.view === 'table'"
                    @click="emit('view-change', 'table')"
                >
                    Table
                </button>

                <button
                    type="button"
                    :class="{ active: props.view === 'gallery' }"
                    :aria-pressed="props.view === 'gallery'"
                    @click="emit('view-change', 'gallery')"
                >
                    Gallery
                </button>
            </div>
        </div>

        <p v-if="!isSeedValid" id="seed-hint" class="field-message" role="alert">
            Enter a valid unsigned 64-bit seed.
        </p>

        <p v-else id="seed-hint" class="sr-only">
            Enter a number from 0 to 18446744073709551615.
        </p>

        <p v-if="error" class="field-message" role="alert">
            {{ error }}
        </p>
    </section>
</template>

<style scoped>
.toolbar-section {
    margin-bottom: 27px;
    border-bottom: 1px solid var(--line);
}

.toolbar {
    display: flex;
    align-items: center;
    gap: 20px;
    overflow-x: auto;
    padding: 19px 0 20px;
    scrollbar-color: var(--line-strong) transparent;
    scrollbar-width: thin;
}

.toolbar-field {
    display: flex;
    flex-direction: column;
    gap: 7px;
    flex-shrink: 0;
}

.toolbar-field label,
.range-label {
    color: var(--text-muted);
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.07em;
    text-transform: uppercase;
}

.toolbar-field select,
.toolbar-field input[type="text"],
.toolbar-field input[type="number"] {
    height: 38px;
    border: 1px solid var(--line);
    border-radius: 0;
    background: var(--surface);
    color: var(--text);
}

.toolbar-field select {
    width: 150px;
    padding: 0 30px 0 11px;
}

.seed-control {
    display: flex;
    gap: 6px;
}

.toolbar-field input[type="text"] {
    width: 172px;
    padding: 0 10px;
    font-family: var(--mono);
    font-size: 14px;
    font-variant-numeric: tabular-nums;
}

.random-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-width: 82px;
    padding: 0 9px;
    border: 1px solid var(--line);
    background: transparent;
    color: var(--text-muted);
    font-size: 13px;
}

.random-button:hover:not(:disabled) {
    border-color: var(--line-strong);
    color: var(--text);
}

.random-button span {
    color: var(--accent);
    font-size: 17px;
}

input[type="number"] {
    width: 74px;
    padding: 0 9px;
    font-variant-numeric: tabular-nums;
}

.range-label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
}

.range-label output {
    color: var(--text);
    font-family: var(--mono);
    font-size: 13px;
    font-weight: 400;
    letter-spacing: 0;
}

.likes-slider {
    width: 148px;
    height: 38px;
    margin: 0;
    accent-color: var(--accent);
}

.view-control {
    display: flex;
    flex-shrink: 0;
    align-self: flex-end;
    height: 38px;
    margin-left: auto;
    border: 1px solid var(--line);
}

.view-control button {
    min-width: 70px;
    padding: 0 11px;
    border: 0;
    background: transparent;
    color: var(--text-muted);
    font-size: 13px;
}

.view-control button + button {
    border-left: 1px solid var(--line);
}

.view-control button.active {
    background: var(--accent-soft);
    color: var(--accent);
}

.view-control button:hover:not(.active) {
    color: var(--text);
}

input[aria-invalid="true"] {
    border-color: var(--danger);
}

.field-message {
    padding: 0 0 12px;
    color: var(--danger);
    font-size: 12px;
}

.sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
}

@media (max-width: 700px) {
    .toolbar-section {
        margin-bottom: 22px;
    }

    .toolbar {
        gap: 14px;
        margin-right: -20px;
        padding: 16px 20px 17px 0;
    }

    .toolbar-field select {
        width: 136px;
    }

    .toolbar-field input[type="text"] {
        width: 155px;
    }

    .likes-slider {
        width: 132px;
    }
}

@media (max-width: 380px) {
    .toolbar {
        margin-right: -14px;
        padding-right: 14px;
    }
}
</style>
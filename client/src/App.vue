<script setup>
import { ref, onMounted } from 'vue'
import TrailerPlayer from './components/TrailerPlayer.vue'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

const seed = ref('12345')
const locale = ref('en_US')
const trailer = ref(null)
const loading = ref(false)
const error = ref('')
const playerKey = ref(0)

async function loadTrailer() {
    loading.value = true
    trailer.value = null
    error.value = ''

    try {
        const params = new URLSearchParams({
            seed: seed.value,
            locale: locale.value
        })

        const response = await fetch(
            `${API_URL}/api/trailers/demo?${params}`
        )

        if (!response.ok) {
            throw new Error(`Request failed: ${response.status}`)
        }

        trailer.value = await response.json()
        playerKey.value++
    } catch (err) {
        error.value = err.message
    } finally {
        loading.value = false
    }
}

onMounted(loadTrailer)
</script>

<template>
    <main>
        <h1>Fauxframe</h1>

        <div class="toolbar">
            <input v-model="seed" type="text" placeholder="Seed">

            <select v-model="locale">
                <option value="en_US">English (USA)</option>
                <option value="de_DE">German (Germany)</option>
            </select>

            <button @click="loadTrailer" :disabled="loading">
                Generate Trailer
            </button>
        </div>

        <p v-if="loading">Loading...</p>
        <p v-if="error">{{ error }}</p>

        <TrailerPlayer
            v-if="trailer"
            :key="playerKey"
            :trailer="trailer"
        />
    </main>
</template>

<style scoped>
main {
    max-width: 900px;
    margin: 40px auto;
    padding: 24px;
}

.toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 24px;
}
</style>
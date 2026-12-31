const API_URL = import.meta.env.VITE_API_URL ||
    'http://localhost:3000'

export async function fetchMovies(params, signal) {
    const url = new URL('/api/movies', API_URL)

    url.search = new URLSearchParams(params).toString()

    const response = await fetch(url, { signal })

    const data = await response.json()

    if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch movies')
    }

    return data
}

export async function fetchRandomSeed() {
    const url = new URL('/api/seed', API_URL)

    const response = await fetch(url)

    if (!response.ok) {
        throw new Error('Failed to generate seed')
    }

    const data = await response.json()

    return data.seed
}

export async function fetchLocales() {
    const url = new URL('/api/locales', API_URL)

    const response = await fetch(url)

    if (!response.ok) {
        throw new Error('Failed to fetch locales')
    }

    return response.json()
}
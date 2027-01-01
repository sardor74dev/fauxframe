import express from 'express'
import cors from 'cors'
import { fileURLToPath } from 'node:url'
import { generateTrailer } from './services/trailerGenerator.js'
import moviesRouter from './routes/movies.js'

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors())
app.use(express.json())
app.use(
    '/media',
    express.static(
        fileURLToPath(new URL('../public/media/', import.meta.url))
    )
)
app.use('/api', moviesRouter)

app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        service: 'Fauxframe API'
    })
})

app.get('/api/trailers/demo', (req, res) => {
    const {
        seed = '12345',
        locale = 'en_US'
    } = req.query

    if (
        typeof seed !== 'string' ||
        !/^\d{1,20}$/.test(seed) ||
        BigInt(seed) > 2n ** 64n - 1n
    ) {
        return res.status(400).json({
            error: 'Invalid seed'
        })
    }

    if (!['en_US', 'de_DE'].includes(locale)) {
        return res.status(400).json({
            error: 'Unsupported locale'
        })
    }

    const trailer = generateTrailer({
        seed: BigInt(seed).toString(),
        locale,
        movieIndex: 1,
        title: locale === 'de_DE'
            ? 'Der letzte Horizont'
            : 'The Last Horizon'
    })

    res.json(trailer)
})

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Fauxframe API is running on port ${PORT}`)
})
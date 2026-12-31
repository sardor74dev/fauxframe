import { Router } from 'express'
import { readFileSync } from 'node:fs'

import {
    generateCatalog,
    PAGE_SIZE
} from '../services/catalogGenerator.js'

import { generateSeed } from '../utils/random.js'

const router = Router()

const locales = JSON.parse(
    readFileSync(
        new URL('../data/movieLocales.json', import.meta.url),
        'utf8'
    )
)

const MAX_SEED = (1n << 64n) - 1n

function isValidSeed(seed) {
    return (
        typeof seed === 'string' &&
        /^\d{1,20}$/.test(seed) &&
        BigInt(seed) <= MAX_SEED
    )
}

function isValidAverage(value) {
    return (
        typeof value === 'string' &&
        /^\d+(\.\d+)?$/.test(value) &&
        Number(value) >= 0 &&
        Number(value) <= 10
    )
}

router.get('/movies', (req, res) => {
    const {
        seed = '1',
        locale = Object.keys(locales)[0],
        page = '1',
        likes = '3.7',
        reviews = '2.5'
    } = req.query

    if (!isValidSeed(seed)) {
        return res.status(400).json({
            error: 'Invalid seed'
        })
    }

    if (
        typeof locale !== 'string' ||
        !Object.hasOwn(locales, locale)
    ) {
        return res.status(400).json({
            error: 'Unsupported locale'
        })
    }

    if (
        typeof page !== 'string' ||
        !/^[1-9]\d*$/.test(page) ||
        !Number.isSafeInteger(Number(page) * PAGE_SIZE)
    ) {
        return res.status(400).json({
            error: 'Invalid page number'
        })
    }

    if (!isValidAverage(likes) || !isValidAverage(reviews)) {
        return res.status(400).json({
            error: 'Likes and reviews must be between 0 and 10'
        })
    }

    const catalog = generateCatalog({
        seed: BigInt(seed).toString(),
        locale,
        page: Number(page),
        likesAverage: Number(likes),
        reviewsAverage: Number(reviews)
    })

    res.json(catalog)
})

router.get('/seed', (req, res) => {
    res.setHeader('Cache-Control', 'no-store')

    res.json({
        seed: generateSeed()
    })
})

router.get('/locales', (req, res) => {
    const availableLocales = Object.entries(locales).map(
        ([code, config]) => ({
            code,
            label: config.label
        })
    )

    res.json(availableLocales)
})

export default router
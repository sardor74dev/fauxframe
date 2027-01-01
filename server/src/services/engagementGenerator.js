import { readFileSync } from 'node:fs'

import {
    createRng,
    randomItem,
    probabilisticCount
} from '../utils/random.js'

const locales = JSON.parse(
    readFileSync(
        new URL('../data/reviewLocales.json', import.meta.url),
        'utf8'
    )
)

export function generateEngagement({
    seed,
    locale,
    page,
    movieIndex,
    likesAverage,
    reviewsAverage
}) {
    const config = locales[locale]

    if (!config) {
        throw new Error(`Unsupported locale: ${locale}`)
    }

    const likesRng = createRng(
        seed, locale, page, movieIndex, 'likes'
    )

    const reviewCountRng = createRng(
        seed, locale, page, movieIndex, 'review-count'
    )

    const likes = probabilisticCount(likesRng, likesAverage)

    const reviewCount = probabilisticCount(
        reviewCountRng,
        reviewsAverage
    )

    const reviewGroups = Object.values(config.reviewGroups)
    const usedReviewTexts = new Set()
    const reviews = []

    for (let index = 0; index < reviewCount; index += 1) {
        let text
        let attempt = 0

        do {
            const rng = createRng(
                seed,
                locale,
                page,
                movieIndex,
                'review',
                index,
                attempt
            )

            const group = randomItem(rng, reviewGroups)
            const opening = randomItem(rng, group.openings)
            const comment = randomItem(rng, group.comments)

            text = `${opening} ${comment}`
            attempt += 1
        } while (usedReviewTexts.has(text))

        usedReviewTexts.add(text)
        reviews.push({
            id: index + 1,
            text
        })
    }

    return {
        likes,
        reviews
    }
}
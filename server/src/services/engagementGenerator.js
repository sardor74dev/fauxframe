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

    const reviews = Array.from(
        { length: reviewCount },
        (_, index) => {
            const rng = createRng(
                seed,
                locale,
                page,
                movieIndex,
                'review',
                index
            )

            const opening = randomItem(rng, config.openings)
            const comment = randomItem(rng, config.comments)

            return {
                id: index + 1,
                text: `${opening} ${comment}`
            }
        }
    )

    return {
        likes,
        reviews
    }
}
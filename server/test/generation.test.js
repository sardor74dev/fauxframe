import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { generateCatalog } from '../src/services/catalogGenerator.js'
import { generateEngagement } from '../src/services/engagementGenerator.js'
import { generateMovie } from '../src/services/movieGenerator.js'
import { generateTrailer } from '../src/services/trailerGenerator.js'

const movieLocales = JSON.parse(
    readFileSync(new URL('../src/data/movieLocales.json', import.meta.url), 'utf8')
)
const reviewLocales = JSON.parse(
    readFileSync(new URL('../src/data/reviewLocales.json', import.meta.url), 'utf8')
)
const trailerLocales = JSON.parse(
    readFileSync(new URL('../src/data/trailerLocales.json', import.meta.url), 'utf8')
)

const locales = ['en_US', 'de_DE']
const seed = '18446744073709551615'

function combinationsFor(locale) {
    let total = 0

    for (const family of movieLocales[locale].titleFamilies) {
        for (const pattern of family.patterns) {
            let combinations = 1

            for (const [, poolName] of pattern.matchAll(/\{(\w+)\}/g)) {
                assert.ok(
                    Array.isArray(family[poolName]) && family[poolName].length,
                    `Missing ${poolName} pool in ${locale}`
                )
                combinations *= family[poolName].length
            }

            total += combinations
        }
    }

    return total
}

function titleStructures(locale) {
    return movieLocales[locale].titleFamilies.flatMap(
        (family, familyIndex) => family.patterns.map(pattern => {
            const source = pattern
                .split(/(\{\w+\})/g)
                .map(part => /^\{\w+\}$/.test(part)
                    ? '.+?'
                    : part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
                .join('')

            return {
                familyIndex,
                signature: `${familyIndex}:${pattern}`,
                matcher: new RegExp(`^${source}$`)
            }
        })
    ).sort((left, right) =>
        right.signature.replace(/\{\w+\}/g, '').length -
        left.signature.replace(/\{\w+\}/g, '').length
    )
}

test('locale datasets provide broad title, review, and caption pools', () => {
    for (const locale of locales) {
        assert.ok(combinationsFor(locale) >= 5000)

        const groups = reviewLocales[locale].reviewGroups
        const openings = Object.values(groups).flatMap(group => group.openings)
        const comments = Object.values(groups).flatMap(group => group.comments)
        assert.ok(openings.length >= 100)
        assert.ok(comments.length >= 100)
        assert.deepEqual(
            Object.keys(groups).sort(),
            ['critical', 'mixed', 'playful', 'positive']
        )

        assert.ok(trailerLocales[locale].intros.length >= 40)
        assert.ok(trailerLocales[locale].hooks.length >= 50)
    }
})

test('generated sample reaches title and review diversity targets', (t) => {
    for (const locale of locales) {
        const structures = titleStructures(locale)
        const titles = new Set()
        const seenStructures = new Set()
        const seenFamilies = new Set()
        const reviewTexts = new Set()
        const sampledTitles = []
        const sampledReviews = []
        let reviewCount = 0
        let duplicateReviewsWithinMovie = 0

        for (let movieIndex = 1; movieIndex <= 1000; movieIndex += 1) {
            const page = Math.ceil(movieIndex / 20)
            const params = { seed, locale, page, movieIndex }
            const movie = generateMovie(params)
            titles.add(movie.title)
            if (movieIndex % 100 === 1) {
                sampledTitles.push(movie.title)
            }

            const structure = structures.find(candidate =>
                candidate.matcher.test(movie.title)
            )
            assert.ok(structure, `Unmatched ${locale} title: ${movie.title}`)
            seenStructures.add(structure.signature)
            seenFamilies.add(structure.familyIndex)

            const { reviews } = generateEngagement({
                ...params,
                likesAverage: 2,
                reviewsAverage: 3
            })
            const uniqueMovieReviews = new Set(reviews.map(review => review.text))
            duplicateReviewsWithinMovie += reviews.length - uniqueMovieReviews.size
            reviews.forEach(review => reviewTexts.add(review.text))
            if (movieIndex === 1) {
                sampledReviews.push(...reviews.slice(0, 3).map(review => review.text))
            }
            reviewCount += reviews.length
        }

        const uniqueTitlePercent = titles.size / 1000 * 100
        const uniqueReviewPercent = reviewTexts.size / reviewCount * 100
        t.diagnostic(
            `${locale}: titles ${titles.size}/1000 (${uniqueTitlePercent.toFixed(1)}%); ` +
            `${seenFamilies.size} families, ${seenStructures.size} title structures; ` +
            `reviews ${reviewTexts.size}/${reviewCount} (${uniqueReviewPercent.toFixed(1)}%); ` +
            `${duplicateReviewsWithinMovie} within-movie duplicates; ` +
            `title samples: ${sampledTitles.join(' | ')}; ` +
            `review samples: ${sampledReviews.join(' | ')}`
        )

        assert.ok(uniqueTitlePercent >= 85)
        assert.ok(seenFamilies.size >= 8)
        assert.ok(seenStructures.size >= 16)
        assert.equal(duplicateReviewsWithinMovie, 0)
    }
})

test('generation is deterministic and keeps parameter namespaces independent', () => {
    const params = {
        seed,
        locale: 'de_DE',
        page: 4,
        movieIndex: 73
    }

    assert.deepEqual(generateMovie(params), generateMovie(params))

    for (const locale of locales) {
        const movie = generateMovie({ ...params, locale })
        const trailerParams = { ...params, locale, title: movie.title }
        const trailer = generateTrailer(trailerParams)
        assert.deepEqual(trailer, generateTrailer(trailerParams))
        assert.equal(trailer.preview.text, movie.title.toUpperCase())
        assert.equal(
            trailer.scenes.at(-1).text,
            movie.title.toUpperCase()
        )
        assert.ok(trailerLocales[locale].intros.includes(trailer.scenes[0].text))
        assert.ok(trailerLocales[locale].hooks.includes(trailer.scenes[1].text))
    }

    const engagementParams = {
        ...params,
        reviewsAverage: 4
    }
    const lowLikes = generateEngagement({
        ...engagementParams,
        likesAverage: 0
    })
    const highLikes = generateEngagement({
        ...engagementParams,
        likesAverage: 10
    })
    assert.equal(lowLikes.likes, 0)
    assert.equal(highLikes.likes, 10)
    assert.deepEqual(lowLikes.reviews, highLikes.reviews)

    const lowerReviewCount = generateEngagement({
        ...params,
        likesAverage: 2,
        reviewsAverage: 2
    })
    const higherReviewCount = generateEngagement({
        ...params,
        likesAverage: 2,
        reviewsAverage: 6
    })
    assert.deepEqual(
        higherReviewCount.reviews.slice(0, lowerReviewCount.reviews.length),
        lowerReviewCount.reviews
    )

    const catalogParams = {
        seed,
        locale: 'en_US',
        page: 2,
        likesAverage: 3,
        reviewsAverage: 0
    }
    const noReviews = generateCatalog(catalogParams)
    const differentLikes = generateCatalog({
        ...catalogParams,
        likesAverage: 9
    })
    const withReviews = generateCatalog({
        ...catalogParams,
        reviewsAverage: 5
    })
    assert.deepEqual(
        differentLikes.movies.map(({ likes, ...movieData }) => movieData),
        noReviews.movies.map(({ likes, ...movieData }) => movieData)
    )
    assert.deepEqual(
        withReviews.movies.map(({ reviews, ...movieData }) => movieData),
        noReviews.movies.map(({ reviews, ...movieData }) => movieData)
    )
    assert.ok(withReviews.movies.every(movie => movie.reviews.length === 5))
})

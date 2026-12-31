import { readFileSync } from 'node:fs'
import { Faker } from '@faker-js/faker'
import * as fakerLocales from '@faker-js/faker'

import {
    createRng,
    randomInt,
    randomItem
} from '../utils/random.js'

const locales = JSON.parse(
    readFileSync(
        new URL('../data/movieLocales.json', import.meta.url),
        'utf8'
    )
)

export function generateMovie({ seed, locale, page, movieIndex }) {
    const config = locales[locale]

    if (!config) {
        throw new Error(`Unsupported locale: ${locale}`)
    }

    const rng = createRng(
        seed,
        locale,
        page,
        movieIndex,
        'movie'
    )

    const faker = new Faker({
        locale: config.fakerLocales.map(
            name => fakerLocales[name]
        )
    })

    faker.seed([
        randomInt(rng, 0, 0xffffffff),
        randomInt(rng, 0, 0xffffffff)
    ])

    const pattern = randomItem(rng, config.titlePatterns)
    const word = randomItem(rng, config.titleWords)

    const title = pattern.replace('{word}', word)

    const genre = randomItem(rng, config.genres)
    const year = randomInt(rng, 1980, 2026)

    const actorCount = randomInt(rng, 2, 4)

    const actors = Array.from(
        { length: actorCount },
        () => faker.person.fullName()
    )

    return {
        index: movieIndex,
        title,
        actors,
        year,
        genre
    }
}
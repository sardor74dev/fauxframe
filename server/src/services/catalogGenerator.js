import { generateMovie } from './movieGenerator.js'
import { generateEngagement } from './engagementGenerator.js'
import { generateTrailer } from './trailerGenerator.js'

export const PAGE_SIZE = 20

export function generateCatalog({
    seed,
    locale,
    page,
    likesAverage,
    reviewsAverage
}) {
    const offset = (page - 1) * PAGE_SIZE

    const movies = Array.from(
        { length: PAGE_SIZE },
        (_, index) => {
            const movieIndex = offset + index + 1

            const params = {
                seed,
                locale,
                page,
                movieIndex
            }

            const movie = generateMovie(params)

            const engagement = generateEngagement({
                ...params,
                likesAverage,
                reviewsAverage
            })

            const trailer = generateTrailer({
                ...params,
                title: movie.title
            })

            return {
                ...movie,
                ...engagement,
                trailer
            }
        }
    )

    return {
        seed,
        locale,
        page,
        pageSize: PAGE_SIZE,
        likesAverage,
        reviewsAverage,
        movies
    }
}
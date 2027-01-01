<script setup>
import TrailerPlayer from './TrailerPlayer.vue'

defineProps({
    movie: {
        type: Object,
        required: true
    }
})
</script>

<template>
    <div class="movie-details">
        <div class="movie-trailer">
            <TrailerPlayer :trailer="movie.trailer" />
        </div>

        <div class="movie-engagement">
            <p class="section-label">
                Audience
            </p>

            <p class="movie-likes">
                <span>Likes</span>
                <strong>{{ movie.likes }}</strong>
            </p>

            <div class="reviews-section">
                <h3>Reviews <span>{{ movie.reviews.length }}</span></h3>

                <ul
                    v-if="movie.reviews.length"
                    class="reviews-list"
                >
                    <li
                        v-for="review in movie.reviews"
                        :key="review.id"
                    >
                        {{ review.text }}
                    </li>
                </ul>

                <p v-else class="no-reviews">No reviews yet.</p>
            </div>
        </div>
    </div>
</template>

<style scoped>
.movie-details {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(220px, 0.85fr);
    gap: 30px;
    padding: 24px;
}

.movie-trailer,
.movie-engagement {
    min-width: 0;
}

.movie-engagement {
    padding: 2px 0;
}

.section-label {
    margin-bottom: 12px;
    color: var(--text-subtle);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
}

.movie-likes {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding: 12px 0;
    border-top: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
    color: var(--text-muted);
    font-size: 14px;
}

.movie-likes strong {
    color: var(--accent);
    font-family: var(--mono);
    font-size: 15px;
    font-weight: 400;
}

.reviews-section {
    padding-top: 18px;
}

.reviews-section h3 {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin: 0 0 13px;
    color: var(--text);
    font-family: var(--serif);
    font-size: 19px;
    font-weight: 400;
}

.reviews-section h3 span {
    color: var(--text-subtle);
    font-family: var(--sans);
    font-size: 11px;
}

.reviews-list {
    display: flex;
    flex-direction: column;
    gap: 0;
    padding: 0;
    list-style: none;
}

.reviews-list li {
    padding: 11px 0;
    border-top: 1px solid var(--line);
    color: var(--text-muted);
    font-size: 14px;
    line-height: 1.65;
}

.no-reviews {
    padding: 11px 0;
    border-top: 1px solid var(--line);
    color: var(--text-subtle);
    font-size: 14px;
}

@media (max-width: 768px) {
    .movie-details {
        grid-template-columns: 1fr;
        gap: 22px;
        padding: 18px;
    }

    .movie-engagement {
        padding-top: 18px;
        border-top: 1px solid var(--line);
    }
}
</style>
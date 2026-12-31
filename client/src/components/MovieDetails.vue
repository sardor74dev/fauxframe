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
            <p class="movie-likes">
                Likes: {{ movie.likes }}
            </p>

            <h3>Reviews ({{ movie.reviews.length }})</h3>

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

            <p v-else>No reviews yet.</p>
        </div>
    </div>
</template>

<style scoped>
.movie-details {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    padding: 24px;
}

.movie-trailer,
.movie-engagement {
    min-width: 0;
}

.reviews-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 0;
    list-style: none;
}

.reviews-list li {
    padding-bottom: 12px;
    border-bottom: 1px solid #8884;
}

@media (max-width: 768px) {
    .movie-details {
        grid-template-columns: 1fr;
    }
}
</style>
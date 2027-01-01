<script setup>
import { computed } from 'vue'
import { filters } from '../utils/trailerVisuals.js'

const props = defineProps({
    trailer: {
        type: Object,
        required: true
    }
})

const API_URL = import.meta.env.VITE_API_URL ||
    'http://localhost:3000'

const imageUrl = computed(() => {
    return new URL(
        props.trailer.preview.imageUrl,
        API_URL
    ).href
})

const imageFilter = computed(() => {
    return filters[props.trailer.preview.filter] || 'none'
})
</script>

<template>
    <div class="trailer-preview">
        <img
            :src="imageUrl"
            :alt="trailer.preview.text"
            :style="{
                filter: imageFilter,
                transform: `scale(${trailer.preview.zoom ?? 1})`    
            }"
            loading="lazy"
            decoding="async"
        />

        <div class="preview-overlay">
            <span class="preview-title">
                {{ trailer.preview.text }}
            </span>
        </div>
    </div>
</template>

<style scoped>
.trailer-preview {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    overflow: hidden;
    background-color: #10100f;
}

.trailer-preview img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.preview-overlay {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 18px;
    background-color: rgb(0 0 0 / 28%);
}

.preview-title {
    max-width: 90%;
    color: #f0eee8;
    font-family: var(--serif);
    font-size: clamp(17px, 2vw, 26px);
    font-weight: 400;
    letter-spacing: 0.015em;
    line-height: 1.15;
    text-align: center;
    overflow-wrap: anywhere;
}
</style>
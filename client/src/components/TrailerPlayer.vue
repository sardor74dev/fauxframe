<script setup>
import { ref, nextTick, onBeforeUnmount } from 'vue'
import gsap from 'gsap'
import { filters } from '../utils/trailerVisuals.js'
import TrailerPreview from './TrailerPreview.vue'

const props = defineProps({
    trailer: {
        type: Object,
        required: true
    }
})

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

const videoElements = []
const titleElement = ref(null)

const activeIndex = ref(0)
const activeText = ref('')
const status = ref('idle')
const progress = ref(0)
const errorMessage = ref('')

let frameId = null
let timeline = null
let disposed = false

const audioElement = ref(null)

function pauseAudio() {
    audioElement.value?.pause()
}

async function playAudio(position) {
    const audio = audioElement.value
    if (!audio) return
    try {
        if (audio.readyState < 1) {
            await waitForEvent(audio, 'loadedmetadata')
        }
        if (disposed || status.value !== 'playing') return
        audio.currentTime = position
        await audio.play()
        if (disposed || status.value !== 'playing') {
            audio.pause()
        }
    } catch (error) {
        console.warn('Audio playback failed:', error.message)
    }
}

function getVideoUrl(scene) {
    return new URL(scene.videoUrl, API_URL).href
}

function getAudioUrl() {
    return new URL(props.trailer.audioUrl, API_URL).href
}

function waitForEvent(element, event) {
    return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            cleanup()
            reject(new Error(`Video timeout: ${event}`))
        }, 15000)

        function cleanup() {
            clearTimeout(timeout)
            element.removeEventListener(event, onSuccess)
            element.removeEventListener('error', onError)
        }

        function onSuccess() {
            cleanup()
            resolve()
        }

        function onError() {
            cleanup()
            reject(new Error('Unable to load video'))
        }

        element.addEventListener(event, onSuccess)
        element.addEventListener('error', onError)
    })
}

function createTextAnimation(scene) {
    timeline?.kill()
    const initialStates = {
        fade: { opacity: 0 },
        zoom: { opacity: 0, scale: 1.4 },
        'slide-up': { opacity: 0, y: 40 },
        'letter-spacing': { opacity: 0, letterSpacing: '20px' }
    }
    timeline = gsap.timeline({ paused: true })
    timeline.set(titleElement.value, {
        opacity: 0,
        scale: 1,
        y: 0,
        letterSpacing: '4px'
    })
    timeline.fromTo(
        titleElement.value,
        initialStates[scene.animation] || initialStates.fade,
        {
            opacity: 1,
            scale: 1,
            y: 0,
            letterSpacing: '4px',
            duration: 0.8,
            ease: 'power2.out'
        },
        0
    )
    timeline.to(titleElement.value, {
        opacity: 0,
        duration: 0.3
    }, scene.duration - 0.3)
    const video = videoElements[activeIndex.value]
    const zoom = scene.zoom || {
        from: 1,
        to: 1
    }

    const transitionIn = scene.transitionIn || 'fade'
    const transitionOut = scene.transitionOut || 'fade'
    const transitionDuration = 0.25
    const fullFrame = 'inset(0% 0% 0% 0%)'

    timeline.set(video, {
        opacity: 1,
        scale: zoom.from,
        clipPath: fullFrame,
        transformOrigin: 'center center'
    }, 0)

    timeline.to(video, {
        scale: zoom.to,
        duration: scene.duration,
        ease: 'none'
    }, 0)

    if (transitionIn === 'fade') {
        timeline.fromTo(
            video,
            { opacity: 0 },
            {
                opacity: 1,
                duration: transitionDuration,
                ease: 'power1.out',
                immediateRender: false
            },
            0
        )
    }

    if (transitionIn === 'wipe') {
        timeline.fromTo(
            video,
            {
                clipPath: 'inset(0% 100% 0% 0%)'
            },
            {
                clipPath: fullFrame,
                duration: transitionDuration,
                ease: 'power2.out',
                immediateRender: false
            },
            0
        )
    }

    if (transitionOut === 'fade') {
        timeline.to(video, {
            opacity: 0,
            duration: transitionDuration,
            ease: 'power1.in'
        }, scene.duration - transitionDuration)
    }

    if (transitionOut === 'wipe') {
        timeline.to(video, {
            clipPath: 'inset(0% 0% 0% 100%)',
            duration: transitionDuration,
            ease: 'power2.in'
        }, scene.duration - transitionDuration)
    }
}

async function playScene(index) {
    cancelAnimationFrame(frameId)
    
    if (disposed) return
    if (index >= props.trailer.scenes.length) {
        pauseAudio()
        status.value = 'ended'
        progress.value = 100
        return
    }
    try {
        status.value = 'loading'
        videoElements.forEach(video => video?.pause())
        activeIndex.value = index
        const scene = props.trailer.scenes[index]
        activeText.value = scene.text
        await nextTick()
        if (disposed) return
        const video = videoElements[index]
        if (video.readyState < 1) {
            await waitForEvent(video, 'loadedmetadata')
        }
        if (disposed) return
        video.playbackRate = scene.playbackRate
        if (Math.abs(video.currentTime - scene.startTime) > 0.01) {
            const seekPromise = waitForEvent(video, 'seeked')
            video.currentTime = scene.startTime
            await seekPromise
        }
        if (disposed) return
        createTextAnimation(scene)
        await video.play()
        if (disposed) {
            video.pause()
            return
        }
        status.value = 'playing'
        if (index === 0) {
            playAudio(0)
        }
        updatePlayback()
    } catch (error) {
        if (!disposed) {
            status.value = 'error'
            errorMessage.value = error.message
            pauseAudio()
        }
    }
}

function updatePlayback() {
    if (status.value !== 'playing') return
    const scene = props.trailer.scenes[activeIndex.value]
    const video = videoElements[activeIndex.value]
    const elapsed = Math.max(
        0,
        (video.currentTime - scene.startTime) / scene.playbackRate
    )
    const audio = audioElement.value
    const expectedAudioTime = scene.startAt + elapsed
    if (
        audio &&
        !audio.paused &&
        audio.readyState >= 1 &&
        Math.abs(audio.currentTime - expectedAudioTime) > 0.25
    ) {
        audio.currentTime = expectedAudioTime
    }
    timeline?.time(Math.min(elapsed, scene.duration))
    progress.value = Math.min(
        100,
        ((scene.startAt + elapsed) / props.trailer.duration) * 100
    )
    if (elapsed >= scene.duration || video.ended) {
        video.pause()
        playScene(activeIndex.value + 1)
        return
    }
    frameId = requestAnimationFrame(updatePlayback)
}

async function togglePlayback() {
    const video = videoElements[activeIndex.value]
    if (status.value === 'playing') {
        video.pause()
        pauseAudio()
        cancelAnimationFrame(frameId)
        status.value = 'paused'
        return
    }
    if (status.value === 'paused') {
        try {
            await video.play()
            if (disposed) return
            status.value = 'playing'
            const scene = props.trailer.scenes[activeIndex.value]
            const position = scene.startAt + (video.currentTime - scene.startTime) / scene.playbackRate
            playAudio(position)
            updatePlayback()
        } catch (error) {
            status.value = 'error'
            errorMessage.value = error.message
        }
        return
    }
    progress.value = 0
    errorMessage.value = ''
    playScene(0)
}

onBeforeUnmount(() => {
    disposed = true
    cancelAnimationFrame(frameId)
    timeline?.kill()
    pauseAudio()
    videoElements.forEach(video => video?.pause())
})
</script>

<template>
    <div class="trailer-player">
        <div class="trailer-screen">
            <video
                v-for="(scene, index) in trailer.scenes"
                :key="scene.id"
                :ref="el => videoElements[index] = el"
                v-show="activeIndex === index"
                :src="getVideoUrl(scene)"
                :style="{ filter: filters[scene.filter] }"
                preload="auto"
                muted
                playsinline
            />
            <audio
                v-if="trailer.audioUrl"
                ref="audioElement"
                :src="getAudioUrl()"
                preload="auto"
            />
            <div class="trailer-overlay">
                <h2 ref="titleElement">
                    {{ activeText }}
                </h2>
            </div>
            <button
                v-if="status === 'idle'"
                type="button"
                class="preview-trigger"
                aria-label="Play trailer"
                @click="togglePlayback"
            >
                <TrailerPreview :trailer="trailer" />

                <span class="preview-play-icon">
                    ▶
                </span>
            </button>
        </div>
        <div class="progress-track">
            <div
                class="progress-bar"
                :style="{ width: `${progress}%` }"
            />
        </div>
        <div class="player-controls">
            <button
                @click="togglePlayback"
                :disabled="status === 'loading'"
            >
                {{
                    status === 'playing' ? 'Pause' :
                    status === 'paused' ? 'Resume' :
                    status === 'loading' ? 'Loading...' :
                    status === 'ended' ? 'Replay' :
                    'Play Trailer'
                }}
            </button>
            <span>
                {{ Math.floor(progress / 100 * trailer.duration) }}
                / {{ trailer.duration }} sec
            </span>
        </div>
        <p v-if="errorMessage" class="error">
            {{ errorMessage }}
        </p>
    </div>
</template>

<style scoped>
.trailer-screen {
    position: relative;
}

.preview-trigger {
    position: absolute;
    inset: 0;
    z-index: 2;
    padding: 0;
    border: none;
    background: #111;
    cursor: pointer;
}

.preview-trigger :deep(.trailer-preview) {
    height: 100%;
}

.preview-play-icon {
    position: absolute;
    left: 50%;
    top: 75%;
    transform: translate(-50%, -50%);
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: rgb(0 0 0 / 70%);
    color: white;
    font-size: 18px;
}

.trailer-player {
    width: 100%;
    max-width: 800px;
}

.trailer-screen {
    position: relative;
    aspect-ratio: 16 / 9;
    overflow: hidden;
    background: #000;
}

video {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.trailer-overlay {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    pointer-events: none;
    background: rgba(0, 0, 0, 0.18);
}

h2 {
    color: white;
    text-align: center;
    font-size: clamp(18px, 4vw, 38px);
    font-weight: 800;
    letter-spacing: 4px;
    text-shadow: 0 2px 15px #000;
}

.progress-track {
    height: 4px;
    background: #333;
}

.progress-bar {
    height: 100%;
    background: #e5e5e5;
}

.player-controls {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 0;
}

.error {
    color: #ef4444;
}
</style>
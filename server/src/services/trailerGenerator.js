import { readFileSync } from 'node:fs'

import {
    createRng,
    randomInt,
    randomItem
} from '../utils/random.js'

const media = JSON.parse(
    readFileSync(
        new URL('../data/mediaManifest.json', import.meta.url),
        'utf8'
    )
)

const animations = [
    'fade',
    'zoom',
    'slide-up',
    'letter-spacing'
]

const filters = [
    'none',
    'cold',
    'warm',
    'monochrome',
    'dramatic'
]

const speeds = [0.85, 1, 1.15]

const texts = {
    en_US: {
        intros: [
            'COMING SOON',
            'THIS FALL',
            'THIS SUMMER',
            'THIS WINTER'
        ],
        hooks: [
            'NOTHING IS AS IT SEEMS',
            'BEYOND THE UNKNOWN',
            'EVERYTHING WILL CHANGE',
            'THERE IS NO WAY BACK'
        ]
    },
    de_DE: {
        intros: [
            'DEMNÄCHST',
            'DIESEN HERBST',
            'DIESEN SOMMER',
            'DIESEN WINTER'
        ],
        hooks: [
            'NICHTS IST, WIE ES SCHEINT',
            'JENSEITS DES UNBEKANNTEN',
            'ALLES WIRD SICH ÄNDERN',
            'ES GIBT KEIN ZURÜCK'
        ]
    }
}

export function generateTrailer({
    seed,
    locale,
    page = 1,
    movieIndex,
    title
}) {
    if (media.length < 3) {
        throw new Error('At least 3 video clips are required')
    }

    const rng = createRng(
        seed,
        locale,
        page,
        movieIndex,
        'trailer'
    )

    const pool = [...media]

    const selectedClips = Array.from({ length: 3 }, () => {
        const index = randomInt(rng, 0, pool.length - 1)

        return pool.splice(index, 1)[0]
    })

    const dictionary = texts[locale] || texts.en_US

    const sceneTexts = [
        randomItem(rng, dictionary.intros),
        randomItem(rng, dictionary.hooks),
        title.toUpperCase()
    ]

    const scenes = selectedClips.map((clip, index) => {
        const duration = 3
        const playbackRate = randomItem(rng, speeds)

        const maxStart = Math.max(
            0,
            clip.duration - duration * playbackRate
        )

        const startTime = randomInt(
            rng,
            0,
            Math.floor(maxStart * 100)
        ) / 100

        return {
            id: index + 1,
            clipId: clip.id,
            videoUrl: clip.path,
            startTime,
            startAt: index * duration,
            duration,
            playbackRate,
            text: sceneTexts[index],
            animation: randomItem(rng, animations),
            filter: randomItem(rng, filters)
        }
    })

    const effectsRng = createRng(
        seed,
        locale,
        page,
        movieIndex,
        'trailer-effects'
    )

    const transitions = [
        'fade',
        'cut',
        'wipe'
    ]

    const zoomModes = [
        { from: 1, to: 1 },
        { from: 1, to: 1.15 },
        { from: 1.15, to: 1 },
        { from: 1.05, to: 1.2 }
    ]

    const boundaries = [
        'fade',
        ...Array.from(
            { length: scenes.length - 1 },
            () => randomItem(effectsRng, transitions)
        ),
        'fade'
    ]

    scenes.forEach((scene, index) => {
        scene.transitionIn = boundaries[index]
        scene.transitionOut = boundaries[index + 1]

        scene.zoom = {
            ...randomItem(effectsRng, zoomModes)
        }
    })

    const titleScene = scenes[scenes.length - 1]

    const previewSecond = Math.round(
        titleScene.startTime +
        titleScene.duration * titleScene.playbackRate / 2
    )

    const previewProgress = Math.max(
        0,
        Math.min(
            1,
            (previewSecond - titleScene.startTime) /
            (titleScene.duration * titleScene.playbackRate)
        )
    )

    const previewZoom =
        titleScene.zoom.from +
        (titleScene.zoom.to - titleScene.zoom.from) * previewProgress

    const preview = {
        imageUrl:
            `/media/previews/clip-${titleScene.clipId}-${previewSecond}.jpg`,
        text: titleScene.text,
        filter: titleScene.filter,
        zoom: previewZoom
    }

    const audioRng = createRng(
        seed,
        locale,
        page,
        movieIndex,
        'trailer-audio'
    )

    const audioUrl = randomItem(audioRng, audioTracks)

    return {
        version: 1,
        duration: 9,
        audioUrl,
        preview,
        scenes,
        credits: selectedClips.map(clip => ({
            title: clip.title,
            author: clip.author,
            source: clip.source,
            license: clip.license,
            licenseUrl: clip.licenseUrl,
            modifications: clip.modifications
        }))
    }
}

const audioTracks = JSON.parse(
    readFileSync(
        new URL('../data/audioManifest.json', import.meta.url),
        'utf8'
    )
)
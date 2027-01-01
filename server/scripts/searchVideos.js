const category = process.argv[2] || 'Videos of mountains'
const jsonMode = process.argv.includes('--json')

const params = new URLSearchParams({
    action: 'query',
    generator: 'categorymembers',
    gcmtitle: `Category:${category}`,
    gcmtype: 'file',
    gcmlimit: '50',
    prop: 'imageinfo',
    iiprop: 'url|mime|size|extmetadata',
    format: 'json',
    formatversion: '2'
})

const pages = new Map()
let continuation = {}

for (let i = 0; i < 6; i++) {
    const requestParams = new URLSearchParams(params)

    for (const [key, value] of Object.entries(continuation)) {
        requestParams.set(key, value)
    }

    const response = await fetch(
        `https://commons.wikimedia.org/w/api.php?${requestParams}`,
        {
            headers: {
                'User-Agent': 'Fauxframe/0.1 (sardor777ibragimov@gmail.com)'
            }
        }
    )

    if (!response.ok) {
        throw new Error(`API error: ${response.status}`)
    }

    const data = await response.json()

    if (data.error) {
        throw new Error(`${data.error.code}: ${data.error.info}`)
    }

    for (const page of data.query?.pages || []) {
        pages.set(page.pageid, page)
    }

    if (!data.continue) break

    continuation = data.continue
}

if (!jsonMode) {
    console.log(`Fetched ${pages.size} files`)
}

const videos = [...pages.values()]
    .map(page => {
        const info = page.imageinfo?.[0]

        if (!info?.mime?.startsWith('video/')) {
            return null
        }

        return {
            id: page.pageid,
            title: page.title,
            url: info.url,
            source: info.descriptionurl,
            width: info.width,
            height: info.height,
            size: info.size,
            mime: info.mime,
            license: info.extmetadata?.LicenseShortName?.value,
            licenseUrl: info.extmetadata?.LicenseUrl?.value,
            author: info.extmetadata?.Artist?.value
        }
    })
    .filter(Boolean)
    .filter(video =>
        video.width >= 960 &&
        video.height >= 540 &&
        video.width > video.height &&
        video.size <= 100 * 1024 * 1024 &&
        ['CC0', 'CC BY 3.0', 'CC BY 4.0'].includes(video.license)
    )

if (jsonMode) {
    console.log(JSON.stringify(videos))
} else {
    console.table(
        videos.map(video => ({
            id: video.id,
            title: video.title,
            resolution: `${video.width}x${video.height}`,
            size: `${(video.size / 1024 / 1024).toFixed(2)} MB`,
            license: video.license
        }))
    )

    console.log(`Found ${videos.length} suitable videos`)
}
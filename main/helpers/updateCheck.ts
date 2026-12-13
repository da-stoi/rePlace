import { app } from 'electron'
import type { Asset, UpdateData, UpdateDetails } from '../../renderer/types'
import { store } from '../main'
import 'dotenv/config'

function platformFromAsset(asset: Asset): NodeJS.Platform | null {
  switch (asset.browser_download_url.split('.').pop()) {
    case 'dmg':
      return 'darwin'
    case 'exe':
      return 'win32'
    case 'AppImage':
    case 'deb':
      return 'linux'
    default:
      return null
  }
}

export default async function checkForAppUpdate(
  preRelease = false
): Promise<UpdateDetails | false> {
  const platform = process.platform
  const currentVersion = app.getVersion()
  const lastFetchedUpdate = store.get('latestUpdate', false) as
    UpdateDetails | false

  const lastCheck = store.get('lastUpdateCheck', 0) as number

  const now = Date.now()

  if (lastCheck && now - lastCheck < 1000 * 60 * 60) {
    // 1 hour
    if (
      lastFetchedUpdate &&
      currentVersion !== lastFetchedUpdate.id.replace('v', '')
    ) {
      if (!preRelease && lastFetchedUpdate.preRelease) {
        // If pre-release is disabled, check if the last fetched update is a pre-release
        return false
      }

      return lastFetchedUpdate
    }

    return false
  }

  // Fetch latest release from GitHub
  const updateRes = await fetch(
    'https://api.github.com/repos/da-stoi/rePlace/releases'
  )

  let updateDataArray = (await updateRes.json()) as UpdateData[]

  if (!Array.isArray(updateDataArray)) {
    console.error('Failed to fetch update data')
    return lastFetchedUpdate
  }

  // Filter out drafts
  updateDataArray = updateDataArray.filter(release => release.draft === false)

  // If pre-release is disabled, filter out pre-releases
  if (!preRelease) {
    updateDataArray = updateDataArray.filter(
      release => release.prerelease === false
    )
  }

  const updateData = updateDataArray[0]

  if (!updateData) {
    console.error('No suitable GitHub release found')
    return false
  }

  const latestVersion = updateData.tag_name.replace('v', '')

  if (currentVersion === latestVersion) {
    store.set('lastUpdateCheck', now)
    store.set('latestUpdate', false)
    return false
  }

  const assets: Asset[] = updateData.assets.flatMap(asset => {
    const assetPlatform = platformFromAsset(asset)

    if (!assetPlatform) return []

    return [{ ...asset, platform: assetPlatform }]
  })

  const updateDetails: UpdateDetails = {
    name: updateData.name,
    id: updateData.tag_name,
    preRelease: updateData.prerelease,
    publishedAt: updateData.published_at,
    body: updateData.body,
    platformAssets: assets.filter(asset => asset.platform === platform),
    otherAssets: assets.filter(asset => asset.platform !== platform)
  }

  store.set('lastUpdateCheck', now)
  store.set('latestUpdate', updateDetails)

  return updateDetails
}

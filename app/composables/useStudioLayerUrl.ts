export function useStudioLayerUrl() {
  const image = useImage()
  const { getImageSrc } = imageProvider()
  const layerUrl: StudioLayerUrl = (key, width) => {
    const path = '/images/makeups/' + key
    // Animations are served as they are: converting one can leave its first picture.
    if (key.endsWith('.webp')) return getImageSrc('static', path)
    return image(getImageSrc('static', path + '.png'), {
      format: 'webp',
      quality: 80,
      width,
    })
  }
  return layerUrl
}

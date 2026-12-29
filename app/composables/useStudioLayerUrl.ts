export function useStudioLayerUrl() {
  const image = useImage()
  const { getImageSrc } = imageProvider()
  const layerUrl: StudioLayerUrl = (key, width) =>
    image(getImageSrc('static', '/images/makeups/' + key + '.png'), {
      format: 'webp',
      quality: 80,
      width,
    })
  return layerUrl
}

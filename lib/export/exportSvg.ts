export function exportSvg(svgElement: SVGSVGElement, filename = 'diagram.svg') {
  const serializer = new XMLSerializer()
  const source = serializer.serializeToString(svgElement)
  const blob = new Blob([source], { type: 'image/svg+xml' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export async function exportPng(svgElement: SVGSVGElement, filename = 'diagram.png', scale = 2) {
  const serializer = new XMLSerializer()
  const source = serializer.serializeToString(svgElement)
  const blob = new Blob([source], { type: 'image/svg+xml' })
  const url = URL.createObjectURL(blob)

  const img = new Image()
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = reject
    img.src = url
  })

  const padding = 250
  const w = (svgElement.viewBox.baseVal.width || svgElement.clientWidth || 800) + padding * 2
  const h = (svgElement.viewBox.baseVal.height || svgElement.clientHeight || 600) + padding * 2

  const canvas = document.createElement('canvas')
  canvas.width = w * scale
  canvas.height = h * scale
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(img, padding, padding)

  URL.revokeObjectURL(url)

  canvas.toBlob(b => {
    if (!b) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(b)
    a.download = filename
    a.click()
  }, 'image/png')
}

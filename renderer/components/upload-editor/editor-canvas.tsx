import React from 'react'
import NextImage from 'next/image'
import { AspectRatio } from '../ui/aspect-ratio'
import { editorWidth, editorHeight } from './constants'
import type { EditorCanvasProps } from './types'

export const EditorCanvas: React.FC<EditorCanvasProps> = ({
  image,
  isDragging,
  isSnapping,
  editorRef,
  imageRef,
  onMouseDown,
  onMouseMove,
  onMouseUp,
  onMouseLeave,
  onWheel,
  backgroundColor
}) => {
  const [editorSize, setEditorSize] = React.useState({
    width: 0,
    height: 0
  })

  React.useLayoutEffect(() => {
    const editor = editorRef.current

    if (!editor) return

    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return

      setEditorSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height
      })
    })

    observer.observe(editor)

    return () => observer.disconnect()
  }, [editorRef])

  const { width, height } = editorSize

  const hasEditorSize = width > 0 && height > 0

  const imagePosition = {
    x: (image.position.x * width) / editorWidth,
    y: (image.position.y * height) / editorHeight
  }

  const imageSize = {
    width: (image.naturalWidth * width) / editorWidth,
    height: (image.naturalHeight * height) / editorHeight
  }

  return (
    <div className="flex flex-1 flex-col items-center">
      <AspectRatio
        ratio={editorWidth / editorHeight}
        className="relative mx-auto h-auto max-h-[calc(100vh_-_10rem)] w-full max-w-[calc((100vh_-_10rem)_*_0.75)] flex-1 overflow-hidden rounded border bg-white duration-200"
        style={{ backgroundColor }}>
        <div
          ref={editorRef}
          className="relative h-full w-full"
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseLeave}
          onWheel={onWheel}>
          {image.url && (
            <div
              className="absolute top-0 left-0 h-full w-full transform-gpu"
              style={{
                transform: `translate(${imagePosition.x}px, ${imagePosition.y}px)`,
                transformOrigin: 'top left',
                cursor: isDragging ? 'grabbing' : 'grab'
              }}>
              <NextImage
                ref={imageRef}
                width={editorWidth}
                height={editorHeight}
                src={image.url}
                alt="Uploaded"
                className="max-w-none"
                draggable={false}
                style={{
                  transform: `scale(${image.scale})`,
                  transformOrigin: 'top left',
                  filter: `brightness(${image.brightness}%) contrast(${image.contrast}%)`,
                  opacity: image.opacity / 100,
                  width: hasEditorSize ? `${imageSize.width}px` : 0,
                  height: hasEditorSize ? `${imageSize.height}px` : 0
                }}
              />
            </div>
          )}

          {/* Snap guides */}
          {isSnapping.horizontal && (
            <div className="pointer-events-none absolute top-0 bottom-0 left-1/2 border-l border-dashed border-blue-500" />
          )}

          {isSnapping.vertical && (
            <div className="pointer-events-none absolute top-1/2 right-0 left-0 border-t border-dashed border-blue-500" />
          )}

          {/* Edge snap guides */}
          {isSnapping.edges.includes('left') && (
            <div className="pointer-events-none absolute top-0 bottom-0 left-0 border-l-2 border-dashed border-blue-500" />
          )}

          {isSnapping.edges.includes('right') && (
            <div className="pointer-events-none absolute top-0 right-0 bottom-0 border-r-2 border-dashed border-blue-500" />
          )}

          {isSnapping.edges.includes('top') && (
            <div className="pointer-events-none absolute top-0 right-0 left-0 border-t-2 border-dashed border-blue-500" />
          )}

          {isSnapping.edges.includes('bottom') && (
            <div className="pointer-events-none absolute right-0 bottom-0 left-0 border-b-2 border-dashed border-blue-500" />
          )}
        </div>
      </AspectRatio>
    </div>
  )
}

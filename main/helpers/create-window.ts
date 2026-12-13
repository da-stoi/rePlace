import type { BrowserWindowConstructorOptions, Rectangle } from 'electron'
import { screen, BrowserWindow } from 'electron'
import Store from 'electron-store'
import type { WindowState } from '../../renderer/types'

export const createWindow = (
  windowName: string,
  options: BrowserWindowConstructorOptions
): BrowserWindow => {
  const key = 'window-state'
  const name = `window-state-${windowName}`
  const store = new Store<Rectangle>({ name })

  const defaultSize = {
    width: options.width ?? 800,
    height: options.height ?? 600
  }

  const restore = (): WindowState => ({
    ...defaultSize,
    x: 0,
    y: 0,
    ...store.get(key, defaultSize)
  })

  const getCurrentPosition = (): WindowState => {
    const [x, y] = win.getPosition()
    const [width, height] = win.getSize()

    return {
      x: x ?? 0,
      y: y ?? 0,
      width: width ?? defaultSize.width,
      height: height ?? defaultSize.height
    }
  }

  const windowWithinBounds = (
    windowState: WindowState,
    bounds: Rectangle
  ): boolean => {
    return (
      windowState.x >= bounds.x &&
      windowState.y >= bounds.y &&
      windowState.x + windowState.width <= bounds.x + bounds.width &&
      windowState.y + windowState.height <= bounds.y + bounds.height
    )
  }

  const resetToDefaults = (): WindowState => {
    const bounds = screen.getPrimaryDisplay().bounds

    return {
      ...defaultSize,
      x: bounds.x + (bounds.width - defaultSize.width) / 2,
      y: bounds.y + (bounds.height - defaultSize.height) / 2
    }
  }

  const ensureVisibleOnSomeDisplay = (
    windowState: WindowState
  ): WindowState => {
    const visible = screen.getAllDisplays().some(display => {
      return windowWithinBounds(windowState, display.bounds)
    })

    return visible ? windowState : resetToDefaults()
  }

  const state = ensureVisibleOnSomeDisplay(restore())

  const win = new BrowserWindow({
    ...state,
    ...options,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      ...options.webPreferences
    }
  })

  const saveState = () => {
    if (!win.isMinimized() && !win.isMaximized()) {
      Object.assign(state, getCurrentPosition())
    }

    store.set(key, state)
  }

  win.on('close', saveState)

  return win
}

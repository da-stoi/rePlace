'use client'

import React from 'react'
import {
  CheckCircle,
  ChevronsLeftRightEllipsis,
  FolderInput,
  Loader2,
  Upload,
  X,
  XCircle
} from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import PageLoader from '@/components/page-load'
import MultiStepIndicator from '@/components/connection/multi-step-indicator'
import { SelectImage } from '@/components/connection/select-screen'
import { ScreenPreviewGridItem } from '@/components/screen/screen-preview-grid-item'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip'
import type {
  DeviceInfo,
  ScreenInfo,
  DeviceType,
  DeviceMethod,
  Connection as ConnectionType
} from '@/types'

type ConnectedDeviceInfo = DeviceInfo & {
  connection: ConnectionType
}

function ConnectingModal({
  connected,
  connectionFailed,
  retry,
  back
}: {
  connected: boolean
  connectionFailed: boolean
  retry: () => void
  back: () => void
}) {
  return (
    <Dialog open={!connected || connectionFailed}>
      <DialogContent className="flex flex-col items-center p-10">
        {connectionFailed ? (
          <>
            <DialogTitle className="flex flex-row gap-2 text-3xl font-bold">
              <XCircle className="m-auto size-8" />
              Connection Failed
            </DialogTitle>
            <p className="text-center text-lg">
              Failed to connect to your device. Please check that your device is
              on and not on the sleep screen and that your device IP address has
              not changed.
            </p>
            <div className="mt-6 flex w-full flex-row gap-3">
              <Button
                variant="outline"
                size="lg"
                className="w-full"
                onClick={back}>
                Back
              </Button>
              <Button
                variant="default"
                size="lg"
                className="text-background w-full"
                onClick={retry}>
                Retry
              </Button>
            </div>
          </>
        ) : (
          <>
            <DialogTitle className="flex flex-row gap-2 text-3xl font-bold">
              <ChevronsLeftRightEllipsis className="m-auto size-8" />
              Connecting
            </DialogTitle>
            <div className="flex items-center justify-center">
              <Loader2 className="size-12 animate-spin" />
            </div>
            <Button
              variant="outline"
              size="lg"
              className="mt-6 w-full"
              onClick={back}>
              Cancel
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default function Connection() {
  const router = useRouter()
  const searchParams = useSearchParams()

  // Derive device information from the URL instead of duplicating it in state.
  const deviceInfo = React.useMemo<ConnectedDeviceInfo | null>(() => {
    const host = searchParams.get('host')
    const portParam = searchParams.get('port')
    const port = portParam ? Number.parseInt(portParam, 10) : NaN
    const username = searchParams.get('username')
    const password = searchParams.get('password')

    if (!host || !username || !password || !Number.isInteger(port)) {
      return null
    }

    return {
      connection: {
        host,
        port,
        username,
        password
      },
      displayName: searchParams.get('displayName') ?? undefined,
      type: searchParams.get('type') as DeviceType,
      method: searchParams.get('method') as DeviceMethod
    }
  }, [searchParams])

  // Connection and screen state.
  const [connectionFailed, setConnectionFailed] = React.useState(false)
  const [lastHeartbeat, setLastHeartbeat] = React.useState(0)
  const [retryCount, setRetryCount] = React.useState(0)
  const [connected, setConnected] = React.useState(false)
  const [savedScreens, setSavedScreens] = React.useState<ScreenInfo[]>([])
  const [remoteScreens, setRemoteScreens] = React.useState<ScreenInfo[]>([])
  const [selectedSavedScreen, setSelectedSavedScreen] =
    React.useState<ScreenInfo | null>(null)
  const [selectedRemoteScreen, setSelectedRemoteScreen] =
    React.useState<ScreenInfo | null>(null)

  // Modal and workflow state.
  const [showUploadModal, setShowUploadModal] = React.useState(false)
  const [currentStep, setCurrentStep] = React.useState(0)
  const [successModalOpen, setSuccessModalOpen] = React.useState(false)

  // Refs allow interval callbacks to access the latest connection state.
  const heartbeatIntervalRef = React.useRef<ReturnType<
    typeof setInterval
  > | null>(null)
  const connectionFailedRef = React.useRef(connectionFailed)
  const retryCountRef = React.useRef(retryCount)
  const connectedRef = React.useRef(connected)
  const lastHeartbeatRef = React.useRef(lastHeartbeat)

  // Keep refs synchronized with the latest React state.
  React.useEffect(() => {
    connectionFailedRef.current = connectionFailed
    retryCountRef.current = retryCount
    connectedRef.current = connected
    lastHeartbeatRef.current = lastHeartbeat
  }, [lastHeartbeat, connected, retryCount, connectionFailed])

  // Retrieve remote screens from the connected device.
  const getFiles = React.useCallback(() => {
    if (!deviceInfo) return

    window.ipc.getFiles(deviceInfo.connection)
  }, [deviceInfo])

  // Check whether the device is still connected and handle retries.
  const checkConnection = React.useCallback(() => {
    if (connectionFailedRef.current) return

    if (connectedRef.current && Date.now() - lastHeartbeatRef.current > 10000) {
      setConnected(false)
      return
    }

    if (!connectedRef.current && retryCountRef.current >= 3) {
      setConnectionFailed(true)
      return
    }

    if (!connectedRef.current) {
      setRetryCount(retryCountRef.current + 1)
    }

    window.ipc.checkDevice()
  }, [])

  // Initiate a connection to the device.
  const connectDevice = React.useCallback(() => {
    if (!deviceInfo) return

    window.ipc.connectDevice(deviceInfo.connection)
  }, [deviceInfo])

  // Disconnect and return to the main page.
  const disconnectDevice = React.useCallback(() => {
    window.ipc?.disconnectDevice()
    router.push('/main')
  }, [router])

  // Redirect if the URL does not contain valid connection parameters.
  React.useEffect(() => {
    if (!deviceInfo) {
      router.push('/main')
    }
  }, [deviceInfo, router])

  // Initialize IPC listeners and retrieve saved screens.
  React.useEffect(() => {
    if (!deviceInfo) return

    const unsubscribeScreens = window.ipc.on(
      'get-screens-res',
      (result: ScreenInfo[] | { error: string }) => {
        if (!Array.isArray(result)) {
          console.error('Failed to retrieve saved screens:', result.error)
          setSavedScreens([])
          return
        }

        setSavedScreens(result)
      }
    )

    const unsubscribeConnect = window.ipc.on(
      'connect-device-res',
      (res: { connected: boolean }) => {
        setConnected(res.connected)
        setRetryCount(0)
        setLastHeartbeat(Date.now())

        if (res.connected) {
          setConnectionFailed(false)
          getFiles()
        } else {
          setConnectionFailed(true)
        }
      }
    )

    const unsubscribeCheck = window.ipc.on(
      'check-device-res',
      (res: { connected: boolean }) => {
        setLastHeartbeat(Date.now())

        if (res.connected !== connectedRef.current) {
          if (res.connected) {
            setRetryCount(0)
          }

          setConnected(res.connected)
        }
      }
    )

    const unsubscribeFiles = window.ipc.on(
      'get-files-res',
      (result: ScreenInfo[] | { error: string }) => {
        if (!Array.isArray(result)) {
          console.error('Failed to retrieve remote screens:', result.error)
          setRemoteScreens([])
          return
        }

        setRemoteScreens(result)
      }
    )

    // Request data only after registering listeners.
    window.ipc.getScreens()

    return () => {
      unsubscribeScreens()
      unsubscribeConnect()
      unsubscribeCheck()
      unsubscribeFiles()
    }
  }, [deviceInfo, getFiles])

  // Start the heartbeat only after the device is connected.
  React.useEffect(() => {
    if (!deviceInfo || !connected || connectionFailed) return

    heartbeatIntervalRef.current = setInterval(checkConnection, 5000)

    return () => {
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current)
        heartbeatIntervalRef.current = null
      }
    }
  }, [deviceInfo, connected, connectionFailed, checkConnection])

  // Ensure the heartbeat is stopped when the connection fails.
  React.useEffect(() => {
    if (connectionFailed && heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current)
      heartbeatIntervalRef.current = null
    }
  }, [connectionFailed])

  // Connect whenever valid device information becomes available.
  React.useEffect(() => {
    connectDevice()
  }, [connectDevice])

  // Upload the selected saved screen to the remote device.
  const uploadScreen = () => {
    if (!deviceInfo || !selectedSavedScreen || !selectedRemoteScreen) {
      return
    }

    const screenName = selectedRemoteScreen.name

    if (!screenName) return

    window.ipc.uploadFile({
      connection: deviceInfo.connection,
      screen: screenName.replace(/\.png$/, ''),
      file: selectedSavedScreen.dataUrl
    })

    setShowUploadModal(false)
    setSuccessModalOpen(true)
    setCurrentStep(0)
  }

  if (!deviceInfo) {
    return <PageLoader />
  }

  return (
    <div className="mt-20">
      <div className="fixed top-0 right-0 mr-10 flex w-max flex-row pt-20 pl-10">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="icon"
                variant="destructive"
                onClick={disconnectDevice}>
                <X />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Disconnect</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <div className="fixed right-0 bottom-0 mr-5 flex w-max flex-row pb-5">
        <Button
          variant="outline"
          className="cursor-default">
          <div
            className={cn(
              'm-auto size-2.5 rounded-full',
              connected
                ? 'bg-green-700 dark:bg-green-600'
                : 'bg-amber-700 dark:bg-amber-600'
            )}
          />
          <h3 className="text-foreground m-auto">
            {deviceInfo.displayName || 'reMarkable'}
          </h3>
        </Button>
      </div>

      <div className="w-content fixed left-1/2 z-10 mb-10 -translate-x-1/2">
        <div
          className={cn(
            'bg-card flex flex-col items-center gap-3 rounded-xl px-5',
            currentStep > 0 ? 'pt-3 pb-2' : 'pt-6 pb-4'
          )}>
          <div className="flex flex-row items-center gap-2">
            <MultiStepIndicator
              showStepNumbers
              className="w-[calc(100vw_-_15rem)]"
              totalSteps={3}
              currentStep={currentStep + 1}
              endpointSize="large"
            />
            {currentStep > 0 && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setCurrentStep(prev => prev - 1)}>
                Back
              </Button>
            )}
          </div>
          <div>
            <h1 className="mb-0 text-center text-xl font-bold">
              {currentStep === 0
                ? 'Select a screen to rePlace'
                : currentStep === 1
                  ? 'Select a new screen'
                  : 'Upload screen'}
            </h1>
            <p className="text-muted-foreground mt-0 text-center text-sm">
              {currentStep === 0
                ? 'Select a screen from your device to replace.'
                : currentStep === 1
                  ? 'Select a new screen from your collection to replace the screen your just selected.'
                  : 'Upload the new screen to your device'}
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto w-[calc(100vw_-_15rem)] pt-32">
        {/* Step 1: Select the screen currently on the device. */}
        {currentStep === 0 && (
          <SelectImage
            currentScreens={remoteScreens}
            selectedScreen={selectedRemoteScreen ?? undefined}
            selectScreen={remoteScreen => {
              setSelectedRemoteScreen(remoteScreen)
              setCurrentStep(prev => prev + 1)
            }}
          />
        )}

        {/* Step 2: Select the replacement screen. */}
        {currentStep === 1 && (
          <SelectImage
            currentScreens={savedScreens}
            selectedScreen={selectedSavedScreen ?? undefined}
            selectScreen={savedScreen => {
              setSelectedSavedScreen(savedScreen)
              setCurrentStep(prev => prev + 1)
            }}
          />
        )}

        {/* Step 3: Review and upload the replacement screen. */}
        {currentStep === 2 && selectedRemoteScreen && selectedSavedScreen && (
          <div>
            <div className="mx-auto flex flex-row items-center justify-center">
              <div>
                <h1 className="text-center text-2xl">Current Screen</h1>
                <ScreenPreviewGridItem
                  screen={selectedRemoteScreen}
                  className="m-2 max-w-64"
                />
              </div>
              <div>
                <h1 className="text-center text-2xl">New Screen</h1>
                <ScreenPreviewGridItem
                  screen={selectedSavedScreen}
                  className="m-2 max-w-64"
                />
              </div>
            </div>

            <Button
              className="text-background fixed bottom-5 left-1/2 -translate-x-1/2"
              disabled={!connected || connectionFailed}
              onClick={() => setShowUploadModal(true)}>
              <FolderInput /> Update Screen
            </Button>
          </div>
        )}
      </div>

      {/* Confirm upload modal. */}
      <Dialog
        open={showUploadModal}
        onOpenChange={setShowUploadModal}>
        <DialogContent className="flex flex-col items-center p-10">
          <DialogTitle className="flex flex-row gap-2 text-3xl font-bold">
            <Upload className="m-auto size-8" />
            Update Screen
          </DialogTitle>
          <p className="text-center text-lg">
            Are you sure you want to upload a screen to your device? This will
            overwrite the current screen on your device. Make sure to back up
            your current screen if you want to keep it.
          </p>
          <div className="mt-6 flex w-full flex-row gap-3">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => setShowUploadModal(false)}>
              Cancel
            </Button>
            <Button
              className="w-full"
              onClick={uploadScreen}>
              Update Screen
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Success modal. */}
      <Dialog
        open={successModalOpen}
        onOpenChange={open => {
          setSuccessModalOpen(open)

          if (open) {
            setTimeout(() => {
              setSuccessModalOpen(false)
              disconnectDevice()
            }, 2000)
          }
        }}>
        <DialogContent className="flex flex-col items-center p-10">
          <DialogTitle className="flex flex-row gap-2 text-3xl font-bold">
            <CheckCircle className="m-auto size-8" />
            Screen Updated
          </DialogTitle>
          <p className="text-center text-lg">Screen updated successfully!</p>
          <div className="mt-6 flex w-full flex-row gap-3">
            <Button
              variant="outline"
              className="w-full"
              onClick={disconnectDevice}>
              Disconnect
            </Button>
            <Button
              className="w-full"
              onClick={() => setSuccessModalOpen(false)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Connecting modal. */}
      <ConnectingModal
        connected={connected}
        connectionFailed={connectionFailed}
        retry={() => {
          setConnectionFailed(false)
          setRetryCount(0)
          connectDevice()
        }}
        back={disconnectDevice}
      />
    </div>
  )
}

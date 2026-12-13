import React from 'react'
import type { DeviceInfo, UserSettings, HostStatus } from '../../types'
import NewDevice from './new-device'
import DeviceList from './device-list'

export default function DeviceManager({
  setHideHeader
}: {
  setHideHeader: (hideHeader: boolean) => void
}) {
  const [devices, setDevices] = React.useState<DeviceInfo[]>([])
  const [aliveHosts, setAliveHosts] = React.useState<string[]>([])
  const [addDevice, setAddDevice] = React.useState(false)
  const [userSettings, setUserSettings] = React.useState<UserSettings | null>(
    null
  )
  const [editingDevice, setEditingDevice] = React.useState<DeviceInfo>(
    {} as DeviceInfo
  )

  const devicesRef = React.useRef(devices)

  const getDevices = React.useCallback(() => {
    window.ipc.getDevices()
  }, [])

  // Keep the latest devices available to the interval callback.
  React.useEffect(() => {
    devicesRef.current = devices
  }, [devices])

  // Synchronize the header visibility and ping devices when relevant state changes.
  React.useEffect(() => {
    setHideHeader(addDevice || devices.length <= 0)
    window.ipc.pingDevices(devices)
  }, [addDevice, devices, setHideHeader])

  // Initialize IPC listeners and device polling.
  React.useEffect(() => {
    window.ipc.getUserSettings()
    getDevices()

    const handleUserSettings = (settings: UserSettings) => {
      setUserSettings(settings)
    }

    const handleDevices = (devices: DeviceInfo[]) => {
      setDevices(devices)
    }

    const handlePingDevices = (hosts: HostStatus[]) => {
      setAliveHosts(hosts.filter(host => host.alive).map(host => host.id))
    }

    window.ipc.on('get-user-settings-res', handleUserSettings)
    window.ipc.on('get-devices-res', handleDevices)
    window.ipc.on('ping-devices-res', handlePingDevices)

    const interval = setInterval(() => {
      window.ipc.pingDevices(devicesRef.current)
    }, 5000)

    return () => {
      clearInterval(interval)
      // Remove listeners here if your IPC API supports listener removal.
    }
  }, [getDevices])

  const handleDeviceAddOrEdit = (existingDeviceInfo: DeviceInfo) => {
    setEditingDevice(existingDeviceInfo)
    setAddDevice(true)
  }

  if (addDevice || devices.length <= 0) {
    return (
      <NewDevice
        editingDevice={addDevice ? editingDevice : {}}
        getDevices={getDevices}
        existingDevices={devices.length > 0}
        developerMode={userSettings?.developerMode ?? false}
        setAddDevice={setAddDevice}
      />
    )
  }

  return (
    <DeviceList
      getDevices={getDevices}
      handleAddOrEditDevice={handleDeviceAddOrEdit}
      devices={devices}
      aliveHosts={aliveHosts}
      setAddDevice={setAddDevice}
    />
  )
}

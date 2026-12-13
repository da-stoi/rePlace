'use client'

import React from 'react'
import type { UpdateDetails, UserSettings } from '@/types'
import { useTheme } from 'next-themes'
import notify from '@/lib/notify'
import { motion, type Transition } from 'motion/react'
import { useRouter } from 'next/navigation'

export default function StartupAnimation() {
  const { setTheme } = useTheme()

  const router = useRouter()

  const [open, setOpen] = React.useState<boolean>(false)
  const [animationComplete, setAnimationComplete] =
    React.useState<boolean>(false)
  const [fadeInComplete, setFadeInComplete] = React.useState<boolean>(false)

  const block = React.useRef<HTMLDivElement>(null) // Block element
  const reText = React.useRef<HTMLHeadingElement>(null) // r/re text
  const placeText = React.useRef<HTMLHeadingElement>(null) // P/Place text

  // Spring animation properties
  const springProps: Transition = {
    type: 'spring',
    stiffness: 200,
    damping: 20
  }

  // Change text on open
  React.useEffect(() => {
    if (reText.current) {
      reText.current.textContent = open ? 're' : 'r'
    }

    if (placeText.current) {
      placeText.current.textContent = open ? 'Place' : 'P'
    }
  }, [open])

  // Get user settings and check for updates, then animate
  React.useEffect(() => {
    let unsubscribeSettings = () => {}

    unsubscribeSettings = window.ipc.on(
      'get-user-settings-res',
      (settings: UserSettings) => {
        // Remove listener so subsequent settings requests don't trigger this.
        unsubscribeSettings()

        if (settings.theme) {
          setTheme(settings.theme)
        } else {
          setTheme('system')
        }

        if (settings.skipSplashScreen) {
          router.replace('/main')
        }
      }
    )

    const unsubscribeUpdate = window.ipc.on(
      'get-update-res',
      (details: UpdateDetails | false) => {
        if (details) {
          notify(
            'Update available',
            `A new version of rePlace is available for download: ${details.name}`,
            () => router.push('/settings#update')
          )
        }
      }
    )

    window.ipc.getUpdate()
    window.ipc.getUserSettings()

    const fadeInTimeout = setTimeout(() => {
      setFadeInComplete(true)
    }, 600)

    const animationTimeout = setTimeout(() => {
      setOpen(true)

      setTimeout(() => {
        setOpen(false)
      }, 2000)
    }, 1200)

    const fadeOutTimeout = setTimeout(() => {
      setAnimationComplete(true)
    }, 3500)

    return () => {
      unsubscribeSettings()
      unsubscribeUpdate()
      clearTimeout(fadeInTimeout)
      clearTimeout(animationTimeout)
      clearTimeout(fadeOutTimeout)
    }
  }, [router, setTheme])

  React.useEffect(() => {
    if (animationComplete) {
      router.replace('/main')
    }
  }, [animationComplete, router])

  return (
    <motion.div
      ref={block}
      className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
      initial={{ opacity: 0 }}
      animate={{ opacity: fadeInComplete ? (animationComplete ? 0 : 1) : 0 }}
      transition={{ duration: 0.4, ...springProps }}>
      <motion.div
        className="bg-foreground m-auto size-max rounded-2xl px-3 py-4 text-center"
        data-open={open}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: open ? 1.2 : 1, opacity: fadeInComplete ? 1 : 0 }}
        transition={{ duration: 0.2, ...springProps }}
        onClick={() => setOpen(!open)}>
        <motion.h1
          className="text-background font-heading m-auto inline-block text-6xl font-bold text-clip"
          initial={{ width: '30px' }}
          animate={{ width: open ? '60px' : '30px' }}
          transition={{ duration: 0.2, ...springProps }}>
          {open ? 're' : 'r'}
        </motion.h1>

        <motion.h1
          className="text-background font-heading m-auto inline-block text-6xl font-bold text-clip"
          initial={{ width: '38px' }}
          animate={{ width: open ? '150px' : '38px' }}
          transition={{ duration: 0.2, ...springProps }}>
          {open ? 'Place' : 'P'}
        </motion.h1>
      </motion.div>
      <br />
      <motion.p
        className="text-muted-foreground text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: fadeInComplete ? 1 : 0 }}
        transition={{ delay: 0.2, ...springProps }}>
        Built with <span className="font-mono text-xl">❤</span> and purpose
      </motion.p>
      <motion.p
        className="text-muted-foreground text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: fadeInComplete ? 1 : 0 }}
        transition={{ delay: 0.3, ...springProps }}>
        By Daniel Stoiber
      </motion.p>
    </motion.div>
  )
}

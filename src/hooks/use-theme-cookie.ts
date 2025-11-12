'use client'

import { useEffect, useRef } from 'react'
import { useTheme } from 'next-themes'
import { getCookie, setCookie } from '@/lib/theme-storage'

const THEME_COOKIE_NAME = 'theme'

export function useThemeCookie() {
  const { theme, setTheme, resolvedTheme } = useTheme()
  const hasInitialized = useRef(false)

  // Read from cookie on mount and set theme if cookie exists
  useEffect(() => {
    if (hasInitialized.current) return
    hasInitialized.current = true

    const cookieTheme = getCookie(THEME_COOKIE_NAME)
    if (cookieTheme && (cookieTheme === 'dark' || cookieTheme === 'light')) {
      if (cookieTheme !== theme) {
        setTheme(cookieTheme)
      }
    } else {
      // If no cookie, set default to dark and save to cookie
      setTheme('dark')
      setCookie(THEME_COOKIE_NAME, 'dark')
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Sync theme changes to cookie whenever resolvedTheme changes
  useEffect(() => {
    if (resolvedTheme && (resolvedTheme === 'dark' || resolvedTheme === 'light')) {
      setCookie(THEME_COOKIE_NAME, resolvedTheme)
    }
  }, [resolvedTheme])

  return { theme, setTheme, resolvedTheme }
}


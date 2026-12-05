import { useEffect, useState } from 'react'
import type { GeoLocation } from '../api/types'

export type LocationState =
  { status: 'locating' } | { status: 'ready'; location: GeoLocation } | { status: 'unavailable'; reason: string }

/**
 * Asks the browser for the current position once while `active` is true.
 * Sharing is optional: attendance still works when it is denied or unsupported.
 */
export function useGeolocation(active: boolean): LocationState {
  const supported = typeof navigator !== 'undefined' && 'geolocation' in navigator
  const [state, setState] = useState<LocationState>({ status: 'locating' })

  useEffect(() => {
    if (!active || !supported) return
    let alive = true
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        alive &&
        setState({
          status: 'ready',
          location: {
            latitude: Number(coords.latitude.toFixed(6)),
            longitude: Number(coords.longitude.toFixed(6)),
            accuracy: Math.round(coords.accuracy),
          },
        }),
      (err) =>
        alive &&
        setState({
          status: 'unavailable',
          reason: err.code === err.PERMISSION_DENIED ? 'Location permission was denied' : 'Location is unavailable',
        }),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    )
    return () => {
      alive = false
      setState({ status: 'locating' })
    }
  }, [active, supported])

  if (!supported) return { status: 'unavailable', reason: 'This browser cannot share its location' }
  return state
}

export const mapUrl = ({ latitude, longitude }: GeoLocation) =>
  `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`

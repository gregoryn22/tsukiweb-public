import { useCallback, useEffect, useRef, useState } from "react"
import { settings } from "engine/settings"
import {
	bindVolume, MusicRoomTrack, RepeatMode, restoreTitleMusic,
	silenceTitleMusic, TRACK_COUNT, trackUrl,
} from "./utils/player"

export type MusicPlayer = ReturnType<typeof useMusicPlayer>

/**
 * Plays soundtrack files with a dedicated <audio> element, independent of the
 * game's audio manager, so any soundtrack can be played whatever the
 * "music source" setting is.
 */
export function useMusicPlayer() {
	const elementRef = useRef<HTMLAudioElement | null>(null)
	const [current, setCurrent] = useState<MusicRoomTrack | null>(null)
	const [playing, setPlaying] = useState(false)
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState(false)
	const [time, setTime] = useState(0)
	const [duration, setDuration] = useState(NaN)
	const [repeat, setRepeat] = useState<RepeatMode>("one")
	const repeatRef = useRef(repeat)
	repeatRef.current = repeat
	const currentRef = useRef(current)
	currentRef.current = current
	const usedRef = useRef(false)

	const load = useCallback((track: MusicRoomTrack) => {
		const el = elementRef.current
		if (!el) return
		if (!usedRef.current) {
			usedRef.current = true
			silenceTitleMusic()
		}
		setCurrent(track)
		setError(false)
		setTime(0)
		setDuration(NaN)
		el.loop = repeatRef.current == "one"
		el.src = trackUrl(track)
		el.play().catch(() => {})
	}, [])

	const step = useCallback((delta: number) => {
		const cur = currentRef.current
		if (!cur) return
		const next = ((cur.track - 1 + delta + TRACK_COUNT) % TRACK_COUNT) + 1
		load({ source: cur.source, track: next })
	}, [load])

	useEffect(() => {
		const el = new Audio()
		el.preload = "auto"
		elementRef.current = el
		const unbindVolume = bindVolume(el)
		const onPlay = () => { setPlaying(true) }
		const onPause = () => { setPlaying(false) }
		const onWaiting = () => { setLoading(true) }
		const onPlaying = () => { setLoading(false); setPlaying(true) }
		const onTime = () => { setTime(el.currentTime) }
		const onMeta = () => { setDuration(el.duration) }
		const onError = () => { setError(true); setLoading(false); setPlaying(false) }
		const onEnded = () => {
			// "one" is handled by el.loop
			if (repeatRef.current == "all")
				step(1)
			else
				setPlaying(false)
		}
		el.addEventListener("play", onPlay)
		el.addEventListener("pause", onPause)
		el.addEventListener("waiting", onWaiting)
		el.addEventListener("loadstart", onWaiting)
		el.addEventListener("playing", onPlaying)
		el.addEventListener("canplay", () => setLoading(false))
		el.addEventListener("timeupdate", onTime)
		el.addEventListener("loadedmetadata", onMeta)
		el.addEventListener("durationchange", onMeta)
		el.addEventListener("error", onError)
		el.addEventListener("ended", onEnded)

		// follow the "mute when leaving the app" setting
		let resumeOnShow = false
		const onVisibility = () => {
			if (!settings.autoMute) return
			if (document.hidden) {
				resumeOnShow = !el.paused
				el.pause()
			} else if (resumeOnShow) {
				resumeOnShow = false
				el.play().catch(() => {})
			}
		}
		document.addEventListener("visibilitychange", onVisibility)

		return () => {
			document.removeEventListener("visibilitychange", onVisibility)
			unbindVolume()
			el.pause()
			el.removeAttribute("src")
			el.load()
			elementRef.current = null
			if (usedRef.current)
				restoreTitleMusic()
		}
	}, [step])

	useEffect(() => {
		if (elementRef.current)
			elementRef.current.loop = repeat == "one"
	}, [repeat])

	const toggle = useCallback(() => {
		const el = elementRef.current
		if (!el || !currentRef.current) return
		if (el.paused) el.play().catch(() => {})
		else el.pause()
	}, [])

	const seek = useCallback((seconds: number) => {
		const el = elementRef.current
		if (el && Number.isFinite(seconds)) {
			el.currentTime = seconds
			setTime(seconds)
		}
	}, [])

	const cycleRepeat = useCallback(() => {
		setRepeat(r => r == "one" ? "all" : r == "all" ? "off" : "one")
	}, [])

	return {
		current, playing, loading, error, time, duration, repeat,
		load, toggle, seek, cycleRepeat,
		next: () => step(1),
		prev: () => step(-1),
	}
}

import { observe, unobserve } from "@tsukiweb/common/utils/Observer"
import { calcGain } from "@tsukiweb/common/audio/utils"
import { audio } from "engine/audio"
import { settings } from "engine/settings"
import { audioTrackPath } from "translation/assets"
import { TrackSourceId } from "translation/lang"

/** Number of music tracks in each soundtrack (track01 … track10). */
export const TRACK_COUNT = 10
export const TRACK_NUMBERS = Array.from({ length: TRACK_COUNT }, (_, i) => i + 1)

export type RepeatMode = "one" | "all" | "off"

export type MusicRoomTrack = {
	source: TrackSourceId
	track: number
}

export function trackUrl({ source, track }: MusicRoomTrack) {
	return audioTrackPath(track.toString().padStart(2, '0'), source)
}

/** Track number used on the title screen, parsed from `settings.titleMusic` ("*8"). */
export function titleTrackNumber() {
	const match = /\*(\d+)/.exec(settings.titleMusic)
	return match ? parseInt(match[1]) : undefined
}

export function formatTime(seconds: number) {
	if (!Number.isFinite(seconds) || seconds < 0)
		return "--:--"
	const s = Math.floor(seconds)
	return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`
}

/**
 * Volume used by the music room: master volume × title-screen music volume,
 * the same pair of settings that controls music outside of the game.
 */
export function musicRoomVolume() {
	return calcGain(settings.volume.master) * calcGain(settings.volume.titleTrack)
}

/** Keep an audio element's volume in sync with the settings. Returns a cleanup. */
export function bindVolume(element: HTMLAudioElement) {
	const update = () => { element.volume = Math.min(1, musicRoomVolume()) }
	update()
	observe(settings.volume, 'master', update)
	observe(settings.volume, 'titleTrack', update)
	return () => {
		unobserve(settings.volume, 'master', update)
		unobserve(settings.volume, 'titleTrack', update)
	}
}

/** Stop the title-screen music so it does not play over the music room. */
export function silenceTitleMusic() {
	audio.stopTrack()
}

/** Resume the title-screen music after leaving the music room. */
export function restoreTitleMusic() {
	if (!audio.inGame)
		audio.playTrack(settings.titleMusic)
}

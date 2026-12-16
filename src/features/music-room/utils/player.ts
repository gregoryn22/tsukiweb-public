import { observe, unobserve } from "@tsukiweb/common/utils/Observer"
import { calcGain } from "@tsukiweb/common/audio/utils"
import { audio } from "engine/audio"
import { settings } from "engine/settings"
import { audioTrackPath } from "translation/assets"
import { TrackSourceId } from "translation/lang"

/** Number of music tracks in each soundtrack (track01 … track10). */
export const TRACK_COUNT = 10
export const TRACK_NUMBERS = Array.from({ length: TRACK_COUNT }, (_, i) => i + 1)

/**
 * Track titles per soundtrack, as [Japanese, English]. Slot N is the file
 * trackNN.webm, which the scripts play with `play "*N"`.
 * Matched by track length against the Ever After CD (2002) and PC game rips;
 * see PR #6 for sources. Slots 9 and 10 differ between soundtracks.
 */
type TrackTitle = readonly [jp: string, en: string]
const SHARED_TITLES: TrackTitle[] = [
	["感情", "Feelings"],
	["灯火", "Lamplight"],
	["日向", "Sunny Place"],
	["幻舞", "Phantom Dance"],
	["訣別", "Parting"],
	["妖夏", "Charming Summer"],
	["望郷", "Homesickness"],
	["月下", "In the Moonlight"],
]
export const TRACK_TITLES: Record<TrackSourceId, TrackTitle[]> = {
	original: [...SHARED_TITLES,
		["月下 (half moon ver.)", "In the Moonlight (half moon ver.)"],
		["nowhere", "nowhere"]],
	everafter: [...SHARED_TITLES,
		["月姫", "Tsukihime"],
		["ever after", "ever after"]],
	tsukibako: [...SHARED_TITLES,
		["月姫 (2003 ver.)", "Tsukihime (2003 ver.)"],
		["ever after", "ever after"]],
}

export function trackTitle(source: TrackSourceId, track: number) {
	return TRACK_TITLES[source]?.[track - 1]
}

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
